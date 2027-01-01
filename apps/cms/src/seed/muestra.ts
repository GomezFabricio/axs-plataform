import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createLocalReq, type Payload, type PayloadRequest } from "payload";
import { PLANTILLA_MARCA_PERSONAL, type ContenidoDeSitio, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { esSlugDeSubdominio } from "@axs/cms-client/claves";
import {
  contenidoDeAcosta,
  contenidoDeCostanera,
  contenidoDeRocio,
  PRODUCTOS_DE_DEMOSTRACION,
  PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS,
  TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES,
  type ProductoDeDemostracion,
  type ProductoDeDemostracionDeComercios,
} from "@axs/cms-client/fixtures";
import type { ClaveDePlan } from "@axs/cms-client/claves";
import { MAXIMO_DE_PERSONAS_INICIAL } from "../collections/Clientas";
import { asegurarCortesia } from "../cobros/servicios/cortesia";
import { LUGARES_INICIALES } from "../globals/Parametros";
import type { Clienta, Sitio } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";
import { enFormaDePayload, esFoto, type ArchivoDelContrato } from "../secciones/formaDePayload";
import { conElMoldeDelSitioQueNace } from "../secciones/moldeDelSitioQueNace";
import { datosDeLaPlantilla } from "../secciones/plantilla";
import { subirArchivosA, type DestinoDeLaCarga } from "./contenidoDeSabrina";

/**
 * La carga de los sitios de muestra de los moldes genéricos (diseño, sección 13), después de la de Sabrina en `cms:seed`:
 *
 * - **Rocío Villalba** (`rocio-villalba`), del molde de marca personal, publicado con `contenidoDeRocio`: el sitio entero para
 *   las capturas de punta a punta y la base de la vidriera (proyecto 7). Muestra todas sus secciones, más de los lugares del
 *   plan, así que su cliente lleva los lugares adicionales que hacen falta (D51).
 * - **Lucía Benítez** (`muestra-en-blanco`), un sitio recién nacido de la plantilla, en borrador: para capturar la vista
 *   previa con siluetas tal como la verá el alta.
 * - **Perfumería Acosta** (`perfumeria-acosta`), del molde de perfumes, publicado con `contenidoDeAcosta` y los 18 productos de
 *   demostración (diseño del molde de perfumerías, sección 7, D34 y D42).
 *
 * Y aparte, después de esos (`cargarElSitioDeCostanera`, que `cms:seed` llama a continuación):
 *
 * - **Tienda Costanera** (`tienda-costanera`), del molde de comercios, publicado con `contenidoDeCostanera` y sus diez productos de
 *   demostración, con las fotos reales de `muestrario/comercios/` (DP8, D16 y D17 del molde de comercios). Va aparte para que lo que
 *   hoy carga `cargarSitiosDeMuestra` (y los tests que la usan para mirar Acosta) siga siendo lo mismo.
 *
 * Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Idempotente como la de Sabrina: repetirla
 * no duplica clientes, archivos ni sitios, y vuelve los dos al contenido de referencia (lo que se cambió en el panel se pierde;
 * las versiones anteriores quedan). Con `NODE_ENV=production` la carga inicial se niega salvo con `-- --forzar` (D112).
 */

/** La carpeta `public/` de la aplicación genérica: las fotos del muestrario (`/muestrario/foto-<n>.png`, DP8) son relativas a ella. */
export const DIR_PUBLIC_GENERICOS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../sites/genericos/public");

/**
 * Las carpetas de fotos de productos del muestrario y si sus fotos son ilustrativas: las de perfumes son fotos reales de licencia libre
 * que no corresponden al nombre de cada producto (antes las generaba Axs con IA, D40; D7 del cierre del sitio de Axs), así que la
 * leyenda «Imagen ilustrativa» sigue siendo verdad; las de comercios son fotos reales de cada producto (D16 y D17 del molde de comercios).
 */
const FOTOS_ILUSTRATIVAS_DEL_MUESTRARIO = { perfumes: true, comercios: false } as const;

export type MuestrarioDeProductos = keyof typeof FOTOS_ILUSTRATIVAS_DEL_MUESTRARIO;

/**
 * La foto de un producto de un sitio de muestra: `/muestrario/<muestrario>/<slug>.webp` si ya está en la carpeta y, si no, la de
 * prueba (`respaldo`). La usan la muestra de perfumes (`cargarElSitioDeAcosta`, en `perfumes/`) y la de comercios
 * (`cargarElSitioDeCostanera`, en `comercios/`): así el sitio se carga igual antes y después de que estén las fotos reales. Un slug que
 * no es una etiqueta de subdominio no arma una ruta: no puede salir de la carpeta.
 *
 * `esIlustrativa` es verdadero para la del muestrario de perfumes (una foto real que no es la del producto, antes una generada con IA,
 * D40) y falso para la de comercios y para la de prueba: la carga sube la foto con esa marca para que ningún sitio muestre una foto
 * que no es del producto sin decirlo.
 */
export function fotoDeProducto(
  slug: string,
  respaldo: string,
  carpeta: string = DIR_PUBLIC_GENERICOS,
  muestrario: MuestrarioDeProductos = "perfumes",
): { ruta: string; esIlustrativa: boolean } {
  const ruta = `/muestrario/${muestrario}/${slug}.webp`;
  return esSlugDeSubdominio(slug) && existsSync(path.join(carpeta, ruta))
    ? { ruta, esIlustrativa: FOTOS_ILUSTRATIVAS_DEL_MUESTRARIO[muestrario] }
    : { ruta: respaldo, esIlustrativa: false };
}

/** La cortesía de los sitios de muestra de los moldes genéricos. */
const CORTESIA_DE_LA_MUESTRA: CortesiaDeLaCarga = { plan: "generico", motivo: "Sitio de muestra de Axs" };

export const OPCIONES_DEL_SISTEMA = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;

/**
 * Por qué un sitio cargado por la carga inicial no paga: su cortesía (D18, M8 del preflight). El plan es el del molde del sitio, que
 * todavía no existe cuando se crea el cliente (G6); el motivo, de 5 a 200 caracteres, queda en la cortesía y en su historial.
 */
export interface CortesiaDeLaCarga {
  plan: ClaveDePlan;
  motivo: string;
}

/**
 * El cliente de un sitio de muestra: lo crea si no existe, deja sus lugares adicionales como la carga los pide y le asegura su
 * cortesía. Es el único lugar donde las muestras, Casa Benítez y decants crean su cliente, así que es el único que da la cortesía
 * (desde que un sitio sale solo con una suscripción activa, un sitio de muestra sin ella no se vería). Repetir la carga no la duplica.
 */
export async function asegurarCliente(
  payload: Payload,
  datos: { slug: string; nombre: string; lugaresAdicionales: number },
  cortesia: CortesiaDeLaCarga,
): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: datos.slug } }, limit: 1, depth: 0, overrideAccess: true });
  const existente = docs[0];
  const clienta = existente
    ? existente.lugaresAdicionales === datos.lugaresAdicionales
      ? existente
      : await payload.update({ collection: "clientas", id: existente.id, data: { lugaresAdicionales: datos.lugaresAdicionales }, ...OPCIONES_DEL_SISTEMA })
    : await payload.create({
        collection: "clientas",
        data: { ...datos, estaActiva: true, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
        ...OPCIONES_DEL_SISTEMA,
      });
  await asegurarCortesia(payload, clienta.id, cortesia.motivo, { plan: cortesia.plan });
  return clienta;
}

