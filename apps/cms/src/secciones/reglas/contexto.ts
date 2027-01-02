import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import {
  PLANTILLAS,
  textosDeEjemploDelProducto,
  type ClaveMoldeVigente,
  type GeneracionDelSitio,
  type Plantilla,
  type TextoDeUnProducto,
} from "@axs/cms-client";
import { empiezaAlPublicar } from "../../cobros/dominio/estados";
import { disenoPagado } from "../../cobros/servicios/cobroUnico";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { puede } from "../../permisos/motor";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { lugaresDelSitio } from "../lugares";
import { presentacionConMonto } from "../contrato/productos";
import { condicionesDeLosProductos } from "../productosDelSitio";
import { advertenciasDePublicacion } from "./publicacion";
import { CAMPOS_DEL_SITIO, referenciasDe } from "./referencias";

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
   * Cuántos de esos productos tienen al menos una presentación con monto: los que vería el público en un catálogo que oculta lo que
   * no tiene precio (`presentacionesSinPrecio: "ocultar"`). Sin el dato, ninguno: la regla de ese catálogo falla cerrada.
   */
  productosConPrecio?: number;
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
  /**
   * Los ids de las fotos que el sitio nombra (en una sección o en los ajustes) y están marcadas como ilustrativas. Sin el dato,
   * ninguna: la barrera que no falla es la del endpoint, que nunca entrega una foto de prueba marcada.
   */
  fotosIlustrativas?: ReadonlySet<number>;
  /**
   * Verdadero si el cliente del sitio no tiene una suscripción viva (ni `dadaDeBaja` ni `borrada`): publicar el sitio es posible,
   * pero no sale al público hasta que la tenga (D33, D57). No impide publicar: lo lee `advertenciasDePublicacion`, no las reglas.
   * Sin el dato, falso: no hay advertencia.
   */
  sinSuscripcion?: boolean;
  /**
   * Verdadero si esta publicación es la primera de un plan a medida que se paga (G6 y L4 del preflight de cobros): la suscripción viva
   * del cliente es `plan: "aMedida"` con un medio que no es cortesía (una cortesía cubre el diseño) y su servicio todavía no empezó (sin
   * `inicioDelServicio`, que fija la primera publicación). Sin el dato, falso: no hay nada que pedir.
   */
  primeraPublicacionAMedida?: boolean;
  /** Si el diseño del cliente está pagado entero: un cobro `diseno` aprobado o las dos mitades (D20). Sin el dato, no lo está. */
  disenoPagado?: boolean;
}

function plantillaDe(molde: unknown): Plantilla | null {
  return typeof molde === "string" && Object.hasOwn(PLANTILLAS, molde) ? (PLANTILLAS[molde as ClaveMoldeVigente] ?? null) : null;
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
    productosConPrecio: await contarProductosConPrecio(payload, datos, req),
    productosDeEjemplo: await nombresDeLosProductosDeEjemplo(payload, datos["clienta"], req),
    productosConTextoDeEjemplo: await productosConTextoDeEjemplo(payload, datos["clienta"], req),
    fotosIlustrativas: await fotosIlustrativasDelSitio(payload, datos, req),
    sinSuscripcion: await clientaSinSuscripcionViva(payload, datos["clienta"], req),
    ...(await hechosDelPlanAMedida(payload, datos["clienta"], req)),
  };
}

/**
 * Lo que la regla del diseño pagado necesita (D20, G6): si esta sería la primera publicación de un plan a medida que se paga y, solo en
 * ese caso, si el diseño está pagado. «A medida» sale de la suscripción viva del cliente, no del molde: una cortesía a medida (Sabrina,
 * decants) publica sin diseño. Lee como sistema y con la petición de quien llama, así comparte su transacción.
 */
async function hechosDelPlanAMedida(
  payload: Payload,
  clienta: unknown,
  req?: PayloadRequest,
): Promise<Pick<ContextoDePublicacion, "primeraPublicacionAMedida" | "disenoPagado">> {
  const id = idDeRelacion(clienta);
  if (id === undefined) return { primeraPublicacionAMedida: false };
  const { docs } = await payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: id } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    select: { plan: true, medio: true, inicioDelServicio: true },
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  const viva = docs[0];
  if (viva === undefined || !empiezaAlPublicar(viva)) return { primeraPublicacionAMedida: false };
  return { primeraPublicacionAMedida: true, disenoPagado: await disenoPagado(req ?? (await createLocalReq({}, payload)), id) };
}

/**
 * Si el cliente no tiene una suscripción viva. Lee como sistema y con la petición de quien llama, así comparte su transacción. Sin un
 * cliente que se pueda identificar no hay nada que advertir: falso.
 */
