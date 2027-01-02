import type { Field, Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CLAVES_DE_DOCUMENTO_LEGAL,
  CLAVES_DE_MOLDE_GENERICO,
  CLAVES_DE_PLAN,
  ContenidoDeSitioSchema,
  MARCAS_DE_AXS,
  SeccionSchema,
  type ContenidoDeSitio,
  type SeccionDe,
} from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { BLOQUES, MAPEADORES } from "@/secciones/bloques";
import { validarLasMuestras } from "@/secciones/bloques/axs/rubros";
import { crearClienta, crearDuena, crearSitio, obtenerPayloadDeTest, subirMedio, subirVideo, ultimaVersionDe } from "../soporte/fabricas";
import { FAQ, PROPOSITO, aMedida, cierre, conRubros, legales, lujo, panel, planes, portada, rubros } from "../soporte/seccionesDeAxs";
import { erroresDe, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * Las ocho exclusivas del sitio de Axs en el CMS (sección 8 del diseño del sitio de Axs): cómo se guardan y se leen, sus topes, qué las
 * deja publicar y cómo se arman para el contrato. Las cinco primeras (portada, panel, a medida, lujo y cierre) son de la tarea 3; los
 * rubros, los planes y los legales, de la 4. Cada test usa su propio sitio del molde `axs`, que lista las ocho y los tipos de catálogo
 * de siempre: el molde pide la portada, los rubros, los planes y los legales para publicar, así que el sitio de cada test los trae.
 */

const DE_AXS = ["axsPortada", "axsPanel", "axsAMedida", "axsLujo", "axsCierre", "axsRubros", "axsPlanes", "axsLegales"] as const;

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function ipNueva(): string {
  contador += 1;
  return `198.19.7.${contador % 250}`;
}

/** Los textos de `axsPlanes.textos` que D3 del cierre sumó como opcionales: los otros nueve se piden al publicar. */
const OPCIONALES_DE_LOS_TEXTOS = ["garantia", "textoDelEnlaceDeLaGarantia", "notaDeLosExtras"];

/** Un texto del largo justo que admite su campo. */
const largo = (maximo: number, base = "a") => base.repeat(maximo);

/** Los lugares de cada molde genérico que trae quien arma, para armar los rubros sin el endpoint. */
const LUGARES_DE_PRUEBA = { marcaPersonal: 5, perfumes: 6, comercios: 6 };

/** La sección completa de cada tipo, con esa foto y ese video. */
const COMPLETAS: Record<(typeof DE_AXS)[number], (foto: number, video: number) => Seccion> = {
  axsPortada: (foto) => portada(foto),
  axsPanel: (foto) => panel(foto),
  axsAMedida: (foto) => aMedida(foto),
  axsLujo: (foto, video) => lujo(foto, video),
  axsCierre: () => cierre(),
  axsRubros: (foto) => rubros(foto),
  axsPlanes: () => planes(),
  axsLegales: () => legales(),
};

/**
 * Un cliente con su sitio del molde `axs` y su Titular: las cuatro obligatorias del molde (la portada, los rubros, los planes y los
 * legales), el propósito, las preguntas y el cierre, más lo que pida el test.
 */
async function sitioDeAxs(
  masSecciones: (clienta: Clienta, foto: number) => Promise<Seccion[]> | Seccion[] = () => [],
  opciones: { publicado?: boolean } = {},
): Promise<{ clienta: Clienta; sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>>; foto: number }> {
  const clienta = await crearClienta();
  const foto = (await subirMedio(clienta, "Un sitio de muestra")).id;
  const sitio = await crearSitio(clienta, {
    publicado: opciones.publicado ?? true,
    datos: {
      molde: "axs",
      paleta: "axsDia",
      secciones: [portada(foto), PROPOSITO, rubros(foto), planes(), ...(await masSecciones(clienta, foto)), FAQ, cierre(), legales()],
    },
  });
  return { clienta, sitio, titular: await crearDuena(clienta), foto };
}

/** Las secciones del sitio con esas en el lugar de las del mismo tipo (o al final, si el tipo no estaba). */
async function conSecciones(sitio: Sitio, nuevas: Seccion[]): Promise<Seccion[]> {
  const guardadas = await seccionesDe(sitio);
  const reemplazadas = guardadas.map((guardada) => nuevas.find((nueva) => nueva["blockType"] === guardada["blockType"]) ?? guardada);
  const faltantes = nuevas.filter((nueva) => !guardadas.some((guardada) => guardada["blockType"] === nueva["blockType"]));
  return [...reemplazadas, ...faltantes];
}

function lugarDe(secciones: Seccion[], tipo: string): number {
  return secciones.findIndex((seccion) => seccion["blockType"] === tipo);
}

async function rutasDe(respuesta: Response): Promise<string[]> {
  return (await erroresDe(respuesta)).map((error) => error.path).sort();
}

/** Lo publicado, como lo pide el sitio. */
async function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function seccion<T extends (typeof DE_AXS)[number]>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  const encontrada = contenido.secciones.find((candidata): candidata is SeccionDe<T> => candidata.tipo === tipo);
  if (encontrada === undefined) throw new Error(`El contenido no trae «${tipo}»`);
  return encontrada;
}

/** El campo de ese nombre de un bloque, con sus campos si es una lista. */
function campoDe(bloque: ReturnType<typeof bloqueDe>, nombre: string): Field {
  const campo = bloque.fields.find((candidato) => "name" in candidato && candidato.name === nombre);
  if (!campo) throw new Error(`El bloque ${bloque.slug} no tiene el campo ${nombre}`);
  return campo;
}

function bloqueDe(tipo: string) {
  const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
  if (!bloque) throw new Error(`No hay un bloque para ${tipo}`);
  return bloque;
}

describe("los bloques de Axs: lo que se guarda y se lee", () => {
  it("cada bloque guarda y se lee por REST y por la API local", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const secciones = await conSecciones(sitio, [portada(foto), panel(foto), aMedida(foto), lujo(foto, video), cierre(), rubros(foto), planes(), legales()]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);

    // Por REST, como la persona: cada bloque con su tipo y sus textos, en el orden en que se guardaron.
    const leida = await pedir("GET", `/api/sitios/${sitio.id}?depth=1&draft=true`, { como: titular });
    expect(leida.status).toBe(200);
    const porRest = ((await leida.json()) as { secciones: Seccion[] }).secciones;
    expect(porRest.map((bloque) => bloque["blockType"])).toEqual(secciones.map((bloque) => bloque["blockType"]));
    expect(porRest[lugarDe(porRest, "axsPortada")]).toMatchObject({ titulo: "Elegís cómo se ve. Ya está diseñado.", enlaceSecundario: { destino: "planes" } });
    expect(porRest[lugarDe(porRest, "axsAMedida")]).toMatchObject({ seo: { titulo: "Sitios a medida" }, ejemplos: [{ nombre: "Decants", inventado: true }] });
    expect(porRest[lugarDe(porRest, "axsLujo")]).toMatchObject({ detalleDelVideo: "10 s, sin sonido", captura: { leyenda: "La misma sección, quieta, en el sitio de decants." } });
    expect(porRest[lugarDe(porRest, "axsRubros")]).toMatchObject({
      textoDeLasPaletas: "Paletas",
      rubros: [
        { rubro: "marcaPersonal", muestras: [{ paleta: "lapacho" }, { paleta: "laguna" }], loQueTrae: [{ texto: "Portada con tu foto" }, {}, {}], ejemplos: [{ nombre: "Rocío Villalba" }] },
        { rubro: "perfumes", muestras: [{ paleta: "azahar" }, { paleta: "oud" }] },
      ],
    });
    expect(porRest[lugarDe(porRest, "axsPlanes")]).toMatchObject({ planes: [{ plan: "generico" }, { plan: "aMedida" }], textos: { porMes: "por mes" } });
    expect(porRest[lugarDe(porRest, "axsLegales")]).toMatchObject({ documentos: [{ documento: "privacidad", apartados: [{ titulo: "Qué datos guardamos" }, {}] }, { documento: "arrepentimiento" }] });

    // Por la API local, con los archivos poblados: cada mapeador lo arma como su esquema.
    const guardado = await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 1, overrideAccess: true });
    // Los rubros dicen sus lugares: los trae quien arma, del parámetro de cada molde (tests de `lugares-en-el-armado`).
    const contexto = { ahora: new Date(), vistaPrevia: false, clientaId: clienta.id, lugaresPorMolde: LUGARES_DE_PRUEBA };
    for (const tipo of DE_AXS) {
      const bloque = (guardado.secciones ?? []).find((candidato) => candidato.blockType === tipo);
      expect(bloque, tipo).toBeDefined();
      expect(SeccionSchema.safeParse(MAPEADORES[tipo](bloque, contexto)).success, tipo).toBe(true);
    }

    // Y lo que sale al público, lo mismo con las fotos y el video del cliente.
    const contenido = await publicado(clienta);
    expect(seccion(contenido, "axsPortada")).toMatchObject({ imagen: { textoAlternativo: "Un sitio de muestra" }, imagenCelular: { textoAlternativo: "Un sitio de muestra" } });
    expect(seccion(contenido, "axsPanel").capturas).toHaveLength(2);
    expect(seccion(contenido, "axsAMedida")).toMatchObject({ imagen: { textoAlternativo: "Un sitio de muestra" }, ejemplos: [{ enlace: { url: "https://decants.example" } }] });
    expect(seccion(contenido, "axsLujo").video.url).not.toBe("");
    expect(seccion(contenido, "axsLujo").captura?.imagen.textoAlternativo).toBe("Un sitio de muestra");
    expect(seccion(contenido, "axsRubros").rubros.map((rubro) => rubro.rubro)).toEqual(["marcaPersonal", "perfumes"]);
    expect(seccion(contenido, "axsPlanes").extras).toEqual({ titulo: "Si querés más", texto: "Se suman cuando los necesites." });
    expect(seccion(contenido, "axsLegales").documentos.map((documento) => [documento.documento, documento.actualizadoEl])).toEqual([
      ["privacidad", "2027-01-10"],
      ["arrepentimiento", "2027-01-10"],
    ]);
    expect(contenido.secciones.map((candidata) => candidata.tipo)).toEqual(secciones.map((bloque) => bloque["blockType"]));
  });

  it("el último borrador guarda las ocho con su variante de partida", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const secciones = await conSecciones(sitio, [panel(foto), aMedida(foto), lujo(foto, video)]);

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const bloques = (await ultimaVersionDe(sitio)).secciones ?? [];
    expect(Object.fromEntries(bloques.filter((bloque) => (DE_AXS as readonly string[]).includes(bloque.blockType)).map((bloque) => [bloque.blockType, bloque.variante]))).toEqual({
      axsPortada: "muestrario",
      axsPanel: "celulares",
      axsAMedida: "encargo",
      axsLujo: "grabacion",
      axsCierre: "llamado",
      axsRubros: "filas",
      axsPlanes: "dosPlanes",
      axsLegales: "documento",
    });
  });
});

