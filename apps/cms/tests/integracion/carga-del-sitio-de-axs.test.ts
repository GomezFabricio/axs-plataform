import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ContenidoDeSitioSchema, ETIQUETAS_DE_PALETA, MOLDES, PLANTILLA_AXS } from "@axs/cms-client";
import type { Clienta, Medio, Sitio } from "@/payload-types";
import { BLOQUES } from "@/secciones/bloques";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import { OPCIONES_DEL_SISTEMA } from "@/seed/muestra";
import { CAPTURAS_DEL_SITIO_DE_AXS, cargarSitioDeAxs } from "@/seed/sitioDeAxs";
import { crearAdministradorAxs, imagenDePrueba, obtenerPayloadDeTest, publicadoDe, ultimaVersionDe } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, publicar, versionesDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * La carga del sitio de Axs (tarea 6 del sitio de Axs): el cliente `sitio-de-axs` con su cortesía a medida y su sitio del molde `axs`,
 * nacido de la plantilla con sus fotos y sus ejemplos (sección 14 del diseño), en borrador: los textos legales son de ejemplo y no se
 * publica hasta reemplazarlos (sección 15). Cada test arma su propia carpeta de capturas temporal: ninguno mira la real.
 */

let payload: Payload;
let axs: UsuarioDeTest;
const carpetasTemporales: string[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
});

/** Deja la base sin nada de la carga: el sitio, las fotos, la cortesía y el cliente. El orden importa: una foto en uso no se borra. */
async function borrarLaCarga(): Promise<void> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: "sitio-de-axs" } }, limit: 1, depth: 0, overrideAccess: true });
  const delCliente = docs[0];
  if (!delCliente) return;
  const suyo = { clienta: { equals: delCliente.id } };
  await payload.delete({ collection: "sitios", where: suyo, ...OPCIONES_DEL_SISTEMA });
  await payload.delete({ collection: "medios", where: suyo, ...OPCIONES_DEL_SISTEMA });
  await payload.delete({ collection: "clientas", id: delCliente.id, ...OPCIONES_DEL_SISTEMA });
}

beforeEach(borrarLaCarga);

afterEach(() => {
  for (const carpeta of carpetasTemporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

type Registro = Record<string, unknown>;

/** Una carpeta de capturas temporal con esos nombres de archivo (por omisión, todos los de la tabla), cada uno con una imagen de prueba. */
function carpetaDeCapturas(nombres: readonly string[] = CAPTURAS_DEL_SITIO_DE_AXS.map((captura) => captura.nombre)): string {
  const carpeta = mkdtempSync(join(tmpdir(), "capturas-de-axs-"));
  carpetasTemporales.push(carpeta);
  for (const nombre of nombres) writeFileSync(join(carpeta, nombre), imagenDePrueba({ tipo: extname(nombre) === ".png" ? "png" : "jpeg" }).contenido);
  return carpeta;
}

async function clienta(): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: "sitio-de-axs" } }, limit: 2, depth: 0, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function sitio(deLaClienta: Clienta): Promise<Sitio> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: deLaClienta.id } }, limit: 2, depth: 0, draft: true, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function cargarYLeer(capturas?: string): Promise<{ clienta: Clienta; sitio: Sitio; secciones: Registro[] }> {
  await cargarSitioDeAxs(payload, capturas === undefined ? {} : { capturas });
  const deAxs = await clienta();
  const guardado = await sitio(deAxs);
  const ultima = await ultimaVersionDe(guardado);
  return { clienta: deAxs, sitio: guardado, secciones: (ultima.secciones ?? []) as unknown as Registro[] };
}

function seccionDe(secciones: Registro[], tipo: string): Registro {
  const seccion = secciones.find((candidata) => candidata["blockType"] === tipo);
  if (!seccion) throw new Error(`El sitio no tiene «${tipo}»`);
  return seccion;
}

function lista(valor: unknown): Registro[] {
  return valor as Registro[];
}

async function medio(id: unknown): Promise<Medio> {
  expect(typeof id, "una foto del sitio es el id de un medio").toBe("number");
  return payload.findByID({ collection: "medios", id: id as number, depth: 0, overrideAccess: true });
}

