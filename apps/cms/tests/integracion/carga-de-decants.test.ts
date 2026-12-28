import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ContenidoDeSitioSchema, MOLDES } from "@axs/cms-client";
import { PERFUMES_CON_PRECIO_DE_DECANTS, PRODUCTOS_DE_DECANTS, contenidoDeDecants } from "@axs/cms-client/fixtures";
import type { Clienta, Medio, Producto, Sitio } from "@/payload-types";
import { idDeRelacion } from "@/permisos/persona";
import { cargarElSitioDeDecants, CARPETA_PROVISORIA_POR_OMISION } from "@/seed/decants";
import { OPCIONES_DEL_SISTEMA } from "@/seed/muestra";
import { imagenDePrueba, obtenerPayloadDeTest, publicadoDe } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La carga del sitio de decants (tarea 13 del sitio de decants): el cliente `decants`, sus perfumes y el sitio publicado con el molde
 * `decants`, como Perfumería Acosta (los perfumes antes que las secciones). Con una carpeta de fotos provisorias y su `catalogo.json`
 * (D35 y D38) los perfumes son los del brief y suben con la foto del fabricante marcada como ilustrativa (D39); sin ellos, los diez
 * perfumes inventados con los degradés del muestrario. Cada test arma su propia carpeta temporal: ninguno mira la real.
 */

let payload: Payload;
const carpetasTemporales: string[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/**
 * Deja la base sin nada de la carga: el sitio, los perfumes, las fotos y el cliente. Cada test parte de ahí, porque lo que carga
 * uno (diez perfumes de un modo) no es lo que espera el otro (los de otro). El orden importa: la guardia de borrado de una foto la
 * deja ir solo cuando nada la usa.
 */
async function borrarLaCarga(): Promise<void> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: "decants" } }, limit: 1, depth: 0, overrideAccess: true });
  const delCliente = docs[0];
  if (!delCliente) return;
  const suyo = { clienta: { equals: delCliente.id } };
  await payload.delete({ collection: "sitios", where: suyo, ...OPCIONES_DEL_SISTEMA });
  await payload.delete({ collection: "productos", where: suyo, ...OPCIONES_DEL_SISTEMA });
  await payload.delete({ collection: "medios", where: suyo, ...OPCIONES_DEL_SISTEMA });
  await payload.delete({ collection: "clientas", id: delCliente.id, ...OPCIONES_DEL_SISTEMA });
}

beforeEach(borrarLaCarga);

afterEach(() => {
  for (const carpeta of carpetasTemporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
  vi.restoreAllMocks();
});

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), "../../../..");

/** Un perfume del `catalogo.json`: lo que el brief pide de cada uno y la foto, que lleva su `slug` por nombre de archivo. */
interface PerfumeDelArchivo {
  slug: string;
  nombre: string;
  casa: string;
  notasSimples: string[];
  paraCuando: { momentos: string[]; estaciones: string[]; frase: string | null };
  activo: boolean;
  montoDeCincoMl: number;
  numeroDeBotella?: string;
}

const DEL_ARCHIVO: PerfumeDelArchivo[] = [
  {
    slug: "casa-uno-primero",
    nombre: "Primero de Prueba",
    casa: "Casa Uno",
    notasSimples: ["ciruela", "cacao", "vainilla"],
    paraCuando: { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: null },
    activo: true,
    montoDeCincoMl: 7000,
  },
  {
    slug: "casa-uno-segundo",
    nombre: "Segundo de Prueba",
    casa: "Casa Uno",
    notasSimples: ["pepino", "yuzu"],
    paraCuando: { momentos: ["dia"], estaciones: [], frase: "Día · oficina" },
    activo: false,
    montoDeCincoMl: 10000,
  },
  {
    slug: "casa-dos-tercero",
    nombre: "Tercero de Prueba",
    casa: "Casa Dos",
    notasSimples: [],
    paraCuando: { momentos: [], estaciones: [], frase: null },
    activo: true,
    montoDeCincoMl: 6000,
  },
];

/** Lo que una carpeta de prueba suma al `catalogo.json` y a las fotos de los frascos: la de cada decant, las pirámides y las de las secciones. */
interface ExtrasDeLaCarpeta {
  /** Los slugs con `<slug>-decant.webp`. */
  conDecantDe?: readonly string[];
  /** El `piramides.json`, tal cual se escribe (un objeto o un texto). */
  piramides?: unknown;
  /** `que-es.webp` y `contacto.webp`. */
  conFotosDeLasSecciones?: boolean;
}

