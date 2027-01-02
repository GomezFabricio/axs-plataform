"use client";

import { anclaDe, claveDeComparacion } from "@axs/cms-client/claves";
import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import type { CSSProperties, ReactNode, RefObject } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { accionDeConsulta } from "../../enlaces";
import { Filtros } from "./Filtros";
import { PieDelCatalogo, TANDA, filtrosDe, useCatalogo } from "./partes";
import { ANCHO, Encabezado, EnlaceDeConsulta, EstiloDelCatalogo, SECCION, tieneNombre } from "./piezas";

/**
 * El catálogo como lista de precios (diseño del molde de perfumerías, sección 6.1, familia `listaDePrecios`): la forma que ya
 * usan las perfumerías de decants en sus historias. Agrupada por casa, en el orden en que aparece cada una; cada producto en una
 * fila con su miniatura de 48 px, el nombre, las notas en una línea y cada presentación con su precio alineado a la derecha y su
 * consulta. Filetes finos en lugar de tarjetas. Como la grilla, el servidor dibuja los primeros 12, «Ver más» suma de a 12 y
 * los filtros aparecen desde el mínimo que trae la sección (9 salvo que el molde decida otro).
 *
 * La consulta de cada presentación es un enlace con el ícono de la acción (el de WhatsApp, casi siempre): su nombre se arma
 * con el texto `consultar` de la sección, el producto y la presentación, sin ningún texto del componente (D50).
 *
 * La miniatura mide 48 px y la leyenda de una foto ilustrativa no entra debajo de ella: va en la columna del nombre, bajo las notas,
 * fuera de la caja de la foto.
 *
 * Los productos sin marca (un comercio, diseño del molde de comercios 5.2) van juntos al final, en un grupo sin título: ni un título
 * vacío ni su filete. El filete pasa arriba de la lista, así el grupo empieza con una línea como los demás. Una opción sin nombre deja
 * solo el precio y la consulta.
 */
export function Lista({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeCatalogo>): ReactNode {
  const filtros = filtrosDe(seccion);
  const catalogo = useCatalogo(seccion.productos, filtros?.map(({ grupo }) => grupo) ?? []);
  if (seccion.productos.length === 0) return null;

  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <EstiloDelCatalogo />
      <style href="axs-catalogo-lista" precedence="default">
        {ESTILO_DE_LA_LISTA}
      </style>
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        {filtros === null ? null : <Filtros grupos={filtros} etiquetas={seccion.etiquetasDeLosFiltros} filtro={catalogo.filtro} todos={seccion.textos.todos} alElegir={catalogo.elegir} alSoltar={catalogo.soltar} />}
        <div ref={catalogo.lista as RefObject<HTMLDivElement>}>
          {porCasa(catalogo.visibles).map(([casa, productos]) => (
            <div key={casa} data-casa={casa} className="catalogo-lista-casa">
              {casa === "" ? null : (
                <h3 className="catalogo-lista-titulo" style={{ fontFamily: "var(--fuente-titulos)" }}>
                  {casa}
                </h3>
              )}
              <ul style={casa === "" ? LISTA_SIN_TITULO : LISTA}>
                {productos.map((producto) => (
                  <FilaDeProducto key={producto.id} producto={producto} seccion={seccion} ajustes={ajustes} lejos={catalogo.visibles.indexOf(producto) >= TANDA} />
                ))}
              </ul>
            </div>
          ))}
        </div>
        <PieDelCatalogo hayMas={catalogo.hayMas} sinResultados={catalogo.sinResultados} textos={seccion.textos} alVerMas={catalogo.verMas} />
      </div>
    </section>
  );
}

const LISTA: CSSProperties = { margin: 0, padding: 0, listStyle: "none" };
const PRECIO_DE_LA_FILA: CSSProperties = { fontSize: 16, fontVariantNumeric: "tabular-nums" };
const LISTA_SIN_TITULO: CSSProperties = { ...LISTA, borderTop: "1px solid var(--borde)" };

/**
 * Los productos agrupados por casa, cada casa una vez y en el orden en que aparece. La casa escrita de varias formas («Lattafa»,
 * «lattafa », «LATTAFA») es una sola, como en el filtro, y se lee con la escritura del primero. Los que no tienen casa (vacía o en
 * blanco) van juntos en el último grupo, cuya casa es `""`.
 */
