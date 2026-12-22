import type { Producto } from "@axs/cms-client";

/**
 * La línea de un perfume con su familia olfativa y su género, tal como las trae el contrato («Floral, Femenino»). El género y la
 * familia pueden ser nulos (sección 6.3 del diseño del sitio de decants): con uno solo dice ese, y con ninguno no hay línea y
 * quien la dibuja no pone nada, tampoco una coma suelta. Son etiquetas del contrato: el componente no escribe ningún texto.
 */
export function lineaDelPerfume(producto: Pick<Producto, "familia" | "genero">): string | null {
  const etiquetas = [producto.familia?.etiqueta, producto.genero?.etiqueta].filter((etiqueta): etiqueta is string => etiqueta !== undefined);
  return etiquetas.length === 0 ? null : etiquetas.join(", ");
}
