import { ContenidoDeSitioSchema } from "./contrato";
import { SitioSabrinaSchema } from "./esquemas";
import type { ContenidoDeSitio, SitioSabrina } from "./tipos";

/**
 * Capa fina entre los sitios y el CMS. Lee la base URL del CMS desde entorno
 * (preferir CMS_URL server-side; el fetch corre en un Server Component del sitio),
 * con fallback a NEXT_PUBLIC_CMS_URL. Cuando se pasa baseUrl en las opciones,
 * esa toma prioridad (útil para tests y overrides puntuales).
 *
 * La firma y el tipo de retorno no cambian: misma interfaz que antes, sin que el
 * sitio lo note. El panel de Payload es ahora la fuente de verdad del contenido.
 */

export interface OpcionesCliente {
  /** Base URL de la API del CMS. Cuando se omite, se lee de process.env. */
  baseUrl?: string;
}

function baseUrlDe(opciones: OpcionesCliente): string {
  return (
    opciones.baseUrl ??
    process.env["CMS_URL"] ??
    process.env["NEXT_PUBLIC_CMS_URL"] ??
    "http://localhost:3001"
  );
}

export async function obtenerSitioSabrina(opciones: OpcionesCliente = {}): Promise<SitioSabrina> {
  const baseUrl = baseUrlDe(opciones);

  // `next: { revalidate }` es una extensión de Next.js al fetch nativo.
  // cms-client es un paquete TS plano (sin tipos de Next), por eso se castea.
  const fetchOptions = { next: { revalidate: 60 } } as RequestInit;
  const res = await fetch(`${baseUrl}/api/sitios/sabrina`, fetchOptions);

  if (!res.ok) {
    throw new ErrorCms(res.status, "No se pudo obtener el sitio");
  }

  return SitioSabrinaSchema.parse(await res.json());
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
 * un momento).
 */
export async function obtenerSitio(slug: string, opciones: OpcionesDeObtenerSitio = {}): Promise<ContenidoDeSitio> {
  const url = `${baseUrlDe(opciones)}/api/sitios/${encodeURIComponent(slug)}/contenido`;

  // `next: { revalidate }` es una extensión de Next.js al fetch nativo (ver arriba).
  const fetchOptions = (
    opciones.tokenDeVistaPrevia === undefined
      ? { next: { revalidate: 60 } }
      : { headers: { [CABECERA_DE_VISTA_PREVIA]: opciones.tokenDeVistaPrevia }, cache: "no-store" }
  ) as RequestInit;
  const res = await fetch(url, fetchOptions);

  if (!res.ok) {
    throw new ErrorCms(res.status, "No se pudo obtener el sitio");
  }

  return ContenidoDeSitioSchema.parse(await res.json());
}

export class ErrorCms extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorCms";
  }
}
