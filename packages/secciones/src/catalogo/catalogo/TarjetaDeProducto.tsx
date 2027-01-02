"use client";

import type { Ajustes, Producto } from "@axs/cms-client";
import type { ReactNode } from "react";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import type { TonoDeSilueta } from "../../basicos";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { unirLista } from "../../basicos/unirLista";
import { useSeMueve } from "../../movimiento/seMueve";
import { tieneMarca, tieneNombre } from "./piezas";

/** La línea bajo el nombre (las notas simples o la familia): en tono tenue, una sola. */
const LINEA_DE_APOYO = { display: "block", marginTop: 6, fontSize: 13, color: "var(--texto-tenue)" } as const;

/**
 * Un producto como lo muestran la grilla del catálogo y la tira de destacados (diseño del molde de perfumerías, secciones 6.1 y
 * 6.2): su foto en una caja con proporción (1:1 en la grilla, 4:5 en la tira) sobre la superficie y, debajo, la casa, el nombre
 * en la tipografía de títulos, sus notas simples en una línea («Ciruela, cacao y vainilla»; sin ellas, la familia si la tiene; sin
 * las dos, nada) y el precio de su primera presentación con su etiqueta. Sin borde ni sombra de tarjeta: los agrupa el espacio
 * (D13). Tocarlo abre su ficha (`alAbrir`), y el nombre del botón lo arman la casa y el nombre,
 * así que no hay ningún texto del componente.
 *
 * Un producto sin marca (un comercio, diseño del molde de comercios 5.2) no dibuja la línea de la casa: el nombre baja a su lugar y el
 * botón se nombra solo con el nombre. Una presentación sin nombre deja solo el precio.
 *
 * Con la foto marcada como ilustrativa, la leyenda va debajo de la caja de la foto y fuera de ella. Es un `span` dentro del botón (un
 * párrafo no cabe ahí) y el botón la lleva como descripción: su nombre sigue siendo la casa y el nombre.
 *
 * Es el contenido de un `<li>` o de un `<figure>`: quien lo usa pone el elemento y su `data-producto`. `prefijo` hace únicos
 * los ids del nombre cuando una página repite un producto (el catálogo y los destacados lo comparten).
 */
export function TarjetaDeProducto({
  producto,
  prefijo,
  proporcion,
  carga,
  tono,
  textosDePrecios,
  textosDeFotos,
  alAbrir,
}: {
  producto: Producto;
  prefijo: string;
  /** La caja de la foto: `1 / 1` en la grilla, `4 / 5` en la tira. */
  proporcion: "1 / 1" | "4 / 5";
  /** `lazy` para la foto que no se ve al abrir la página; sin él, el navegador decide. */
  carga?: "lazy";
  tono: TonoDeSilueta;
  textosDePrecios: Ajustes["textosDePrecios"];
  textosDeFotos: Ajustes["textosDeFotos"];
  alAbrir: (boton: HTMLButtonElement) => void;
}): ReactNode {
  const seMueve = useSeMueve();
  const casa = `${prefijo}-${producto.id}-casa`;
  const nombre = `${prefijo}-${producto.id}-nombre`;
  const leyenda = `${prefijo}-${producto.id}-leyenda`;
  const conLeyenda = hayLeyendaIlustrativa(producto, textosDeFotos);
  const primera = producto.presentaciones[0]!;
  const notas = unirLista(producto.notasSimples);
  const conMarca = tieneMarca(producto);
  return (
    <>
      <button
        type="button"
        className="catalogo-control catalogo-producto"
        aria-haspopup="dialog"
        aria-labelledby={conMarca ? `${casa} ${nombre}` : nombre}
        aria-describedby={conLeyenda ? leyenda : undefined}
        {...(seMueve ? { "data-zoom": "" } : {})}
        onClick={(evento) => alAbrir(evento.currentTarget)}
      >
        <span data-foto="" style={{ display: "block", aspectRatio: proporcion, overflow: "hidden", borderRadius: "var(--radio-sm, 12px)", background: "var(--superficie)" }}>
          <ImagenOSilueta medio={producto.imagen} forma={proporcion === "1 / 1" ? "cuadrada" : "retrato"} motivo="producto" recorte carga={carga} tono={tono} />
        </span>
        {conLeyenda ? <LeyendaIlustrativa textos={textosDeFotos} como="span" id={leyenda} /> : null}
        {conMarca ? (
          <span id={casa} style={{ display: "block", marginTop: 16, fontSize: 13, lineHeight: 1.4, color: "var(--texto-secundario)" }}>
            {producto.casa}
          </span>
        ) : null}
        <span
          id={nombre}
          data-nombre=""
          style={{ display: "block", marginTop: conMarca ? 4 : 16, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(20px,1.7vw,24px)", lineHeight: 1.15, color: "var(--texto)" }}
        >
          {producto.nombre}
        </span>
        {notas === "" ? (
          producto.familia === null ? null : <span style={LINEA_DE_APOYO}>{producto.familia.etiqueta}</span>
        ) : (
          <span data-notas-simples="" className="catalogo-notas" style={LINEA_DE_APOYO}>
            {notas}
          </span>
        )}
      </button>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px", marginTop: 12, fontSize: 15, fontVariantNumeric: "tabular-nums" }}>
        <Precio precio={primera.precio} textos={textosDePrecios} />
        {tieneNombre(primera.etiqueta) ? <span style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{primera.etiqueta}</span> : null}
      </div>
    </>
  );
}