/**
 * Cada texto de cada bloque con su tope, de la sección 8 del diseño: la ruta con el número de la fila de cada lista (`capturas.0.titulo`)
 * y lo que admite. Un test recorre los campos de cada bloque y exige que esta tabla los tenga todos, ni uno más ni uno menos.
 */
const TOPES: Readonly<Record<(typeof DE_AXS)[number], Readonly<Record<string, number>>>> = {
  axsPortada: { titulo: 60, texto: 140, leyenda: 120, leyendaCelular: 120, textoDelBoton: 30, textoDelBotonSinAlta: 30, "enlaceSecundario.texto": 40 },
  axsPanel: { titulo: 60, texto: 200, "capturas.0.titulo": 60, "capturas.0.texto": 160 },
  axsAMedida: {
    titulo: 60,
    texto: 200,
    etiquetaDelMenu: 20,
    "seo.titulo": 60,
    "seo.descripcion": 160,
    "puntos.0.titulo": 60,
    "puntos.0.texto": 200,
    "ejemplos.0.nombre": 60,
    "ejemplos.0.aclaracion": 120,
    "ejemplos.0.enlace.texto": 30,
    plazo: 120,
    textoDelBoton: 30,
    textoDelEnlace: 40,
    "cierre.titulo": 80,
    "cierre.texto": 160,
    "cierre.textoDelBoton": 30,
    "cierre.textoDelSecundario": 40,
  },
  axsLujo: { titulo: 60, texto: 240, textoDelPrecio: 120, "enlaceALaDemo.texto": 40, nota: 120, textoDelBoton: 30, detalleDelVideo: 40, "captura.leyenda": 160 },
  axsCierre: { titulo: 80, texto: 160, textoDelBoton: 30, textoDelSecundario: 40 },
  axsRubros: {
    titulo: 60,
    texto: 200,
    etiquetaDelMenu: 20,
    textoDeLasPaletas: 20,
    "rubros.0.nombre": 40,
    "rubros.0.frase": 140,
    "rubros.0.textoDeLugares": 80,
    "rubros.0.loQueTrae.0.texto": 80,
    "rubros.0.ejemplos.0.nombre": 60,
    "rubros.0.ejemplos.0.aclaracion": 120,
    "rubros.0.ejemplos.0.enlace.texto": 30,
    "rubros.0.textoDelBoton": 30,
    "rubros.0.textoDelBotonAMedida": 40,
    "rubros.0.textoDelEnlace": 30,
    "rubros.0.seo.titulo": 60,
    "rubros.0.seo.descripcion": 160,
  },
  axsPlanes: {
    titulo: 60,
    texto: 200,
    etiquetaDelMenu: 20,
    "seo.titulo": 60,
    "seo.descripcion": 160,
    "planes.0.incluye.0.texto": 80,
    "planes.0.textoDelBoton": 30,
    "extras.titulo": 60,
    "extras.texto": 200,
    "textos.porMes": 20,
    "textos.porAno": 20,
    "textos.desde": 20,
    "textos.ahorroAnual": 80,
    "textos.conPagoInicial": 120,
    "textos.pagoInicialDeContado": 120,
    "textos.sinPagoInicial": 60,
    "textos.cambioDePrecios": 120,
    "textos.sinPrecios": 160,
    "textos.garantia": 160,
    "textos.textoDelEnlaceDeLaGarantia": 40,
    "textos.notaDeLosExtras": 30,
    textoDelEnlace: 40,
    "cierre.titulo": 80,
    "cierre.texto": 160,
    "cierre.textoDelBoton": 30,
    "cierre.textoDelSecundario": 40,
  },
  axsLegales: { "documentos.0.titulo": 80, "documentos.0.apartados.0.titulo": 80, "documentos.0.apartados.0.texto": 3000 },
};

/** Las rutas de los textos de un bloque (con `0` en cada lista) y su tope. Las direcciones `https://` tienen su regla y no cuentan. */
function textosDe(campos: Field[], prefijo = ""): Array<{ ruta: string; maximo: number | undefined }> {
  return campos.flatMap((campo) => {
    if (!("name" in campo) || !campo.name || ["id", "blockName", "variante", "visible"].includes(campo.name)) return [];
    const ruta = `${prefijo}${campo.name}`;
    if (campo.type === "text" || campo.type === "textarea") return campo.custom?.["esEnlace"] === true ? [] : [{ ruta, maximo: campo.maxLength }];
    if (campo.type === "group") return textosDe(campo.fields, `${ruta}.`);
    if (campo.type === "array") return textosDe(campo.fields, `${ruta}.0.`);
    return [];
  });
}

/** Pone `valor` en esa ruta de un bloque (con el número de fila en las listas). */
function ponerEn(bloque: Seccion, ruta: string, valor: string): void {
  const partes = ruta.split(".");
  let actual: Record<string, unknown> = bloque;
  for (const parte of partes.slice(0, -1)) actual = (actual[/^\d+$/.test(parte) ? Number(parte) : parte] ?? {}) as Record<string, unknown>;
  actual[partes.at(-1)!] = valor;
}

describe("los topes de la sección 8", () => {
  it.each(DE_AXS)("%s: la tabla de topes tiene cada texto de su bloque, con el mismo tope", (tipo) => {
    const delBloque = Object.fromEntries(textosDe(bloqueDe(tipo).fields).map(({ ruta, maximo }) => [ruta, maximo]));
    expect(delBloque).toEqual(TOPES[tipo]);
  });

  it("cada texto llega a su tope y se guarda", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const completas = DE_AXS.map((tipo) => COMPLETAS[tipo](foto, video));
    for (const completa of completas) {
      for (const [ruta, maximo] of Object.entries(TOPES[completa["blockType"] as (typeof DE_AXS)[number]])) ponerEn(completa, ruta, largo(maximo));
    }

    const respuesta = await guardarBorrador(titular, sitio, { secciones: await conSecciones(sitio, completas) });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it.each(DE_AXS)("los topes de %s se rechazan con el mensaje de Payload en castellano, también en un borrador", async (tipo) => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const bloque = COMPLETAS[tipo](foto, video);
    for (const [ruta, maximo] of Object.entries(TOPES[tipo])) ponerEn(bloque, ruta, largo(maximo + 1));
    const secciones = await conSecciones(sitio, [bloque]);
    const lugar = lugarDe(secciones, tipo);

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map((error) => `${error.path}: ${error.message}`).sort()).toEqual(
      Object.entries(TOPES[tipo])
        .map(([ruta, maximo]) => `secciones.${lugar}.${ruta}: Este texto admite hasta ${maximo} caracteres.`)
        .sort(),
    );
  });

  it.each([
    ["capturas del panel", "panel", "capturas", 4],
    ["puntos de a medida", "aMedida", "puntos", 6],
    ["ejemplos de a medida", "aMedida", "ejemplos", 3],
  ] as const)("no se publican más %s del tope", async (_nombre, cual, campo, cuantas) => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const completa = cual === "panel" ? panel(foto) : aMedida(foto);
    const fila = (completa[campo] as unknown[])[0];
    completa[campo] = Array.from({ length: cuantas }, () => structuredClone(fila));
    const secciones = await conSecciones(sitio, [completa]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect(await rutasDe(respuesta)).toContain(`secciones.${lugarDe(secciones, completa["blockType"] as string)}.${campo}`);
  });

  it.each([
    ["las capturas del panel piden dos", (foto: number) => panel(foto, { capturas: [{ imagen: foto, titulo: "Una", texto: "Sola." }] }), "capturas"],
    ["los puntos de a medida piden tres", (foto: number) => aMedida(foto, { puntos: [{ titulo: "Uno", texto: "Solo." }] }), "puntos"],
    ["a medida pide un ejemplo", (foto: number) => aMedida(foto, { ejemplos: [] }), "ejemplos"],
  ] as const)("%s, si la sección se ve", async (_nombre, armar, campo) => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const completa = armar(foto);
    const secciones = await conSecciones(sitio, [completa]);
    const lugar = lugarDe(secciones, completa["blockType"] as string);

    const respuesta = await publicar(titular, sitio, { secciones });
    expect(respuesta.status).toBe(400);
    expect(await rutasDe(respuesta)).toEqual([`secciones.${lugar}.${campo}`]);

    // Oculta, la misma sección a medio cargar no frena la publicación del resto.
    const oculta = await conSecciones(sitio, [{ ...completa, visible: false }]);
    expect((await publicar(titular, sitio, { secciones: oculta })).status).toBe(200);
  });
});

