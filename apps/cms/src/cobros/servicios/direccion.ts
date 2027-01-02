/**
 * La dirección de confianza de un pedido (diseño de suscripciones y cobros, sección 21, D54, DP11): la clave de los límites de las
 * rutas públicas de cobros. `x-forwarded-for` lo manda el cliente y se le puede agregar cualquier cosa adelante; lo único que no se
 * inventa es lo que agregaron los proxies propios, que siempre escriben al final. Con `PROXIES_DE_CONFIANZA=<n>` (la cantidad de
 * proxies propios delante del CMS, la fija el proyecto 8) vale el valor que está `n` lugares desde el final.
 *
 * Sin la variable, o si el pedido trae menos valores que proxies (no pasó por ellos), la misma clave para todos: el límite pasa a ser
 * global, que es lo seguro. Nunca se mira `x-real-ip` ni el primer valor de `x-forwarded-for`.
 */

/** La clave de quien no se puede reconocer: no es una dirección, así que ninguna dirección real la comparte. */
export const CLAVE_PARA_TODOS = "todas";

export interface EntornoDeLaDireccion {
  PROXIES_DE_CONFIANZA?: string | undefined;
}

/** La cantidad de proxies propios, o nulo si la variable falta o no es un entero positivo. */
function proxiesDeConfianza(valor: string | undefined): number | null {
  if (valor === undefined || !/^\d+$/.test(valor.trim())) return null;
  const cantidad = Number(valor.trim());
  return Number.isSafeInteger(cantidad) && cantidad > 0 ? cantidad : null;
}

export function direccionDeConfianza(cabeceras: Headers, entorno: EntornoDeLaDireccion): string {
  const proxies = proxiesDeConfianza(entorno.PROXIES_DE_CONFIANZA);
  if (proxies === null) return CLAVE_PARA_TODOS;
  const valores = (cabeceras.get("x-forwarded-for") ?? "").split(",").map((valor) => valor.trim());
  if (valores.length < proxies) return CLAVE_PARA_TODOS;
  const direccion = valores[valores.length - proxies];
  return direccion === undefined || direccion === "" ? CLAVE_PARA_TODOS : direccion;
}

/**
 * Al arrancar en producción sin `PROXIES_DE_CONFIANZA`, una advertencia: los límites de las rutas públicas de cobros son uno solo para todas
 * las direcciones (el del arrepentimiento sin sesión se cuenta entonces por pedido y por enlace, ronda 1 de la 21b). No nombra a nadie. La
 * llama el `onInit` de `payload.config.ts`.
 */
export function advertirSiNoHayProxiesDeConfianza(
  payload: { logger: { warn: (mensaje: string) => void } },
  entorno: EntornoDeLaDireccion & { NODE_ENV?: string | undefined } = process.env,
): void {
  if (entorno.NODE_ENV === "production" && proxiesDeConfianza(entorno.PROXIES_DE_CONFIANZA) === null) {
    payload.logger.warn(
      "El CMS arrancó sin PROXIES_DE_CONFIANZA: los límites de las rutas públicas de cobros son uno solo para todas las direcciones hasta que se fije.",
    );
  }
}