/** Una carpeta temporal de fotos provisorias: el `catalogo.json` y una foto WebP por cada slug que se pide, más los extras. */
function carpetaProvisoriaDePrueba(
  perfumes: unknown,
  conFotoDe: readonly string[] = DEL_ARCHIVO.slice(0, 2).map((perfume) => perfume.slug),
  { conDecantDe = [], piramides, conFotosDeLasSecciones = false }: ExtrasDeLaCarpeta = {},
): string {
  const carpeta = mkdtempSync(join(tmpdir(), "fotos-provisorias-"));
  carpetasTemporales.push(carpeta);
  const webp = () => imagenDePrueba({ tipo: "webp" }).contenido;
  writeFileSync(join(carpeta, "catalogo.json"), JSON.stringify(perfumes));
  for (const slug of conFotoDe) writeFileSync(join(carpeta, `${slug}.webp`), webp());
  for (const slug of conDecantDe) writeFileSync(join(carpeta, `${slug}-decant.webp`), webp());
  if (piramides !== undefined) writeFileSync(join(carpeta, "piramides.json"), typeof piramides === "string" ? piramides : JSON.stringify(piramides));
  if (conFotosDeLasSecciones) for (const archivo of ["que-es.webp", "contacto.webp"]) writeFileSync(join(carpeta, archivo), webp());
  return carpeta;
}

/** Las claves del material de decants (DP18): la de la portada con giro y las cinco de la pasarela, en su orden. */
const CLAVE_DE_LA_PORTADA = MOLDES.decants.material!.portada![0]!;
const CLAVES_DE_LA_PASARELA = MOLDES.decants.material!.pasarelaDeProductos!;

/** Un perfume del archivo por cada clave de la pasarela, con la clave como slug (las claves son los slugs, DP18), más uno que no gira. */
const CON_LOS_GIROS: PerfumeDelArchivo[] = [
  ...CLAVES_DE_LA_PASARELA.map((slug, posicion) => ({
    slug,
    nombre: `Giro ${posicion + 1}`,
    casa: "Casa Giro",
    notasSimples: ["manzana"],
    paraCuando: { momentos: ["noche"], estaciones: [], frase: null },
    activo: true,
    montoDeCincoMl: 7000 + posicion * 500,
  })),
  { ...DEL_ARCHIVO[2]!, slug: "casa-dos-sin-giro" },
];

/** Las pirámides de Fragrantica como las guarda `notas-fragrantica.json`: la fuente y una entrada por slug, con las tres capas. */
function piramidesDe(perfumes: Record<string, { salida: string[]; corazon: string[]; fondo: string[] }>) {
  return {
    fuente: "Fragrantica, pirámide publicada en la página de cada perfume.",
    perfumes: Object.fromEntries(Object.entries(perfumes).map(([slug, capas]) => [slug, { url: `https://www.fragrantica.com/perfume/${slug}.html`, ...capas }])),
  };
}

async function clienta(): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: "decants" } }, limit: 2, depth: 0, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function sitio(deLaClienta: Clienta): Promise<Sitio> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: deLaClienta.id } }, limit: 2, depth: 0, draft: true, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function productos(deLaClienta: Clienta): Promise<Producto[]> {
  const { docs } = await payload.find({ collection: "productos", where: { clienta: { equals: deLaClienta.id } }, depth: 0, limit: 100, sort: "_order", overrideAccess: true });
  return docs;
}

async function fotoDe(producto: Producto): Promise<Medio> {
  return payload.findByID({ collection: "medios", id: idDeRelacion(producto.imagen)!, depth: 0, overrideAccess: true });
}

async function contenidoPublicado() {
  const respuesta = await pedir("GET", "/api/sitios/decants/contenido");
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

const contar = async (collection: "clientas" | "medios" | "productos" | "sitios") => (await payload.count({ collection, overrideAccess: true })).totalDocs;

/** Las imágenes y los videos que git ve como cambiados o nuevos en el repositorio (`--untracked-files=all` baja hasta cada archivo). */
function imagenesQueGitVe(): string[] {
  const estado = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: RAIZ_DEL_REPO, encoding: "utf8" });
  return estado
    .split("\n")
    .filter((linea) => /\.(png|webp|jpe?g|avif|gif|mp4|webm)$/i.test(linea.trim()))
    .sort();
}

