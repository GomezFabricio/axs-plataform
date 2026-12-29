import { TIPOS_DE_SECCION, type Accion, type Boton, type ClaveMolde, type ClaveMoldeGenerico, type Medio, type Precio, type TipoDeSeccion } from "@axs/cms-client";
import type { Producto } from "../../payload-types";
import { idDeRelacion } from "../../permisos/persona";
import { diaDeCalendario, promocionVigente } from "./promocion";

/**
 * Lo que comparten el armado del contenido, la bandera y el mapeador de cada bloque: pasar a la
 * forma del contrato los archivos y las acciones que Payload guarda. Vive aparte de
 * `armarContenido.ts` porque ese archivo importa los bloques y los bloques importan esto.
 *
 * Nada de acá inventa datos: lo que falta queda ausente (`null` o vacío) y lo rechaza el contrato, que
 * valida quien arma el contenido.
 */

/**
 * Lo que sabe quien arma el contenido: el instante en que se pide (para decidir si una bandera o una promoción venció), si
 * es una vista previa, que no es lo publicado, de qué cliente es el sitio (un archivo de otro cliente no se sirve) y los
 * productos que pueden mostrar sus secciones. Los productos los busca antes quien arma (`productosDelSitio`, con el cliente
 * del sitio leído de la base): el armado es síncrono y no lee la base (D33 del molde de perfumerías). Sin productos, ninguno.
 */
export interface ContextoDeArmado {
  ahora: Date;
  vistaPrevia: boolean;
  clientaId: number;
  productos?: readonly Producto[];
  /**
   * El ancla de cada producto del cliente por su id (`anclasDeProductos` de `@axs/cms-client`), calculada sobre **todos** sus
   * productos, activos o no, y no sobre los que muestra alguna sección: así la vitrina y la pasarela dan la misma dirección al mismo
   * perfume y no cambia al reordenar ni al desactivar otro (ronda 1 de la tarea 4 del rediseño). La busca quien arma el contexto
   * (`anclasDelSitio`). Sin ella, el armado usa la del propio perfume, sin sufijo.
   */
  anclas?: ReadonlyMap<number, string>;
  /**
   * El molde del sitio: de él salen las decisiones que el sitio no toma (hoy, desde cuántos productos filtra el catálogo). Sin
   * él valen las de siempre.
   */
  molde?: ClaveMolde;
  /**
   * El sitio no muestra una presentación sin precio, en ninguna de sus secciones (D22 del sitio de decants): lo decide su catálogo
   * (`presentacionesSinPrecio: "ocultar"`) en un molde que lo declara (`ocultaSinPrecioEnTodoElSitio`), y vale para todo el sitio. Sin él, o en falso, valen las de
   * siempre: la presentación sin monto llega y el sitio dice «A consultar».
   */
  ocultarSinPrecio?: boolean;
  /**
   * Los lugares de cada molde genérico (el parámetro `lugaresPorMolde`, sin los adicionales de ningún cliente): el texto de cada rubro de la
   * vidriera de Axs dice cuántas secciones trae (sección 11 del diseño del sitio de Axs). Lo busca quien arma, y solo si una sección visible
   * es `axsRubros` (`lugaresParaLasSecciones`): el armado es síncrono y no lee la base. Sin él, el mapeador de los rubros lanza.
   */
  lugaresPorMolde?: Readonly<Record<ClaveMoldeGenerico, number>>;
}

/** Forma del medio poblado por Payload en un campo `upload` (solo lo que el contrato necesita). */
interface MedioPoblado {
  url?: string | null;
  textoAlternativo?: string | null;
  width?: number | null;
  height?: number | null;
}

/** Forma del video poblado por Payload en un campo `upload` de la biblioteca de videos. */
interface VideoPoblado {
  url?: string | null;
}

function comoObjeto(valor: unknown): Record<string, unknown> | undefined {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Record<string, unknown>) : undefined;
}

