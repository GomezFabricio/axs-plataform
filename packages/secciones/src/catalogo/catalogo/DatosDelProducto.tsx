import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Precio } from "../../basicos/Precio";
import { accionDeConsulta } from "../../enlaces";

/*
 * Lo que dicen de un producto la ficha del catálogo y el destacado grande (diseño del molde de perfumerías, secciones 6.1 y 6.2):
 * las notas de salida, corazón y fondo con sus rótulos y cada presentación con su precio y su botón de consulta. Los textos son
 * los de la sección (D50); el estilo de las filas (`catalogo-presentacion`) viene con el de `partes.tsx`.
 */

/** Los textos de la ficha de un producto: los cinco que comparten el catálogo y los destacados. */
export type TextosDeLaFicha = Pick<SeccionDeCatalogo["textos"], "consultar" | "salida" | "corazon" | "fondo" | "cerrar">;

/** Lo que una sección con ficha le pide al contrato: la acción de consulta, su mensaje y los textos. */
export type SeccionConFicha = Pick<SeccionDeCatalogo, "accion" | "mensajeDeConsulta"> & { textos: TextosDeLaFicha };

const FILA_DE_NOTA: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "88px 1fr",
  gap: 16,
  alignItems: "baseline",
  padding: "12px 0",
  borderTop: "1px solid var(--borde-tenue)",
};

/** Las notas que el producto tiene, cada una con su rótulo; nada si no tiene ninguna. */
export function NotasDelProducto({ producto, textos, separacion = 28 }: { producto: Producto; textos: TextosDeLaFicha; separacion?: number }): ReactNode {
  const notas = [
    [textos.salida, producto.notas.salida],
    [textos.corazon, producto.notas.corazon],
    [textos.fondo, producto.notas.fondo],
  ].filter((nota): nota is [string, string] => nota[1] !== null);
  if (notas.length === 0) return null;
  return (
    <dl style={{ margin: `${separacion}px 0 0`, padding: 0 }}>
      {notas.map(([rotulo, nota]) => (
        <div key={rotulo} style={FILA_DE_NOTA}>
          <dt style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{rotulo}</dt>
          <dd style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: "var(--texto)" }}>{nota}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Cada presentación con su precio y su consulta: un botón lleno (`BotonDeAccion` `principal`, D29) con el mensaje de esa
 * presentación (DP5). `soloEnPromocion` deja solo las que tienen un precio promocional.
 */
export function PresentacionesConConsulta({
  producto,
  seccion,
  ajustes,
  soloEnPromocion = false,
  separacion = 32,
}: {
  producto: Producto;
  seccion: Pick<SeccionConFicha, "accion" | "mensajeDeConsulta"> & { textos: Pick<TextosDeLaFicha, "consultar"> };
  ajustes: Ajustes;
  soloEnPromocion?: boolean;
  separacion?: number;
}): ReactNode {
  const presentaciones = soloEnPromocion ? presentacionesEnPromocion(producto) : producto.presentaciones;
  return (
    <ul style={{ margin: `${separacion}px 0 0`, padding: 0, listStyle: "none" }}>
      {presentaciones.map(({ etiqueta, precio }, posicion) => (
        // El contrato no pide etiquetas distintas: la posición es la clave.
        <li key={posicion} className="catalogo-presentacion">
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 14, color: "var(--texto-secundario)" }}>{etiqueta}</span>
            <span style={{ fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
              <Precio precio={precio} textos={ajustes.textosDePrecios} />
            </span>
          </div>
          <BotonDeAccion
            boton={{ texto: seccion.textos.consultar, accion: accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, { producto: producto.nombre, casa: producto.casa, presentacion: etiqueta }) }}
            ajustes={ajustes}
            variante="principal"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Las presentaciones de un producto que están en promoción. El armado solo entrega productos con alguna vigente, así que nunca
 * queda vacía; si un dato roto lo dejara así, se muestran todas antes que una fila sin precio.
 */
export function presentacionesEnPromocion(producto: Producto): Producto["presentaciones"] {
  const enPromocion = producto.presentaciones.filter(({ precio }) => precio.promocional !== null);
  return enPromocion.length > 0 ? enPromocion : producto.presentaciones;
}
