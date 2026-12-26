import type { Producto } from "@axs/cms-client";
import type { ReactNode } from "react";

/**
 * La línea de un perfume con su familia olfativa y su género, tal como las trae el contrato («Floral, Femenino»). El género y la
 * familia pueden ser nulos (sección 6.3 del diseño del sitio de decants): con uno solo dice ese, y con ninguno no hay línea y
 * quien la dibuja no pone nada, tampoco una coma suelta. Son etiquetas del contrato: el componente no escribe ningún texto.
 *
 * Con los dos, la línea dibuja lo mismo que escribía cada componente antes de decants, `{familia}, {género}`: tres nodos de texto
 * (con los comentarios que React deja entre ellos al renderizar en el servidor), no uno solo. Armar «Floral, Femenino» en un
 * texto da el mismo contenido pero el navegador lo suaviza distinto, y las capturas de Acosta cambiaban 22 píxeles (D52).
 */
export function lineaDelPerfume(producto: Pick<Producto, "familia" | "genero">): ReactNode {
  const { familia, genero } = producto;
  if (familia !== null && genero !== null) {
    return (
      <>
        {familia.etiqueta}, {genero.etiqueta}
      </>
    );
  }
  return familia?.etiqueta ?? genero?.etiqueta ?? null;
}