/**
 * Un archivo poblado solo se sirve si es del cliente del sitio. El guardado ya lo exige (D65), pero el dueño de
 * un archivo puede cambiar después de publicar y el sitio publicado seguiría apuntando a él: quien arma el
 * contenido no lo da por sentado. La lectura pública corre sin acceso de campo, así que el archivo poblado trae
 * su `clienta` (un id, o el cliente poblado). Sin dueño, o con otro, el archivo cuenta como ausente: el mismo
 * resultado que un archivo que no vino poblado.
 */
function archivoDelCliente(valor: unknown, clientaId: number): Record<string, unknown> | undefined {
  const archivo = comoObjeto(valor);
  return archivo !== undefined && idDeRelacion(archivo["clienta"]) === clientaId ? archivo : undefined;
}

/**
 * Convierte un campo `upload` de fotos a `{ url, textoAlternativo, ancho?, alto? }`. Si el archivo no vino
 * poblado (un id suelto o nulo) o es de otro cliente, la url y el texto salen vacíos, igual que antes con un
 * campo vacío: la sección sigue y el contenido sigue siendo válido.
 */
export function aMedioDto(imagen: unknown, clientaId: number): Medio {
  const medio = archivoDelCliente(imagen, clientaId) as MedioPoblado | undefined;
  return {
    url: medio?.url ?? "",
    textoAlternativo: medio?.textoAlternativo ?? "",
    ...(medio?.width ? { ancho: medio.width } : {}),
    ...(medio?.height ? { alto: medio.height } : {}),
  };
}

/** Una foto opcional: nula si no hay archivo (un campo vacío, un archivo que ya no existe o uno de otro cliente). */
export function aMedioOpcional(imagen: unknown, clientaId: number): Medio | null {
  return archivoDelCliente(imagen, clientaId) === undefined ? null : aMedioDto(imagen, clientaId);
}

/** ¿El archivo poblado está marcado como foto ilustrativa (generada con IA o de un tercero)? Sin poblar, o de otro cliente, no. */
export function esFotoIlustrativa(imagen: unknown, clientaId: number): boolean {
  return archivoDelCliente(imagen, clientaId)?.["esIlustrativa"] === true;
}

/**
 * La foto de prueba de un producto (DP8): el decant junto a la botella de la que sale. Nula si no está poblada, si es de otro
 * cliente o si está marcada como ilustrativa, y nunca una silueta: sin foto de prueba real no hay prueba, ni en la vista previa
 * (el sitio no dibuja un lugar para la prueba, tampoco el número de botella: D23). Es una segunda barrera a propósito: la
 * colección ya rechaza la foto de prueba ajena o marcada, pero un dato guardado saltando las reglas no puede llegar al público.
 */
export function aMedioDePrueba(imagen: unknown, contexto: ContextoDeArmado): Medio | null {
  return archivoDelCliente(imagen, contexto.clientaId)?.["esIlustrativa"] === true ? null : aMedioOpcional(imagen, contexto.clientaId);
}

/**
 * La foto de una sección de catálogo (DP11). En la vista previa, una foto que falta sale nula y el sitio dibuja su
 * silueta; en lo publicado, como siempre (`aMedioDto`): un archivo que cambió de dueño después de publicar sale con la
 * dirección vacía (D74), nunca nulo, así una silueta no llega al público ni por ese camino. Publicar sin la foto lo
 * rechaza la regla de la foto faltante y, si esa no estuviera, Payload (la foto es obligatoria).
 */
export function aMedioOSilueta(imagen: unknown, contexto: ContextoDeArmado): Medio | null {
  return contexto.vistaPrevia ? aMedioOpcional(imagen, contexto.clientaId) : aMedioDto(imagen, contexto.clientaId);
}