describe("la carga del sitio de decants sin carpeta de fotos provisorias", () => {
  it("la carga sin carpeta provisoria crea el cliente, los productos de prueba y el sitio publicado, y repetirla no duplica nada", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const deDecants = await clienta();
    expect(deDecants.nombre).toBe("Decants");
    const guardados = await productos(deDecants);
    expect(guardados.map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DECANTS.map((producto) => producto.nombre));
    expect(await publicadoDe(await sitio(deDecants))).not.toBeNull();

    const contenido = await contenidoPublicado();
    expect(contenido.ajustes.molde).toBe("decants");
    expect(contenido.ajustes.paleta).toBe("decantsBotella");
    expect(contenido.ajustes.nombre).toBe(contenidoDeDecants.ajustes.nombre);
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(contenidoDeDecants.secciones.map((seccion) => seccion.tipo));
    // La carga no pone ninguna sección de lujo: el molde las ofrece (D4 del rediseño), pero las suma Axs, con su material.
    expect(contenido.secciones.map((seccion) => seccion.tipo)).not.toContain("pasarelaDeProductos");
    expect(Object.keys(MOLDES.decants.tipos)).toEqual(expect.arrayContaining(contenido.secciones.map((seccion) => seccion.tipo)));
    // Las variantes nuevas del rediseño se guardan y llegan: el catálogo en la vitrina con su ayuda y el contacto con su foto.
    const delCatalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(delCatalogo?.variante).toBe("vitrina");
    expect(delCatalogo?.tipo === "catalogo" ? delCatalogo.ayuda : null).toEqual(
      contenidoDeDecants.secciones.flatMap((seccion) => (seccion.tipo === "catalogo" ? [seccion.ayuda] : []))[0],
    );
    const deLosEnlaces = contenido.secciones.find((seccion) => seccion.tipo === "enlaces");
    expect(deLosEnlaces?.variante).toBe("conFoto");
    expect(deLosEnlaces?.tipo === "enlaces" ? deLosEnlaces.imagen?.url : null).toBeTruthy();
    // Sin texto cargado no hay leyenda ni aviso (D8): los dos textos de las fotos llegan vacíos.
    expect(contenido.ajustes.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });

    const antes = { clientas: await contar("clientas"), medios: await contar("medios"), productos: await contar("productos"), sitios: await contar("sitios") };
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    expect({ clientas: await contar("clientas"), medios: await contar("medios"), productos: await contar("productos"), sitios: await contar("sitios") }).toEqual(antes);
    expect((await productos(deDecants)).map((producto) => producto.id)).toEqual(guardados.map((producto) => producto.id));
  });

  it("el catálogo entrega los perfumes con precio, sin el que no tiene ninguno, y con los filtros del molde", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const catalogo = (await contenidoPublicado()).secciones.find((seccion) => seccion.tipo === "catalogo");
    const delCatalogo = catalogo?.tipo === "catalogo" ? catalogo : undefined;
    expect(delCatalogo?.productos.map((producto) => producto.nombre)).toEqual(PERFUMES_CON_PRECIO_DE_DECANTS.map((producto) => producto.nombre));
    expect(delCatalogo?.productos.map((producto) => producto.nombre)).not.toContain("Dulce Sultán");
    expect(delCatalogo?.gruposDeFiltros).toEqual(["casa", "momento", "estacion"]);
    // El ancla de cada perfume la calcula el CMS con todos los productos del cliente (D15): con casas y nombres distintos es la del fixture.
    expect(delCatalogo?.productos.map((producto) => producto.ancla)).toEqual(PERFUMES_CON_PRECIO_DE_DECANTS.map((producto) => producto.ancla));
    expect(delCatalogo?.minimoParaFiltros).toBe(MOLDES.decants.minimoParaFiltros);
    // Una presentación sin monto no llega, y la que tiene precio, sí (D22).
    for (const producto of delCatalogo?.productos ?? []) {
      expect(producto.presentaciones.length, producto.nombre).toBeGreaterThan(0);
      for (const { precio } of producto.presentaciones) expect(precio.monto, producto.nombre).not.toBeNull();
    }
    const rosa = delCatalogo?.productos.find((producto) => producto.nombre === "Rosa Sahra");
    expect(rosa?.presentaciones.map((presentacion) => presentacion.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("el sitio de muestra no lleva combos: la maqueta no los tiene (D5 del rediseño)", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    expect(contenidoDeDecants.secciones.map((seccion) => seccion.tipo)).not.toContain("decantsCombos");
    expect((await contenidoPublicado()).secciones.map((seccion) => seccion.tipo)).not.toContain("decantsCombos");
  });

  it("ningún perfume lleva foto de prueba ni número de botella, y ninguna foto de la carga sale marcada", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const guardados = await productos(await clienta());
    expect(guardados).toHaveLength(PRODUCTOS_DE_DECANTS.length);
    for (const producto of guardados) {
      expect(producto.imagenDePrueba ?? null, producto.nombre).toBeNull();
      expect(producto.numeroDeBotella ?? null, producto.nombre).toBeNull();
      const foto = await fotoDe(producto);
      expect(foto.esIlustrativa ?? false, producto.nombre).toBe(false);
      expect(foto.filename, producto.nombre).toMatch(/^decants-[a-z0-9-]+\.png$/);
    }
  });

  it("carga las notas simples, el para cuándo y las presentaciones de cada perfume como el fixture", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const guardados = new Map((await productos(await clienta())).map((producto) => [producto.nombre, producto]));
    for (const esperado of PRODUCTOS_DE_DECANTS) {
      const guardado = guardados.get(esperado.nombre)!;
      expect(guardado.casa).toBe(esperado.casa);
      expect((guardado.notasSimples ?? []).map((fila) => fila.nota)).toEqual(esperado.notasSimples.map((nota) => nota.toLocaleLowerCase("es-AR")));
      expect(guardado.paraCuando?.momentos ?? []).toEqual(esperado.paraCuando.momentos.map((momento) => momento.clave));
      expect(guardado.paraCuando?.estaciones ?? []).toEqual(esperado.paraCuando.estaciones.map((estacion) => estacion.clave));
      expect(guardado.paraCuando?.frase ?? null).toBe(esperado.paraCuando.frase);
      expect((guardado.presentaciones ?? []).map((presentacion) => [presentacion.etiqueta, presentacion.precio?.monto ?? null])).toEqual(
        esperado.presentaciones.map((presentacion) => [presentacion.etiqueta, presentacion.precio.monto]),
      );
    }
  });

  it("sin carpeta provisoria, o con una sin catalogo.json, avisa por la consola con el texto de la tabla; con null no mira ni avisa", async () => {
    const aviso = vi.spyOn(payload.logger, "info");
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });
    expect(aviso.mock.calls.map(([mensaje]) => String(mensaje)).filter((mensaje) => mensaje.startsWith("Sin fotos provisorias"))).toEqual([]);

    const inexistente = join(tmpdir(), "no-existe-esta-carpeta-de-fotos");
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: inexistente });
    const vacia = mkdtempSync(join(tmpdir(), "fotos-provisorias-vacia-"));
    carpetasTemporales.push(vacia);
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: vacia });

    const avisos = aviso.mock.calls.map(([mensaje]) => String(mensaje)).filter((mensaje) => mensaje.startsWith("Sin fotos provisorias"));
    expect(avisos).toEqual([
      `Sin fotos provisorias en ${inexistente}: el sitio de decants se carga con los productos de prueba.`,
      `Sin fotos provisorias en ${vacia}: el sitio de decants se carga con los productos de prueba.`,
    ]);
    // Y en los dos casos el sitio queda con los productos de prueba.
    expect((await productos(await clienta())).map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DECANTS.map((producto) => producto.nombre));
  });

  it("la carpeta por omisión es la provisoria del rediseño fuera de git (DP16), que git ignora", () => {
    expect(relative(RAIZ_DEL_REPO, CARPETA_PROVISORIA_POR_OMISION)).toBe(join(".superpowers", "sdd", "rediseno", "decants-provisorio"));
    // Lo que se escriba ahí no entra al repo: lo ignora el `.gitignore` de la raíz, también en el CI y en un worktree.
    const ignorado = execFileSync("git", ["check-ignore", "--", join(CARPETA_PROVISORIA_POR_OMISION, "perfume.webp")], { cwd: RAIZ_DEL_REPO, encoding: "utf8" });
    expect(ignorado.trim()).not.toBe("");
  });
});