const contar = async (collection: "clientas" | "medios" | "sitios" | "suscripciones") => (await payload.count({ collection, overrideAccess: true })).totalDocs;

/**
 * Lo que sigue de lo que escribió un abogado y la persona de Axs: los apartados legales con texto revisado y el WhatsApp real. Es lo único
 * que la plantilla marca como de ejemplo; con esto el borrador se publica.
 */
async function conLosTextosRevisados(deLaSitio: Sitio): Promise<Registro> {
  const guardado = await ultimaVersionDe(deLaSitio);
  const secciones = structuredClone(guardado.secciones ?? []) as unknown as Registro[];
  for (const documento of lista(seccionDe(secciones, "axsLegales")["documentos"])) {
    for (const apartado of lista(documento["apartados"])) apartado["texto"] = `Texto revisado del apartado «${String(apartado["titulo"])}».`;
  }
  return { secciones, datosDeContacto: { ...guardado.datosDeContacto, whatsapp: "5493704551234" } };
}

async function publicarRevisado(deLaSitio: Sitio): Promise<Response> {
  return publicar(axs, deLaSitio, await conLosTextosRevisados(deLaSitio));
}

/** Cada texto que trae un valor guardado, con su ruta, para buscar lo que no debería estar. */
function textosDe(valor: unknown, ruta = ""): Array<{ ruta: string; texto: string }> {
  if (typeof valor === "string") return [{ ruta, texto: valor }];
  if (Array.isArray(valor)) return valor.flatMap((elemento, posicion) => textosDe(elemento, `${ruta}[${posicion}]`));
  if (typeof valor === "object" && valor !== null) return Object.entries(valor).flatMap(([clave, hijo]) => textosDe(hijo, ruta ? `${ruta}.${clave}` : clave));
  return [];
}

describe("la carga del sitio de Axs", () => {
  it("la carga crea el cliente sitio-de-axs con nombre Axs, su cortesía y su sitio con el molde axs y su generacion", async () => {
    const { clienta: deAxs, sitio: guardado } = await cargarYLeer();

    expect(deAxs.slug).toBe("sitio-de-axs");
    expect(deAxs.nombre).toBe("Axs");
    expect(deAxs.estaActiva).toBe(true);
    expect(deAxs.lugaresAdicionales).toBe(0);
    const { docs: suscripciones } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: deAxs.id } }, depth: 0, overrideAccess: true });
    expect(suscripciones).toHaveLength(1);
    expect(suscripciones[0]!.plan).toBe("aMedida");
    expect(suscripciones[0]!.estado).toBe("activa");

    const ultima = await ultimaVersionDe(guardado);
    expect(ultima.molde).toBe("axs");
    expect(ultima.nombre).toBe("Axs");
    expect(ultima.paleta).toBe("axsDia");
    expect(ultima.generacion).toEqual({ nombre: "Axs", marca: "Axs" });
    expect(ultima._status).toBe("draft");
    // Nace en borrador: sus textos legales son de ejemplo y no se publican como definitivos.
    expect(await publicadoDe(guardado)).toBeNull();
  });

  it("repetirla no duplica nada", async () => {
    const { sitio: primero } = await cargarYLeer();
    const antes = { clientas: await contar("clientas"), medios: await contar("medios"), sitios: await contar("sitios"), suscripciones: await contar("suscripciones") };

    await cargarSitioDeAxs(payload);
    await cargarSitioDeAxs(payload);

    expect({ clientas: await contar("clientas"), medios: await contar("medios"), sitios: await contar("sitios"), suscripciones: await contar("suscripciones") }).toEqual(antes);
    expect((await sitio(await clienta())).id).toBe(primero.id);
    const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: (await clienta()).id } }, limit: 100, depth: 0, overrideAccess: true });
    expect(new Set(docs.map((foto) => foto.filename)).size).toBe(docs.length);
  });

  it("el sitio nace con las visibles y ocultas de la sección 7, en ese orden", async () => {
    const { secciones } = await cargarYLeer();

    expect(secciones.map((seccion) => seccion["blockType"])).toEqual([
      "axsPortada",
      "proposito",
      "comoTrabajo",
      "axsRubros",
      "axsPanel",
      "axsPlanes",
      "axsAMedida",
      "testimonios",
      "axsCierre",
      "faq",
      "axsLujo",
      "contacto",
      "axsLegales",
    ]);
    expect(secciones.filter((seccion) => seccion["visible"] === true).map((seccion) => seccion["blockType"])).toEqual([
      "axsPortada",
      "proposito",
      "comoTrabajo",
      "axsRubros",
      "axsPanel",
      "axsPlanes",
      "axsAMedida",
      "axsCierre",
      "faq",
      "contacto",
      "axsLegales",
    ]);
    expect(secciones.filter((seccion) => seccion["visible"] === false).map((seccion) => seccion["blockType"])).toEqual(["testimonios", "axsLujo"]);
  });

  it("lo que se carga cumple los topes y las reglas de cada guardado", async () => {
    const { sitio: guardado } = await cargarYLeer();

    const ultima = (await ultimaVersionDe(guardado)) as unknown as Registro;
    expect(incumplimientosDeCadaGuardado(ultima, payload.collections["sitios"].config.fields, BLOQUES)).toEqual([]);
  });
});

