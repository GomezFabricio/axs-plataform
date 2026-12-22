import type { Ajustes, Producto } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import { hayArchivo } from "../archivos";

/**
 * ¿Esta foto de producto lleva la leyenda ilustrativa? Cuando el contrato la marca (`imagenIlustrativa`), hay una foto que se ve
 * y el sitio escribió el texto de la leyenda. Una silueta (solo la vista previa) y un archivo que ya no está (D74 del proyecto 3)
 * no tienen foto bajo la que escribir, y un texto vacío no deja una leyenda en blanco. Es lo único que decide si se dibuja:
 * ninguna sección repite la condición.
 */
export function hayLeyendaIlustrativa(producto: Producto, textos: Ajustes["textosDeFotos"]): boolean {
  return producto.imagenIlustrativa && producto.imagen !== null && hayArchivo(producto.imagen) && textos.ilustrativa.trim() !== "";
}

const LEYENDA: CSSProperties = {
  display: "block",
  margin: "8px 0 0",
  fontSize: 13,
  lineHeight: 1.4,
  color: "var(--texto-tenue)",
  textWrap: "pretty",
};

/**
 * La leyenda de una foto ilustrativa (diseño del sitio de decants, sección 16, y DP10): el texto corto del sitio, en el tono
 * tenue y sin fondo, **debajo de la foto y fuera de su caja**, nunca encima de la imagen ni en una pastilla. Va como hermana de la
 * caja de la foto, no adentro: quien la usa decide el lugar y la deja en el flujo.
 *
 * El texto es de `ajustes.textosDeFotos`, ningún componente lo escribe. `conDetalle` suma, en una segunda línea del mismo
 * párrafo, el detalle («Todavía no tenemos la foto de esta botella…»): es para la ficha, que tiene lugar.
 *
 * Es un `<p>`. Adentro de un botón (la tarjeta del catálogo es uno) un párrafo no cabe: ahí se pide `como="span"` con un `id`, y
 * el botón la nombra con `aria-describedby`, porque lo que un botón tiene adentro no se lee aparte de su nombre.
 */
export function LeyendaIlustrativa({
  textos,
  conDetalle = false,
  como = "p",
  id,
}: {
  textos: Ajustes["textosDeFotos"];
  conDetalle?: boolean;
  como?: "p" | "span";
  id?: string;
}): ReactNode {
  const Etiqueta = como;
  const detalle = conDetalle && textos.ilustrativaDetalle.trim() !== "" ? textos.ilustrativaDetalle : null;
  return (
    <Etiqueta id={id} data-leyenda-ilustrativa="" style={LEYENDA}>
      {textos.ilustrativa}
      {detalle === null ? null : <span style={{ display: "block", marginTop: 2 }}>{detalle}</span>}
    </Etiqueta>
  );
}
