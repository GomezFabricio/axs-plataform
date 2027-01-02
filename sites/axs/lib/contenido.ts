import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { SitioNoDisponible, obtenerSitio, type ContenidoDeSitio, type Medio } from "@axs/cms-client";
import type { ClaveMoldeGenerico } from "@axs/cms-client/claves";
import { leerLasOpcionesDelAlta } from "./alta/opciones";
import { opcionesDelCms } from "./cms";
import { SLUG_DEL_SITIO } from "./sitio";

/**
 * Lo que la vidriera lee del CMS para dibujarse: su contenido publicado y las opciones del alta. Las dos con `cache` de React, así el
 * layout, la página y sus `generateMetadata` piden lo mismo una sola vez por pedido.
 */

/**
 * La lectura del contenido de la vidriera: el contenido publicado o, si su cliente no tiene el servicio disponible (el CMS responde
 * `noDisponible`, D61 del 5), el mensaje de la página neutra. Cada `generateMetadata` la recibe para poner `noindex` en ese caso (D51).
 */
export type LecturaDeLaVidriera = { estado: "encontrado"; contenido: ContenidoDeSitio } | { estado: "noDisponible"; mensaje: string };

/**
 * El contenido publicado del sitio de Axs (`obtenerSitio`, 60 segundos de caché), con la dirección del CMS de `opcionesDelCms`, la misma
 * del alta. Cualquier falla que no sea el sitio sin servicio no se disfraza: se lanza, como en los otros sitios a medida.
 */
export const leerVidriera = cache(async (): Promise<LecturaDeLaVidriera> => {
  try {
    return { estado: "encontrado", contenido: await obtenerSitio(SLUG_DEL_SITIO, opcionesDelCms()) };
  } catch (error) {
    if (error instanceof SitioNoDisponible) return { estado: "noDisponible", mensaje: error.mensaje };
    throw error;
  }
});

/**
 * Lo que la vidriera necesita de las opciones del alta (D64): si el alta sola está abierta y qué rubros acepta, por su clave. Es un tipo
 * propio y no `OpcionesDelAlta` de `cms-client`, cuyos rubros son `{ clave, etiqueta }`.
 */
export interface OpcionesDeLaVidriera {
  altaSolaAbierta: boolean;
  rubros: readonly ClaveMoldeGenerico[];
}

/**
 * Las opciones del alta, de la memoria del 6 (`leerLasOpcionesDelAlta`, 60 segundos: el CMS limita los pedidos por dirección y la del
 * servidor es una sola). Un error da `null`, que vale como el alta abierta con los rubros del contenido (D21, D37): el alta decide igual.
 */
export const leerOpcionesDelAlta = cache(async (): Promise<OpcionesDeLaVidriera | null> => {
  try {
    const opciones = await leerLasOpcionesDelAlta(opcionesDelCms());
    return { altaSolaAbierta: opciones.altaSolaAbierta, rubros: opciones.rubros.map(({ clave }) => clave) };
  } catch (error) {
    // Lo que Next lanza para sí mismo mientras arma la página sigue de largo.
    unstable_rethrow(error);
    console.error("La vidriera no pudo leer las opciones del alta: se toma el alta como abierta.");
    return null;
  }
});

/**
 * Si una foto del contenido tiene archivo. En lo publicado, la foto de otro cliente llega con la dirección vacía (D68 y `aMedioDto` del
 * CMS): para la vidriera es una foto que falta, igual que `null`.
 */
export function tieneArchivo(foto: Medio | null | undefined): foto is Medio {
  return foto != null && foto.url.trim() !== "";
}