export async function clientaSinSuscripcionViva(payload: Payload, clienta: unknown, req?: PayloadRequest): Promise<boolean> {
  const id = idDeRelacion(clienta);
  if (id === undefined) return false;
  const { totalDocs } = await payload.count({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: id } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  return totalDocs === 0;
}

/**
 * Lo que la persona de la petición puede saber de los cobros del cliente (sección 11 del diseño de cobros, nota a D70): con `cobros.ver`
 * (juzgado con el motor, nunca por el nombre de un perfil) todo; sin él, nada. La vista previa le quita a quien no lo tiene el hecho del
 * diseño sin pagar, que es un dato de cobros: la Editora no lo ve. Al publicar no se quita nada: la regla vale para todos.
 */
export async function contextoParaLaPersona(req: PayloadRequest, contexto: ContextoDePublicacion): Promise<ContextoDePublicacion> {
  const persona = await resolverPersona(req);
  if (persona && puede(persona, "cobros.ver")) return contexto;
  const { primeraPublicacionAMedida: _quitado, disenoPagado: _tambien, ...sinCobros } = contexto;
  return sinCobros;
}

/**
 * Las advertencias de publicación que le tocan a la persona de la petición (D57, M7): solo las ve quien tiene `cobros.ver`, juzgado con
 * el motor de permisos y nunca por el nombre de un perfil. Para el resto, ninguna: la sección 11 del diseño le da a quien no mira los
 * cobros solo el texto neutro, y la Editora «no ve nada de cobros». Sin esa comprobación, un dato de `suscripciones` (que se cuenta
 * con `overrideAccess: true`) llegaría a quien la colección no se lo daría. Si no se pueden calcular no hay advertencias y no se caen
 * ni el editor ni la vista previa.
 */
export async function advertenciasParaLaPersona(payload: Payload, req: PayloadRequest, clienta: unknown): Promise<string[]> {
  try {
    const persona = await resolverPersona(req);
    if (!persona || !puede(persona, "cobros.ver")) return [];
    return advertenciasDePublicacion({ sinSuscripcion: await clientaSinSuscripcionViva(payload, clienta, req) });
  } catch (error) {
    console.error(`[advertencias de publicación] no se pudieron calcular: ${error instanceof Error ? error.name : "error desconocido"}`);
    return [];
  }
}

/**
 * Las fotos marcadas como ilustrativas entre las que nombra el sitio, en una sola consulta. Un valor que no es un id posible
 * (`NaN`) no existe y no se pregunta: lo rechaza la regla de los archivos. Sin fotos nombradas no se consulta nada.
 */
async function fotosIlustrativasDelSitio(payload: Payload, datos: Record<string, unknown>, req?: PayloadRequest): Promise<Set<number>> {
  const ids = [...new Set(referenciasDe(datos, CAMPOS_DEL_SITIO).filter(({ biblioteca }) => biblioteca === "medios").map(({ id }) => id))].filter(
    (id) => !Number.isNaN(id),
  );
  if (ids.length === 0) return new Set();
  const { docs } = await payload.find({
    collection: "medios",
    where: { and: [{ id: { in: ids } }, { esIlustrativa: { equals: true } }] },
    depth: 0,
    limit: ids.length,
    pagination: false,
    select: { esIlustrativa: true },
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  return new Set(docs.map((doc) => doc.id));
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

/**
 * Los productos que vería el público con una presentación con monto, solo si algún catálogo del sitio oculta lo que no tiene precio
 * (si no, nadie pregunta por el dato y no se lee nada). Cuenta con las mismas condiciones que la búsqueda del armado y con la
 * misma pregunta por el monto (`presentacionConMonto`), así la regla deja publicar un catálogo que no sale vacío.
 */
async function contarProductosConPrecio(payload: Payload, datos: Record<string, unknown>, req?: PayloadRequest): Promise<number> {
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  const hayUnoQueOculta = secciones.some(
    (seccion) => typeof seccion === "object" && seccion !== null && (seccion as Record<string, unknown>)["blockType"] === "catalogo" && (seccion as Record<string, unknown>)["presentacionesSinPrecio"] === "ocultar",
  );
  const id = idDeRelacion(datos["clienta"]);
  if (!hayUnoQueOculta || id === undefined) return 0;
  const { docs } = await payload.find({
    collection: "productos",
    where: condicionesDeLosProductos(id, true),
    depth: 0,
    pagination: false,
    select: { presentaciones: true },
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  return docs.filter((producto) => (producto.presentaciones ?? []).some(presentacionConMonto)).length;
}

/** Los productos que vería el público del cliente, con las mismas condiciones que la búsqueda del armado. Sin cliente, ninguno. */
async function contarProductosActivos(payload: Payload, clienta: unknown, req?: PayloadRequest): Promise<number> {
  const id = idDeRelacion(clienta);
  if (id === undefined) return 0;
  const { totalDocs } = await payload.count({ collection: "productos", where: condicionesDeLosProductos(id, true), overrideAccess: true, ...(req ? { req } : {}) });
  return totalDocs;
}