describe("publicar el sitio de Axs", () => {
  it("publicarlo se rechaza por los textos legales de ejemplo y el WhatsApp, y al reemplazarlos, se publica", async () => {
    const { sitio: guardado, secciones } = await cargarYLeer();

    const rechazo = await publicar(axs, guardado);

    expect(rechazo.status).toBe(400);
    const errores = await erroresDe(rechazo);
    const lugar = secciones.findIndex((seccion) => seccion["blockType"] === "axsLegales");
    const legales = lista(seccionDe(secciones, "axsLegales")["documentos"]);
    // Cada apartado de los dos documentos dice que todavía es de ejemplo, y no hay ningún otro rechazo que no sea ese (ni una foto, ni el pago del diseño).
    const esperados = legales.flatMap((documento, d) =>
      lista(documento["apartados"]).map((_, a) => ({ path: `secciones.${lugar}.documentos.${d}.apartados.${a}.texto`, message: "«Legales» todavía tiene el texto de ejemplo en «Texto»." })),
    );
    for (const esperado of esperados) expect(errores).toContainEqual(esperado);
    expect(errores).toContainEqual({ path: "datosDeContacto.whatsapp", message: expect.stringContaining("todavía tiene el texto de ejemplo") });
    expect(errores.filter(({ message }) => !/todavía tiene el texto de ejemplo/.test(message))).toEqual([]);
    expect(await publicadoDe(guardado)).toBeNull();

    const respuesta = await publicarRevisado(guardado);

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(200);
    expect(await publicadoDe(guardado)).not.toBeNull();
  });

  it("correr la carga de nuevo sobre un sitio ya publicado no toca ni lo publicado ni el borrador, y lo dice en el registro", async () => {
    const { sitio: guardado } = await cargarYLeer();
    expect((await publicarRevisado(guardado)).status).toBe(200);
    // Alguien edita el borrador en el panel: cambia la frase del propósito y deja el apartado legal revisado de antes.
    const editado = structuredClone((await ultimaVersionDe(guardado)).secciones ?? []) as unknown as Registro[];
    seccionDe(editado, "proposito")["texto"] = "Una frase que escribió alguien en el panel.";
    await payload.update({ collection: "sitios", id: guardado.id, data: { secciones: editado } as never, draft: true, ...OPCIONES_DEL_SISTEMA });
    const borradorAntes = await ultimaVersionDe(guardado);
    const publicadoAntes = await publicadoDe(guardado);
    expect(publicadoAntes).not.toBeNull();
    const versionesAntes = (await versionesDe(guardado)).length;
    const mediosAntes = await contar("medios");
    const aviso = vi.spyOn(payload.logger, "info");

    try {
      await cargarSitioDeAxs(payload);

      expect(aviso).toHaveBeenCalledWith(expect.stringMatching(/^Sitio de Axs ya tiene una versión publicada \(sitio \d+\): no se toca\./));
    } finally {
      aviso.mockRestore();
    }
    const borradorDespues = await ultimaVersionDe(guardado);
    expect(seccionDe(borradorDespues.secciones as unknown as Registro[], "proposito")["texto"]).toBe("Una frase que escribió alguien en el panel.");
    expect(borradorDespues.secciones).toEqual(borradorAntes.secciones);
    expect(borradorDespues.updatedAt).toBe(borradorAntes.updatedAt);
    const publicadoDespues = await publicadoDe(guardado);
    expect(publicadoDespues?.secciones).toEqual(publicadoAntes?.secciones);
    expect(textosDe(seccionDe((publicadoDespues?.secciones ?? []) as unknown as Registro[], "axsLegales")).some(({ texto }) => texto.startsWith("Texto revisado"))).toBe(true);
    expect((await versionesDe(guardado)).length).toBe(versionesAntes);
    expect(await contar("medios")).toBe(mediosAntes);
    expect((await sitio(await clienta())).id).toBe(guardado.id);
  });

  it("un sitio que nunca se publicó vuelve a la plantilla al correr la carga, aunque tenga ediciones en el borrador", async () => {
    const { sitio: guardado } = await cargarYLeer();
    const editado = structuredClone((await ultimaVersionDe(guardado)).secciones ?? []) as unknown as Registro[];
    seccionDe(editado, "proposito")["texto"] = "Una frase que escribió alguien en el panel.";
    await payload.update({ collection: "sitios", id: guardado.id, data: { secciones: editado } as never, draft: true, ...OPCIONES_DEL_SISTEMA });
    expect(await publicadoDe(guardado)).toBeNull();

    await cargarSitioDeAxs(payload);

    const textoDeLaPlantilla = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "proposito");
    expect(seccionDe((await ultimaVersionDe(guardado)).secciones as unknown as Registro[], "proposito")["texto"]).toBe(
      textoDeLaPlantilla && "texto" in textoDeLaPlantilla ? textoDeLaPlantilla.texto : undefined,
    );
    expect(await publicadoDe(guardado)).toBeNull();
  });

  it("con la cortesía a medida, se publica sin el pago del diseño", async () => {
    const { clienta: deAxs, sitio: guardado } = await cargarYLeer();
    const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: deAxs.id } }, depth: 0, overrideAccess: true });
    expect(docs[0]!.plan).toBe("aMedida");

    const respuesta = await publicarRevisado(guardado);

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(200);
    const contenido = await pedir("GET", "/api/sitios/sitio-de-axs/contenido");
    expect(contenido.status, await contenido.clone().text()).toBe(200);
    const leido = ContenidoDeSitioSchema.parse(await contenido.json());
    expect(leido.ajustes.molde).toBe("axs");
    expect(leido.ajustes.nombre).toBe("Axs");
  });

  it("axsLujo nace oculta, sin video y con el póster de respaldo, y el sitio se publica", async () => {
    const { sitio: guardado, secciones } = await cargarYLeer();

    const lujo = seccionDe(secciones, "axsLujo");
    expect(lujo["visible"]).toBe(false);
    expect(lujo["video"] ?? null).toBeNull();
    expect((await medio(lujo["poster"])).filename).toBe("sitio-de-axs-lujo-poster-respaldo.png");
    expect((lujo["captura"] as Registro | undefined)?.["imagen"] ?? null).toBeNull();
    expect(lujo["enlaceALaDemo"]).toEqual(expect.objectContaining({ texto: "Ver la sección en Decants", url: "https://decants.example" }));

    const respuesta = await publicarRevisado(guardado);

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await (await pedir("GET", "/api/sitios/sitio-de-axs/contenido")).json());
    // Oculta: no llega al público.
    expect(contenido.secciones.map((seccion) => seccion.tipo)).not.toContain("axsLujo");
    expect(contenido.secciones.map((seccion) => seccion.tipo)).not.toContain("testimonios");
  });
});