/** Convierte un campo `upload` de videos a `{ url }`. Sin poblar o de otro cliente, la url sale vacía, como `aMedioDto`. */
export function aVideoDto(video: unknown, clientaId: number): { url: string } {
  const poblado = archivoDelCliente(video, clientaId) as VideoPoblado | undefined;
  return { url: poblado?.url ?? "" };
}

/** Lo que guarda Payload para una acción: los datos de cada tipo conviven y solo vale el del tipo elegido. */
export interface AccionDePayload {
  tipo?: string | null;
  mensaje?: string | null;
  url?: string | null;
  destino?: string | null;
}

/**
 * Pasa la acción guardada a la del contrato, o `null` si no hay una completa: sin tipo elegido, un enlace
 * sin dirección o una sección sin destino. El mensaje vacío de WhatsApp es `null`: es lo mismo que no
 * tener mensaje y el sitio no tiene que distinguirlos.
 */
export function aAccion(accion: AccionDePayload | null | undefined): Accion | null {
  switch (accion?.tipo) {
    case "whatsapp":
      return { tipo: "whatsapp", mensaje: accion.mensaje || null };
    case "enlace":
      return accion.url ? { tipo: "enlace", url: accion.url } : null;
    case "seccion":
      return esTipoDeSeccion(accion.destino) ? { tipo: "seccion", destino: accion.destino } : null;
    default:
      return null;
  }
}

function esTipoDeSeccion(valor: unknown): valor is TipoDeSeccion {
  return typeof valor === "string" && (TIPOS_DE_SECCION as readonly string[]).includes(valor);
}

/**
 * Un botón que la sección o el ajuste exigen. Si falta la acción no se inventa una: queda nula y el
 * contrato rechaza el contenido (Payload ya pide estos campos al publicar).
 */
export function aBotonObligatorio(boton: { texto?: string | null; accion?: AccionDePayload | null } | null | undefined): Boton {
  return { texto: boton?.texto ?? "", accion: aAccion(boton?.accion) } as Boton;
}

/** Un botón opcional: nulo si no tiene ni texto ni acción, o si quedó a medias (el contrato pide los dos). */
export function aBotonOpcional(boton: { texto?: string | null; accion?: AccionDePayload | null } | null | undefined): Boton | null {
  const accion = aAccion(boton?.accion);
  return boton?.texto && accion ? { texto: boton.texto, accion } : null;
}

/** Lo que Payload guarda como lista de textos sueltos: filas `{ texto }`. */
export function aListaDeTextos(filas: ReadonlyArray<{ texto: string }> | null | undefined): string[] {
  return (filas ?? []).map((fila) => fila.texto);
}

/**
 * El precio guardado (`campoPrecio`), en la forma del contrato. Payload guarda siempre el grupo, así que lo que llega
 * siempre es un precio: sin monto es «a consultar» (D19). Solo un grupo que ni viajó es `null`. El monto no se corrige:
 * uno que no es entero y positivo lo rechaza el contrato.
 *
 * La promoción sale solo si vale en `ahora` (el CMS decide con la fecha, el sitio no calcula nada) y, con ella, el día
 * en que vence como `AAAA-MM-DD`. Una promoción que no es menor que el precio, o que no tiene precio, solo llega de un
 * dato guardado saltando la regla de cada guardado: no sale (falla cerrado), así el sitio nunca tacha un precio menor.
 */
export function aPrecio(
  precio: { monto?: number | null; desde?: boolean | null; promocional?: number | null; promocionHasta?: string | null } | null | undefined,
  ahora: Date,
): Precio | null {
  if (precio === null || precio === undefined) return null;
  const monto = precio.monto ?? null;
  const promocional = precio.promocional ?? null;
  const enPromocion = monto !== null && promocional !== null && promocional < monto && promocionVigente(precio, ahora);
  return {
    monto,
    desde: precio.desde === true,
    promocional: enPromocion ? promocional : null,
    promocionHasta: enPromocion && precio.promocionHasta ? diaDeCalendario(precio.promocionHasta) : null,
  };
}