function porCasa(productos: readonly Producto[]): Array<[string, Producto[]]> {
  const grupos = new Map<string, [string, Producto[]]>();
  for (const producto of productos) {
    const clave = claveDeComparacion(producto.casa);
    const grupo = grupos.get(clave) ?? [producto.casa.trim(), []];
    grupo[1].push(producto);
    grupos.set(clave, grupo);
  }
  const sinCasa = grupos.get("");
  grupos.delete("");
  return sinCasa === undefined ? [...grupos.values()] : [...grupos.values(), sinCasa];
}

function FilaDeProducto({ producto, seccion, ajustes, lejos }: { producto: Producto; seccion: SeccionDeCatalogo; ajustes: Ajustes; lejos: boolean }): ReactNode {
  const notas = [producto.notas.salida, producto.notas.corazon, producto.notas.fondo].filter((nota): nota is string => nota !== null);
  return (
    <li data-producto={producto.id} className="catalogo-lista-fila">
      <span data-foto="" className="catalogo-lista-foto">
        <ImagenOSilueta medio={producto.imagen} forma="cuadrada" motivo="producto" recorte carga={lejos ? "lazy" : undefined} />
      </span>
      <div style={{ minWidth: 0 }}>
        <p data-nombre="" style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontSize: 21, lineHeight: 1.2, color: "var(--texto)" }}>
          {producto.nombre}
        </p>
        {notas.length === 0 ? null : (
          <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.45, color: "var(--texto-tenue)" }}>{notas.join(" · ")}</p>
        )}
        {hayLeyendaIlustrativa(producto, ajustes.textosDeFotos) ? <LeyendaIlustrativa textos={ajustes.textosDeFotos} /> : null}
      </div>
      <ul className="catalogo-lista-presentaciones">
        {producto.presentaciones.map(({ etiqueta, precio }, posicion) => {
          const accion = accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, { producto: producto.nombre, casa: producto.casa, presentacion: etiqueta });
          return (
            // El contrato no pide etiquetas distintas: la posición es la clave.
            <li key={posicion} data-presentacion="" className="catalogo-lista-presentacion">
              {tieneNombre(etiqueta) ? <span style={{ flex: "1 1 auto", fontSize: 15, color: "var(--texto-secundario)" }}>{etiqueta}</span> : null}
              {/* El rótulo es el que empuja el precio a la derecha: sin él, el precio se corre solo. */}
              <span style={tieneNombre(etiqueta) ? PRECIO_DE_LA_FILA : { ...PRECIO_DE_LA_FILA, marginLeft: "auto" }}>
                <Precio precio={precio} textos={ajustes.textosDePrecios} />
              </span>
              <EnlaceDeConsulta accion={accion} ajustes={ajustes} consultar={seccion.textos.consultar} producto={producto.nombre} presentacion={etiqueta} />
            </li>
          );
        })}
      </ul>
    </li>
  );
}

/* La fila en tres columnas en escritorio; en el celular, las presentaciones bajan debajo del nombre, a todo el ancho. */
const ESTILO_DE_LA_LISTA = `.catalogo-lista-casa + .catalogo-lista-casa {
  margin-top: clamp(40px, 5vw, 64px);
}
.catalogo-lista-titulo {
  margin: 0;
  padding-bottom: 12px;
  font-weight: 500;
  font-size: clamp(24px, 2.4vw, 30px);
  line-height: 1.1;
  color: var(--texto);
  border-bottom: 1px solid var(--borde);
}
.catalogo-lista-fila {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) minmax(280px, 400px);
  gap: 8px 20px;
  align-items: start;
  padding: 18px 0;
  border-bottom: 1px solid var(--borde-tenue);
}
.catalogo-lista-foto {
  display: block;
  width: 48px;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: var(--radio-sm, 12px);
  background: var(--superficie);
}
.catalogo-lista-presentaciones {
  margin: 0;
  padding: 0;
  list-style: none;
}
.catalogo-lista-presentacion {
  display: flex;
  align-items: center;
  gap: 16px;
}
.catalogo-lista-presentacion + .catalogo-lista-presentacion {
  margin-top: 4px;
}
@media (max-width: 719px) {
  .catalogo-lista-fila {
    grid-template-columns: 48px minmax(0, 1fr);
  }
  .catalogo-lista-presentaciones {
    grid-column: 1 / -1;
  }
}`;