/** El sitio del cliente con su último borrador (es lo que Payload toma como lo guardado al escribir encima), o nada. */
export async function sitioDe(payload: Payload, clienta: Clienta): Promise<Sitio | undefined> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, limit: 1, depth: 0, draft: true, overrideAccess: true });
  return docs[0];
}

/** Cuántas secciones muestra un contenido: las que el contrato trae (solo trae las visibles). */
function visiblesDe(contenido: ContenidoDeSitio): number {
  return contenido.secciones.length;
}

/**
 * El sitio de Rocío, publicado con el contenido de referencia. Lleva `generacion` con su nombre y su marca aunque no nació de
 * la plantilla: sin ella la regla del texto de ejemplo no tendría con qué comparar, y un texto de la plantilla que se colara en
 * `contenidoDeRocio` se publicaría (revisión de la tarea 6, M4; D64). Con ella, la carga misma falla si pasa.
 */
async function cargarElSitioDeRocio(payload: Payload): Promise<Sitio> {
  const { ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeRocio;
  const clienta = await asegurarCliente(payload, {
    slug: contenidoDeRocio.slug,
    nombre: deReferencia.nombre,
    lugaresAdicionales: Math.max(0, visiblesDe(contenidoDeRocio) - LUGARES_INICIALES.marcaPersonal),
  }, CORTESIA_DE_LA_MUESTRA);
  const existente = await sitioDe(payload, clienta);

  // Como en la carga de Sabrina: `urlDelSitio` sale del cliente y `molde` se escribe abajo; las secciones pierden su `id` y
  // su tipo pasa a `blockType`, todas visibles.
  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const archivo = subirArchivosA({ payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS });
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo, nombre: ajustes.nombre, guardado: existente })) as Record<string, unknown>;
  const secciones: unknown[] = [];
  for (const { id: _id, tipo, ...resto } of deReferenciaSecciones) {
    secciones.push({ blockType: tipo, visible: true, ...((await enFormaDePayload(resto, { archivo, nombre: tipo })) as Record<string, unknown>) });
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  if (existente) return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA });
  return payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
}

