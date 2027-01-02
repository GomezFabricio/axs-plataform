import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDePromociones } from "@axs/cms-client";
import type { ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { accionDeConsulta } from "../../enlaces";
import { presentacionesEnPromocion } from "../catalogo/DatosDelProducto";
import { ANCHO, Encabezado, EnlaceDeConsulta, EstiloDelCatalogo, SECCION, tieneMarca, tieneNombre } from "../catalogo/piezas";

/**
 * Las promociones como lista de precios (diseño del molde de perfumerías, sección 6.3, familia `listaDePrecios`): una fila por
 * producto con su miniatura cuadrada, el nombre y la casa y, a la derecha, cada presentación en promoción con el precio de antes
 * tachado, el de ahora y el día en que vence (todo eso es `Precio`) y su consulta. Nunca un porcentaje de descuento ni nada
 * encima de la foto: el tachado ya dice cuánto bajó, y la miniatura está sola en su caja. La leyenda de una foto ilustrativa no entra
 * debajo de una miniatura de 64 px: va en la columna del nombre, bajo la casa.
 *
 * Solo se ven las presentaciones que tienen la promoción, no el frasco que sigue a su precio de siempre. Sin productos no
 * dibuja nada: la vista previa avisa (el aviso lo suma el CMS), y lo publicado no llega con una sección vacía. Todo se ve sin
 * JavaScript (D47): solo el título entra con `Reveal`. La primera miniatura pide ya; las demás, cuando se acercan.
 *
 * Un producto sin marca (un comercio, diseño del molde de comercios 5.2) no dibuja la línea de la casa; una opción sin nombre deja el
 * precio, la promoción y la consulta, sin un rótulo vacío.
 */
export function Precios({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDePromociones>): ReactNode {
  if (seccion.productos.length === 0) return null;
  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <EstiloDelCatalogo />
      <style href="axs-promociones-precios" precedence="default">
        {ESTILO_DE_LA_LISTA_DE_PROMOCIONES}
      </style>
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        <ul className="promociones-lista">
          {seccion.productos.map((producto, indice) => (
            <li key={producto.id} data-producto={producto.id} className="promociones-fila">
              <span data-foto="" style={{ display: "block", width: 64, aspectRatio: "1 / 1", overflow: "hidden", borderRadius: "var(--radio-sm, 12px)", background: "var(--superficie)" }}>
                <ImagenOSilueta medio={producto.imagen} forma="cuadrada" motivo="producto" recorte carga={indice === 0 ? undefined : "lazy"} tono={indice % 2 === 0 ? "acento" : "superficie"} />
              </span>
              <div style={{ minWidth: 0 }}>
                <p data-nombre="" style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(20px,1.8vw,24px)", lineHeight: 1.15, color: "var(--texto)" }}>
                  {producto.nombre}
                </p>
                {tieneMarca(producto) ? <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.4, color: "var(--texto-secundario)" }}>{producto.casa}</p> : null}
                {hayLeyendaIlustrativa(producto, ajustes.textosDeFotos) ? <LeyendaIlustrativa textos={ajustes.textosDeFotos} /> : null}
              </div>
              <ul className="promociones-presentaciones">
                {presentacionesEnPromocion(producto).map(({ etiqueta, precio }, posicion) => (
                  // El contrato no pide etiquetas distintas: la posición es la clave.
                  <li key={posicion} data-presentacion="" className="promociones-presentacion">
                    {tieneNombre(etiqueta) ? <span style={{ flex: "0 0 auto", minWidth: 64, fontSize: 15, color: "var(--texto-secundario)" }}>{etiqueta}</span> : null}
                    <span style={{ fontSize: 17, fontVariantNumeric: "tabular-nums" }}>
                      <Precio precio={precio} textos={ajustes.textosDePrecios} />
                    </span>
                    <EnlaceDeConsulta
                      accion={accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, { producto: producto.nombre, casa: producto.casa, presentacion: etiqueta })}
                      ajustes={ajustes}
                      consultar={seccion.textos.consultar}
                      producto={producto.nombre}
                      presentacion={etiqueta}
                    />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* La fila en tres columnas en escritorio; en el celular, las presentaciones bajan debajo del nombre, a todo el ancho. */
const ESTILO_DE_LA_LISTA_DE_PROMOCIONES = `.promociones-lista {
  max-width: 980px;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--borde);
}
.promociones-fila {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  gap: 12px 24px;
  align-items: center;
  padding: 22px 0;
  border-bottom: 1px solid var(--borde-tenue);
}
.promociones-presentaciones {
  margin: 0;
  padding: 0;
  list-style: none;
}
.promociones-presentacion {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px 20px;
}
.promociones-presentacion + .promociones-presentacion {
  margin-top: 10px;
}
@media (max-width: 719px) {
  .promociones-fila {
    grid-template-columns: 64px minmax(0, 1fr);
  }
  .promociones-presentaciones {
    grid-column: 1 / -1;
  }
  .promociones-presentacion {
    justify-content: space-between;
  }
}`;