describe("el enlace secundario de la portada", () => {
  it("el destino solo acepta planes o aMedida, también en un borrador", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    for (const destino of ["planes", "aMedida"]) {
      const secciones = await conSecciones(sitio, [portada(foto, { enlaceSecundario: { texto: "Ver", destino } })]);
      const respuesta = await guardarBorrador(titular, sitio, { secciones });
      expect(respuesta.status, destino).toBe(200);
    }

    for (const destino of ["contacto", "inicio", "https://otro.example"]) {
      const secciones = await conSecciones(sitio, [portada(foto, { enlaceSecundario: { texto: "Ver", destino } })]);
      const respuesta = await guardarBorrador(titular, sitio, { secciones });
      expect(respuesta.status, destino).toBe(400);
      expect(await erroresDe(respuesta), destino).toEqual([
        expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsPortada")}.enlaceSecundario.destino`, message: "Esa opción no está disponible." }),
      ]);
    }
  });
});

describe("lo que la portada pide para publicarse", () => {
  it.each([["imagenCelular"], ["leyenda"], ["leyendaCelular"], ["imagen"], ["textoDelBotonSinAlta"]])("la portada no se publica sin %s (D63)", async (campo) => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const completa = portada(foto);
    delete completa[campo];
    const secciones = await conSecciones(sitio, [completa]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect(await rutasDe(respuesta)).toEqual([`secciones.${lugarDe(secciones, "axsPortada")}.${campo}`]);
  });

  it("las fotos de la portada se piden siempre; las de las que nacen ocultas, solo si la sección se ve (D64)", () => {
    const campo = (tipo: string, nombre: string) => {
      const encontrado = bloqueDe(tipo).fields.find((candidato) => "name" in candidato && candidato.name === nombre);
      if (!encontrado || encontrado.type !== "upload") throw new Error(`${tipo}.${nombre} no es una foto ni un video`);
      return encontrado;
    };

    for (const nombre of ["imagen", "imagenCelular"]) {
      expect(campo("axsPortada", nombre).required, nombre).toBe(true);
      expect(campo("axsPortada", nombre).custom?.["soloSiLaSeccionSeVe"], nombre).toBeUndefined();
    }
    for (const [tipo, nombre] of [["axsAMedida", "imagen"], ["axsLujo", "poster"], ["axsLujo", "video"]] as const) {
      expect(campo(tipo, nombre).required, `${tipo}.${nombre}`).toBe(true);
      expect(campo(tipo, nombre).custom?.["soloSiLaSeccionSeVe"], `${tipo}.${nombre}`).toBe(true);
    }
  });
});

