import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, PLANTILLA_MARCA_PERSONAL, aplicarPlantilla } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { BLOQUES } from "@/secciones/bloques";
import { datosDeLaPlantilla } from "@/secciones/plantilla";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import { reglasDePublicacion } from "@/secciones/reglas/hooks";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  publicadoDe,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, esperarRechazo, guardarBorrador, publicar, restaurar, versionesDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Un sitio nuevo nace de la plantilla de su molde y nada de ese ejemplo llega al público (diseño, sección 7). Axs crea el
 * sitio con «Guardar borrador» (`POST /api/sitios?draft=true`); el hook lo llena con la plantilla y guarda con qué nombre y
 * qué marca se generó. Publicar con un texto de ejemplo en una sección visible o en los ajustes se rechaza por todos los
 * caminos que publican; restaurar una versión en borrador no publica (D97).
 */

let payload: Payload;
let axs: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
});

type Registro = Record<string, unknown>;

const NOMBRE = "Ana Benítez";
const MARCA = "Ana en Movimiento";
const EJEMPLO = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, { nombre: NOMBRE, marca: MARCA });
const MENSAJE_DEL_TITULO_PARA_BUSCADORES = "«Buscadores» todavía tiene el texto de ejemplo en «Título».";

/** Crea el sitio del cliente como lo hace Axs desde el panel, con «Guardar borrador» o publicando. */
function crearPorElPanel(clienta: Clienta, datos: Registro = {}, comoBorrador = true): Promise<Response> {
  return pedir("POST", `/api/sitios${comoBorrador ? "?draft=true" : ""}`, {
    como: axs,
    json: { clienta: clienta.id, molde: "marcaPersonal", nombre: NOMBRE, generacion: { marca: MARCA }, ...datos },
  });
}

/** Un cliente, su Titular y su sitio recién creado con la plantilla, en borrador. */
async function sitioRecienCreado(datos?: Registro): Promise<{ clienta: Clienta; titular: UsuarioDeTest; sitio: Sitio }> {
  const clienta = await crearClienta();
  const respuesta = await crearPorElPanel(clienta, datos);
  expect(respuesta.status).toBe(201);
  const { doc } = (await respuesta.json()) as { doc: Sitio };
  return { clienta, titular: await crearDuena(clienta), sitio: doc };
}

function seccionDe(secciones: Registro[], tipo: string): Registro {
  const seccion = secciones.find((candidata) => candidata["blockType"] === tipo);
  if (!seccion) throw new Error(`El sitio no tiene «${tipo}»`);
  return seccion;
}

/**
 * Lo que escribe el cliente sobre lo que nació de la plantilla: cada texto que habla de él en lo que se ve (la portada, sobre
 * mí, testimonios, contacto y los ajustes) y las fotos de la portada y de «Sobre mí». Se arma a mano, sin la función que
 * compara.
 */
