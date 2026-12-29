import type { Field, Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MARCAS_DE_AXS, SeccionSchema, type ContenidoDeSitio, type SeccionDe } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { BLOQUES, MAPEADORES } from "@/secciones/bloques";
import { crearClienta, crearDuena, crearSitio, obtenerPayloadDeTest, subirMedio, subirVideo, ultimaVersionDe } from "../soporte/fabricas";
import { erroresDe, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * Las cinco exclusivas del sitio de Axs que tienen bloque desde la tarea 3 (portada, panel, a medida, lujo y cierre) en el CMS (sección
 * 8 del diseño del sitio de Axs): cómo se guardan y se leen, sus topes, qué las deja publicar y cómo se arman para el contrato. Las
 * otras tres (rubros, planes y legales) son de la tarea 4. Cada test usa su propio sitio del molde `axs`, que lista estas cinco y los
 * tipos de catálogo de siempre.
 */

const DE_AXS = ["axsPortada", "axsPanel", "axsAMedida", "axsLujo", "axsCierre"] as const;

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function ipNueva(): string {
  contador += 1;
  return `198.19.7.${contador % 250}`;
}

/** Un texto del largo justo que admite su campo. */
const largo = (maximo: number, base = "a") => base.repeat(maximo);

function portada(foto: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsPortada",
    variante: "muestrario",
    visible: true,
    titulo: "Elegís cómo se ve. Ya está diseñado.",
    texto: "Sitios para marcas personales y perfumerías de Formosa.",
    imagen: foto,
    imagenCelular: foto,
    leyenda: "Rocío Villalba y Perfumería Acosta. Son sitios de muestra.",
    leyendaCelular: "El sitio de Rocío Villalba. Es un sitio de muestra.",
    textoDelBoton: "Armá tu sitio",
    textoDelBotonSinAlta: "Escribinos y lo armamos",
    enlaceSecundario: { texto: "Ver planes y precios", destino: "planes" },
    ...extra,
  };
}

function panel(foto: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsPanel",
    variante: "celulares",
    visible: true,
    titulo: "Lo cambiás vos, desde el celular",
    texto: "Un texto, una foto, la paleta.",
    capturas: [
      { imagen: foto, titulo: "Cambiar un texto", texto: "Tocás, escribís y guardás." },
      { imagen: foto, titulo: "Elegir la paleta", texto: "Probás las que ya están diseñadas." },
    ],
    ...extra,
  };
}

function aMedida(foto: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsAMedida",
    variante: "encargo",
    visible: true,
    titulo: "Un sitio con diseño propio",
    texto: "Para quien necesita algo que no está en los moldes.",
    etiquetaDelMenu: "A medida",
    seo: { titulo: "Sitios a medida", descripcion: "Un sitio con diseño propio, hecho para tu marca." },
    imagen: foto,
    puntos: [
      { titulo: "Nos contás", texto: "Qué vendés y cómo lo contás hoy." },
      { titulo: "Te mostramos", texto: "Una dirección de diseño para ajustar juntos." },
      { titulo: "Lo construimos", texto: "Y lo cambiás vos desde tu panel." },
    ],
    ejemplos: [
      { nombre: "Decants", imagen: foto, inventado: true, aclaracion: "Sitio a medida en preparación.", enlace: { texto: "Ver el sitio", url: "https://decants.example" } },
    ],
    plazo: "Lo entregamos en 15 días desde que nos mandás tu material.",
    textoDelBoton: "Quiero el mío",
    textoDelEnlace: "Ver el plan a medida",
    ...extra,
  };
}

function lujo(foto: number, video: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsLujo",
    variante: "grabacion",
    visible: true,
    titulo: "Una sección que se mueve",
    texto: "El giro de un producto, grabado de un sitio a medida.",
    video,
    poster: foto,
    textoDelPrecio: "Cada sección de lujo nueva se suma por {monto}.",
    enlaceALaDemo: { texto: "Ver la sección en Decants", url: "https://decants.example" },
    nota: "Se cotizan aparte del diseño.",
    textoDelBoton: "Ver la grabación",
    detalleDelVideo: "10 s, sin sonido",
    captura: { imagen: foto, leyenda: "La misma sección, quieta, en el sitio de decants." },
    ...extra,
  };
}

function cierre(extra: Seccion = {}): Seccion {
  return {
    blockType: "axsCierre",
    variante: "llamado",
    visible: true,
    titulo: "Armá tu sitio hoy",
    texto: "Sin permanencia: te das de baja cuando quieras, desde tu panel.",
    textoDelBoton: "Armá tu sitio",
    textoDelSecundario: "Hablemos del a medida",
    ...extra,
  };
}

const PROPOSITO: Seccion = { blockType: "proposito", variante: "frase", visible: true, icono: "heart", texto: "Elegís entre opciones ya diseñadas." };
const FAQ: Seccion = {
  blockType: "faq",
  variante: "acordeon",
  visible: true,
  titulo: "Preguntas frecuentes",
  items: [{ pregunta: "¿Cuánto tardo?", respuesta: "Una tarde, si ya tenés tus fotos." }],
};