/** El cliente del sitio en blanco: «Lucía Benítez». */
const EN_BLANCO = { slug: "muestra-en-blanco", nombre: "Lucía Benítez" } as const;

/**
 * El sitio en blanco, en borrador. La primera vez lo crea sin secciones y la plantilla lo llena (el hook de la colección,
 * como cuando Axs crea un sitio desde el panel); las siguientes lo vuelve a la plantilla con un borrador nuevo. Nunca se
 * publica: tiene los textos de ejemplo y le faltan las fotos.
 */
async function cargarElSitioEnBlanco(payload: Payload): Promise<Sitio> {
  const clienta = await asegurarCliente(payload, { ...EN_BLANCO, lugaresAdicionales: 0 }, CORTESIA_DE_LA_MUESTRA);
  const existente = await sitioDe(payload, clienta);
  const generacion = { nombre: EN_BLANCO.nombre, marca: EN_BLANCO.nombre };
  const opciones = { ...OPCIONES_DEL_SISTEMA, draft: true } as const;
  if (!existente) {
    const datos = { clienta: clienta.id, molde: PLANTILLA_MARCA_PERSONAL.molde, nombre: EN_BLANCO.nombre, _status: "draft" };
    return payload.create({ collection: "sitios", data: datos as never, ...opciones });
  }
  const datos = { ...(await datosDeLaPlantilla(PLANTILLA_MARCA_PERSONAL, generacion)), nombre: EN_BLANCO.nombre, generacion, _status: "draft" };
  return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...opciones });
}

/** El tipo de archivo de una foto de la carga, por su extensión: las de prueba son PNG y las fijas de los productos, WebP. */
const TIPOS_DE_FOTO: Readonly<Record<string, string>> = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" };

/**
 * El id de una foto de la carga subida con un nombre de archivo propio (`nombre` más la extensión de `ruta`), subiéndola si ese
 * cliente todavía no tiene una con ese nombre. Así cada producto tiene su medio con su texto alternativo aunque varios usen la
 * misma foto de prueba, y la muestra de perfumes no comparte nombre con la de Rocío: Payload le cambia el nombre a un archivo
 * que ya existe en la colección (de cualquier cliente) y `asegurarMedio`, que busca por nombre, no lo volvería a encontrar.
 *
 * `esIlustrativa` sube la foto marcada como ilustrativa (D40), y solo cuando la carga la crea. Una foto que ya existía con ese nombre
 * (puede ser una real que el cliente subió) no cambia su marca, ni para arriba ni para abajo: marcar o desmarcar es decisión de Axs.
 */