describe("las direcciones https:// (regla 8)", () => {
  it("un enlace de ejemplo sin https se rechaza, también en un borrador, y el de la demo del lujo también", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    for (const url of ["http://decants.example", "javascript:alert(1)", "decants.example"]) {
      const ejemplo = { nombre: "Decants", imagen: foto, inventado: false, enlace: { texto: "Ver el sitio", url } };
      const secciones = await conSecciones(sitio, [aMedida(foto, { ejemplos: [ejemplo] }), lujo(foto, video, { enlaceALaDemo: { texto: "Ver", url } })]);

      const respuesta = await guardarBorrador(titular, sitio, { secciones });

      expect(respuesta.status, url).toBe(400);
      expect(await erroresDe(respuesta), url).toEqual([
        expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsAMedida")}.ejemplos.0.enlace.url`, message: "El enlace tiene que empezar con https://" }),
        expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsLujo")}.enlaceALaDemo.url`, message: "El enlace tiene que empezar con https://" }),
      ]);
    }
  });

  it("con https se guarda, y un ejemplo sin enlace también", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const ejemplo = { nombre: "Decants", imagen: foto, inventado: false };
    const secciones = await conSecciones(sitio, [aMedida(foto, { ejemplos: [ejemplo] }), lujo(foto, video)]);

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("el video y las fotos son del cliente del sitio", () => {
  it("el video del lujo es de la biblioteca de videos del mismo cliente: el de otro no se guarda, tampoco en un borrador", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const propio = (await subirVideo(clienta)).id;
    const ajeno = (await subirVideo(await crearClienta())).id;

    const conElPropio = await conSecciones(sitio, [lujo(foto, propio)]);
    expect((await guardarBorrador(titular, sitio, { secciones: conElPropio })).status).toBe(200);

    const conElAjeno = await conSecciones(sitio, [lujo(foto, ajeno)]);
    const respuesta = await guardarBorrador(titular, sitio, { secciones: conElAjeno });
    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(conElAjeno, "axsLujo")}.video`, message: "Ese archivo no es del cliente de este sitio." }),
    ]);
  });

  it("la foto de otro cliente no se guarda en ninguna de las fotos nuevas", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const ajena = (await subirMedio(await crearClienta())).id;
    const casos: Array<[string, Seccion]> = [
      ["axsPortada", portada(foto, { imagenCelular: ajena })],
      ["axsPanel", panel(foto, { capturas: [{ imagen: ajena, titulo: "Una", texto: "Ajena." }, { imagen: foto, titulo: "Dos", texto: "Propia." }] })],
      ["axsAMedida", aMedida(foto, { seo: { titulo: "T", descripcion: "D", imagen: ajena } })],
      ["axsLujo", lujo(foto, video, { captura: { imagen: ajena, leyenda: "Ajena." } })],
      ["axsRubros (la captura de escritorio de una muestra)", conRubros(foto, (lista) => ((lista[0]!["muestras"] as Seccion[])[0]!["imagen"] = ajena))],
      ["axsRubros (la captura de celular de una muestra)", conRubros(foto, (lista) => ((lista[1]!["muestras"] as Seccion[])[1]!["imagenCelular"] = ajena))],
      ["axsRubros (la captura de un ejemplo)", conRubros(foto, (lista) => ((lista[0]!["ejemplos"] as Seccion[])[0]!["imagen"] = ajena))],
      ["axsRubros (la imagen para compartir de un rubro)", conRubros(foto, (lista) => (lista[0]!["seo"] = { titulo: "T", descripcion: "D", imagen: ajena }))],
      ["axsPlanes (la imagen para compartir)", planes({ seo: { titulo: "T", descripcion: "D", imagen: ajena } })],
    ];
    for (const [tipo, bloque] of casos) {
      const secciones = await conSecciones(sitio, [bloque]);
      const respuesta = await guardarBorrador(titular, sitio, { secciones });
      expect(respuesta.status, tipo).toBe(400);
      expect((await erroresDe(respuesta)).map((error) => error.message), tipo).toEqual(["Ese archivo no es del cliente de este sitio."]);
    }
  });
});

describe("las fotos y el video que se piden solo si la sección se ve (B5)", () => {
  /** Cada caso quita lo que la sección pide de su material y dice dónde lo reclama Payload. */
  const CASOS = [
    ["axsLujo sin video", (foto: number, video: number) => lujo(foto, video), "video", "axsLujo"],
    ["axsLujo sin póster", (foto: number, video: number) => lujo(foto, video), "poster", "axsLujo"],
    ["axsAMedida sin imagen", (foto: number) => aMedida(foto), "imagen", "axsAMedida"],
    ["axsPanel sin la imagen de una captura", (foto: number) => panel(foto), "capturas.0.imagen", "axsPanel"],
    ["axsAMedida sin la imagen de un ejemplo", (foto: number) => aMedida(foto), "ejemplos.0.imagen", "axsAMedida"],
  ] as const;

  it.each(CASOS)("%s: oculta se publica; visible, no", async (_nombre, armar, ruta, tipo) => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const completa = armar(foto, video);
    // Sin ese campo: se borra la clave, que es lo que deja un panel sin cargar.
    const partes = ruta.split(".");
    let fila: Record<string, unknown> = completa;
    for (const parte of partes.slice(0, -1)) fila = (fila[/^\d+$/.test(parte) ? Number(parte) : parte] ?? {}) as Record<string, unknown>;
    delete fila[partes.at(-1)!];

    // El lujo visible pide «A medida» visible, la página donde se dibuja (D122): va con ella, así solo falta el material.
    const conSuPagina = tipo === "axsLujo" ? [aMedida(foto)] : [];
    const oculta = await conSecciones(sitio, [...conSuPagina, { ...completa, visible: false }]);
    const alOcultar = await publicar(titular, sitio, { secciones: oculta });
    expect(alOcultar.status, await alOcultar.clone().text()).toBe(200);

    const visible = await conSecciones(sitio, [...conSuPagina, { ...completa, visible: true }]);
    const alMostrar = await publicar(titular, sitio, { secciones: visible });
    expect(alMostrar.status).toBe(400);
    expect(await rutasDe(alMostrar)).toEqual([`secciones.${lugarDe(visible, tipo)}.${ruta}`]);
  });

  it("un borrador con la sección visible y sin su material se guarda: lo que está a medias no frena el borrador", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const { video: _video, poster: _poster, ...sinMaterial } = lujo(foto, video);

    const respuesta = await guardarBorrador(titular, sitio, { secciones: await conSecciones(sitio, [sinMaterial])});

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("los rubros (sección 8.2, D63)", () => {
  it("rubros acepta solo claves de CLAVES_DE_MOLDE_GENERICO: una de un molde a medida se rechaza, también en un borrador", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    expect(Object.fromEntries(CLAVES_DE_MOLDE_GENERICO.map((clave) => [clave, true]))).toEqual({ marcaPersonal: true, perfumes: true, comercios: true });

    const opciones = (campoDe(bloqueDe("axsRubros"), "rubros") as { fields: Field[] }).fields.find((hijo) => "name" in hijo && hijo.name === "rubro");
    expect(opciones).toMatchObject({ type: "select", options: CLAVES_DE_MOLDE_GENERICO.map((clave) => expect.objectContaining({ value: clave })) });

    for (const rubro of ["decants", "axs", "sabrina", "Perfumerias"]) {
      const secciones = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[0]!["rubro"] = rubro))]);
      const respuesta = await guardarBorrador(titular, sitio, { secciones });
      expect(respuesta.status, rubro).toBe(400);
      expect(await erroresDe(respuesta), rubro).toEqual([
        expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsRubros")}.rubros.0.rubro`, message: "Esa opción no está disponible." }),
      ]);
    }
  });

  it("el contrato manda esUnCasoDe: el rubro que es un caso trae el de su rubro, y los demás, null", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const secciones = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[1]!["esUnCasoDe"] = "marcaPersonal"))]);

    const respuesta = await publicar(titular, sitio, { secciones });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);

    expect(seccion(await publicado(clienta), "axsRubros").rubros.map((rubro) => [rubro.rubro, rubro.esUnCasoDe])).toEqual([
      ["marcaPersonal", null],
      ["perfumes", "marcaPersonal"],
    ]);
  });

  it("un rubro guardado sin «Es un caso de» sale con el campo nulo, y se puede volver a dejar vacío", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    expect(seccion(await publicado(clienta), "axsRubros").rubros.map((rubro) => rubro.esUnCasoDe)).toEqual([null, null]);

    const conCaso = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[1]!["esUnCasoDe"] = "marcaPersonal"))]);
    expect((await publicar(titular, sitio, { secciones: conCaso })).status).toBe(200);
    const vacio = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[1]!["esUnCasoDe"] = null))]);
    expect((await publicar(titular, sitio, { secciones: vacio })).status).toBe(200);

    expect(seccion(await publicado(clienta), "axsRubros").rubros.map((rubro) => rubro.esUnCasoDe)).toEqual([null, null]);
  });

  it("«Es un caso de» se juzga en cada guardado, también en un borrador, con el mensaje del campo", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const ruta = (secciones: Seccion[], fila: number) => `secciones.${lugarDe(secciones, "axsRubros")}.rubros.${fila}.esUnCasoDe`;

    const deSiMismo = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[1]!["esUnCasoDe"] = "perfumes"))]);
    const respuesta = await guardarBorrador(titular, sitio, { secciones: deSiMismo });
    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: ruta(deSiMismo, 1), message: "Un rubro no puede ser un caso de sí mismo." })]);

    const deUnoAusente = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[1]!["esUnCasoDe"] = "comercios"))]);
    const ausente = await guardarBorrador(titular, sitio, { secciones: deUnoAusente });
    expect(ausente.status).toBe(400);
    expect(await erroresDe(ausente)).toEqual([expect.objectContaining({ path: ruta(deUnoAusente, 1), message: "Ese rubro no está en esta sección." })]);
  });

  it("una muestra con una paleta de otro molde se rechaza al publicar, con la lista de las de su rubro", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    // «Azahar» es de perfumerías: en un rubro de marca personal no vale.
    const secciones = await conSecciones(sitio, [conRubros(foto, (lista) => ((lista[0]!["muestras"] as Seccion[])[1]!["paleta"] = "azahar"))]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({
        path: `secciones.${lugarDe(secciones, "axsRubros")}.rubros.0.muestras`,
        message: "La paleta «Azahar» no es de este rubro. Las de este rubro son Lapacho, Bañado, Laguna y Noche.",
      }),
    ]);
  });

  it("la comprobación de la lista de muestras solo juzga paletas del catálogo: una que no existe la rechaza el select, no la lista", () => {
    const juzgar = (paletas: string[], rubro: string) =>
      validarLasMuestras(
        paletas.map((paleta) => ({ paleta })),
        { siblingData: { rubro } } as never,
      );

    // Una inventada, sola o repetida, no la nombra ni la cuenta como repetida: el mensaje diría «undefined».
    expect(juzgar(["inventada"], "marcaPersonal")).toBe(true);
    expect(juzgar(["inventada", "inventada"], "marcaPersonal")).toBe(true);
    expect(juzgar(["lapacho", "inventada"], "marcaPersonal")).toBe(true);
    // Las del catálogo se siguen juzgando, con el nombre de la paleta.
    expect(juzgar(["lapacho", "azahar"], "marcaPersonal")).toContain("La paleta «Azahar» no es de este rubro.");
    expect(juzgar(["lapacho", "lapacho"], "marcaPersonal")).toBe("Cada paleta va una sola vez en las muestras de un rubro.");
  });

  it("una muestra con una paleta repetida se rechaza al publicar", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const secciones = await conSecciones(sitio, [conRubros(foto, (lista) => ((lista[1]!["muestras"] as Seccion[])[1]!["paleta"] = "azahar"))]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsRubros")}.rubros.1.muestras`, message: "Cada paleta va una sola vez en las muestras de un rubro." }),
    ]);
  });

  it("una paleta que ningún rubro ofrece se rechaza ya en un borrador; cada rubro con las suyas se publica", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const conLaDeDecants = await conSecciones(sitio, [conRubros(foto, (lista) => ((lista[0]!["muestras"] as Seccion[])[0]!["paleta"] = "decantsNoche"))]);
    const alGuardar = await guardarBorrador(titular, sitio, { secciones: conLaDeDecants });
    expect(alGuardar.status).toBe(400);
    expect(await erroresDe(alGuardar)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(conLaDeDecants, "axsRubros")}.rubros.0.muestras.0.paleta`, message: "Esa opción no está disponible." }),
    ]);

    const todasLasDeCadaRubro = await conSecciones(sitio, [
      conRubros(foto, (lista) => {
        lista[0]!["muestras"] = ["lapacho", "banado", "laguna", "noche"].map((paleta) => ({ paleta, imagen: foto, imagenCelular: foto }));
        lista[1]!["muestras"] = ["azahar", "iris", "oud"].map((paleta) => ({ paleta, imagen: foto, imagenCelular: foto }));
      }),
    ]);
    const alPublicar = await publicar(titular, sitio, { secciones: todasLasDeCadaRubro });
    expect(alPublicar.status, await alPublicar.clone().text()).toBe(200);
  });

  it("un rubro sin muestras o con más de cuatro se rechaza al publicar", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const muestra = { paleta: "lapacho", imagen: foto, imagenCelular: foto };
    for (const [cuantas, paletas] of [[0, []], [5, ["lapacho", "banado", "laguna", "noche", "lapacho"]]] as const) {
      const secciones = await conSecciones(sitio, [conRubros(foto, (lista) => (lista[0]!["muestras"] = paletas.map((paleta) => ({ ...muestra, paleta }))))]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, `${cuantas} muestras`).toBe(400);
      expect(await rutasDe(respuesta), `${cuantas} muestras`).toContain(`secciones.${lugarDe(secciones, "axsRubros")}.rubros.0.muestras`);
    }
  });

  it("cada muestra pide sus dos capturas, lo que trae pide de tres a ocho y los rubros, al menos uno", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const casos: Array<[string, (lista: Seccion[]) => void, string]> = [
      ["la captura de escritorio de una muestra", (lista) => delete (lista[0]!["muestras"] as Seccion[])[0]!["imagen"], "rubros.0.muestras.0.imagen"],
      ["la captura de celular de una muestra", (lista) => delete (lista[0]!["muestras"] as Seccion[])[1]!["imagenCelular"], "rubros.0.muestras.1.imagenCelular"],
      ["dos cosas que trae", (lista) => ((lista[0]!["loQueTrae"] as Seccion[]).length = 2), "rubros.0.loQueTrae"],
      ["nueve cosas que trae", (lista) => (lista[0]!["loQueTrae"] = Array.from({ length: 9 }, () => ({ texto: "Algo" }))), "rubros.0.loQueTrae"],
      ["ningún ejemplo", (lista) => (lista[0]!["ejemplos"] = []), "rubros.0.ejemplos"],
      ["cuatro ejemplos", (lista) => (lista[0]!["ejemplos"] = Array.from({ length: 4 }, (_, i) => ({ nombre: `Sitio ${i}`, imagen: foto, inventado: true, aclaracion: "Sitio de muestra." }))), "rubros.0.ejemplos"],
    ];
    for (const [nombre, cambiar, ruta] of casos) {
      const secciones = await conSecciones(sitio, [conRubros(foto, cambiar)]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, nombre).toBe(400);
      expect(await rutasDe(respuesta), nombre).toEqual([`secciones.${lugarDe(secciones, "axsRubros")}.${ruta}`]);
    }
    const sinRubros = await conSecciones(sitio, [rubros(foto, { rubros: [] })]);
    const alPublicar = await publicar(titular, sitio, { secciones: sinRubros });
    expect(alPublicar.status).toBe(400);
    expect(await rutasDe(alPublicar)).toContain(`secciones.${lugarDe(sinRubros, "axsRubros")}.rubros`);
  });

  it("un enlace de ejemplo de un rubro sin https se rechaza, también en un borrador", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const secciones = await conSecciones(sitio, [
      conRubros(foto, (lista) => ((lista[0]!["ejemplos"] as Seccion[])[0]!["enlace"] = { texto: "Verlo", url: "http://rocio.example" })),
    ]);

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsRubros")}.rubros.0.ejemplos.0.enlace.url`, message: "El enlace tiene que empezar con https://" }),
    ]);
  });
});

