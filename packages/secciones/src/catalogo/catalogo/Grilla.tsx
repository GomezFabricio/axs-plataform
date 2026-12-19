"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Precio } from "../../basicos/Precio";
import { useSeMueve } from "../../movimiento/seMueve";
import { FichaDeProducto } from "./FichaDeProducto";
import { Filtros } from "./Filtros";
import { ANCHO, Encabezado, EstiloDelCatalogo, HASTA_UNA_FILA, PieDelCatalogo, SECCION, TANDA, filtrosDe, useCatalogo } from "./partes";

/**
 * El catálogo en grilla (diseño del molde de perfumerías, sección 6.1, familia `productos`): cuatro columnas en escritorio, tres
 * en una tableta y dos en el celular. Cada producto es su foto 1:1 sobre la superficie y, debajo, la casa, el nombre en la
 * tipografía de títulos, la familia y el precio de su primera presentación con su etiqueta. Sin borde ni sombra de tarjeta: los
 * agrupa el espacio (D13). Con 4 o menos, una sola fila centrada con las fotos más grandes y sin filtros.
 *
 * El servidor dibuja los primeros 12 (las fotos de esos piden ya; las que llegan con «Ver más», cuando se acercan), y los
 * productos y sus precios se ven sin JavaScript: solo el título entra con `Reveal` (D47). Tocar un producto abre su ficha
 * (`FichaDeProducto`); al cerrarla, el foco vuelve a ese producto.
 */
export function Grilla({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeCatalogo>): ReactNode {
  const catalogo = useCatalogo(seccion.productos);
  const [abierto, setAbierto] = useState<Producto | null>(null);
  const abridor = useRef<HTMLButtonElement | null>(null);
  const prefijo = useId();
  if (seccion.productos.length === 0) return null;

  const unaFila = seccion.productos.length <= HASTA_UNA_FILA;
  const filtros = unaFila ? null : filtrosDe(seccion);

  function cerrar() {
    setAbierto(null);
    abridor.current?.focus();
  }

  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <EstiloDelCatalogo />
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        {filtros === null ? null : <Filtros {...filtros} filtro={catalogo.filtro} todos={seccion.textos.todos} alElegir={catalogo.elegir} />}
        <ul ref={catalogo.lista as RefObject<HTMLUListElement>} className={unaFila ? "catalogo-fila" : "catalogo-grilla"} {...(unaFila ? { "data-una-fila": "" } : {})}>
          {catalogo.visibles.map((producto, indice) => (
            <ProductoEnGrilla
              key={producto.id}
              producto={producto}
              indice={indice}
              prefijo={prefijo}
              textosDePrecios={ajustes.textosDePrecios}
              alAbrir={(boton) => {
                abridor.current = boton;
                setAbierto(producto);
              }}
            />
          ))}
        </ul>
        <PieDelCatalogo hayMas={catalogo.hayMas} sinResultados={catalogo.sinResultados} textos={seccion.textos} alVerMas={catalogo.verMas} />
      </div>
      {abierto === null ? null : <FichaDeProducto producto={abierto} seccion={seccion} ajustes={ajustes} alCerrar={cerrar} />}
    </section>
  );
}

function ProductoEnGrilla({
  producto,
  indice,
  prefijo,
  textosDePrecios,
  alAbrir,
}: {
  producto: Producto;
  indice: number;
  prefijo: string;
  textosDePrecios: PropiedadesDeSeccion<SeccionDeCatalogo>["ajustes"]["textosDePrecios"];
  alAbrir: (boton: HTMLButtonElement) => void;
}): ReactNode {
  const seMueve = useSeMueve();
  const casa = `${prefijo}-${producto.id}-casa`;
  const nombre = `${prefijo}-${producto.id}-nombre`;
  const primera = producto.presentaciones[0]!;
  return (
    <li data-producto={producto.id}>
      <button
        type="button"
        className="catalogo-control catalogo-producto"
        aria-haspopup="dialog"
        aria-labelledby={`${casa} ${nombre}`}
        {...(seMueve ? { "data-zoom": "" } : {})}
        onClick={(evento) => alAbrir(evento.currentTarget)}
      >
        <span data-foto="" style={{ display: "block", aspectRatio: "1 / 1", overflow: "hidden", borderRadius: "var(--radio-sm, 12px)", background: "var(--superficie)" }}>
          <ImagenOSilueta
            medio={producto.imagen}
            forma="cuadrada"
            motivo="producto"
            recorte
            carga={indice >= TANDA ? "lazy" : undefined}
            tono={indice % 2 === 0 ? "acento" : "superficie"}
          />
        </span>
        <span id={casa} style={{ display: "block", marginTop: 16, fontSize: 13, lineHeight: 1.4, color: "var(--texto-secundario)" }}>
          {producto.casa}
        </span>
        <span
          id={nombre}
          data-nombre=""
          style={{ display: "block", marginTop: 4, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(20px,1.7vw,24px)", lineHeight: 1.15, color: "var(--texto)" }}
        >
          {producto.nombre}
        </span>
        <span style={{ display: "block", marginTop: 6, fontSize: 13, color: "var(--texto-tenue)" }}>{producto.familia.etiqueta}</span>
      </button>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px", marginTop: 12, fontSize: 15, fontVariantNumeric: "tabular-nums" }}>
        <Precio precio={primera.precio} textos={textosDePrecios} />
        <span style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{primera.etiqueta}</span>
      </div>
    </li>
  );
}
