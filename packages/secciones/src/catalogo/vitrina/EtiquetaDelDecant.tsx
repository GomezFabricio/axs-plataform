import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import type { ReactNode } from "react";

/**
 * El perfume que la etiqueta muestra de ejemplo: el primero de la sección que tiene número de botella. Sin ninguno, o con la leyenda
 * de la etiqueta vacía (`etiquetaLeyenda`, que el cliente puede dejar en blanco), no hay etiqueta: una etiqueta sin número no explica
 * nada. Es el primero en el orden del panel, no el primero que deja ver un filtro: la etiqueta es una explicación y no cambia al filtrar.
 */
export function perfumeDeLaEtiqueta(seccion: Pick<SeccionDeCatalogo, "productos" | "textos">): Producto | null {
  if (seccion.textos.etiquetaLeyenda.trim() === "") return null;
  return seccion.productos.find((producto) => (producto.numeroDeBotella ?? "").trim() !== "") ?? null;
}

/**
 * La etiqueta del decant dibujada (tarea 10 del rediseño de los sitios, la del encabezado de «Los perfumes» en `direccion-a-v5.html`):
 * cómo va el número de botella en la etiqueta de cada decant, con un perfume de verdad del catálogo. El número grande (una cifra: cómo
 * se ve lo decide el sitio, DP11), el nombre del perfume, «<casa> · <primera presentación>», el nombre del sitio con su gota y, debajo y
 * fuera de la etiqueta, la leyenda que escribió el cliente. Va apenas girada y se endereza al pasar el puntero (la hoja de la vitrina).
 * Todo lo que se lee llega del CMS: el perfume, los ajustes y la leyenda.
 */
export function EtiquetaDelDecant({ producto, ajustes, leyenda }: { producto: Producto; ajustes: Pick<Ajustes, "nombre">; leyenda: string }): ReactNode {
  const primera = producto.presentaciones[0];
  return (
    <figure className="vitrina-etiqueta" data-etiqueta-del-decant="">
      <div className="vitrina-etiqueta-cuerpo">
        <span className="vitrina-etiqueta-numero" data-numero="" data-cifra="">
          {producto.numeroDeBotella}
        </span>
        <span className="vitrina-etiqueta-perfume" data-perfume="" style={{ fontFamily: "var(--fuente-texto)" }}>
          {producto.nombre}
        </span>
        <span className="vitrina-etiqueta-casa" data-casa="">
          {primera === undefined ? producto.casa : `${producto.casa} · ${primera.etiqueta}`}
        </span>
        <span className="vitrina-etiqueta-marca" data-marca="" style={{ fontFamily: "var(--fuente-titulos)" }}>
          {ajustes.nombre}
          <span className="vitrina-gota" aria-hidden="true" />
        </span>
      </div>
      <figcaption>{leyenda}</figcaption>
    </figure>
  );
}
