import type { ContenidoDeSitio, Precio } from "./tipos";

/**
 * El CMS manda una promoción solo si está vigente (D41 del molde de perfumerías), pero el sitio pide el contenido con una caché de
 * 60 segundos que Next sirve vencida al primero que entra después de un rato, sin tope: una promoción puede llegar después de su
 * último día (S1 de la revisión final de los proyectos 4 y 4b). El sitio la saca al leer el contenido, en cada pedido, con el día de
 * hoy en Argentina. No es la solución entera: la revalidación por etiquetas desde el CMS queda para el proyecto 8.
 */

/** La zona en la que el cliente pone el último día de una promoción. */
export const ZONA_DE_LAS_PROMOCIONES = "America/Argentina/Buenos_Aires";

/** El día de hoy en Argentina, `AAAA-MM-DD`, como el `promocionHasta` del contrato. */
export function diaDeHoyEnArgentina(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_DE_LAS_PROMOCIONES, year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

function esPrecio(valor: object): valor is Precio {
  return "monto" in valor && "desde" in valor && "promocional" in valor && "promocionHasta" in valor;
}

function vencio(precio: Precio, hoy: string): boolean {
  return precio.promocional !== null && precio.promocionHasta !== null && precio.promocionHasta < hoy;
}

/** El valor con cada precio cuya promoción ya venció sin la promoción. Devuelve una copia; lo que recibe no cambia. */
function sinVencidas(valor: unknown, hoy: string): unknown {
  if (Array.isArray(valor)) return valor.map((elemento) => sinVencidas(elemento, hoy));
  if (typeof valor !== "object" || valor === null) return valor;
  if (esPrecio(valor)) return vencio(valor, hoy) ? { ...valor, promocional: null, promocionHasta: null } : valor;
  return Object.fromEntries(Object.entries(valor).map(([clave, hijo]) => [clave, sinVencidas(hijo, hoy)]));
}

/**
 * El contenido sin las promociones que vencieron antes de `hoy`: el precio queda con su monto de siempre, y la sección de
 * promociones, que se llena solo con los productos que tienen una vigente, pierde los que ya no tienen ninguna (sin ninguno, la
 * sección no se dibuja).
 */
export function sinPromocionesVencidas(contenido: ContenidoDeSitio, hoy: string): ContenidoDeSitio {
  const limpio = sinVencidas(contenido, hoy) as ContenidoDeSitio;
  return {
    ...limpio,
    secciones: limpio.secciones.map((seccion) =>
      seccion.tipo === "promociones"
        ? {
            ...seccion,
            productos: seccion.productos.filter((producto) => producto.presentaciones.some((presentacion) => presentacion.precio.promocional !== null)),
          }
        : seccion,
    ),
  };
}
