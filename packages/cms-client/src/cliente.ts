import { ContenidoDeSitioSchema, RespuestaDeContenidoSchema } from "./contrato";
import { diaDeHoyEnArgentina, sinPromocionesVencidas } from "./promocionesVencidas";
import type { ContenidoDeSitio } from "./tipos";

/**
 * Capa fina entre los sitios y el CMS. Lee la base URL del CMS desde entorno
 * (preferir CMS_URL server-side; el fetch corre en un Server Component del sitio),
 * con fallback a NEXT_PUBLIC_CMS_URL. Cuando se pasa baseUrl en las opciones,
 * esa toma prioridad (útil para tests y overrides puntuales).
 */

export interface OpcionesCliente {
  /** Base URL de la API del CMS. Cuando se omite, se lee de process.env. */
  baseUrl?: string;
}

/** La base URL del CMS: la de las opciones, o la del entorno. Es para las funciones del contrato que llaman al CMS; no sale por la entrada principal. */
export function baseUrlDe(opciones: OpcionesCliente): string {
  return (
    opciones.baseUrl ??
    process.env["CMS_URL"] ??
    process.env["NEXT_PUBLIC_CMS_URL"] ??
    "http://localhost:3001"
  );
}

/** La cabecera que lleva el token de vista previa: con ella el CMS sirve el borrador. */
export const CABECERA_DE_VISTA_PREVIA = "X-Vista-Previa";

export interface OpcionesDeObtenerSitio extends OpcionesCliente {
  /** Un token de vista previa firmado por el CMS. Sin token se sirve lo publicado. */
  tokenDeVistaPrevia?: string;
}

/**
 * El contenido de un sitio, validado contra el contrato. Sin token lo publicado, con la caché de
 * 60 segundos de siempre; con token el borrador, sin caché (cada vista previa es de una persona y
 * un momento). En los dos, sin las promociones que vencieron antes de hoy (`sinPromocionesVencidas`).
 *
 * Si el cliente no tiene el servicio disponible, el CMS responde 200 con `{ estado: "noDisponible", mensaje }` (sección 18 del
 * diseño de cobros) y esto lanza `SitioNoDisponible` con ese mensaje: quien dibuja el sitio lo atrapa y dibuja la página neutra.
 */
export async function obtenerSitio(slug: string, opciones: OpcionesDeObtenerSitio = {}): Promise<ContenidoDeSitio> {
  const url = `${baseUrlDe(opciones)}/api/sitios/${encodeURIComponent(slug)}/contenido`;

  // `next: { revalidate }` es una extensión de Next.js al fetch nativo. cms-client es un paquete TS plano
  // (sin tipos de Next), por eso se castea.
  const fetchOptions = (
    opciones.tokenDeVistaPrevia === undefined
      ? { next: { revalidate: 60 } }
      : { headers: { [CABECERA_DE_VISTA_PREVIA]: opciones.tokenDeVistaPrevia }, cache: "no-store" }
  ) as RequestInit;
  const res = await fetch(url, fetchOptions);

  if (!res.ok) {
    throw new ErrorCms(res.status, "No se pudo obtener el sitio");
  }

  const respuesta = RespuestaDeContenidoSchema.parse(await res.json());
  if ("estado" in respuesta) throw new SitioNoDisponible(respuesta.mensaje);
  // La respuesta puede venir de la caché, vencida: las promociones se juzgan con el día de hoy, en cada lectura.
  return sinPromocionesVencidas(respuesta, diaDeHoyEnArgentina());
}

/**
 * Lo más que pesa lo que manda el panel a la vista al costado del editor (DP26): lo guarda el CMS (rechaza con 413 lo
 * que pasa) y quien lo reenvía desde el sitio (no le pasa al CMS lo que el CMS rechazaría). Lo que escribe una
 * persona en una página ocupa unos pocos KB.
 */
export const TOPE_DEL_CUERPO_EN_VIVO = 512 * 1024;

export interface OpcionesDeArmarVistaEnVivo extends OpcionesCliente {
  /** El token de vida larga que el CMS firmó para la vista al costado de esa persona y ese sitio. */
  tokenDeVistaPrevia: string;
}

/**
 * El contenido de un sitio armado con lo que la persona tiene escrito sin guardar (`datos`, tal como los manda el
 * formulario del panel), validado contra el contrato. Es la vista al costado del editor: el CMS no guarda nada y solo
 * usa archivos del cliente del sitio. Sin caché: cada pedido es de una persona y un momento.
 *
 * Un 401 (el token venció, o la persona ya no puede ver el sitio) da `null`: quien dibuja deja lo último que tenía.
 */
export async function armarVistaEnVivo(slug: string, datos: unknown, opciones: OpcionesDeArmarVistaEnVivo): Promise<ContenidoDeSitio | null> {
  const url = `${baseUrlDe(opciones)}/api/sitios/${encodeURIComponent(slug)}/vista-previa`;
  const res = await fetch(url, {
    method: "POST",
    headers: { [CABECERA_DE_VISTA_PREVIA]: opciones.tokenDeVistaPrevia, "Content-Type": "application/json" },
    body: JSON.stringify({ datos }),
    cache: "no-store",
  });

  if (res.status === 401) return null;
  if (!res.ok) {
    throw new ErrorCms(res.status, "No se pudo armar la vista previa", segundosQuePideEsperar(res));
  }

  return ContenidoDeSitioSchema.parse(await res.json());
}

/** Los segundos de `Retry-After` de una respuesta, si es un número entero mayor que cero; otra cosa, nada. Es para las funciones del contrato; no sale por la entrada principal. */
export function segundosQuePideEsperar(res: Response): number | undefined {
  const dicho = res.headers.get("Retry-After");
  const segundos = dicho !== null && /^\d+$/.test(dicho.trim()) ? Number(dicho) : 0;
  return segundos > 0 ? segundos : undefined;
}

export class ErrorCms extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
    /** Cuántos segundos pide esperar el CMS antes de volver a pedir (`Retry-After` de un 429), si lo dijo. */
    public readonly reintentarEnSegundos?: number,
  ) {
    super(mensaje);
    this.name = "ErrorCms";
  }
}

/**
 * El CMS dijo que el sitio no está disponible (su cliente no tiene el servicio: sección 18 del diseño de cobros). Lleva el texto de la
 * página neutra, que es un parámetro del CMS. Su `estado` es el 200 con que llegó la respuesta: ninguna rama que mira un 401 o un 404
 * lo toma por un token vencido o por un sitio que no existe.
 */
export class SitioNoDisponible extends ErrorCms {
  constructor(public readonly mensaje: string) {
    super(200, mensaje);
    this.name = "SitioNoDisponible";
  }
}