export async function asegurarFotoConNombre(
  destino: DestinoDeLaCarga,
  ruta: string,
  nombre: string,
  textoAlternativo: string,
  esIlustrativa = false,
): Promise<number> {
  const { payload, clientaId, carpeta } = destino;
  const extension = path.extname(ruta).toLowerCase();
  const archivo = `${nombre}${extension}`;
  const { docs } = await payload.find({
    collection: "medios",
    where: { filename: { equals: archivo }, clienta: { equals: clientaId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const existente = docs[0];
  if (existente) {
    if (existente.textoAlternativo === textoAlternativo) return existente.id;
    await payload.update({ collection: "medios", id: existente.id, data: { textoAlternativo }, ...OPCIONES_DEL_SISTEMA });
    return existente.id;
  }
  const contenido = readFileSync(path.join(carpeta, ruta));
  const medio = await payload.create({
    collection: "medios",
    data: { textoAlternativo, clienta: clientaId, ...(esIlustrativa ? { esIlustrativa } : {}) },
    file: { data: contenido, mimetype: TIPOS_DE_FOTO[extension] ?? "application/octet-stream", name: archivo, size: contenido.length },
    ...OPCIONES_DEL_SISTEMA,
  });
  payload.logger.info(`Medio subido: ${archivo} (id: ${medio.id})`);
  return medio.id;
}

/**
 * Los precios y las promociones de los productos de demostración son de diciembre de 2026 (diseño del molde de perfumerías,
 * sección 11). La carga mueve cada día de promoción tantos días después del de hoy como los que tenía después de este, así
 * siempre están vigentes (el 31 de enero queda 61 días después de la carga).
 */
const DIA_DE_LOS_PRECIOS = "2026-12-01";
const UN_DIA_EN_MS = 24 * 60 * 60 * 1000;

/** El día de hoy en Argentina, `AAAA-MM-DD`. */
function hoyEnArgentina(ahora: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

/**
 * El día de promoción del fixture (`AAAA-MM-DD`) corrido desde el día de la carga, guardado como lo guarda el panel (a las 12:00
 * UTC de ese día, D41).
 */
export function diaDePromocionDesde(ahora: Date, dia: string): string {
  const corrimiento = Date.parse(`${dia}T00:00:00Z`) - Date.parse(`${DIA_DE_LOS_PRECIOS}T00:00:00Z`);
  const desde = Date.parse(`${hoyEnArgentina(ahora)}T12:00:00Z`);
  return new Date(desde + Math.round(corrimiento / UN_DIA_EN_MS) * UN_DIA_EN_MS).toISOString();
}

/** Cómo identifica la carga a un producto de un cliente: por su nombre y su casa. */
export function claveDeProducto(nombre: string, casa: string): string {
  return `${nombre}|${casa}`;
}

/** Un producto de demostración en la forma de la colección: activo, con su foto y sus promociones corridas al día de la carga. */
function productoEnFormaDePayload(producto: ProductoDeDemostracion, imagen: number, clienta: number, ahora: Date) {
  return {
    nombre: producto.nombre,
    casa: producto.casa,
    descripcion: producto.descripcion,
    genero: producto.genero.clave,
    familia: producto.familia.clave,
    notas: { ...producto.notas },
    presentaciones: producto.presentaciones.map(({ etiqueta, precio }) => ({
      etiqueta,
      precio: { ...precio, promocionHasta: precio.promocionHasta === null ? null : diaDePromocionDesde(ahora, precio.promocionHasta) },
    })),
    imagen,
    activo: true,
    clienta,
  };
}

/**
 * Crea o actualiza los 18 productos de demostración del cliente (idempotente por cliente, nombre y casa), en el orden del
 * fixture, y devuelve el id de cada uno por su nombre y su casa. La foto de cada uno es la fija de la carpeta del muestrario si
 * ya está (`fotoDeProducto`) o una de las seis de prueba, subida con el slug del producto como nombre. La fija lleva su texto alternativo
 * propio, que describe la foto (D7), y sube marcada como ilustrativa (D40); la de prueba, `Frasco de {nombre}, de {casa}` (D42). `carpeta` es la `public/` de donde salen las fotos (la de la aplicación genérica;
 * otra solo en los tests).
 *
 * `prefijo` va delante del nombre de cada foto (`casa-benitez-lapacho.png`). Lo pedía un segundo cliente con los mismos productos
 * (Casa Benítez, D67, que se quitó; hoy nadie lo pasa): Payload le cambia el nombre a un archivo que ya existe en la colección, de
 * cualquier cliente, y la búsqueda por nombre de `asegurarFotoConNombre` no lo volvería a encontrar, así que cada carga subiría las 18 otra vez. Perfumería Acosta
 * sigue sin prefijo: sus fotos ya se cargaron con ese nombre.
 */
export async function asegurarProductos(payload: Payload, clienta: Clienta, ahora: Date, carpeta: string, prefijo = ""): Promise<Map<string, number>> {
  const destino = { payload, clientaId: clienta.id, carpeta };
  const ids = new Map<string, number>();
  for (const [posicion, producto] of PRODUCTOS_DE_DEMOSTRACION.entries()) {
    const { ruta, esIlustrativa } = fotoDeProducto(producto.slug, `/muestrario/foto-${(posicion % 6) + 1}.png`, carpeta);
    // La foto real dice lo que se ve (D7); la de prueba sigue con el texto de la carga (D42).
    const textoAlternativo = esIlustrativa ? TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES[producto.slug]! : `Frasco de ${producto.nombre}, de ${producto.casa}`;
    const imagen = await asegurarFotoConNombre(destino, ruta, `${prefijo}${producto.slug}`, textoAlternativo, esIlustrativa);
    const datos = productoEnFormaDePayload(producto, imagen, clienta.id, ahora);
    const { docs } = await payload.find({
      collection: "productos",
      where: { clienta: { equals: clienta.id }, nombre: { equals: producto.nombre }, casa: { equals: producto.casa } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const guardado = docs[0]
      ? await payload.update({ collection: "productos", id: docs[0].id, data: datos, ...OPCIONES_DEL_SISTEMA })
      : await payload.create({ collection: "productos", data: datos, ...OPCIONES_DEL_SISTEMA });
    ids.set(claveDeProducto(producto.nombre, producto.casa), guardado.id);
  }
  return ids;
}

/**
 * Una sección del contrato lista para `enFormaDePayload`, para una carga con productos (H5): el catálogo y las promociones
 * pierden sus `productos` (los arma el endpoint con los del cliente) y los de los destacados pasan a los ids de `productos`
 * (por nombre y casa); el tipo va en `blockType` y la sección, visible. Un destacado que no está entre los creados es un
 * defecto del fixture: lanza.
 */
export function seccionParaPayload(seccion: Seccion, productos: ReadonlyMap<string, number>): { blockType: TipoDeSeccion; visible: true } & Record<string, unknown> {
  const { id: _id, tipo, ...resto } = seccion;
  const datos: Record<string, unknown> = { ...resto };
  if (tipo === "catalogo" || tipo === "promociones") delete datos["productos"];
  if (seccion.tipo === "destacados") {
    datos["productos"] = seccion.productos.map((producto) => {
      const id = productos.get(claveDeProducto(producto.nombre, producto.casa));
      if (id === undefined) throw new Error(`El destacado «${producto.nombre}» de ${producto.casa} no está entre los productos de la carga.`);
      return id;
    });
  }
  return { blockType: tipo, visible: true, ...datos };
}

/**
 * Cómo sube la muestra de perfumes las fotos de sus secciones: cada una con el nombre del sitio y de la sección delante
 * (`perfumeria-acosta-portada-foto-2.png`), por lo mismo que las de los productos (`asegurarFotoConNombre`).
 */
export function subirFotosDeLaSeccion(destino: DestinoDeLaCarga, prefijo: string): (archivo: ArchivoDelContrato) => Promise<number> {
  return (archivo) => {
    if (!esFoto(archivo)) throw new Error(`La muestra de perfumes no sube videos (${archivo.url}).`);
    return asegurarFotoConNombre(destino, archivo.url, `${prefijo}-${path.basename(archivo.url, path.extname(archivo.url))}`, archivo.textoAlternativo);
  };
}

/**
 * El sitio de Perfumería Acosta, publicado (D42): primero los productos y después el sitio, con `generacion` para que la regla
 * del texto de ejemplo lo mire, como el de Rocío. Sus secciones entran en los lugares del molde: sin lugares adicionales.
 */
async function cargarElSitioDeAcosta(payload: Payload, ahora: Date, carpetaDeLosProductos: string): Promise<Sitio> {
  const { ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeAcosta;
  const clienta = await asegurarCliente(payload, {
    slug: contenidoDeAcosta.slug,
    nombre: deReferencia.nombre,
    lugaresAdicionales: Math.max(0, visiblesDe(contenidoDeAcosta) - LUGARES_INICIALES.perfumes),
  }, CORTESIA_DE_LA_MUESTRA);
  const productos = await asegurarProductos(payload, clienta, ahora, carpetaDeLosProductos);
  const existente = await sitioDe(payload, clienta);

  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const destino = { payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS };
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo: subirFotosDeLaSeccion(destino, contenidoDeAcosta.slug), nombre: ajustes.nombre, guardado: existente })) as Record<string, unknown>;
  const secciones: unknown[] = [];
  for (const seccion of deReferenciaSecciones) {
    const archivo = subirFotosDeLaSeccion(destino, `${contenidoDeAcosta.slug}-${seccion.tipo}`);
    secciones.push(await enFormaDePayload(seccionParaPayload(seccion, productos), { archivo, nombre: seccion.tipo }));
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  if (existente) return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA });
  return payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
}

/**
 * Un producto de demostración de comercios en la forma de la colección: activo, con su foto, su categoría y sus promociones corridas al
 * día de la carga, sin datos de perfume. La marca y el nombre de una opción única pueden ir vacíos (el molde no los pide).
 */
function productoDeComerciosEnFormaDePayload(producto: ProductoDeDemostracionDeComercios, imagen: number, clienta: number, ahora: Date) {
  return {
    nombre: producto.nombre,
    casa: producto.casa,
    categoria: producto.categoria,
    descripcion: producto.descripcion,
    genero: null,
    familia: null,
    notas: { salida: null, corazon: null, fondo: null },
    presentaciones: producto.presentaciones.map(({ etiqueta, precio }) => ({
      etiqueta,
      precio: { ...precio, promocionHasta: precio.promocionHasta === null ? null : diaDePromocionDesde(ahora, precio.promocionHasta) },
    })),
    imagen,
    activo: true,
    clienta,
  };
}

/**
 * Crea o actualiza los diez productos de demostración de Tienda Costanera (idempotente por cliente, nombre y marca), en el orden del
 * fixture, y devuelve el id de cada uno por su nombre y su marca. La foto de cada uno es la real de `muestrario/comercios/` si está
 * (`fotoDeProducto`) o una de las seis de prueba, subida con el slug del producto como nombre y el texto alternativo
 * `{nombre}, {categoría}`, el mismo que trae el fixture; ninguna se marca como ilustrativa. Lee y escribe con `req`, la petición en la
 * que la carga anota el molde del sitio cuando el sitio todavía no existe (`cargarElSitioDeCostanera`).
 */
async function asegurarProductosDeComercios(req: PayloadRequest, clienta: Clienta, ahora: Date, carpeta: string): Promise<Map<string, number>> {
  const { payload } = req;
  const destino = { payload, clientaId: clienta.id, carpeta };
  const opciones = { depth: 0, overrideAccess: true, req } as const;
  const { docs: guardados } = await payload.find({ collection: "productos", where: { clienta: { equals: clienta.id } }, limit: 100, pagination: false, ...opciones });
  const ids = new Map<string, number>();
  for (const [posicion, producto] of PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.entries()) {
    const { ruta, esIlustrativa } = fotoDeProducto(producto.slug, `/muestrario/foto-${(posicion % 6) + 1}.png`, carpeta, "comercios");
    const imagen = await asegurarFotoConNombre(destino, ruta, producto.slug, `${producto.nombre}, ${producto.categoria.toLowerCase()}`, esIlustrativa);
    const datos = productoDeComerciosEnFormaDePayload(producto, imagen, clienta.id, ahora);
    // La marca vacía puede volver nula de la base: se comparan las dos como vacías.
    const existente = guardados.find((guardado) => claveDeProducto(guardado.nombre, guardado.casa ?? "") === claveDeProducto(producto.nombre, producto.casa));
    const guardado = existente
      ? await payload.update({ collection: "productos", id: existente.id, data: datos, ...opciones })
      : await payload.create({ collection: "productos", data: datos, ...opciones });
    ids.set(claveDeProducto(producto.nombre, producto.casa), guardado.id);
  }
  return ids;
}

/**
 * El sitio de Tienda Costanera, publicado (DP8 del molde de comercios), como el de Acosta: primero los productos y después el sitio,
 * con `generacion` para que la regla del texto de ejemplo lo mire. Sus secciones entran en los lugares del molde.
 *
 * La primera vez, sus productos nacen antes que su sitio: las reglas de `productos` que dependen del molde (la marca, el nombre de la
 * opción, el género y la familia, los datos de perfume) leen el molde del sitio del cliente de la base y, sin sitio, lo juzgarían como
 * perfumes. Como el hook de la plantilla (D14), la carga le anota a la petición el molde del sitio que va a guardar mientras crea los
 * productos (`conElMoldeDelSitioQueNace`). Si el sitio ya existe, no anota nada: el molde sale de la base.
 */
export async function cargarElSitioDeCostanera(
  payload: Payload,
  { ahora = new Date(), carpetaDeLosProductos = DIR_PUBLIC_GENERICOS }: OpcionesDeLaMuestra = {},
): Promise<Sitio> {
  const { ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeCostanera;
  const clienta = await asegurarCliente(payload, {
    slug: contenidoDeCostanera.slug,
    nombre: deReferencia.nombre,
    lugaresAdicionales: Math.max(0, visiblesDe(contenidoDeCostanera) - LUGARES_INICIALES.comercios),
  }, CORTESIA_DE_LA_MUESTRA);
  const existente = await sitioDe(payload, clienta);
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const crearLosProductos = () => asegurarProductosDeComercios(req, clienta, ahora, carpetaDeLosProductos);
  const productos = existente ? await crearLosProductos() : await conElMoldeDelSitioQueNace(req, clienta.id, deReferencia.molde, crearLosProductos);

  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const destino = { payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS };
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo: subirFotosDeLaSeccion(destino, contenidoDeCostanera.slug), nombre: ajustes.nombre, guardado: existente })) as Record<string, unknown>;
  const secciones: unknown[] = [];
  for (const seccion of deReferenciaSecciones) {
    const archivo = subirFotosDeLaSeccion(destino, `${contenidoDeCostanera.slug}-${seccion.tipo}`);
    secciones.push(await enFormaDePayload(seccionParaPayload(seccion, productos), { archivo, nombre: seccion.tipo }));
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  if (existente) return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA });
  return payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
}

/** Lo que una carga puede cambiar: el día desde el que se corren las promociones y la carpeta de las fotos de los productos. */
export interface OpcionesDeLaMuestra {
  ahora?: Date;
  /** La `public/` de donde salen las fotos de los productos (la de prueba y la fija). Por omisión, la de la aplicación genérica. */
  carpetaDeLosProductos?: string;
}

/** Carga los sitios de muestra de los moldes genéricos y devuelve lo guardado de cada uno. */
export async function cargarSitiosDeMuestra(
  payload: Payload,
  { ahora = new Date(), carpetaDeLosProductos = DIR_PUBLIC_GENERICOS }: OpcionesDeLaMuestra = {},
): Promise<{ deMuestra: Sitio; enBlanco: Sitio; dePerfumes: Sitio }> {
  const deMuestra = await cargarElSitioDeRocio(payload);
  payload.logger.info(`Sitio de muestra de Rocío Villalba publicado (sitio ${deMuestra.id})`);
  const enBlanco = await cargarElSitioEnBlanco(payload);
  payload.logger.info(`Sitio en blanco de Lucía Benítez en borrador (sitio ${enBlanco.id})`);
  const dePerfumes = await cargarElSitioDeAcosta(payload, ahora, carpetaDeLosProductos);
  payload.logger.info(`Sitio de muestra de Perfumería Acosta publicado (sitio ${dePerfumes.id})`);
  return { deMuestra, enBlanco, dePerfumes };
}