describe("el panel (sección 8.3)", () => {
  it("deja de 2 a 3 capturas, una grande y dos chicas: el bloque lo dice en su ayuda y una cuarta no se publica, con el mensaje de Payload en castellano (D116)", async () => {
    const lista = campoDe(bloqueDe("axsPanel"), "capturas") as { minRows?: number; maxRows?: number; admin?: { description?: string } };
    expect([lista.minRows, lista.maxRows]).toEqual([2, 3]);
    expect(lista.admin?.description).toMatch(/^De 2 a 3\./);

    const { sitio, titular, foto } = await sitioDeAxs();
    const completa = panel(foto);
    const fila = (completa["capturas"] as unknown[])[0];
    completa["capturas"] = Array.from({ length: 4 }, () => structuredClone(fila));
    const secciones = await conSecciones(sitio, [completa]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    const errores = (await erroresDe(respuesta)).filter((error) => error.path === `secciones.${lugarDe(secciones, "axsPanel")}.capturas`);
    expect(errores.map((error) => error.message)).toEqual([expect.stringMatching(/^Este campo .*3/)]);
  });
});

describe("los planes (sección 8.4)", () => {
  it("planes tiene exactamente dos, uno por clave de CLAVES_DE_PLAN", async () => {
    const lista = campoDe(bloqueDe("axsPlanes"), "planes") as { minRows?: number; maxRows?: number; fields: Field[] };
    const plan = lista.fields.find((hijo) => "name" in hijo && hijo.name === "plan");
    expect([lista.minRows, lista.maxRows]).toEqual([2, 2]);
    expect(plan).toMatchObject({ type: "select", options: CLAVES_DE_PLAN.map((clave) => expect.objectContaining({ value: clave })) });

    const { sitio, titular } = await sitioDeAxs();
    const delGenerico = (planes()["planes"] as Seccion[])[0]!;
    for (const [cuantos, filas] of [[1, [delGenerico]], [3, [delGenerico, delGenerico, delGenerico]]] as const) {
      const secciones = await conSecciones(sitio, [planes({ planes: filas })]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, `${cuantos} planes`).toBe(400);
      // Con uno solo faltan planes; con tres iguales, las filas repetidas se rechazan (D79: lo dice la regla de cada guardado, antes del tope de Payload).
      const lugar = lugarDe(secciones, "axsPlanes");
      expect(await rutasDe(respuesta), `${cuantos} planes`).toEqual(cuantos === 1 ? [`secciones.${lugar}.planes`] : [`secciones.${lugar}.planes.1.plan`, `secciones.${lugar}.planes.2.plan`]);
    }
  });

  it("el plan es uno de los dos y cada uno incluye de tres a seis cosas", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const conPlan = (cambiar: (filas: Seccion[]) => void) => {
      const seccion = planes();
      cambiar(seccion["planes"] as Seccion[]);
      return seccion;
    };

    const inventado = await conSecciones(sitio, [conPlan((filas) => (filas[0]!["plan"] = "gratis"))]);
    const alGuardar = await guardarBorrador(titular, sitio, { secciones: inventado });
    expect(alGuardar.status).toBe(400);
    expect(await erroresDe(alGuardar)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(inventado, "axsPlanes")}.planes.0.plan`, message: "Esa opción no está disponible." }),
    ]);

    for (const [cuantas, ruta] of [[2, "planes.1.incluye"], [7, "planes.1.incluye"]] as const) {
      const secciones = await conSecciones(sitio, [conPlan((filas) => (filas[1]!["incluye"] = Array.from({ length: cuantas }, () => ({ texto: "Algo" }))))]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, `${cuantas} cosas`).toBe(400);
      expect(await rutasDe(respuesta), `${cuantas} cosas`).toEqual([`secciones.${lugarDe(secciones, "axsPlanes")}.${ruta}`]);
    }
  });

  it("cada uno de los nueve textos de precio es obligatorio al publicar", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const obligatorios = Object.keys(planes()["textos"] as Seccion).filter((texto) => !OPCIONALES_DE_LOS_TEXTOS.includes(texto));
    expect(obligatorios).toHaveLength(9);
    for (const texto of obligatorios) {
      const { [texto]: _quitado, ...sin } = planes()["textos"] as Seccion;
      const secciones = await conSecciones(sitio, [planes({ textos: sin })]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, texto).toBe(400);
      expect(await rutasDe(respuesta), texto).toEqual([`secciones.${lugarDe(secciones, "axsPlanes")}.textos.${texto}`]);
    }
  });
});

describe("los textos de la maqueta que no tenían campo (D3 del cierre)", () => {
  it("la garantía, su enlace, la nota de los extras y los dos cierres son opcionales: sin ellos se publica, y se leen nulos", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const textos = Object.fromEntries(Object.entries(planes()["textos"] as Seccion).filter(([texto]) => !OPCIONALES_DE_LOS_TEXTOS.includes(texto)));
    const vacio = { titulo: "", texto: "", textoDelBoton: "", textoDelSecundario: "" };
    const secciones = await conSecciones(sitio, [planes({ textos, cierre: vacio }), aMedida(foto, { cierre: undefined })]);

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const contenido = await publicado(clienta);
    expect(seccion(contenido, "axsPlanes")).toMatchObject({ textos: { garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null }, cierre: null });
    expect(seccion(contenido, "axsAMedida").cierre).toBeNull();
  });

  it("con ellos, llegan al contrato tal cual se escribieron", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const secciones = await conSecciones(sitio, [planes(), aMedida(foto)]);

    expect((await publicar(titular, sitio, { secciones })).status).toBe(200);

    const contenido = await publicado(clienta);
    expect(seccion(contenido, "axsPlanes")).toMatchObject({
      textos: { garantia: "Tenés {plazo} para arrepentirte.", textoDelEnlaceDeLaGarantia: "Cómo arrepentirte", notaDeLosExtras: "una sola vez" },
      cierre: planes()["cierre"],
    });
    expect(seccion(contenido, "axsAMedida").cierre).toEqual(aMedida(foto)["cierre"]);
  });
});

describe("los legales (sección 8.8)", () => {
  it("legales tiene los dos documentos: uno solo o tres se rechazan al publicar (topes de Payload)", async () => {
    const lista = campoDe(bloqueDe("axsLegales"), "documentos") as { minRows?: number; maxRows?: number; fields: Field[] };
    const documento = lista.fields.find((hijo) => "name" in hijo && hijo.name === "documento");
    expect([lista.minRows, lista.maxRows]).toEqual([2, 2]);
    expect(documento).toMatchObject({ type: "select", options: CLAVES_DE_DOCUMENTO_LEGAL.map((clave) => expect.objectContaining({ value: clave })) });

    const { sitio, titular } = await sitioDeAxs();
    const delTexto = (legales()["documentos"] as Seccion[])[0]!;
    for (const [cuantos, filas] of [[1, [delTexto]], [3, [delTexto, delTexto, delTexto]]] as const) {
      const secciones = await conSecciones(sitio, [legales({ documentos: filas })]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, `${cuantos} documentos`).toBe(400);
      // Con uno solo faltan documentos; con tres iguales, las filas repetidas se rechazan (D79: lo dice la regla de cada guardado, antes del tope de Payload).
      const lugar = lugarDe(secciones, "axsLegales");
      expect(await rutasDe(respuesta), `${cuantos} documentos`).toEqual(cuantos === 1 ? [`secciones.${lugar}.documentos`] : [`secciones.${lugar}.documentos.1.documento`, `secciones.${lugar}.documentos.2.documento`]);
    }
  });

  it("un apartado legal pasa de 3000 y se rechaza, también en un borrador; con 3000 se guarda", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const conTexto = (texto: string) => {
      const seccion = legales();
      ((seccion["documentos"] as Seccion[])[0]!["apartados"] as Seccion[])[0]!["texto"] = texto;
      return seccion;
    };

    expect((await guardarBorrador(titular, sitio, { secciones: await conSecciones(sitio, [conTexto(largo(3000))]) })).status).toBe(200);

    const secciones = await conSecciones(sitio, [conTexto(largo(3001))]);
    const respuesta = await guardarBorrador(titular, sitio, { secciones });
    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(secciones, "axsLegales")}.documentos.0.apartados.0.texto`, message: "Este texto admite hasta 3000 caracteres." }),
    ]);
  });

  it("el documento es uno de los dos, lleva su fecha y de uno a treinta apartados; el título de un apartado es opcional", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const conDocumento = (cambiar: (documento: Seccion) => void) => {
      const seccion = legales();
      cambiar((seccion["documentos"] as Seccion[])[1]!);
      return seccion;
    };

    const condiciones = await conSecciones(sitio, [conDocumento((documento) => (documento["documento"] = "condiciones"))]);
    const alGuardar = await guardarBorrador(titular, sitio, { secciones: condiciones });
    expect(alGuardar.status).toBe(400);
    expect(await erroresDe(alGuardar)).toEqual([
      expect.objectContaining({ path: `secciones.${lugarDe(condiciones, "axsLegales")}.documentos.1.documento`, message: "Esa opción no está disponible." }),
    ]);

    const casos: Array<[string, (documento: Seccion) => void, string]> = [
      ["sin fecha", (documento) => delete documento["actualizadoEl"], "documentos.1.actualizadoEl"],
      ["sin apartados", (documento) => (documento["apartados"] = []), "documentos.1.apartados"],
      ["con 31 apartados", (documento) => (documento["apartados"] = Array.from({ length: 31 }, () => ({ texto: "Un párrafo." }))), "documentos.1.apartados"],
    ];
    for (const [nombre, cambiar, ruta] of casos) {
      const secciones = await conSecciones(sitio, [conDocumento(cambiar)]);

      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status, nombre).toBe(400);
      expect(await rutasDe(respuesta), nombre).toEqual([`secciones.${lugarDe(secciones, "axsLegales")}.${ruta}`]);
    }

    const treinta = await conSecciones(sitio, [conDocumento((documento) => (documento["apartados"] = Array.from({ length: 30 }, () => ({ texto: "Un párrafo." }))))]);
    expect((await publicar(titular, sitio, { secciones: treinta })).status).toBe(200);
  });
});