async function cambiosDelCliente(clienta: Clienta, sitio: Sitio): Promise<Registro> {
  const guardado = await ultimaVersionDe(sitio);
  const secciones = structuredClone(guardado.secciones ?? []) as unknown as Registro[];
  const portada = seccionDe(secciones, "portada");
  portada["copete"] = "Ferias de la capital";
  portada["titulo"] = "Hola, soy Ana.";
  portada["bajada"] = "Grabo las ferias del barrio San Miguel y a la gente que las arma cada sábado.";
  portada["imagen"] = (await subirMedio(clienta, "Ana con el micrófono en la feria")).id;
  const sobreMi = seccionDe(secciones, "sobreMi");
  sobreMi["titulo"] = "Soy Ana y grabo las ferias del barrio San Miguel";
  sobreMi["parrafos"] = [{ texto: "Desde 2022 cuento lo que pasa en las ferias de la capital, con el celular y un micrófono." }];
  sobreMi["imagen"] = (await subirMedio(clienta, "Ana en la feria")).id;
  const testimonios = seccionDe(secciones, "testimonios");
  testimonios["titulo"] = "Lo que cuentan las ferias";
  testimonios["testimonios"] = [{ cita: "Con su video la feria del sábado tuvo 340 visitas más.", nombre: "Rosa M.", rol: "Feria Paseo Sur", destacado: true }];
  // Las propuestas nacen visibles y sin precio: el cliente escribe las suyas (una sola, con su botón al WhatsApp del sitio).
  const propuestas = seccionDe(secciones, "propuestas");
  propuestas["titulo"] = "Qué grabo en una feria";
  propuestas["bajada"] = "Una forma de empezar.";
  propuestas["propuestas"] = [
    { nombre: "Un sábado de feria", descripcion: "Voy a la feria y la cuento en un video corto.", incluye: [{ texto: "Una jornada de grabación" }], destacada: true, boton: { texto: "Quiero este", accion: { tipo: "whatsapp", mensaje: "Hola Ana" } } },
  ];
  const contacto = seccionDe(secciones, "contacto");
  contacto["titulo"] = "Escribime por tu feria";
  contacto["descripcion"] = "Contame cuándo es y dónde.";
  return {
    secciones,
    seo: { ...guardado.seo, titulo: "Ana Benítez · Ferias de Formosa", descripcion: "Las ferias de la capital contadas en video." },
    pie: { ...guardado.pie, descripcion: "Ferias y emprendimientos de la capital." },
    datosDeContacto: { ...guardado.datosDeContacto, whatsapp: "5493704551234", ubicacion: "Barrio San Miguel, Formosa", localidad: "Formosa" },
  };
}

/** Un sitio nacido de la plantilla al que el cliente le cambió los textos y le puso la foto, ya publicado. */
async function sitioPublicadoSinEjemplo(): Promise<{ clienta: Clienta; titular: UsuarioDeTest; sitio: Sitio }> {
  const creado = await sitioRecienCreado();
  expect((await guardarBorrador(creado.titular, creado.sitio, await cambiosDelCliente(creado.clienta, creado.sitio))).status).toBe(200);
  const respuesta = await publicar(creado.titular, creado.sitio);
  expect(await erroresDe(respuesta.clone())).toEqual([]);
  expect(respuesta.status).toBe(200);
  return creado;
}

