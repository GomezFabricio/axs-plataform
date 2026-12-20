import type { Payload, PayloadRequest } from "payload";
import {
  PLANTILLAS,
  textosDeEjemploDelProducto,
  type ClaveMolde,
  type GeneracionDelSitio,
  type Plantilla,
  type TextoDeUnProducto,
} from "@axs/cms-client";
import { idDeRelacion } from "../../permisos/persona";
import { lugaresDelSitio } from "../lugares";
import { condicionesDeLosProductos } from "../productosDelSitio";

/**
 * Lo que las reglas de publicación necesitan saber y no está en el documento (DP4): los lugares del plan del sitio,
 * que salen del parámetro de su molde y del cliente, y con qué comparar los textos de ejemplo: la plantilla del molde y
 * la generación del sitio. Lo arma `armarContextoDePublicacion`, que lee la base, para que
 * `incumplimientosDePublicacion` y `avisosDeVistaPrevia` sigan siendo funciones puras.
 */
export interface ContextoDePublicacion {
  /** Cuántas secciones puede mostrar el sitio; `null` si su molde no tiene límite (un sitio a medida). */
  lugares: number | null;
  /** La plantilla del molde del sitio; `null` si su molde no tiene (Sabrina). */
  plantilla: Plantilla | null;
  /** Con qué nombre y qué marca se generó el sitio; `null` si no se generó con la plantilla (se creó con secciones). */
  generacion: GeneracionDelSitio | null;
  /**
   * Cuántos productos del cliente del sitio vería el público (activos, sin los de ejemplo y con una foto del mismo cliente): los
   * que mostraría un catálogo. Sin el dato, ninguno: la regla del catálogo falla cerrada.
   */
  productosActivos?: number;
  /**
   * Los nombres de los productos de ejemplo activos del cliente del sitio, en el orden del panel (D49 del molde de perfumerías).
   * Sin el dato, ninguno: la barrera que no falla es la del endpoint, que nunca entrega un producto de ejemplo.
   */
  productosDeEjemplo?: readonly string[];
  /**
   * Los productos activos del cliente que ya no son de ejemplo pero conservan la casa, la descripción o una nota de uno de
   * ejemplo (D72): el nombre de cada uno y qué texto. Sin el dato, ninguno.
   */
  productosConTextoDeEjemplo?: ReadonlyArray<{ nombre: string; texto: TextoDeUnProducto }>;
}

function plantillaDe(molde: unknown): Plantilla | null {
  return typeof molde === "string" && Object.hasOwn(PLANTILLAS, molde) ? (PLANTILLAS[molde as ClaveMolde] ?? null) : null;
}

/** La generación guardada en el documento: los dos textos, o `null` (un sitio sin generación la tiene con los dos vacíos). */
function generacionDe(valor: unknown): GeneracionDelSitio | null {
  if (typeof valor !== "object" || valor === null) return null;
  const { nombre, marca } = valor as Record<string, unknown>;
  return typeof nombre === "string" && typeof marca === "string" ? { nombre, marca } : null;
}

/**
 * El contexto de un documento de `sitios` (lo guardado con el cambio encima): sus lugares, la plantilla de su molde y su
 * generación. Lee como sistema y con la petición de quien llama, así comparte su transacción. La generación sale del
 * documento: ninguna persona del cliente la cambia (acceso de campo de `generacion`).
 */
export async function armarContextoDePublicacion(
  payload: Payload,
  datos: Record<string, unknown>,
  req?: PayloadRequest,
): Promise<ContextoDePublicacion> {
  return {
    lugares: await lugaresDelSitio(payload, { molde: datos["molde"], clienta: datos["clienta"] }, req),
    plantilla: plantillaDe(datos["molde"]),
    generacion: generacionDe(datos["generacion"]),
    productosActivos: await contarProductosActivos(payload, datos["clienta"], req),
    productosDeEjemplo: await nombresDeLosProductosDeEjemplo(payload, datos["clienta"], req),
    productosConTextoDeEjemplo: await productosConTextoDeEjemplo(payload, datos["clienta"], req),
  };
}

/**
 * Los productos activos del cliente que no son de ejemplo y conservan un texto de uno de ejemplo, en el orden del panel. Se
 * leen todos los activos (como mucho, el máximo de productos) con sus textos: la comparación no distingue espacios en las puntas,
 * y eso no lo hace una consulta por igualdad.
 */
async function productosConTextoDeEjemplo(
  payload: Payload,
  clienta: unknown,
  req?: PayloadRequest,
): Promise<Array<{ nombre: string; texto: TextoDeUnProducto }>> {
  const id = idDeRelacion(clienta);
  if (id === undefined) return [];
  const { docs } = await payload.find({
    collection: "productos",
    where: { and: [condicionesDeLosProductos(id, false), { or: [{ deEjemplo: { equals: false } }, { deEjemplo: { exists: false } }] }] },
    sort: "_order",
    depth: 0,
    pagination: false,
    select: { nombre: true, casa: true, descripcion: true, notas: true },
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  return docs.flatMap((producto) => textosDeEjemploDelProducto(producto).map((texto) => ({ nombre: producto.nombre, texto })));
}

/** Los nombres de los productos de ejemplo activos del cliente, en el orden del panel. Sin cliente, ninguno. */
async function nombresDeLosProductosDeEjemplo(payload: Payload, clienta: unknown, req?: PayloadRequest): Promise<string[]> {
  const id = idDeRelacion(clienta);
  if (id === undefined) return [];
  const { docs } = await payload.find({
    collection: "productos",
    where: { and: [condicionesDeLosProductos(id, false), { deEjemplo: { equals: true } }] },
    sort: "_order",
    depth: 0,
    pagination: false,
    select: { nombre: true },
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  return docs.map((producto) => producto.nombre);
}

/** Los productos que vería el público del cliente, con las mismas condiciones que la búsqueda del armado. Sin cliente, ninguno. */
async function contarProductosActivos(payload: Payload, clienta: unknown, req?: PayloadRequest): Promise<number> {
  const id = idDeRelacion(clienta);
  if (id === undefined) return 0;
  const { totalDocs } = await payload.count({ collection: "productos", where: condicionesDeLosProductos(id, true), overrideAccess: true, ...(req ? { req } : {}) });
  return totalDocs;
}
