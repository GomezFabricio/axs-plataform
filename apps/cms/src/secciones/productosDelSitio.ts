import type { PayloadRequest, Where } from "payload";
import { anclasDeProductos, vocabularioDeProducto } from "@axs/cms-client";
import type { Clienta, Producto } from "../payload-types";
import { idDeRelacion } from "../permisos/persona";
import { ID_MAXIMO } from "./reglas/referencias";

/**
 * Los productos que pueden mostrar las secciones de un sitio (DP9 y D33 del molde de perfumerías). Los llaman, antes de armar el
 * contenido, el endpoint de lo publicado, la vista previa de la pestaña y la vista al costado, y el resultado viaja en
 * `ContextoDeArmado.productos`: el armado es síncrono y no lee la base.
 *
 * Aislamiento: se buscan **siempre** con el cliente del sitio leído de la base, nunca con un id que venga solo en un bloque ni
 * con lo que mande el navegador; los ids de una sección (los destacados) solo eligen entre los de ese cliente. Un sitio sin
 * cliente (borrar un cliente deja su sitio y sus productos con `clienta` en `null`) no tiene productos: un filtro con `null`
 * entregaría los huérfanos de otros.
 */

type Bloque = { blockType: string; variante?: unknown; visible?: boolean | null; productos?: unknown; producto?: unknown; diapositivas?: unknown; combos?: unknown };

/** Cuántos ids de una sección se buscan como mucho: un sitio elige unos pocos; más no es una persona editando. */
const MAXIMO_DE_IDS = 50;

/** Las secciones que muestran todos los productos del cliente. */
const CON_TODOS_LOS_PRODUCTOS = ["catalogo", "promociones"];

/**
 * Los productos que eligió una sección que nombra productos: los destacados, los tres perfumes de cada combo, las diapositivas de la
 * pasarela y el producto estrella (los dos de lujo, tarea 6 del molde de perfumerías) y el producto del giro de la portada (solo
 * con la variante `giro`, tarea 3 del rediseño de los sitios). Cualquier otra, ninguno.
 */
function elegidosPor(bloque: Bloque): unknown[] {
  switch (bloque.blockType) {
    case "destacados":
      return Array.isArray(bloque.productos) ? bloque.productos : [];
    case "decantsCombos":
      return Array.isArray(bloque.combos)
        ? bloque.combos.flatMap((combo: unknown) => (typeof combo === "object" && combo !== null && Array.isArray((combo as { productos?: unknown }).productos) ? (combo as { productos: unknown[] }).productos : []))
        : [];
    case "pasarelaDeProductos":
      return Array.isArray(bloque.diapositivas)
        ? bloque.diapositivas.map((diapositiva: unknown) => (typeof diapositiva === "object" && diapositiva !== null ? (diapositiva as { producto?: unknown }).producto : undefined))
        : [];
    case "productoEstrella":
      return [bloque.producto];
    case "portada":
      return bloque.variante === "giro" ? [bloque.producto] : [];
    default:
      return [];
  }
}

/** Un id que puede existir en la base: un entero que entra en la columna. Otro (un texto, `1.5`, uno enorme) no existe. */
function idPosible(valor: unknown): number | undefined {
  const id = idDeRelacion(valor);
  return id !== undefined && Number.isInteger(id) && id > 0 && id <= ID_MAXIMO ? id : undefined;
}

/**
 * Las condiciones de los productos que un sitio puede mostrar: del cliente y activos (un producto sin `activo` guardado cuenta
 * como activo, como en la regla de la foto de la colección); con `publico`, además sin los de ejemplo y con una foto del mismo
 * cliente (una que se mudó a otro cliente no cuenta). Las usan la búsqueda y la cuenta de la regla del catálogo, así las dos
 * deciden lo mismo: un catálogo que la regla deja publicar no sale vacío.
 */
export function condicionesDeLosProductos(clienta: number, publico: boolean): Where {
  const condiciones: Where[] = [
    { clienta: { equals: clienta } },
    { or: [{ activo: { equals: true } }, { activo: { exists: false } }] },
  ];
  if (publico) {
    condiciones.push(
      { or: [{ deEjemplo: { equals: false } }, { deEjemplo: { exists: false } }] },
      { imagen: { exists: true } },
      { "imagen.clienta": { equals: clienta } },
    );
  }
  return { and: condiciones };
}