describe("un sitio nace de la plantilla de su molde", () => {
  it("crear un sitio sin secciones lo llena con la plantilla", async () => {
    const { sitio } = await sitioRecienCreado();

    const borrador = await ultimaVersionDe(sitio);
    const secciones = (borrador.secciones ?? []) as unknown as Registro[];
    expect(secciones.map((seccion) => seccion["blockType"])).toEqual(PLANTILLA_MARCA_PERSONAL.secciones.map((seccion) => seccion.tipo));
    expect(secciones.map((seccion) => seccion["visible"])).toEqual(PLANTILLA_MARCA_PERSONAL.secciones.map((seccion) => seccion.visible));
    expect(seccionDe(secciones, "sobreMi")["titulo"]).toContain(NOMBRE);
    expect(borrador.seo?.titulo).toBe(EJEMPLO.ajustes.seo.titulo);
    expect(borrador.pie?.enlaces).toEqual([]);
    expect(borrador.paleta).toBe("lapacho");
    expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: MARCA });
    expect(borrador._status).toBe("draft");
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("sin marca, la marca es el nombre del sitio; y una lista de secciones vacía también se llena", async () => {
    const clienta = await crearClienta();
    const respuesta = await crearPorElPanel(clienta, { generacion: undefined, secciones: [] });
    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Sitio };

    const borrador = await ultimaVersionDe(doc);
    expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: NOMBRE });
    expect(borrador.secciones).toHaveLength(PLANTILLA_MARCA_PERSONAL.secciones.length);
  });

  it("el estilo que eligió Axs al crear se respeta; una paleta que el molde no ofrece se rechaza, como en cualquier sitio", async () => {
    const { sitio } = await sitioRecienCreado({ estiloDeAnimacion: "sin-animacion" });
    expect((await ultimaVersionDe(sitio)).estiloDeAnimacion).toBe("sin-animacion");

    const respuesta = await crearPorElPanel(await crearClienta(), { paleta: "sabrinaRosa" });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ path: "paleta", message: "Esa paleta no está disponible para este sitio." }]);
  });

  it("una marca de puros espacios cuenta como ausente: la marca es el nombre del sitio", async () => {
    const { sitio } = await sitioRecienCreado({ generacion: { marca: "   " } });

    const borrador = await ultimaVersionDe(sitio);
    expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: NOMBRE });
    expect(borrador.seo?.titulo).toBe(`${NOMBRE} · Fotos y videos en Formosa`);
  });

  describe("los ajustes que llegan al crear se respetan y la plantilla completa lo que falta", () => {
    it("un alta con el WhatsApp real conserva el número y completa el resto desde la plantilla", async () => {
      const { sitio } = await sitioRecienCreado({ datosDeContacto: { whatsapp: "5493704551234" } });

      expect((await ultimaVersionDe(sitio)).datosDeContacto).toEqual({ ...EJEMPLO.ajustes.datosDeContacto, whatsapp: "5493704551234" });
    });

    it("un alta con el logo, la imagen y la descripción al compartir los conserva", async () => {
      const clienta = await crearClienta();
      const logo = await subirMedio(clienta, "Logo de Ana");
      const imagen = await subirMedio(clienta, "Ana en la feria");
      const respuesta = await crearPorElPanel(clienta, {
        cabecera: { logo: logo.id },
        seo: { imagen: imagen.id, descripcionAlCompartir: "Las ferias de Formosa, en video." },
      });
      expect(await erroresDe(respuesta.clone())).toEqual([]);
      const { doc } = (await respuesta.json()) as { doc: Sitio };

      const borrador = await ultimaVersionDe(doc);
      expect(borrador.cabecera?.logo).toBe(logo.id);
      expect(borrador.cabecera?.boton?.texto).toBe(EJEMPLO.ajustes.cabecera.boton.texto);
      expect(borrador.seo).toMatchObject({
        imagen: imagen.id,
        descripcionAlCompartir: "Las ferias de Formosa, en video.",
        titulo: EJEMPLO.ajustes.seo.titulo,
        descripcion: EJEMPLO.ajustes.seo.descripcion,
      });
    });

    it("un texto que llega vacío o en blanco también lo completa la plantilla", async () => {
      const { sitio } = await sitioRecienCreado({ seo: { titulo: "" }, datosDeContacto: { ubicacion: "   ", localidad: null } });

      const borrador = await ultimaVersionDe(sitio);
      expect(borrador.seo?.titulo).toBe(EJEMPLO.ajustes.seo.titulo);
      expect(borrador.datosDeContacto).toEqual(EJEMPLO.ajustes.datosDeContacto);
    });

    it("un alta sin ajustes queda con los de la plantilla", async () => {
      const { sitio } = await sitioRecienCreado();
      const { secciones: _secciones, ...ajustes } = await datosDeLaPlantilla(PLANTILLA_MARCA_PERSONAL, { nombre: NOMBRE, marca: MARCA });

      expect(await ultimaVersionDe(sitio)).toMatchObject(ajustes);
    });
  });

  it("crear un sitio con secciones no usa la plantilla", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false, datos: (await contenidoMinimoDeMarcaPersonal(clienta)) });

    const borrador = await ultimaVersionDe(sitio);
    expect((borrador.secciones ?? []).map((seccion) => seccion.blockType)).toEqual(["portada", "proposito", "marcas", "faq"]);
    expect(borrador.generacion?.nombre ?? null).toBeNull();
    expect(borrador.seo?.titulo).toBe("Sitio de prueba");
  });

  it("vaciar las secciones de un sitio que ya existe no lo vuelve a llenar", async () => {
    const { titular, sitio } = await sitioRecienCreado();

    const respuesta = await guardarBorrador(titular, sitio, { secciones: [] });

    expect(respuesta.status).toBe(200);
    expect((await ultimaVersionDe(sitio)).secciones).toEqual([]);
  });

  it("la plantilla pasa las reglas de cada guardado (molde, largos, archivos), también con el nombre y la marca más largos", async () => {
    const nombre = "Ana Benítez de la Costanera Sí";
    const marca = "Ana en Movimiento por las ferias y los pueblos del interior.";
    expect([nombre.length, marca.length]).toEqual([30, 60]);
    const clienta = await crearClienta();

    const respuesta = await crearPorElPanel(clienta, { nombre, generacion: { marca } });

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Sitio };
    const guardado = (await ultimaVersionDe(doc)) as unknown as Registro;
    expect(incumplimientosDeCadaGuardado(guardado, payload.collections["sitios"].config.fields, BLOQUES)).toEqual([]);
  });
});

