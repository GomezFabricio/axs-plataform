import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { z } from "zod";
import { ESTACIONES, MAXIMO_DE_NOTAS_SIMPLES, MOMENTOS, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeDecants, PRODUCTOS_DE_DECANTS } from "@axs/cms-client/fixtures";
import type { Clienta, Sitio } from "../payload-types";
import { enFormaDePayload } from "../secciones/formaDePayload";
import {
  asegurarCliente,
  asegurarFotoConNombre,
  claveDeProducto,
  diaDePromocionDesde,
  DIR_PUBLIC_GENERICOS,
  OPCIONES_DEL_SISTEMA,
  seccionParaPayload,
  sitioDe,
  subirFotosDeLaSeccion,
} from "./muestra";

/**
 * La carga del sitio de decants, el sitio a medida de un negocio de decants (diseño del sitio de decants, sección 7), después de
 * Casa Benítez en `cms:seed`: el cliente `decants` (D16), sus perfumes y el sitio publicado con `contenidoDeDecants` y el molde
 * `decants`. Va casi en el mismo orden que Casa Benítez (D42 de perfumerías): los perfumes antes que las secciones, que los nombran
 * por su id. La diferencia es que el sitio nace primero, en borrador: sin sitio del molde de decants la colección exige género y
 * familia (D36), y los perfumes del cliente no los tienen.
 *
 * **Los perfumes** salen de una de dos fuentes:
 * - Con una carpeta de fotos provisorias que trae un `catalogo.json` (D35 y D38), los diez perfumes del brief del cliente: cada uno
 *   con su `<slug>.webp` de esa carpeta, subida como ilustrativa (D39), porque es la foto del fabricante y no una propia. La carpeta
 *   está fuera de git (`.superpowers/sdd/decants/fotos-provisorias/`) y se pasa por parámetro: los tests arman la suya. A un perfume
 *   sin su foto en la carpeta le toca el degradé del muestrario, sin marcar.
 * - Sin carpeta o sin el archivo, los diez perfumes inventados de `PRODUCTOS_DE_DECANTS` con los degradés del muestrario (D33), sin
 *   marcar: son una ilustración de relleno, no una foto de la botella de nadie.
 *
 * Ningún perfume lleva foto de prueba ni número de botella: el decant junto a su botella se fotografía de verdad, y D35 pide que
 * una foto provisoria nunca aparezca junto al número. Y la carga marca solo las fotos que crea (D53): una foto que ya existía con
 * ese nombre no cambia su marca.
 *
 * Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Idempotente: repetirla no duplica el cliente,
 * los perfumes, las fotos ni el sitio, y vuelve el sitio al contenido de referencia. Pasar de una fuente a la otra deja inactivos
 * (no borra) los perfumes que ya no son de la fuente elegida, así el catálogo muestra una sola. Las fotos llevan el slug del
 * cliente delante (D67): con el mismo nombre de archivo Payload renombraría las de otro cliente y cada carga las subiría otra vez.
 */

/** La carpeta fuera de git con las fotos provisorias y su `catalogo.json`: la raíz del repositorio y `.superpowers/sdd/decants/...`. */
export const CARPETA_PROVISORIA_POR_OMISION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../.superpowers/sdd/decants/fotos-provisorias");

const ARCHIVO_DEL_CATALOGO = "catalogo.json";

/** Lo que una carga puede cambiar: el día desde el que se corren las promociones y la carpeta de las fotos provisorias. */
export interface OpcionesDeDecants {
  ahora?: Date;
  /** La carpeta de las fotos provisorias y su `catalogo.json`. Por omisión, la de siempre; con `null` no se mira (los tests). */
  carpetaProvisoria?: string | null;
}

/**
 * Un perfume del `catalogo.json` (D38): lo que el brief dice de cada uno. El `slug` es el nombre de su foto (`<slug>.webp`), así que
 * no puede salir de la carpeta. `montoDeCincoMl` es el precio del decant de 5 ml, el único que el cliente ya fijó.
 */
const PerfumeDelArchivoSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Va en minúsculas, sin tildes y con guiones: es el nombre de la foto."),
    nombre: z.string().min(1).max(60),
    casa: z.string().min(1).max(40),
    notasSimples: z.array(z.string().min(1).max(24)).max(MAXIMO_DE_NOTAS_SIMPLES),
    paraCuando: z.object({
      momentos: z.array(z.enum(MOMENTOS)),
      estaciones: z.array(z.enum(ESTACIONES)),
      frase: z.string().min(1).max(60).nullable(),
    }),
    activo: z.boolean(),
    montoDeCincoMl: z.number().int().positive(),
  })
  .strict();

const CatalogoProvisorioSchema = z.array(PerfumeDelArchivoSchema).min(1);

/** Un perfume a cargar, venga del archivo o de los datos de prueba. */
interface PerfumeACargar {
  slug: string;
  nombre: string;
  casa: string;
  descripcion: string | null;
  genero: string | null;
  familia: string | null;
  notasSimples: readonly string[];
  momentos: readonly string[];
  estaciones: readonly string[];
  frase: string | null;
  presentaciones: ReadonlyArray<{ etiqueta: string; monto: number | null }>;
  activo: boolean;
  /** De dónde se sube su foto: la carpeta, la ruta dentro de ella y si es ilustrativa. */
  foto: { carpeta: string; ruta: string; esIlustrativa: boolean };
}

/** El `catalogo.json` de la carpeta, validado, o `null` si no hay carpeta o no tiene el archivo. Uno que no sirve frena la carga. */
function leerElCatalogoProvisorio(carpeta: string): z.infer<typeof CatalogoProvisorioSchema> | null {
  const archivo = path.join(carpeta, ARCHIVO_DEL_CATALOGO);
  if (!existsSync(archivo)) return null;
  let contenido: unknown;
  try {
    contenido = JSON.parse(readFileSync(archivo, "utf8"));
  } catch (error) {
    throw new Error(`El ${ARCHIVO_DEL_CATALOGO} de ${carpeta} no es un JSON válido: ${error instanceof Error ? error.message : String(error)}`);
  }
  const resultado = CatalogoProvisorioSchema.safeParse(contenido);
  if (!resultado.success) {
    const detalle = resultado.error.issues.map((problema) => `${problema.path.join(".") || "(todo el archivo)"}: ${problema.message}`).join("; ");
    throw new Error(`El ${ARCHIVO_DEL_CATALOGO} de ${carpeta} no cumple lo esperado: ${detalle}`);
  }
  return resultado.data;
}

/** Los diez perfumes del archivo, cada uno con su `<slug>.webp` de la carpeta (marcada) o, si no está, el degradé del muestrario. */
function perfumesDelArchivo(catalogo: z.infer<typeof CatalogoProvisorioSchema>, carpeta: string): PerfumeACargar[] {
  return catalogo.map((perfume, posicion) => {
    const ruta = `${perfume.slug}.webp`;
    return {
      slug: perfume.slug,
      nombre: perfume.nombre,
      casa: perfume.casa,
      descripcion: null,
      // El género y la familia son pendientes del cliente (sección 20): el molde los deja opcionales.
      genero: null,
      familia: null,
      notasSimples: perfume.notasSimples,
      momentos: perfume.paraCuando.momentos,
      estaciones: perfume.paraCuando.estaciones,
      frase: perfume.paraCuando.frase,
      presentaciones: [{ etiqueta: "decant de 5 ml", monto: perfume.montoDeCincoMl }],
      activo: perfume.activo,
      foto: existsSync(path.join(carpeta, ruta)) ? { carpeta, ruta, esIlustrativa: true } : degrade(posicion),
    };
  });
}

/** Los diez perfumes inventados con los degradés del muestrario de la aplicación genérica. */
function perfumesDePrueba(): PerfumeACargar[] {
  return PRODUCTOS_DE_DECANTS.map((producto, posicion) => ({
    slug: producto.slug,
    nombre: producto.nombre,
    casa: producto.casa,
    descripcion: producto.descripcion,
    genero: producto.genero?.clave ?? null,
    familia: producto.familia?.clave ?? null,
    notasSimples: producto.notasSimples,
    momentos: producto.paraCuando.momentos.map(({ clave }) => clave),
    estaciones: producto.paraCuando.estaciones.map(({ clave }) => clave),
    frase: producto.paraCuando.frase,
    presentaciones: producto.presentaciones.map(({ etiqueta, precio }) => ({ etiqueta, monto: precio.monto })),
    activo: true,
    foto: degrade(posicion),
  }));
}