describe("los textos de partida", () => {
  it("ningún texto de partida tiene raya", async () => {
    const { sitio: guardado } = await cargarYLeer();

    const ultima = await ultimaVersionDe(guardado);
    const delSitio = textosDe({ secciones: ultima.secciones, seo: ultima.seo, pie: ultima.pie, cabecera: ultima.cabecera, botonFlotante: ultima.botonFlotante, contacto: ultima.datosDeContacto });
    expect(delSitio.length).toBeGreaterThan(100);
    // La plantilla misma, con sus textos a reemplazar (los dos documentos legales), que son los que más fácil se escriben con raya.
    const laPlantilla = textosDe(JSON.parse(JSON.stringify(PLANTILLA_AXS)) as unknown);
    expect(laPlantilla.length).toBeGreaterThan(100);
    for (const { ruta, texto } of [...delSitio, ...laPlantilla]) expect(texto, ruta).not.toMatch(/[—―]/);
  });

  it("el ejemplo de decants es inventado y lleva su aclaración, y el de Sabrina es real y sin aclaración", async () => {
    const { secciones } = await cargarYLeer();

    const [decants, sabrina] = lista(seccionDe(secciones, "axsAMedida")["ejemplos"]);
    expect(decants!["nombre"]).toBe("Decants, perfumes árabes en decants de 5 y 10 ml");
    expect(decants!["inventado"]).toBe(true);
    expect(decants!["aclaracion"]).toBe("Sitio a medida en preparación. Los perfumes y los textos son de prueba.");
    expect(sabrina!["nombre"]).toBe("Sabrina Báez, creadora de contenido");
    expect(sabrina!["inventado"]).toBe(false);
    expect(sabrina!["aclaracion"] ?? null).toBeNull();
    // Un ejemplo de un rubro es un sitio de muestra con un negocio inventado, y lo dice.
    const delRubro = lista(seccionDe(secciones, "axsRubros")["rubros"]).map((rubro) => lista(rubro["ejemplos"])[0]!);
    expect(delRubro.map((ejemplo) => [ejemplo["inventado"], ejemplo["aclaracion"]])).toEqual([
      [true, "Sitio de muestra. Rocío Villalba es una persona inventada."],
      [true, "Sitio de muestra. Tienda Costanera es un negocio inventado."],
      [true, "Sitio de muestra. Perfumería Acosta es un negocio inventado."],
    ]);
  });

  it("cada rubro carga una muestra por paleta de la sección 14, la primera la de la maqueta", async () => {
    const { secciones } = await cargarYLeer();

    const rubros = lista(seccionDe(secciones, "axsRubros")["rubros"]);
    expect(rubros.map((rubro) => rubro["rubro"])).toEqual(["marcaPersonal", "comercios", "perfumes"]);
    expect(rubros.map((rubro) => lista(rubro["muestras"]).map((muestra) => muestra["paleta"]))).toEqual([
      ["lapacho", "banado", "laguna", "noche"],
      ["lapacho", "banado", "laguna", "noche"],
      ["azahar", "iris", "oud"],
    ]);
    // Cada paleta es del molde de su rubro y la etiqueta existe: es lo que dibuja el muestrario (D63).
    for (const rubro of rubros) {
      const delMolde = MOLDES[rubro["rubro"] as "marcaPersonal" | "comercios" | "perfumes"].paletas as readonly string[];
      for (const muestra of lista(rubro["muestras"])) {
        expect(delMolde).toContain(muestra["paleta"]);
        expect(ETIQUETAS_DE_PALETA[muestra["paleta"] as keyof typeof ETIQUETAS_DE_PALETA]).toBeTruthy();
      }
      // La imagen de su ejemplo es la última muestra a 1440, no la primera: la página del rubro no repite la captura que se ve al entrar
      // (D105).
      const muestras = lista(rubro["muestras"]);
      expect(lista(rubro["ejemplos"])[0]!["imagen"]).toBe(muestras.at(-1)!["imagen"]);
      expect(lista(rubro["ejemplos"])[0]!["imagen"]).not.toBe(muestras[0]!["imagen"]);
    }
  });
});

