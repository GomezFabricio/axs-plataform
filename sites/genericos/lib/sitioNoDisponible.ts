import { unstable_rethrow } from "next/navigation";
import { SitioNoDisponible } from "@axs/cms-client";

// Copia a sabiendas de `sites/influencers/sabrina/lib/sitioNoDisponible.ts` (DP16, D50).

/**
 * Para el `catch` de una lectura del CMS (`sitioGenerico(slug).catch(sitioNoDisponibleDe)`): si el cliente no tiene el servicio
 * disponible (el CMS respondió `noDisponible`, sección 18 del diseño de cobros) devuelve el `SitioNoDisponible`, y quien dibuja pone la
 * página neutra. Lo que Next lanza para sí (una redirección, `notFound`) sigue de largo (`unstable_rethrow`), y cualquier otro error
 * tampoco se disfraza: se vuelve a lanzar.
 */
export function sitioNoDisponibleDe(error: unknown): SitioNoDisponible {
  unstable_rethrow(error);
  if (error instanceof SitioNoDisponible) return error;
  throw error;
}
