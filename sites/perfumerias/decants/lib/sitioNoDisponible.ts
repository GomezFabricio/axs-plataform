import { unstable_rethrow } from "next/navigation";
import { SitioNoDisponible } from "@axs/cms-client";

// Copiado de `sites/perfumerias/casa-benitez/lib/sitioNoDisponible.ts` (D18, D36).

/**
 * Para el `catch` de una lectura del CMS (`contenidoParaMostrar().catch(sitioNoDisponibleDe)`): si el cliente no tiene el servicio
 * disponible (el CMS respondió `noDisponible`, sección 18 del diseño de cobros) devuelve el `SitioNoDisponible`, y quien dibuja pone la
 * página neutra. Lo que Next lanza para sí (una redirección, `notFound`) sigue de largo (`unstable_rethrow`), y cualquier otro error
 * tampoco se disfraza: se vuelve a lanzar.
 */
export function sitioNoDisponibleDe(error: unknown): SitioNoDisponible {
  unstable_rethrow(error);
  if (error instanceof SitioNoDisponible) return error;
  throw error;
}