describe("las capturas del sitio de Axs", () => {
  it("con capturas, quedan en la biblioteca del cliente con su texto alternativo", async () => {
    const { clienta: deAxs, secciones } = await cargarYLeer(carpetaDeCapturas());

    const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: deAxs.id } }, limit: 100, depth: 0, overrideAccess: true });
    const porNombre = new Map(docs.map((foto) => [foto.filename, foto]));
    for (const captura of CAPTURAS_DEL_SITIO_DE_AXS) {
      const archivo = `sitio-de-axs-${captura.nombre}`;
      expect(porNombre.get(archivo)?.textoAlternativo, archivo).toBe(captura.textoAlternativo);
    }
    // Ninguna de respaldo: con todas las capturas, solo el póster del lujo, que nunca viene de la carpeta, es de prueba.
    expect(docs.map((foto) => foto.filename).filter((nombre) => nombre?.includes("-respaldo"))).toEqual(["sitio-de-axs-lujo-poster-respaldo.png"]);
    expect((await medio(seccionDe(secciones, "axsPortada")["imagen"])).filename).toBe("sitio-de-axs-portada-abanico.png");
  });

  it("la carga sube las capturas de comercios", async () => {
    const { secciones } = await cargarYLeer(carpetaDeCapturas());

    const comercios = lista(seccionDe(secciones, "axsRubros")["rubros"]).find((rubro) => rubro["rubro"] === "comercios");
    if (!comercios) throw new Error("La carga no trae el rubro de comercios");
    const muestras = lista(comercios["muestras"]);
    const etiquetas = { lapacho: "Lapacho", banado: "Bañado", laguna: "Laguna", noche: "Noche" } as const;
    expect(muestras.map((muestra) => muestra["paleta"])).toEqual(Object.keys(etiquetas));
    for (const muestra of muestras) {
      const paleta = muestra["paleta"] as keyof typeof etiquetas;
      const compu = await medio(muestra["imagen"]);
      const celular = await medio(muestra["imagenCelular"]);
      expect(compu.filename).toBe(`sitio-de-axs-comercios-${paleta}-1440.jpg`);
      expect(compu.textoAlternativo).toBe(`El catálogo de Tienda Costanera con la paleta ${etiquetas[paleta]}`);
      expect(celular.filename).toBe(`sitio-de-axs-comercios-${paleta}-390.jpg`);
      expect(celular.textoAlternativo).toBe(`El catálogo de Tienda Costanera con la paleta ${etiquetas[paleta]}, en el celular`);
    }
    // El ejemplo de Tienda Costanera es la última muestra a 1440, como en los otros rubros (D105).
    const [costanera] = lista(comercios["ejemplos"]);
    expect(costanera!["nombre"]).toBe("Tienda Costanera");
    expect((await medio(costanera!["imagen"])).filename).toBe("sitio-de-axs-comercios-noche-1440.jpg");
  });

  it("sin capturas, usa las fotos de prueba de la aplicación genérica y el sitio se lee igual", async () => {
    const sinCapturas = await cargarYLeer();
    const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: sinCapturas.clienta.id } }, limit: 100, depth: 0, overrideAccess: true });
    expect(docs.length).toBeGreaterThan(0);
    // Todas las fotos del cliente son de respaldo, subidas desde la carpeta de prueba de la aplicación genérica y sin marcar como ilustrativas.
    for (const foto of docs) {
      expect(foto.filename, foto.textoAlternativo).toMatch(/^sitio-de-axs-.+-respaldo\.png$/);
      expect(foto.esIlustrativa ?? false).toBe(false);
    }

    expect(await erroresDe((await publicarRevisado(sinCapturas.sitio)).clone())).toEqual([]);
    const leidoSinCapturas = ContenidoDeSitioSchema.parse(await (await pedir("GET", "/api/sitios/sitio-de-axs/contenido")).json());
    expect(leidoSinCapturas.secciones.map((seccion) => seccion.tipo)).toEqual([
      "axsPortada",
      "proposito",
      "comoTrabajo",
      "axsRubros",
      "axsPanel",
      "axsPlanes",
      "axsAMedida",
      "axsCierre",
      "faq",
      "contacto",
      "axsLegales",
    ]);

    // Con las capturas, el mismo sitio se lee igual: cambian las direcciones de las fotos y el `id` que Payload le da a cada sección.
    await borrarLaCarga();
    const conCapturas = await cargarYLeer(carpetaDeCapturas());
    expect((await publicarRevisado(conCapturas.sitio)).status).toBe(200);
    const leidoConCapturas = ContenidoDeSitioSchema.parse(await (await pedir("GET", "/api/sitios/sitio-de-axs/contenido")).json());
    const sinLasDirecciones = (valor: unknown): unknown =>
      JSON.parse(JSON.stringify(valor), (clave, hijo: unknown) => {
        if (clave === "id") return undefined;
        return typeof hijo === "object" && hijo !== null && "textoAlternativo" in hijo ? { textoAlternativo: (hijo as Registro)["textoAlternativo"] } : hijo;
      });
    expect(sinLasDirecciones(leidoConCapturas.secciones)).toEqual(sinLasDirecciones(leidoSinCapturas.secciones));
  });

  it("cada nombre de CAPTURAS_DEL_SITIO_DE_AXS que está en la carpeta queda en su campo, y uno que falta usa el respaldo", async () => {
    const estan = ["portada-abanico.png", "marcaPersonal-lapacho-1440.jpg", "marcaPersonal-lapacho-390.jpg", "sabrina-1440.jpg", "sabrina-390.jpg", "panel-2.jpg"];
    const { secciones } = await cargarYLeer(carpetaDeCapturas(estan));

    const nombreDe = async (id: unknown) => (await medio(id)).filename;
    const portada = seccionDe(secciones, "axsPortada");
    expect(await nombreDe(portada["imagen"])).toBe("sitio-de-axs-portada-abanico.png");
    expect(await nombreDe(portada["imagenCelular"])).toBe("sitio-de-axs-portada-celular-respaldo.png");

    const [personal, , perfumes] = lista(seccionDe(secciones, "axsRubros")["rubros"]);
    const [lapacho, banado] = lista(personal!["muestras"]);
    expect(await nombreDe(lapacho!["imagen"])).toBe("sitio-de-axs-marcaPersonal-lapacho-1440.jpg");
    expect(await nombreDe(lapacho!["imagenCelular"])).toBe("sitio-de-axs-marcaPersonal-lapacho-390.jpg");
    expect(await nombreDe(banado!["imagen"])).toBe("sitio-de-axs-marcaPersonal-banado-1440-respaldo.png");
    expect(await nombreDe(lista(personal!["ejemplos"])[0]!["imagen"])).toBe(await nombreDe(lista(personal!["muestras"]).at(-1)!["imagen"]));
    expect(await nombreDe(lista(personal!["ejemplos"])[0]!["imagen"])).toMatch(/^sitio-de-axs-marcaPersonal-noche-1440/);
    expect(await nombreDe(lista(perfumes!["muestras"])[0]!["imagen"])).toBe("sitio-de-axs-perfumes-azahar-1440-respaldo.png");

    const aMedida = seccionDe(secciones, "axsAMedida");
    // La imagen principal de /a-medida es la portada de Sabrina en la compu: decants queda en el ejemplo y en el lujo, no tres veces seguidas
    // (D108).
    expect(await nombreDe(aMedida["imagen"])).toBe("sitio-de-axs-sabrina-1440.jpg");
    const [decants, sabrina] = lista(aMedida["ejemplos"]);
    expect(await nombreDe(decants!["imagen"])).toBe("sitio-de-axs-decants-catalogo-respaldo.png");
    expect(await nombreDe(sabrina!["imagen"])).toBe("sitio-de-axs-sabrina-390.jpg");

    const capturasDelPanel = lista(seccionDe(secciones, "axsPanel")["capturas"]);
    expect(await Promise.all(capturasDelPanel.map((captura) => nombreDe(captura["imagen"])))).toEqual([
      "sitio-de-axs-panel-1-respaldo.png",
      "sitio-de-axs-panel-2.jpg",
      "sitio-de-axs-panel-3-respaldo.png",
    ]);
  });

  it("un archivo que la carga no conoce en la carpeta no se sube", async () => {
    const { clienta: deAxs } = await cargarYLeer(carpetaDeCapturas(["otra-captura.jpg", "lujo-poster.png"]));

    const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: deAxs.id } }, limit: 100, depth: 0, overrideAccess: true });
    expect(docs.map((foto) => foto.filename).filter((nombre) => !nombre?.includes("-respaldo"))).toEqual([]);
  });
});
