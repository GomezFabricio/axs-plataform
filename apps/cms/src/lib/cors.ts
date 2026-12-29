import type { NextRequest } from "next/server";
import { origenDelSitioDeAxs } from "../cobros/servicios/avisar";

/**
 * El CORS de las rutas públicas que llama el navegador del sitio de Axs (diseño del alta con vista previa, sección 15; D64 de los
 * cobros, D72 del alta): el botón de arrepentimiento y las rutas del alta salen de acá, con sus métodos y sus cabeceras como argumento.
 *
 * Solo el origen de `URL_DEL_SITIO_DE_AXS` (`origenDelSitioDeAxs`): `Access-Control-Allow-Origin` lleva ese origen exacto, nunca `*`, y
 * **ninguna respuesta lleva `Access-Control-Allow-Credentials`**: el navegador llama con `credentials: "omit"` y el CMS no le acepta
 * cookies a una página de otro origen. Otro origen, o sin la variable, no recibe ninguna cabecera de permiso.
 */

export interface OpcionesDeCors {
  /** Los métodos que contesta el preflight (`Access-Control-Allow-Methods`). */
  metodos: readonly string[];
  /** Las cabeceras del pedido que el preflight permite (`Access-Control-Allow-Headers`). */
  cabeceras: readonly string[];
  /** Si es la respuesta de un `OPTIONS`: suma los métodos, las cabeceras permitidas y cuánto vale la respuesta. */
  preflight?: boolean;
  /**
   * Las cabeceras de la respuesta que el navegador le deja leer a la página (`Access-Control-Expose-Headers`): sin esto, una página de
   * otro origen no ve `Retry-After`. Sin la opción, no se suma la cabecera.
   */
  expone?: readonly string[];
}

/** Las cabeceras de CORS si el pedido viene del sitio de Axs; si no, ninguna. `Vary: Origin` siempre: la respuesta depende del origen. */
export function cabecerasDeCors(req: Pick<NextRequest, "headers">, opciones: OpcionesDeCors): Record<string, string> {
  const origen = origenDelSitioDeAxs();
  const pide = req.headers.get("origin");
  if (origen === null || pide !== origen) return { Vary: "Origin" };
  return {
    Vary: "Origin",
    "Access-Control-Allow-Origin": origen,
    ...(opciones.expone === undefined ? {} : { "Access-Control-Expose-Headers": opciones.expone.join(", ") }),
    ...(opciones.preflight === true
      ? {
          "Access-Control-Allow-Methods": opciones.metodos.join(", "),
          "Access-Control-Allow-Headers": opciones.cabeceras.join(", "),
          "Access-Control-Max-Age": "600",
        }
      : {}),
  };
}

/** Le pone esas cabeceras a la respuesta y la devuelve. */
export function conCabeceras<T extends Response>(respuesta: T, cabeceras: Record<string, string>): T {
  for (const [nombre, valor] of Object.entries(cabeceras)) respuesta.headers.set(nombre, valor);
  return respuesta;
}