describe("el ejemplo", () => {
  it("nace como inventado: la aclaración es lo que lo distingue de uno real", async () => {
    const campo = bloqueDe("axsAMedida").fields.find((candidato) => "name" in candidato && candidato.name === "ejemplos");
    const inventado = campo && "fields" in campo ? campo.fields.find((hijo) => "name" in hijo && hijo.name === "inventado") : undefined;
    expect(inventado).toMatchObject({ type: "checkbox", defaultValue: true });
  });
});

describe("las marcas de DP5", () => {
  it("cada camino de MARCAS_DE_AXS es un texto de su bloque: la ruta del campo, sin el número de fila de las listas, está en la tabla de topes", () => {
    const caminos = Object.keys(MARCAS_DE_AXS);
    expect(caminos).toHaveLength(7);
    for (const camino of caminos) {
      const [tipo, ...campo] = camino.split(".") as [string, ...string[]];
      expect(Object.keys(TOPES), camino).toContain(tipo);
      const delBloque = Object.keys(TOPES[tipo as (typeof DE_AXS)[number]]).map((ruta) => ruta.replace(/\.\d+(?=\.|$)/g, ""));
      expect(delBloque, camino).toContain(campo.join("."));
    }
  });
});

/** Un archivo del cliente, poblado como lo deja Payload con `depth: 1`. */
const CLIENTA = 987654;
const OTRA_CLIENTA = 123456;
const archivo = (id: number, clienta = CLIENTA) => ({ id, url: `/api/medios/file/${id}.png`, textoAlternativo: `Foto ${id}`, width: 1440, height: 900, clienta });
const videoPoblado = (id: number, clienta = CLIENTA) => ({ id, url: `/api/videos/file/${id}.mp4`, clienta });

const PUBLICADO = { ahora: new Date("2027-01-10T12:00:00Z"), vistaPrevia: false, clientaId: CLIENTA, lugaresPorMolde: LUGARES_DE_PRUEBA };
const EN_LA_VISTA_PREVIA = { ...PUBLICADO, vistaPrevia: true };

/** El medio del contrato de un archivo de prueba. */
const medio = (id: number) => ({ url: `/api/medios/file/${id}.png`, textoAlternativo: `Foto ${id}`, ancho: 1440, alto: 900 });
const AUSENTE = { url: "", textoAlternativo: "" };

/** Un bloque guardado, con los archivos poblados que le correspondan. */
function bloqueGuardado(tipo: (typeof DE_AXS)[number], clienta = CLIENTA): unknown {
  const f = (id: number) => archivo(id, clienta);
  switch (tipo) {
    case "axsPortada":
      return { id: "b1", blockType: tipo, variante: "muestrario", visible: true, titulo: "T", texto: "X", imagen: f(1), imagenCelular: f(2), leyenda: "L", leyendaCelular: "LC", textoDelBoton: "B", textoDelBotonSinAlta: "BS", enlaceSecundario: { texto: "S", destino: "aMedida" } };
    case "axsPanel":
      return { id: "b2", blockType: tipo, variante: "celulares", visible: true, titulo: "T", texto: "X", capturas: [{ id: "c1", imagen: f(3), titulo: "Uno", texto: "u" }, { id: "c2", imagen: f(4), titulo: "Dos", texto: "d" }] };
    case "axsAMedida":
      return {
        id: "b3",
        blockType: tipo,
        variante: "encargo",
        visible: true,
        titulo: "T",
        texto: "X",
        etiquetaDelMenu: "A medida",
        seo: { titulo: "ST", descripcion: "SD", imagen: f(5) },
        imagen: f(6),
        puntos: [{ id: "p1", titulo: "P", texto: "p" }],
        ejemplos: [
          { id: "e1", nombre: "Decants", imagen: f(7), inventado: true, aclaracion: "Sitio de prueba.", enlace: { texto: "Verlo", url: "https://decants.example" } },
          { id: "e2", nombre: "Sabrina", imagen: f(8), inventado: false, aclaracion: "", enlace: { texto: "", url: "" } },
        ],
        plazo: "15 días",
        textoDelBoton: "B",
        textoDelEnlace: "E",
      };
    case "axsLujo":
      return {
        id: "b4",
        blockType: tipo,
        variante: "grabacion",
        visible: true,
        titulo: "T",
        texto: "X",
        video: videoPoblado(9, clienta),
        poster: f(10),
        textoDelPrecio: "Por {monto}",
        enlaceALaDemo: { texto: "Demo", url: "https://decants.example" },
        nota: "N",
        textoDelBoton: "Ver",
        detalleDelVideo: "10 s",
        captura: { imagen: f(11), leyenda: "Quieta" },
      };
    case "axsCierre":
      return { id: "b5", blockType: tipo, variante: "llamado", visible: true, titulo: "T", texto: "X", textoDelBoton: "B", textoDelSecundario: "S" };
    case "axsRubros":
      return {
        id: "b6",
        blockType: tipo,
        variante: "filas",
        visible: true,
        titulo: "T",
        texto: "X",
        etiquetaDelMenu: "Rubros",
        textoDeLasPaletas: "Paletas",
        rubros: [
          {
            id: "r1",
            rubro: "marcaPersonal",
            nombre: "Marca personal",
            frase: "F",
            muestras: [
              { id: "m1", paleta: "lapacho", imagen: f(12), imagenCelular: f(13) },
              { id: "m2", paleta: "laguna", imagen: f(14), imagenCelular: f(15) },
            ],
            textoDeLugares: "Hasta {lugares} secciones",
            loQueTrae: [{ id: "l1", texto: "Uno" }, { id: "l2", texto: "Dos" }, { id: "l3", texto: "Tres" }],
            ejemplos: [{ id: "e1", nombre: "Rocío Villalba", imagen: f(16), inventado: true, aclaracion: "Sitio de prueba.", enlace: { texto: "", url: "" } }],
            textoDelBoton: "Armá el tuyo",
            textoDelBotonAMedida: "A medida",
            textoDelEnlace: "Ver",
            seo: { titulo: "ST", descripcion: "SD", imagen: f(17) },
          },
          {
            id: "r2",
            rubro: "perfumes",
            nombre: "Perfumería",
            frase: "G",
            muestras: [{ id: "m3", paleta: "azahar", imagen: f(18), imagenCelular: f(19) }],
            textoDeLugares: "Hasta {lugares}",
            loQueTrae: [{ id: "l4", texto: "Uno" }, { id: "l5", texto: "Dos" }, { id: "l6", texto: "Tres" }],
            ejemplos: [{ id: "e2", nombre: "Perfumería Acosta", imagen: f(20), inventado: true, aclaracion: "Sitio de prueba.", enlace: null }],
            textoDelBoton: "Armá el tuyo",
            textoDelBotonAMedida: "A medida",
            textoDelEnlace: "Ver",
            seo: { titulo: "ST2", descripcion: "SD2", imagen: null },
          },
        ],
      };
    case "axsPlanes":
      return {
        id: "b7",
        blockType: tipo,
        variante: "dosPlanes",
        visible: true,
        titulo: "T",
        texto: "X",
        etiquetaDelMenu: "Planes",
        seo: { titulo: "ST", descripcion: "SD", imagen: f(21) },
        planes: [
          { id: "p1", plan: "generico", incluye: [{ id: "i1", texto: "Uno" }, { id: "i2", texto: "Dos" }, { id: "i3", texto: "Tres" }], textoDelBoton: "Armá" },
          { id: "p2", plan: "aMedida", incluye: [{ id: "i4", texto: "Cuatro" }], textoDelBoton: "Quiero" },
        ],
        extras: { titulo: "Extras", texto: "Se suman." },
        textos: {
          porMes: "por mes",
          porAno: "por año",
          desde: "Desde",
          ahorroAnual: "Ahorrás {porcentaje} %",
          conPagoInicial: "{monto} en {cuotas}",
          pagoInicialDeContado: "{monto} de contado",
          sinPagoInicial: "Sin pago inicial",
          cambioDePrecios: "Desde el {fecha}",
          sinPrecios: "Escribinos",
        },
        textoDelEnlace: "Ver planes",
      };
    case "axsLegales":
      return {
        id: "b8",
        blockType: tipo,
        variante: "documento",
        visible: true,
        documentos: [
          {
            id: "d1",
            documento: "privacidad",
            titulo: "Privacidad",
            actualizadoEl: "2027-01-10T12:00:00.000Z",
            apartados: [{ id: "a1", titulo: "Datos", texto: "Uno.\n\nDos." }, { id: "a2", titulo: "", texto: "Sin título." }],
          },
          { id: "d2", documento: "arrepentimiento", titulo: "Arrepentimiento", actualizadoEl: "2027-01-09T00:00:00.000Z", apartados: [{ id: "a3", titulo: null, texto: "Diez días." }] },
        ],
      };
  }
}