/** El degradé de respaldo del muestrario que le toca al perfume de esa posición: una de las seis fotos de prueba, sin marcar. */
function degrade(posicion: number): PerfumeACargar["foto"] {
  return { carpeta: DIR_PUBLIC_GENERICOS, ruta: `/muestrario/foto-${(posicion % 6) + 1}.png`, esIlustrativa: false };
}

/** Un perfume en la forma de la colección: sin foto de prueba ni número de botella, y con las fechas de promoción que no tiene. */
function perfumeEnFormaDePayload(perfume: PerfumeACargar, imagen: number, clienta: number) {
  return {
    nombre: perfume.nombre,
    casa: perfume.casa,
    descripcion: perfume.descripcion,
    genero: perfume.genero,
    familia: perfume.familia,
    notasSimples: perfume.notasSimples.map((nota) => ({ nota })),
    paraCuando: { momentos: [...perfume.momentos], estaciones: [...perfume.estaciones], frase: perfume.frase },
    presentaciones: perfume.presentaciones.map(({ etiqueta, monto }) => ({
      etiqueta,
      precio: { monto, desde: false, promocional: null, promocionHasta: null },
    })),
    imagen,
    activo: perfume.activo,
    clienta,
  } as never;
}

/**
 * Crea o actualiza los perfumes del cliente (idempotente por cliente, nombre y casa), en el orden dado, y devuelve el id de cada
 * uno por su nombre y su casa. La foto de cada uno sube con el slug del cliente delante y el texto alternativo
 * `Frasco de {nombre}, de {casa}`, marcada o no según de dónde salga. Después deja inactivos los perfumes del cliente que no están
 * entre estos (los de la otra fuente), sin borrar nada.
 */