describe("nada de ejemplo llega al público", () => {
  it("un sitio recién creado no se publica: dice cada texto de ejemplo y la foto que falta", async () => {
    const { titular, sitio } = await sitioRecienCreado();

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores).toContainEqual({ path: "seo.titulo", message: MENSAJE_DEL_TITULO_PARA_BUSCADORES });
    expect(errores).toContainEqual({ path: "secciones.0.imagen", message: "Falta la foto en «Portada»." });
    expect(errores).toContainEqual({ path: "secciones.0.titulo", message: "«Portada» todavía tiene el texto de ejemplo en «Título»." });
    expect(errores).toContainEqual({ path: "secciones.1.imagen", message: "Falta la foto en «Presentación»." });
    expect(errores).toContainEqual({ path: "secciones.8.testimonios.0.cita", message: "«Opiniones» todavía tiene el texto de ejemplo en «Cita»." });
    expect(errores.filter(({ message }) => !/todavía tiene el texto de ejemplo|^Falta la foto/.test(message))).toEqual([]);
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("cambiando los textos y poniendo las fotos se publica", async () => {
    const { clienta, sitio } = await sitioPublicadoSinEjemplo();

    expect(await publicadoDe(sitio)).not.toBeNull();
    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`);
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "sobreMi", "propuestas", "testimonios", "contacto"]);
  });

  it("un sitio sin generación no revisa textos de ejemplo (como Sabrina)", async () => {
    const clienta = await crearClienta();
    const plantilla = await datosDeLaPlantilla(PLANTILLA_MARCA_PERSONAL, { nombre: NOMBRE, marca: MARCA });
    const secciones = structuredClone(plantilla.secciones) as Registro[];
    seccionDe(secciones, "portada")["imagen"] = (await subirMedio(clienta, "Ana con el micrófono en la feria")).id;
    seccionDe(secciones, "sobreMi")["imagen"] = (await subirMedio(clienta, "Ana en la feria")).id;

    const sitio = await crearSitio(clienta, { datos: { ...plantilla, molde: "marcaPersonal", secciones } });

    expect((await publicadoDe(sitio))?.seo?.titulo).toBe(EJEMPLO.ajustes.seo.titulo);
  });

  describe("con texto de ejemplo no se publica por ningún camino (Foco 3)", () => {
    it("crear el sitio publicando se rechaza con los mensajes de texto de ejemplo y no lo crea", async () => {
      const clienta = await crearClienta();

      const respuesta = await crearPorElPanel(clienta, { _status: "published" }, false);

      expect(respuesta.status).toBe(400);
      const errores = await erroresDe(respuesta);
      expect(errores).toContainEqual({ path: "seo.titulo", message: MENSAJE_DEL_TITULO_PARA_BUSCADORES });
      expect(errores).toContainEqual({ path: "secciones.0.imagen", message: "Falta la foto en «Portada»." });
      expect(errores).toContainEqual({ path: "secciones.1.imagen", message: "Falta la foto en «Presentación»." });
      const { totalDocs } = await payload.count({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true });
      expect(totalDocs).toBe(0);
    });

    it("guardar con _status published un texto que vuelve a ser el de ejemplo se rechaza y no cambia nada", async () => {
      const { titular, sitio } = await sitioPublicadoSinEjemplo();
      const seo = (await ultimaVersionDe(sitio)).seo;

      await esperarRechazo(sitio, () => publicar(titular, sitio, { seo: { ...seo, titulo: EJEMPLO.ajustes.seo.titulo } }), [
        { path: "seo.titulo", message: MENSAJE_DEL_TITULO_PARA_BUSCADORES },
      ]);
    });

    it("un PATCH sin draft=true (publica, porque lo último es lo publicado) también se rechaza", async () => {
      const { titular, sitio } = await sitioPublicadoSinEjemplo();
      const seo = (await ultimaVersionDe(sitio)).seo;

      await esperarRechazo(sitio, () => pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: { seo: { ...seo, titulo: EJEMPLO.ajustes.seo.titulo } } }), [
        { path: "seo.titulo", message: MENSAJE_DEL_TITULO_PARA_BUSCADORES },
      ]);
    });

    it("restaurar una versión en borrador con texto de ejemplo la deja como borrador y no toca lo publicado", async () => {
      const { titular, sitio } = await sitioPublicadoSinEjemplo();
      const publicadoAntes = JSON.stringify(await publicadoDe(sitio));
      const [primera] = await versionesDe(sitio);
      expect(primera?.version._status).toBe("draft");
      expect(primera?.version.seo?.titulo).toBe(EJEMPLO.ajustes.seo.titulo);

      const respuesta = await restaurar(titular, primera!);

      expect(respuesta.status).toBe(200);
      const borrador = await ultimaVersionDe(sitio);
      expect(borrador._status).toBe("draft");
      expect(borrador.seo?.titulo).toBe(EJEMPLO.ajustes.seo.titulo);
      // La persona del cliente no puede escribir `generacion`: restaurar no la borra (D60).
      expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: MARCA });
      expect(JSON.stringify(await publicadoDe(sitio))).toBe(publicadoAntes);
    });

    it("restaurar una versión publicada que todavía tiene texto de ejemplo se rechaza, igual que publicar", async () => {
      const { titular, sitio } = await sitioPublicadoSinEjemplo();
      const seo = (await ultimaVersionDe(sitio)).seo;
      // Una versión publicada con un texto de ejemplo: la que habría dejado una publicación de antes de esta regla.
      const conEjemplo = await sinElHook(reglasDePublicacion, () => publicar(titular, sitio, { seo: { ...seo, titulo: EJEMPLO.ajustes.seo.titulo } }));
      expect(conEjemplo.status).toBe(200);
      const version = (await versionesDe(sitio)).at(-1)!;
      expect(version.version._status).toBe("published");
      expect((await publicar(titular, sitio, { seo })).status).toBe(200);

      await esperarRechazo(sitio, () => restaurar(titular, version), [{ path: "seo.titulo", message: MENSAJE_DEL_TITULO_PARA_BUSCADORES }]);
    });

    it("una sección oculta con texto de ejemplo no impide publicar", async () => {
      const { titular, sitio } = await sitioPublicadoSinEjemplo();
      const secciones = ((await ultimaVersionDe(sitio)).secciones ?? []) as unknown as Registro[];
      // Las ocultas de la plantilla siguen con su texto de ejemplo y el sitio ya se publicó: se vuelve a publicar igual.
      expect(secciones.filter((seccion) => seccion["visible"] === false).length).toBeGreaterThan(0);

      const respuesta = await publicar(titular, sitio, { nombre: "Ana Benítez, ferias" });

      expect(await erroresDe(respuesta.clone())).toEqual([]);
      expect(respuesta.status).toBe(200);
    });
  });

  it("la vista previa avisa los textos de ejemplo y las fotos que faltan", async () => {
    const { clienta, titular, sitio } = await sitioRecienCreado();
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());

    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
      cabeceras: { "x-forwarded-for": "203.0.113.61", [CABECERA_DE_VISTA_PREVIA]: token },
    });

    expect(respuesta.status).toBe(200);
    const { avisos } = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(avisos).toContain(MENSAJE_DEL_TITULO_PARA_BUSCADORES);
    expect(avisos).toContain("Falta la foto en «Presentación».");
    expect(avisos).toContain("«Opiniones» todavía tiene el texto de ejemplo en «Cita».");
    expect(avisos).toContain("«Contacto y enlaces» todavía tiene el texto de ejemplo en «WhatsApp».");
  });
});