describe("la carga del sitio de decants con una carpeta de fotos provisorias", () => {
  it("con una carpeta provisoria de prueba (dos fotos y un catalogo.json en mktemp -d) carga esos productos con las fotos marcadas", async () => {
    const carpeta = carpetaProvisoriaDePrueba(DEL_ARCHIVO);

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });

    const deDecants = await clienta();
    const guardados = await productos(deDecants);
    expect(guardados.map((producto) => producto.nombre)).toEqual(DEL_ARCHIVO.map((perfume) => perfume.nombre));
    const [primero, segundo, tercero] = guardados as [Producto, Producto, Producto];

    // Los dos con foto en la carpeta: la del fabricante, marcada como ilustrativa (D39).
    const fotoDelPrimero = await fotoDe(primero);
    const fotoDelSegundo = await fotoDe(segundo);
    expect([fotoDelPrimero.filename, fotoDelPrimero.esIlustrativa]).toEqual(["decants-casa-uno-primero.webp", true]);
    expect([fotoDelSegundo.filename, fotoDelSegundo.esIlustrativa]).toEqual(["decants-casa-uno-segundo.webp", true]);
    expect(fotoDelPrimero.textoAlternativo).toBe("Frasco de Primero de Prueba, de Casa Uno");
    expect(idDeRelacion(fotoDelPrimero.clienta)).toBe(deDecants.id);
    // El que no tiene foto en la carpeta: el degradé del muestrario, sin marcar.
    const fotoDelTercero = await fotoDe(tercero);
    expect([fotoDelTercero.filename, fotoDelTercero.esIlustrativa ?? false]).toEqual(["decants-casa-dos-tercero.png", false]);

    // Lo que dice el archivo: notas simples, para cuándo, activo y el monto de 5 ml como única presentación.
    expect((primero.notasSimples ?? []).map((fila) => fila.nota)).toEqual(["ciruela", "cacao", "vainilla"]);
    expect(primero.paraCuando).toMatchObject({ momentos: ["noche"], estaciones: ["otono", "invierno"] });
    expect(primero.activo).toBe(true);
    expect((primero.presentaciones ?? []).map((presentacion) => [presentacion.etiqueta, presentacion.precio?.monto])).toEqual([["decant de 5 ml", 7000]]);
    expect(segundo.activo).toBe(false);
    expect(segundo.paraCuando?.frase).toBe("Día · oficina");
    expect(tercero.paraCuando?.momentos ?? []).toEqual([]);
    // Género y familia quedan sin elegir (pendientes del cliente); ninguno lleva foto de prueba ni número de botella.
    for (const producto of guardados) {
      expect([producto.genero ?? null, producto.familia ?? null], producto.nombre).toEqual([null, null]);
      expect(producto.imagenDePrueba ?? null, producto.nombre).toBeNull();
      expect(producto.numeroDeBotella ?? null, producto.nombre).toBeNull();
    }
  });

  it("el sitio se publica con esos productos: el catálogo no entrega el inactivo, las fotos marcadas llegan como ilustrativas y los combos no se muestran", async () => {
    const carpeta = carpetaProvisoriaDePrueba(DEL_ARCHIVO);

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });

    expect(await publicadoDe(await sitio(await clienta()))).not.toBeNull();
    const contenido = await contenidoPublicado();
    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    const delCatalogo = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
    expect(delCatalogo.map((producto) => [producto.nombre, producto.imagenIlustrativa])).toEqual([
      ["Primero de Prueba", true],
      ["Tercero de Prueba", false],
    ]);
    // Los combos de los perfumes inventados no existen entre estos: la sección queda oculta y no llega.
    expect(contenido.secciones.map((seccion) => seccion.tipo)).not.toContain("decantsCombos");
    // Sin fotos de las secciones ni de los decants en la carpeta, las únicas marcadas son las fotos 1 de los productos.
    const deLaClienta = await clienta();
    const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: deLaClienta.id }, esIlustrativa: { equals: true } }, limit: 50, depth: 0, overrideAccess: true });
    const deProductos = new Set((await productos(deLaClienta)).map((producto) => idDeRelacion(producto.imagen)));
    expect(docs.map((medio) => medio.filename).sort()).toEqual(["decants-casa-uno-primero.webp", "decants-casa-uno-segundo.webp"]);
    expect(docs.every((medio) => deProductos.has(medio.id))).toBe(true);
  });

  it("repetir la carga no duplica fotos ni productos, y una foto que ya existía no cambia su marca", async () => {
    const carpeta = carpetaProvisoriaDePrueba(DEL_ARCHIVO);
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });
    const guardados = await productos(await clienta());
    const medios = await contar("medios");
    // La foto del primero la desmarca Axs a mano (es una foto real que la persona reemplazó): la carga no la vuelve a marcar.
    const foto = await fotoDe(guardados[0]!);
    await payload.update({ collection: "medios", id: foto.id, data: { esIlustrativa: false }, ...OPCIONES_DEL_SISTEMA });

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });

    expect(await contar("medios")).toBe(medios);
    expect((await productos(await clienta())).map((producto) => producto.id)).toEqual(guardados.map((producto) => producto.id));
    expect((await fotoDe(guardados[0]!)).esIlustrativa ?? false).toBe(false);
    expect((await fotoDe(guardados[1]!)).esIlustrativa).toBe(true);
  });

  it("un catalogo.json que no cumple el esquema frena la carga y dice qué campo, sin cargar nada a medias", async () => {
    const productosAntes = await contar("productos");
    const sinCasa = carpetaProvisoriaDePrueba([{ ...DEL_ARCHIVO[0]!, casa: undefined }]);
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: sinCasa })).rejects.toThrow(/catalogo\.json.*casa/s);

    const montoNegativo = carpetaProvisoriaDePrueba([{ ...DEL_ARCHIVO[0]!, montoDeCincoMl: -1 }]);
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: montoNegativo })).rejects.toThrow(/catalogo\.json.*montoDeCincoMl/s);

    // Un slug que sale de la carpeta no se acepta: la foto se lee de ahí.
    const slugAjeno = carpetaProvisoriaDePrueba([{ ...DEL_ARCHIVO[0]!, slug: "../afuera" }]);
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: slugAjeno })).rejects.toThrow(/catalogo\.json.*slug/s);

    const noEsJson = mkdtempSync(join(tmpdir(), "fotos-provisorias-"));
    carpetasTemporales.push(noEsJson);
    writeFileSync(join(noEsJson, "catalogo.json"), "{ esto no es json");
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: noEsJson })).rejects.toThrow(/catalogo\.json/);

    expect(await contar("productos")).toBe(productosAntes);
  });

  it("la carga no deja archivos de imagen ni de video en git (D35 del sitio de decants)", async () => {
    // Las imágenes que ya veía antes (un trabajo a medias de quien corre el test) no cuentan: solo las que suma la carga.
    const antes = imagenesQueGitVe();
    const carpeta = carpetaProvisoriaDePrueba(CON_LOS_GIROS, CON_LOS_GIROS.map((perfume) => perfume.slug), {
      conDecantDe: CON_LOS_GIROS.map((perfume) => perfume.slug),
      piramides: piramidesDe({ [CLAVE_DE_LA_PORTADA]: { salida: ["Bergamota"], corazon: ["Melón"], fondo: ["Vainilla"] } }),
      conFotosDeLasSecciones: true,
    });
    const medios = process.env["MEDIA_DIR"]!;
    // La carpeta de los medios de las pruebas está fuera del repositorio, y la carga escribe ahí.
    expect(relative(RAIZ_DEL_REPO, medios).startsWith("..")).toBe(true);

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    expect(readdirSync(medios).some((archivo) => archivo.startsWith("decants-"))).toBe(true);
    expect(imagenesQueGitVe()).toEqual(antes);
  });

  it("pasar de una carpeta provisoria a los productos de prueba (o al revés) deja inactivos los que ya no son, sin borrar nada", async () => {
    const carpeta = carpetaProvisoriaDePrueba(DEL_ARCHIVO);
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const deDecants = await clienta();
    const guardados = await productos(deDecants);
    // Los del archivo siguen guardados pero ya no se ven; los de prueba son los activos.
    expect(guardados.filter((producto) => producto.activo === false).map((producto) => producto.nombre).sort()).toEqual(DEL_ARCHIVO.map((perfume) => perfume.nombre).sort());
    expect(guardados.filter((producto) => producto.activo !== false).map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DECANTS.map((producto) => producto.nombre));
    const catalogo = (await contenidoPublicado()).secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.tipo === "catalogo" ? catalogo.productos.map((producto) => producto.nombre) : []).toEqual(PERFUMES_CON_PRECIO_DE_DECANTS.map((producto) => producto.nombre));

    // Y de vuelta: los del archivo se reactivan (menos el que el archivo dice inactivo) y los de prueba se apagan.
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });
    const deVuelta = await productos(deDecants);
    expect(deVuelta).toHaveLength(DEL_ARCHIVO.length + PRODUCTOS_DE_DECANTS.length);
    expect(deVuelta.filter((producto) => producto.activo !== false).map((producto) => producto.nombre)).toEqual(
      DEL_ARCHIVO.filter((perfume) => perfume.activo).map((perfume) => perfume.nombre),
    );
  });
});

