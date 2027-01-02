import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import type { PreciosPublicos } from "@axs/cms-client";
import { leerLosPrecios } from "./alta/precios";
import { opcionesDelCms } from "./cms";

/**
 * Los precios de la lista vigente (sección 10 del diseño, D56): la misma lectura que usa el alta (`leerLosPrecios`, 300 segundos en la
 * memoria del servidor), con `cache` de React. Ningún monto de la vidriera sale de otro lado. Un error del CMS o una respuesta que no
 * tiene la forma del contrato da `null`, y cada componente que muestra un precio dibuja `textos.sinPrecios` en su lugar: ni un monto de
 * respaldo ni uno viejo (D7). La falla queda en el registro del servidor, sin el detalle.
 *
 * Los textos que se arman con la lista (`textosDePrecioDelPlan` y los demás) viven en `lib/textosDePrecio.ts`, sin nada del servidor (D93).
 */
export const leerPrecios = cache(async (): Promise<PreciosPublicos | null> => {
  try {
    return await leerLosPrecios(opcionesDelCms());
  } catch (error) {
    // Lo que Next lanza para sí mismo mientras arma la página sigue de largo.
    unstable_rethrow(error);
    console.error("La vidriera no pudo leer los precios: se muestra sin montos.");
    return null;
  }
});
