"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeCatalogo } from "@axs/cms-client";
import { useId, type ReactNode, type RefObject } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { FichaDeProducto } from "./FichaDeProducto";
import { Filtros } from "./Filtros";
import { HASTA_UNA_FILA, PieDelCatalogo, TANDA, filtrosDe, useCatalogo, useFicha } from "./partes";
import { ANCHO, Encabezado, EstiloDelCatalogo, SECCION } from "./piezas";
import { TarjetaDeProducto } from "./TarjetaDeProducto";

/**
 * El catálogo en grilla (diseño del molde de perfumerías, sección 6.1, familia `productos`): cuatro columnas en escritorio, tres
 * en una tableta y dos en el celular. Cada producto es su foto 1:1 sobre la superficie y, debajo, la casa, el nombre en la
 * tipografía de títulos, sus notas simples (o la familia) y el precio de su primera presentación con su etiqueta. Sin borde ni sombra de tarjeta: los
 * agrupa el espacio (D13). Con 4 o menos, una sola fila centrada con las fotos más grandes y sin filtros.
 *
 * El servidor dibuja los primeros 12 (las fotos de esos piden ya; las que llegan con «Ver más», cuando se acercan), y los
 * productos y sus precios se ven sin JavaScript: solo el título entra con `Reveal` (D47). Tocar un producto abre su ficha
 * (`FichaDeProducto`); al cerrarla, el foco vuelve a ese producto.
 */
export function Grilla({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeCatalogo>): ReactNode {
  const unaFila = seccion.productos.length <= HASTA_UNA_FILA;
  const filtros = unaFila ? null : filtrosDe(seccion);
  const catalogo = useCatalogo(seccion.productos, filtros?.map(({ grupo }) => grupo) ?? []);
  const ficha = useFicha();
  const prefijo = useId();
  if (seccion.productos.length === 0) return null;

  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <EstiloDelCatalogo />
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        {filtros === null ? null : <Filtros grupos={filtros} etiquetas={seccion.etiquetasDeLosFiltros} filtro={catalogo.filtro} todos={seccion.textos.todos} alElegir={catalogo.elegir} alSoltar={catalogo.soltar} />}
        <ul ref={catalogo.lista as RefObject<HTMLUListElement>} className={unaFila ? "catalogo-fila" : "catalogo-grilla"} {...(unaFila ? { "data-una-fila": "" } : {})}>
          {catalogo.visibles.map((producto, indice) => (
            <li key={producto.id} data-producto={producto.id}>
              <TarjetaDeProducto
                producto={producto}
                prefijo={prefijo}
                proporcion="1 / 1"
                carga={indice >= TANDA ? "lazy" : undefined}
                tono={indice % 2 === 0 ? "acento" : "superficie"}
                textosDePrecios={ajustes.textosDePrecios}
                textosDeFotos={ajustes.textosDeFotos}
                alAbrir={(boton) => ficha.abrir(producto, boton)}
              />
            </li>
          ))}
        </ul>
        <PieDelCatalogo hayMas={catalogo.hayMas} sinResultados={catalogo.sinResultados} textos={seccion.textos} alVerMas={catalogo.verMas} />
      </div>
      {ficha.abierto === null ? null : <FichaDeProducto producto={ficha.abierto} seccion={seccion} ajustes={ajustes} alCerrar={ficha.cerrar} />}
    </section>
  );
}