describe("la carga del sitio de decants con el material de Higgsfield (tarea 16 del rediseño)", () => {
  it("con la carpeta, cada perfume tiene su pirámide unida con comas y su foto del decant ilustrativa", async () => {
    const carpeta = carpetaProvisoriaDePrueba(DEL_ARCHIVO, DEL_ARCHIVO.map((perfume) => perfume.slug), {
      conDecantDe: ["casa-uno-primero", "casa-dos-tercero"],
      piramides: piramidesDe({
        // Los nombres originales entre paréntesis no se guardan (DP16, como la v3).
        "casa-uno-primero": { salida: ["Lavanda", "Ciruela mirabel (Mirabelle)", "Pimienta rosa"], corazon: ["Cacao"], fondo: ["Vainilla bourbon", "Ámbar"] },
        "casa-dos-tercero": { salida: [], corazon: ["Oud (agarwood)"], fondo: [] },
      }),
    });

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });

    const [primero, segundo, tercero] = (await productos(await clienta())) as [Producto, Producto, Producto];
    expect(primero.notas).toMatchObject({ salida: "Lavanda, Ciruela mirabel, Pimienta rosa", corazon: "Cacao", fondo: "Vainilla bourbon, Ámbar" });
    // Una capa sin notas queda vacía: la ficha no la dibuja.
    expect([tercero.notas?.salida ?? null, tercero.notas?.corazon, tercero.notas?.fondo ?? null]).toEqual([null, "Oud", null]);
    // La foto del decant sube marcada como ilustrativa, con su texto alternativo; sin el archivo, el perfume queda sin ella.
    const decant = await payload.findByID({ collection: "medios", id: idDeRelacion(primero.imagenDelDecant)!, depth: 0, overrideAccess: true });
    expect([decant.filename, decant.esIlustrativa, decant.textoAlternativo]).toEqual([
      "decants-casa-uno-primero-decant.webp",
      true,
      "Un decant de vidrio con tapa de metal delante del frasco de Primero de Prueba",
    ]);
    expect(segundo.imagenDelDecant ?? null).toBeNull();

    // Y llegan al sitio: la foto del decant ilustrativa y la fuente de la pirámide, porque las notas son de Fragrantica.
    const catalogo = (await contenidoPublicado()).secciones.find((seccion) => seccion.tipo === "catalogo");
    const delCatalogo = catalogo?.tipo === "catalogo" ? catalogo : undefined;
    expect(delCatalogo?.productos.map((producto) => [producto.nombre, producto.imagenDelDecant !== null, producto.imagenDelDecantIlustrativa])).toEqual([
      ["Primero de Prueba", true, true],
      ["Tercero de Prueba", true, true],
    ]);
    expect(delCatalogo?.textos.fuenteDeLaPiramide).toBe("Pirámide según Fragrantica.");
  });

  it("un perfume sin pirámide en el archivo queda con las notas vacías, y sin piramides.json la pirámide no cita fuente", async () => {
    const conPiramides = carpetaProvisoriaDePrueba(DEL_ARCHIVO, [], { piramides: piramidesDe({ "casa-uno-primero": { salida: ["Lavanda"], corazon: [], fondo: [] } }) });
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: conPiramides });
    const [, segundo] = (await productos(await clienta())) as [Producto, Producto];
    expect([segundo.notas?.salida ?? null, segundo.notas?.corazon ?? null, segundo.notas?.fondo ?? null]).toEqual([null, null, null]);

    // Un perfume que perdió su pirámide en el archivo la pierde también en el sitio: la carga lo deja como el archivo.
    const sinPiramides = carpetaProvisoriaDePrueba(DEL_ARCHIVO, []);
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: sinPiramides });
    const [primero] = (await productos(await clienta())) as [Producto];
    expect([primero.notas?.salida ?? null, primero.notas?.corazon ?? null, primero.notas?.fondo ?? null]).toEqual([null, null, null]);
    const catalogo = (await contenidoPublicado()).secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.tipo === "catalogo" ? catalogo.textos.fuenteDeLaPiramide : null).toBe("");
  });

  it("un piramides.json que no cumple frena la carga y dice por qué, sin cargar nada a medias", async () => {
    const productosAntes = await contar("productos");
    const capaQueNoEsLista = carpetaProvisoriaDePrueba(DEL_ARCHIVO, [], {
      piramides: { fuente: "Fragrantica", perfumes: { "casa-uno-primero": { url: "https://www.fragrantica.com/x.html", salida: "Lavanda", corazon: [], fondo: [] } } },
    });
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: capaQueNoEsLista })).rejects.toThrow(/piramides\.json.*casa-uno-primero\.salida/s);

    // Una capa que no entra en el campo (80 caracteres, unida con comas) se rechaza antes de guardar.
    const larga = Array.from({ length: 9 }, (_, posicion) => `Nota número ${posicion + 1}`);
    const capaLarga = carpetaProvisoriaDePrueba(DEL_ARCHIVO, [], { piramides: piramidesDe({ "casa-uno-primero": { salida: larga, corazon: [], fondo: [] } }) });
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: capaLarga })).rejects.toThrow(/piramides\.json.*casa-uno-primero\.salida.*80/s);

    const noEsJson = carpetaProvisoriaDePrueba(DEL_ARCHIVO, [], { piramides: "{ esto no es json" });
    await expect(cargarElSitioDeDecants(payload, { carpetaProvisoria: noEsJson })).rejects.toThrow(/piramides\.json/);

    expect(await contar("productos")).toBe(productosAntes);
  });

  it("la portada queda en giro con su producto y la pasarela con los cinco en orden, después de «Qué es»", async () => {
    const slugs = CON_LOS_GIROS.map((perfume) => perfume.slug);
    const carpeta = carpetaProvisoriaDePrueba(CON_LOS_GIROS, slugs, { conDecantDe: slugs, conFotosDeLasSecciones: true });

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });

    const contenido = await contenidoPublicado();
    const tipos = contenido.secciones.map((seccion) => seccion.tipo);
    expect(tipos.slice(0, 3)).toEqual(["portada", "decantsQueEs", "pasarelaDeProductos"]);
    expect(tipos.slice(3)).toEqual(contenidoDeDecants.secciones.slice(2).map((seccion) => seccion.tipo));

    const nombreDe = (slug: string) => CON_LOS_GIROS.find((perfume) => perfume.slug === slug)!.nombre;
    const portada = contenido.secciones[0]!;
    expect(portada.tipo === "portada" ? [portada.variante, portada.enfasis, portada.giro?.material, portada.giro?.producto.nombre] : null).toEqual([
      "giro",
      "antes",
      CLAVE_DE_LA_PORTADA,
      nombreDe(CLAVE_DE_LA_PORTADA),
    ]);
    // La foto de la portada sigue (DP8): es la del frasco del perfume del giro, subida aparte y marcada (L14).
    expect(portada.tipo === "portada" ? portada.imagen?.url : null).toMatch(new RegExp(`decants-portada-${CLAVE_DE_LA_PORTADA}\\.webp`));

    const pasarela = contenido.secciones[2]!;
    const delaPasarela = pasarela.tipo === "pasarelaDeProductos" ? pasarela : undefined;
    expect(delaPasarela?.variante).toBe("giros");
    expect(delaPasarela?.titulo).toBe("Lo que vas a oler");
    expect(delaPasarela?.diapositivas.map((diapositiva) => [diapositiva.material, diapositiva.producto.nombre])).toEqual(
      CLAVES_DE_LA_PASARELA.map((clave) => [clave, nombreDe(clave)]),
    );

    // «Qué es» y el contacto usan las fotos de la carpeta: la de «Qué es» generada (ilustrativa) y la del contacto de un banco (no).
    const deLaClienta = await clienta();
    const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: deLaClienta.id }, filename: { in: ["decants-decantsQueEs-que-es.webp", "decants-enlaces-contacto.webp", `decants-portada-${CLAVE_DE_LA_PORTADA}.webp`] } }, depth: 0, limit: 10, overrideAccess: true });
    expect(Object.fromEntries(docs.map((medio) => [medio.filename, medio.esIlustrativa ?? false]))).toEqual({
      "decants-decantsQueEs-que-es.webp": true,
      "decants-enlaces-contacto.webp": false,
      [`decants-portada-${CLAVE_DE_LA_PORTADA}.webp`]: true,
    });
    const queEs = contenido.secciones[1]!;
    expect(queEs.tipo === "decantsQueEs" ? queEs.imagen?.url : null).toMatch(/decants-decantsQueEs-que-es\.webp/);

    // Repetirla deja lo mismo: no duplica la pasarela ni las fotos.
    const medios = await contar("medios");
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });
    expect(await contar("medios")).toBe(medios);
    expect((await contenidoPublicado()).secciones.map((seccion) => seccion.tipo)).toEqual(tipos);
  });

  it("el número de botella del catalogo.json se guarda en el perfume, y sin él queda vacío", async () => {
    const carpeta = carpetaProvisoriaDePrueba([{ ...DEL_ARCHIVO[0]!, numeroDeBotella: "B07" }, DEL_ARCHIVO[2]!], []);

    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpeta });

    const [conNumero, sinNumero] = (await productos(await clienta())) as [Producto, Producto];
    expect([conNumero.numeroDeBotella, sinNumero.numeroDeBotella ?? null]).toEqual(["B07", null]);
  });

  it("sin los perfumes de los giros en la carpeta, la portada sigue sin giro y no hay pasarela", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: carpetaProvisoriaDePrueba(DEL_ARCHIVO) });

    const contenido = await contenidoPublicado();
    const portada = contenido.secciones.find((seccion) => seccion.tipo === "portada");
    expect(portada?.tipo === "portada" ? [portada.variante, portada.giro] : null).toEqual(["retratoAlCostado", null]);
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(contenidoDeDecants.secciones.map((seccion) => seccion.tipo));
  });

  it("sin la carpeta, el sitio de la tarea 5 y ningún material", async () => {
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const contenido = await contenidoPublicado();
    expect(contenido.secciones.map((seccion) => [seccion.tipo, seccion.variante])).toEqual(contenidoDeDecants.secciones.map((seccion) => [seccion.tipo, seccion.variante]));
    const portada = contenido.secciones.find((seccion) => seccion.tipo === "portada");
    expect(portada?.tipo === "portada" ? [portada.enfasis, portada.giro] : null).toEqual([null, null]);
    expect(JSON.stringify(contenido)).not.toMatch(new RegExp(CLAVES_DE_LA_PASARELA.join("|")));
    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    for (const producto of catalogo?.tipo === "catalogo" ? catalogo.productos : []) expect(producto.imagenDelDecant, producto.nombre).toBeNull();
  });
});
