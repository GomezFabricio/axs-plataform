import { ErrorCms, obtenerResumenDelAlta, type OpcionesCliente, type ResumenDelAlta } from "@axs/cms-client";
import { FORMA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";

/**
 * Si la clave de un enlace sigue valiendo, preguntándole al CMS (`GET /api/altas/actual`, con la clave solo en la cabecera). Es lo que
 * decide la vida de la cookie `axs_alta` (tarea 16): la cookie es una pista de «tenías una vista previa a medias», nunca una prueba, y se
 * confirma con el CMS cada vez que se la usa.
 *
 * - `viva`: el CMS la reconoce (y trae el resumen, con un token de la vista nuevo).
 * - `noVale`: no tiene la forma de una clave (no se pregunta), o el CMS contestó 404 (vencida, pagada, descartada, de otra o inventada: el
 *   CMS contesta lo mismo para todas).
 * - `noSePudo`: cualquier otra cosa (el CMS caído, un 500, el límite): no se sabe. Quien llama decide; nunca se la da por muerta.
 */
export type LecturaDelAlta = { tipo: "viva"; resumen: ResumenDelAlta } | { tipo: "noVale" } | { tipo: "noSePudo"; error: unknown };

export async function leerElAlta(clave: string, cms: OpcionesCliente): Promise<LecturaDelAlta> {
  if (!FORMA_DE_LA_CLAVE_DEL_ALTA.test(clave)) return { tipo: "noVale" };
  try {
    return { tipo: "viva", resumen: await obtenerResumenDelAlta(clave, cms) };
  } catch (error: unknown) {
    if (error instanceof ErrorCms && error.estado === 404) return { tipo: "noVale" };
    return { tipo: "noSePudo", error };
  }
}