function armada(tipo: (typeof DE_AXS)[number], clienta = CLIENTA, contexto: typeof PUBLICADO = PUBLICADO) {
  return MAPEADORES[tipo](bloqueGuardado(tipo, clienta), contexto);
}

describe("los mapeadores de Axs", () => {
  it.each(DE_AXS)("el mapeador arma %s como su esquema", (tipo) => {
    const seccionArmada = armada(tipo);

    expect(SeccionSchema.safeParse(seccionArmada).success, tipo).toBe(true);
    expect(seccionArmada).toMatchObject({ tipo, variante: bloqueGuardado(tipo) && (bloqueGuardado(tipo) as { variante: string }).variante });
  });

  it("la portada, el panel y a medida llevan sus fotos y sus textos; un ejemplo sin aclaración ni enlace llega con ambos nulos", () => {
    expect(armada("axsPortada")).toEqual({
      id: "b1",
      tipo: "axsPortada",
      variante: "muestrario",
      titulo: "T",
      texto: "X",
      imagen: medio(1),
      imagenCelular: medio(2),
      leyenda: "L",
      leyendaCelular: "LC",
      textoDelBoton: "B",
      textoDelBotonSinAlta: "BS",
      enlaceSecundario: { texto: "S", destino: "aMedida" },
    });
    expect(armada("axsPanel")).toMatchObject({ capturas: [{ imagen: medio(3), titulo: "Uno", texto: "u" }, { imagen: medio(4), titulo: "Dos", texto: "d" }] });
    expect(armada("axsAMedida")).toMatchObject({
      etiquetaDelMenu: "A medida",
      seo: { titulo: "ST", descripcion: "SD", imagen: medio(5) },
      imagen: medio(6),
      puntos: [{ titulo: "P", texto: "p" }],
      ejemplos: [
        { nombre: "Decants", imagen: medio(7), inventado: true, aclaracion: "Sitio de prueba.", enlace: { texto: "Verlo", url: "https://decants.example" } },
        { nombre: "Sabrina", imagen: medio(8), inventado: false, aclaracion: null, enlace: null },
      ],
      plazo: "15 días",
    });
  });

  it("el lujo lleva el video, el póster, la demo y la captura; sin demo ni captura llegan nulos", () => {
    expect(armada("axsLujo")).toMatchObject({
      video: { url: "/api/videos/file/9.mp4" },
      poster: medio(10),
      enlaceALaDemo: { texto: "Demo", url: "https://decants.example" },
      captura: { imagen: medio(11), leyenda: "Quieta" },
    });
    const sinNada = { ...(bloqueGuardado("axsLujo") as object), enlaceALaDemo: { texto: "", url: "" }, captura: { imagen: null, leyenda: "" } };
    expect(MAPEADORES.axsLujo(sinNada, PUBLICADO)).toMatchObject({ enlaceALaDemo: null, captura: null });
  });

  it("una foto de otro cliente sale ausente, también en la captura del lujo y en la imagen de compartir", () => {
    const portadaAjena = armada("axsPortada", OTRA_CLIENTA) as SeccionDe<"axsPortada">;
    expect(portadaAjena.imagen).toEqual(AUSENTE);
    expect(portadaAjena.imagenCelular).toEqual(AUSENTE);
    expect((armada("axsPanel", OTRA_CLIENTA) as SeccionDe<"axsPanel">).capturas.map((captura) => captura.imagen)).toEqual([AUSENTE, AUSENTE]);

    const aMedidaAjena = armada("axsAMedida", OTRA_CLIENTA) as SeccionDe<"axsAMedida">;
    expect(aMedidaAjena.imagen).toEqual(AUSENTE);
    expect(aMedidaAjena.ejemplos.map((ejemplo) => ejemplo.imagen)).toEqual([AUSENTE, AUSENTE]);
    expect(aMedidaAjena.seo.imagen).toBeNull();

    const lujoAjeno = armada("axsLujo", OTRA_CLIENTA) as SeccionDe<"axsLujo">;
    expect(lujoAjeno.poster).toEqual(AUSENTE);
    expect(lujoAjeno.video).toEqual({ url: "" });
    // La captura es opcional: con su foto de otro cliente, la sección no la lleva.
    expect(lujoAjeno.captura).toBeNull();
  });

  it("una foto de otro cliente solo en la captura del lujo: lo demás sigue y la captura sale ausente", () => {
    const bloque = { ...(bloqueGuardado("axsLujo") as object), captura: { imagen: archivo(11, OTRA_CLIENTA), leyenda: "Quieta" } };

    const lujoArmado = MAPEADORES.axsLujo(bloque, PUBLICADO);

    expect(lujoArmado.captura).toBeNull();
    expect(lujoArmado.poster).toEqual(medio(10));
    expect(lujoArmado.video.url).toBe("/api/videos/file/9.mp4");
  });

  it("los rubros llevan sus muestras, lo que trae, sus ejemplos y su seo, y los lugares del parámetro de su molde, sin pedirlos al bloque", () => {
    const armados = armada("axsRubros") as SeccionDe<"axsRubros">;

    expect(armados).toMatchObject({ etiquetaDelMenu: "Rubros", textoDeLasPaletas: "Paletas" });
    expect(armados.rubros.map((rubro) => [rubro.rubro, rubro.lugares])).toEqual([["marcaPersonal", 5], ["perfumes", 6]]);
    expect(armados.rubros[0]).toMatchObject({
      muestras: [
        { paleta: "lapacho", imagen: medio(12), imagenCelular: medio(13) },
        { paleta: "laguna", imagen: medio(14), imagenCelular: medio(15) },
      ],
      textoDeLugares: "Hasta {lugares} secciones",
      loQueTrae: ["Uno", "Dos", "Tres"],
      ejemplos: [{ nombre: "Rocío Villalba", imagen: medio(16), inventado: true, aclaracion: "Sitio de prueba.", enlace: null }],
      seo: { titulo: "ST", descripcion: "SD", imagen: medio(17) },
    });
    expect(armados.rubros[1]!.seo.imagen).toBeNull();
    expect(Object.keys(armados.rubros[0]!)).not.toContain("ruta");
    // Los lugares son los del contexto, no un número del mapeador: con otros, salen otros.
    const conOtros = MAPEADORES.axsRubros(bloqueGuardado("axsRubros"), { ...PUBLICADO, lugaresPorMolde: { marcaPersonal: 7, perfumes: 9, comercios: 8 } });
    expect(conOtros.rubros.map((rubro) => rubro.lugares)).toEqual([7, 9]);
  });

  it("el mapeador de rubros sin lugares lanza: es un error de quien arma, no del contenido", () => {
    const { lugaresPorMolde: _lugares, ...sinLugares } = PUBLICADO;

    expect(() => MAPEADORES.axsRubros(bloqueGuardado("axsRubros"), sinLugares)).toThrow(
      "Falta el parámetro de lugares por molde para armar la sección «axsRubros»: quien arma el contenido tiene que traerlo.",
    );
  });

  it("los planes llevan lo que incluye cada uno, los extras, los textos de precio y su seo", () => {
    const armados = armada("axsPlanes") as SeccionDe<"axsPlanes">;

    expect(armados).toMatchObject({
      etiquetaDelMenu: "Planes",
      seo: { titulo: "ST", descripcion: "SD", imagen: medio(21) },
      planes: [
        { plan: "generico", incluye: ["Uno", "Dos", "Tres"], textoDelBoton: "Armá" },
        { plan: "aMedida", incluye: ["Cuatro"], textoDelBoton: "Quiero" },
      ],
      extras: { titulo: "Extras", texto: "Se suman." },
      textoDelEnlace: "Ver planes",
    });
    expect(Object.keys(armados.textos)).toHaveLength(12);
    expect(armados.textos.conPagoInicial).toBe("{monto} en {cuotas}");
    // Un bloque guardado antes de los textos de D3 los trae ausentes: salen nulos, y el cierre también.
    expect(armados.textos).toMatchObject({ garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null });
    expect(armados.cierre).toBeNull();
  });

  it("los planes llevan la garantía, su enlace, la nota de los extras y el cierre; vacíos o con el título del cierre vacío, nulos (D3)", () => {
    const guardado = bloqueGuardado("axsPlanes") as Record<string, unknown>;
    const cierre = { titulo: "Miralo", texto: "Antes de pagar.", textoDelBoton: "Armá", textoDelSecundario: "Hablemos" };
    const conTodo = {
      ...guardado,
      textos: { ...(guardado["textos"] as object), garantia: "Tenés {plazo}.", textoDelEnlaceDeLaGarantia: "Cómo", notaDeLosExtras: "una vez" },
      cierre,
    };
    expect(MAPEADORES.axsPlanes(conTodo as never, PUBLICADO)).toMatchObject({
      textos: { garantia: "Tenés {plazo}.", textoDelEnlaceDeLaGarantia: "Cómo", notaDeLosExtras: "una vez" },
      cierre,
    });

    const vacios = {
      ...guardado,
      textos: { ...(guardado["textos"] as object), garantia: "", textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: "" },
      cierre: { ...cierre, titulo: "" },
    };
    expect(MAPEADORES.axsPlanes(vacios as never, PUBLICADO)).toMatchObject({
      textos: { garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null },
      cierre: null,
    });
    // Con el título, lo que falta del cierre sale vacío: el sitio no dibuja un botón sin su texto.
    expect(MAPEADORES.axsPlanes({ ...guardado, cierre: { titulo: "Miralo", texto: null } } as never, PUBLICADO)).toMatchObject({
      cierre: { titulo: "Miralo", texto: "", textoDelBoton: "", textoDelSecundario: "" },
    });
  });

  it("un texto de solo espacios cuenta como vacío: la garantía, su enlace, la nota y el título del cierre salen nulos, y lo demás del cierre, vacío (D3)", () => {
    const guardado = bloqueGuardado("axsPlanes") as Record<string, unknown>;
    const soloEspacios = {
      ...guardado,
      textos: { ...(guardado["textos"] as object), garantia: "   ", textoDelEnlaceDeLaGarantia: " \n ", notaDeLosExtras: "\t" },
      cierre: { titulo: "  ", texto: "Antes de pagar.", textoDelBoton: "Armá", textoDelSecundario: "Hablemos" },
    };
    expect(MAPEADORES.axsPlanes(soloEspacios as never, PUBLICADO)).toMatchObject({
      textos: { garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null },
      cierre: null,
    });

    // Con el título, el botón de solo espacios sale vacío (el sitio no dibuja un botón sin su texto) y lo que tiene texto sale recortado.
    const conTitulo = { ...guardado, cierre: { titulo: " Miralo ", texto: "  ", textoDelBoton: "   ", textoDelSecundario: " Hablemos " } };
    expect(MAPEADORES.axsPlanes(conTitulo as never, PUBLICADO)).toMatchObject({
      cierre: { titulo: "Miralo", texto: "", textoDelBoton: "", textoDelSecundario: "Hablemos" },
    });
    const aMedidaGuardada = bloqueGuardado("axsAMedida") as Record<string, unknown>;
    expect(MAPEADORES.axsAMedida({ ...aMedidaGuardada, cierre: { titulo: "Contanos", textoDelBoton: "  " } } as never, PUBLICADO)).toMatchObject({
      cierre: { titulo: "Contanos", texto: "", textoDelBoton: "", textoDelSecundario: "" },
    });
    expect(MAPEADORES.axsAMedida({ ...aMedidaGuardada, cierre: { titulo: "   ", textoDelBoton: "Pedí" } } as never, PUBLICADO)).toMatchObject({ cierre: null });
  });

  it("a medida lleva su cierre; sin él, o con el título vacío, nulo (D3)", () => {
    const guardado = bloqueGuardado("axsAMedida") as Record<string, unknown>;
    const cierre = { titulo: "Contanos", texto: "Te respondemos.", textoDelBoton: "Pedí", textoDelSecundario: "Escribinos" };

    expect(armada("axsAMedida")).toMatchObject({ cierre: null });
    expect(MAPEADORES.axsAMedida({ ...guardado, cierre } as never, PUBLICADO)).toMatchObject({ cierre });
    expect(MAPEADORES.axsAMedida({ ...guardado, cierre: { ...cierre, titulo: null } } as never, PUBLICADO)).toMatchObject({ cierre: null });
  });

  it("los legales llevan el día de cada documento como AAAA-MM-DD y un apartado sin título, con el título nulo", () => {
    const armados = armada("axsLegales") as SeccionDe<"axsLegales">;

    expect(armados.documentos.map((documento) => [documento.documento, documento.actualizadoEl])).toEqual([
      ["privacidad", "2027-01-10"],
      ["arrepentimiento", "2027-01-09"],
    ]);
    expect(armados.documentos[0]!.apartados).toEqual([{ titulo: "Datos", texto: "Uno.\n\nDos." }, { titulo: null, texto: "Sin título." }]);
    expect(armados.documentos[1]!.apartados).toEqual([{ titulo: null, texto: "Diez días." }]);
    // Sin día, la sección no cumple el contrato: en lo publicado es un contenido inválido y en la vista previa, una sección incompleta.
    const sinDia = { ...(bloqueGuardado("axsLegales") as { documentos: Array<Record<string, unknown>> }) };
    sinDia.documentos = sinDia.documentos.map((documento) => ({ ...documento, actualizadoEl: null }));
    expect(SeccionSchema.safeParse(MAPEADORES.axsLegales(sinDia, PUBLICADO)).success).toBe(false);
  });

  it("una foto de otro cliente sale ausente en rubros.muestras.imagen y en rubros.muestras.imagenCelular (D64), y en los ejemplos y el seo de cada rubro", () => {
    const ajenos = armada("axsRubros", OTRA_CLIENTA) as SeccionDe<"axsRubros">;

    for (const rubro of ajenos.rubros) {
      for (const muestra of rubro.muestras) {
        expect(muestra.imagen).toEqual(AUSENTE);
        expect(muestra.imagenCelular).toEqual(AUSENTE);
      }
      for (const ejemplo of rubro.ejemplos) expect(ejemplo.imagen).toEqual(AUSENTE);
      expect(rubro.seo.imagen).toBeNull();
    }
    // En la vista previa, la misma foto ajena es nula y la sección se dibuja con su silueta.
    const enLaVistaPrevia = armada("axsRubros", OTRA_CLIENTA, EN_LA_VISTA_PREVIA) as SeccionDe<"axsRubros">;
    expect(enLaVistaPrevia.rubros[0]!.muestras.map((muestra) => [muestra.imagen, muestra.imagenCelular])).toEqual([[null, null], [null, null]]);
    expect(SeccionSchema.safeParse(enLaVistaPrevia).success).toBe(true);
    // La foto ajena de una sola muestra no se lleva consigo las demás.
    const unaAjena = bloqueGuardado("axsRubros") as { rubros: Array<{ muestras: Array<Record<string, unknown>> }> };
    unaAjena.rubros[0]!.muestras[1]!["imagenCelular"] = archivo(15, OTRA_CLIENTA);
    const parcial = MAPEADORES.axsRubros(unaAjena, PUBLICADO);
    expect(parcial.rubros[0]!.muestras.map((muestra) => [muestra.imagen?.url !== "", muestra.imagenCelular?.url !== ""])).toEqual([[true, true], [true, false]]);
  });

  it("en la vista previa, una foto que falta o es de otro cliente sale nula y la sección se dibuja con su silueta", () => {
    const portadaAjena = armada("axsPortada", OTRA_CLIENTA, EN_LA_VISTA_PREVIA) as SeccionDe<"axsPortada">;
    expect(portadaAjena.imagen).toBeNull();
    expect(portadaAjena.imagenCelular).toBeNull();
    const sinFoto = { ...(bloqueGuardado("axsPanel") as { capturas: Array<Record<string, unknown>> }) };
    sinFoto.capturas = sinFoto.capturas.map((captura) => ({ ...captura, imagen: null }));
    const panelSinFotos = MAPEADORES.axsPanel(sinFoto, EN_LA_VISTA_PREVIA);
    expect(panelSinFotos.capturas.map((captura) => captura.imagen)).toEqual([null, null]);
    expect(SeccionSchema.safeParse(panelSinFotos).success).toBe(true);
  });
});