async function asegurarLosPerfumes(payload: Payload, clienta: Clienta, perfumes: readonly PerfumeACargar[]): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const perfume of perfumes) {
    const destino = { payload, clientaId: clienta.id, carpeta: perfume.foto.carpeta };
    const imagen = await asegurarFotoConNombre(destino, perfume.foto.ruta, `${clienta.slug}-${perfume.slug}`, `Frasco de ${perfume.nombre}, de ${perfume.casa}`, perfume.foto.esIlustrativa);
    const datos = perfumeEnFormaDePayload(perfume, imagen, clienta.id);
    const { docs } = await payload.find({
      collection: "productos",
      where: { clienta: { equals: clienta.id }, nombre: { equals: perfume.nombre }, casa: { equals: perfume.casa } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const guardado = docs[0]
      ? await payload.update({ collection: "productos", id: docs[0].id, data: datos, ...OPCIONES_DEL_SISTEMA })
      : await payload.create({ collection: "productos", data: datos, ...OPCIONES_DEL_SISTEMA });
    ids.set(claveDeProducto(perfume.nombre, perfume.casa), guardado.id);
  }
  const deLaCarga = new Set(ids.values());
  const { docs: delCliente } = await payload.find({
    collection: "productos",
    where: { clienta: { equals: clienta.id }, activo: { not_equals: false } },
    limit: 200,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  for (const producto of delCliente) {
    if (!deLaCarga.has(producto.id)) await payload.update({ collection: "productos", id: producto.id, data: { activo: false }, ...OPCIONES_DEL_SISTEMA });
  }
  return ids;
}

/** El id de un perfume de la carga, por su nombre y su casa. Uno que no está es un defecto del fixture: lanza. */
function idDe(perfumes: ReadonlyMap<string, number>, perfume: { nombre: string; casa: string }): number {
  const id = perfumes.get(claveDeProducto(perfume.nombre, perfume.casa));
  if (id === undefined) throw new Error(`«${perfume.nombre}» de ${perfume.casa} no está entre los perfumes de la carga.`);
  return id;
}

/**
 * Una sección de «Botella Abierta» lista para `enFormaDePayload`. Las de catálogo como en la muestra de perfumes
 * (`seccionParaPayload`), con lo que el contrato no entrega: el catálogo guarda `presentacionesSinPrecio: "ocultar"` (sección 8.4,
 * y el molde lo extiende a todo el sitio, D22). Los combos nombran sus perfumes por su id y llevan su promoción corrida desde el
 * día de la carga; sin los perfumes del fixture (la carga con las fotos provisorias) la sección nace oculta y sin ningún combo.
 */
export function seccionDeDecantsParaPayload(
  seccion: Seccion,
  perfumes: ReadonlyMap<string, number>,
  { ahora, conCombos }: { ahora: Date; conCombos: boolean },
): { blockType: TipoDeSeccion; visible: boolean } & Record<string, unknown> {
  const datos = seccionParaPayload(seccion, perfumes) as { blockType: TipoDeSeccion; visible: boolean } & Record<string, unknown>;
  if (seccion.tipo === "catalogo") datos["presentacionesSinPrecio"] = "ocultar";
  if (seccion.tipo === "decantsCombos") {
    datos["combos"] = conCombos
      ? seccion.combos.map(({ productos, precio, ...combo }) => ({
          ...combo,
          productos: productos.map((producto) => idDe(perfumes, producto)),
          precio: { ...precio, promocionHasta: precio.promocionHasta === null ? null : diaDePromocionDesde(ahora, precio.promocionHasta) },
        }))
      : [];
    datos.visible = conCombos;
  }
  return datos;
}

/** Carga el sitio de decants y devuelve su sitio guardado. */
export async function cargarElSitioDeDecants(
  payload: Payload,
  { ahora = new Date(), carpetaProvisoria = CARPETA_PROVISORIA_POR_OMISION }: OpcionesDeDecants = {},
): Promise<Sitio> {
  const { slug, ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeDecants;

  const delArchivo = carpetaProvisoria === null ? null : leerElCatalogoProvisorio(carpetaProvisoria);
  if (carpetaProvisoria !== null && delArchivo === null) {
    payload.logger.info(`Sin fotos provisorias en ${carpetaProvisoria}: el sitio de decants se carga con los productos de prueba.`);
  }
  const perfumesACargar = delArchivo === null ? perfumesDePrueba() : perfumesDelArchivo(delArchivo, carpetaProvisoria!);

  // Un sitio a medida no tiene lugares del plan (`lugaresDelSitio`): el cliente no necesita adicionales.
  const clienta = await asegurarCliente(
    payload,
    { slug, nombre: deReferencia.nombre, lugaresAdicionales: 0 },
    { plan: "aMedida", motivo: "Sitio de decants cargado por la carga inicial" },
  );
  // El sitio nace antes que los perfumes, a diferencia de Casa Benítez: el molde de decants deja los perfumes sin género ni familia
  // (D36), y la colección lo juzga por el molde del sitio del cliente; un cliente sin sitio los necesita. Nace como lo crea Axs desde
  // el panel, en borrador y con la plantilla, y más abajo se lo vuelve a guardar publicado con las secciones de referencia.
  if (!(await sitioDe(payload, clienta))) {
    const nuevo = { clienta: clienta.id, molde: deReferencia.molde, nombre: deReferencia.nombre, _status: "draft" };
    await payload.create({ collection: "sitios", data: nuevo as never, ...OPCIONES_DEL_SISTEMA, draft: true });
  }
  const perfumes = await asegurarLosPerfumes(payload, clienta, perfumesACargar);
  const existente = await sitioDe(payload, clienta);

  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const destino = { payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS };
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo: subirFotosDeLaSeccion(destino, slug), nombre: ajustes.nombre, guardado: existente })) as Record<
    string,
    unknown
  >;
  // Los combos de muestra nombran los perfumes inventados: con los del archivo no hay con qué armarlos.
  const conCombos = delArchivo === null;
  const secciones: unknown[] = [];
  for (const seccion of deReferenciaSecciones) {
    const archivo = subirFotosDeLaSeccion(destino, `${slug}-${seccion.tipo}`);
    secciones.push(await enFormaDePayload(seccionDeDecantsParaPayload(seccion, perfumes, { ahora, conCombos }), { archivo, nombre: seccion.tipo }));
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  const sitio = existente
    ? await payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA })
    : await payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
  payload.logger.info(`Sitio de decants publicado (sitio ${sitio.id})`);
  return sitio;
}
