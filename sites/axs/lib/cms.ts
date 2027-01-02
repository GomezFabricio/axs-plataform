import type { OpcionesCliente } from "@axs/cms-client";

/**
 * Las opciones de `cms-client` para el sitio de Axs: la dirección del CMS. En el servidor sale de `URL_DEL_CMS` (puede ser una
 * dirección interna) y, sin ella, de `NEXT_PUBLIC_URL_DEL_CMS`; en el navegador, solo de `NEXT_PUBLIC_URL_DEL_CMS`, que Next escribe
 * al construir (por eso se lee con el nombre entero). En desarrollo, sin ninguna de las dos, el CMS local (puerto 3101); en
 * producción, sin ninguna, falla: no se adivina a quién se le manda lo que la persona escribe.
 *
 * `cms-client` manda cada pedido con las credenciales en `omit` (D59): el alta no usa cookies del CMS y el CORS del CMS no las permite.
 */
export function opcionesDelCms(): OpcionesCliente {
  const publica = process.env.NEXT_PUBLIC_URL_DEL_CMS;
  const direccion = typeof window === "undefined" ? process.env.URL_DEL_CMS || publica : publica;
  if (direccion) return { baseUrl: direccion };
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta la dirección del CMS: definí URL_DEL_CMS (servidor) o NEXT_PUBLIC_URL_DEL_CMS.");
  }
  return { baseUrl: "http://localhost:3101" };
}