/** La sección completa de cada tipo, con esa foto y ese video. */
const COMPLETAS: Record<(typeof DE_AXS)[number], (foto: number, video: number) => Seccion> = {
  axsPortada: (foto) => portada(foto),
  axsPanel: (foto) => panel(foto),
  axsAMedida: (foto) => aMedida(foto),
  axsLujo: (foto, video) => lujo(foto, video),
  axsCierre: () => cierre(),
};

/** Un cliente con su sitio del molde `axs` y su Titular: la portada, el propósito, las preguntas y el cierre, más lo que pida el test. */
async function sitioDeAxs(
  masSecciones: (clienta: Clienta, foto: number) => Promise<Seccion[]> | Seccion[] = () => [],
  opciones: { publicado?: boolean } = {},
): Promise<{ clienta: Clienta; sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>>; foto: number }> {
  const clienta = await crearClienta();
  const foto = (await subirMedio(clienta, "Un sitio de muestra")).id;
  const sitio = await crearSitio(clienta, {
    publicado: opciones.publicado ?? true,
    datos: { molde: "axs", paleta: "axsDia", secciones: [portada(foto), PROPOSITO, ...(await masSecciones(clienta, foto)), FAQ, cierre()] },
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

function bloqueDe(tipo: string) {
  const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
  if (!bloque) throw new Error(`No hay un bloque para ${tipo}`);
  return bloque;
}

describe("los bloques de Axs: lo que se guarda y se lee", () => {
  it("cada bloque guarda y se lee por REST y por la API local", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const secciones = await conSecciones(sitio, [portada(foto), panel(foto), aMedida(foto), lujo(foto, video), cierre()]);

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

    // Por la API local, con los archivos poblados: cada mapeador lo arma como su esquema.
    const guardado = await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 1, overrideAccess: true });
    const contexto = { ahora: new Date(), vistaPrevia: false, clientaId: clienta.id };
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
    expect(contenido.secciones.map((candidata) => candidata.tipo)).toEqual(secciones.map((bloque) => bloque["blockType"]));
  });

  it("el último borrador guarda las cinco con su variante de partida", async () => {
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
  },
  axsLujo: { titulo: 60, texto: 240, textoDelPrecio: 120, "enlaceALaDemo.texto": 40, nota: 120, textoDelBoton: 30, detalleDelVideo: 40, "captura.leyenda": 160 },
  axsCierre: { titulo: 80, texto: 160, textoDelBoton: 30, textoDelSecundario: 40 },
};

/** Las rutas de los textos de un bloque (con `0` en cada lista) y su tope. Las direcciones `https://` tienen su regla y no cuentan. */
function textosDe(campos: Field[], prefijo = ""): Array<{ ruta: string; maximo: number | undefined }> {
  return campos.flatMap((campo) => {
    if (!("name" in campo) || !campo.name || ["id", "blockName", "variante", "visible"].includes(campo.name)) return [];
    const ruta = `${prefijo}${campo.name}`;
    if (campo.type === "text") return campo.custom?.["esEnlace"] === true ? [] : [{ ruta, maximo: campo.maxLength }];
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
    ["capturas del panel", "panel", "capturas", 5],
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

    const oculta = await conSecciones(sitio, [{ ...completa, visible: false }]);
    const alOcultar = await publicar(titular, sitio, { secciones: oculta });
    expect(alOcultar.status, await alOcultar.clone().text()).toBe(200);

    const visible = await conSecciones(sitio, [{ ...completa, visible: true }]);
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

describe("el ejemplo", () => {
  it("nace como inventado: la aclaración es lo que lo distingue de uno real", async () => {
    const campo = bloqueDe("axsAMedida").fields.find((candidato) => "name" in candidato && candidato.name === "ejemplos");
    const inventado = campo && "fields" in campo ? campo.fields.find((hijo) => "name" in hijo && hijo.name === "inventado") : undefined;
    expect(inventado).toMatchObject({ type: "checkbox", defaultValue: true });
  });
});

describe("las marcas de DP5 que caen en estas secciones", () => {
  it("cada camino de MARCAS_DE_AXS que cae en un bloque de esta tarea es un texto de ese bloque", () => {
    const deEstaTarea = Object.keys(MARCAS_DE_AXS).filter((camino) => (DE_AXS as readonly string[]).includes(camino.split(".")[0]!));
    expect(deEstaTarea).toEqual(["axsLujo.textoDelPrecio"]);
    for (const camino of deEstaTarea) {
      const [tipo, ...campo] = camino.split(".") as [string, ...string[]];
      expect(Object.keys(TOPES), camino).toContain(tipo);
      expect(Object.keys(TOPES[tipo as (typeof DE_AXS)[number]]), camino).toContain(campo.join("."));
    }
  });
});

/** Un archivo del cliente, poblado como lo deja Payload con `depth: 1`. */
const CLIENTA = 987654;
const OTRA_CLIENTA = 123456;
const archivo = (id: number, clienta = CLIENTA) => ({ id, url: `/api/medios/file/${id}.png`, textoAlternativo: `Foto ${id}`, width: 1440, height: 900, clienta });
const videoPoblado = (id: number, clienta = CLIENTA) => ({ id, url: `/api/videos/file/${id}.mp4`, clienta });

const PUBLICADO = { ahora: new Date("2027-01-10T12:00:00Z"), vistaPrevia: false, clientaId: CLIENTA };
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