/** ¿La foto poblada de un producto es de ese cliente? Una que se mudó a otro cliente no lo es. */
function fotoDelCliente(imagen: Producto["imagen"], clienta: number): boolean {
  return typeof imagen === "object" && imagen !== null && idDeRelacion(imagen.clienta) === clienta;
}

/**
 * Los productos del cliente del sitio, activos, en el orden del panel (`_order`), con la foto poblada. Con `publico`, además sin
 * los de ejemplo y con una foto del mismo cliente (la vista previa los muestra a todos, con silueta si falta la foto); el cliente
 * del producto y el de la foto se vuelven a mirar sobre lo que trajo la base, como segunda barrera. Con
 * `ids`, solo esos y en ese orden, sin repetir. Se leen con la API local y sin acceso (es el sistema armando un sitio), con la
 * petición de quien llama.
 */
export async function productosDelSitio(
  req: PayloadRequest,
  sitio: { clienta?: number | Clienta | null },
  opciones: { publico: boolean; ids?: readonly unknown[] },
): Promise<Producto[]> {
  const clienta = idDeRelacion(sitio.clienta);
  if (clienta === undefined) return [];

  let ids: number[] | undefined;
  let where = condicionesDeLosProductos(clienta, opciones.publico);
  if (opciones.ids !== undefined) {
    ids = [...new Set(opciones.ids.map(idPosible).filter((id): id is number => id !== undefined))].slice(0, MAXIMO_DE_IDS);
    if (ids.length === 0) return [];
    where = { and: [where, { id: { in: ids } }] };
  }

  const { docs } = await req.payload.find({
    collection: "productos",
    where,
    sort: "_order",
    depth: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  const delCliente = docs.filter((producto) => idDeRelacion(producto.clienta) === clienta && (!opciones.publico || fotoDelCliente(producto.imagen, clienta)));
  if (ids === undefined) return delCliente;
  const porId = new Map(delCliente.map((producto) => [producto.id, producto]));
  return ids.flatMap((id) => porId.get(id) ?? []);
}

/**
 * El ancla de cada perfume del cliente del sitio (`#perfume/<ancla>`), por su id, calculada con **todos** sus productos, activos o
 * no, de ejemplo o no, por id ascendente (`anclasDeProductos`): el de id más bajo se queda con la forma sin sufijo y ni reordenar
 * ni desactivar otro cambia el ancla de nadie, así un enlace compartido sigue abriendo el mismo perfume y la vitrina y la
 * pasarela dicen lo mismo. Viaja en `ContextoDeArmado.anclas`. Sin cliente, ninguna. Solo lee casa y nombre. Un nombre que no deja
 * ancla usa la palabra de reserva del molde del sitio (`producto` en comercios; sin molde, `perfume`).
 */
export async function anclasDelSitio(req: PayloadRequest, sitio: { clienta?: number | Clienta | null; molde?: unknown }): Promise<ReadonlyMap<number, string>> {
  const clienta = idDeRelacion(sitio.clienta);
  if (clienta === undefined) return new Map();
  const { docs } = await req.payload.find({
    collection: "productos",
    where: { clienta: { equals: clienta } },
    sort: "id",
    select: { casa: true, nombre: true },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return anclasDeProductos(
    docs.map(({ id, casa, nombre }) => ({ id, nombre, casa: casa ?? "" })),
    vocabularioDeProducto(sitio.molde).reservaDelAncla,
  );
}

/**
 * Los productos que necesitan las secciones que se van a mostrar: todos si hay un catálogo o unas promociones; si no, los que
 * eligieron los destacados y las de lujo; si no hay ninguna sección con productos, ninguno (sin pedir nada a la base).
 */
export async function productosParaLasSecciones(
  req: PayloadRequest,
  sitio: { clienta?: number | Clienta | null },
  bloques: readonly Bloque[],
  opciones: { publico: boolean },
): Promise<Producto[]> {
  if (bloques.some((bloque) => CON_TODOS_LOS_PRODUCTOS.includes(bloque.blockType))) return productosDelSitio(req, sitio, opciones);
  const elegidos = bloques.flatMap(elegidosPor).filter((elegido) => elegido !== undefined && elegido !== null);
  if (elegidos.length === 0) return [];
  return productosDelSitio(req, sitio, { ...opciones, ids: elegidos });
}
