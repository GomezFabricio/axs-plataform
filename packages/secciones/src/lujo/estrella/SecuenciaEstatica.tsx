"use client";

import type { Ajustes, Momento, Producto, SeccionDeProductoEstrella } from "@axs/cms-client";
import type { ReactNode } from "react";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { CONSULTA_DE_ESCRITORIO } from "../navegador";
import { rutaDelMaterial, srcSetDelPoster, type PosterDeLujo } from "../tipos";

/**
 * La versión estática del producto estrella (diseño del molde de perfumerías, sección 8.2): el póster, o sin material la foto del
 * producto del CMS, y al costado (debajo en el celular) el título, los momentos como una lista normal y, al final, el nombre, el
 * precio y el botón. La sección mide lo que su contenido. Es lo que dibuja el servidor siempre, y lo que queda con menos
 * movimiento, con ahorro de datos, con una conexión lenta o sin material. Nada se anima: todo se ve sin JavaScript.
 *
 * Sin póster la foto es la del CMS, y si está marcada como ilustrativa lleva su leyenda debajo, fuera de la caja de la foto. Con póster
 * (material producido con el frasco real) no hay nada que ilustrar. La foto y su leyenda van juntas en una columna solo cuando hay
 * leyenda: sin ella la caja de la foto es el elemento de la grilla de siempre.
 */
export function SecuenciaEstatica({
  seccion,
  producto,
  ajustes,
  poster,
  idDelTitulo,
}: {
  seccion: SeccionDeProductoEstrella;
  producto: Producto;
  ajustes: Ajustes;
  poster: PosterDeLujo | null;
  idDelTitulo: string;
}): ReactNode {
  const foto = (
    <div className="estrella-foto">
      {poster === null ? (
        <ImagenOSilueta medio={producto.imagen} forma="cuadrada" motivo="producto" recorte carga="lazy" tono="acento" />
      ) : (
        <PosterDelProducto poster={poster} producto={producto} />
      )}
    </div>
  );
  return (
    <div className="estrella-estatica">
      {poster === null && hayLeyendaIlustrativa(producto, ajustes.textosDeFotos) ? (
        <div className="estrella-foto-con-leyenda">
          {foto}
          <LeyendaIlustrativa textos={ajustes.textosDeFotos} />
        </div>
      ) : (
        foto
      )}
      <div className="estrella-texto">
        <h2 id={idDelTitulo} className="estrella-titulo">
          {seccion.titulo}
        </h2>
        <ol className="estrella-momentos">
          {seccion.momentos.map((momento, posicion) => (
            <li key={posicion}>
              <TextoDelMomento momento={momento} />
            </li>
          ))}
        </ol>
        <CierreDelProducto seccion={seccion} producto={producto} ajustes={ajustes} />
      </div>
    </div>
  );
}

/** El ancho que ocupa el póster, para que el navegador elija su tamaño: tres quintos en escritorio, todo en el celular. */
export const TAMANOS_DEL_POSTER = `${CONSULTA_DE_ESCRITORIO} 60vw, 100vw`;

/**
 * El póster (el primer cuadro de la secuencia) en sus dos tamaños, perezoso: la sección no va arriba de todo y su caja ya tiene
 * tamaño, así que no mueve nada al llegar. Avisa cuando llegó, porque los cuadros se piden después de él.
 */
export function PosterDelProducto({ poster, producto, alLlegar }: { poster: PosterDeLujo; producto: Producto; alLlegar?: () => void }): ReactNode {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-poster=""
      src={rutaDelMaterial(poster.chico)}
      srcSet={srcSetDelPoster(poster)}
      sizes={TAMANOS_DEL_POSTER}
      alt={producto.imagen?.textoAlternativo ?? ""}
      loading="lazy"
      onLoad={alLlegar}
      onError={alLlegar}
      style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

/** Un momento: su título y su texto. */
export function TextoDelMomento({ momento }: { momento: Momento }): ReactNode {
  return (
    <>
      <h3 className="estrella-momento-titulo">{momento.titulo}</h3>
      <p className="estrella-momento-texto">{momento.texto}</p>
    </>
  );
}

/** El final de la sección: la casa, el nombre, la primera presentación con su precio y el botón de consulta. */
export function CierreDelProducto({ seccion, producto, ajustes }: { seccion: SeccionDeProductoEstrella; producto: Producto; ajustes: Ajustes }): ReactNode {
  const presentacion = producto.presentaciones[0];
  return (
    <div className="estrella-cierre" data-cierre="">
      <p className="estrella-casa">{producto.casa}</p>
      <h3 data-nombre="" className="estrella-nombre">
        {producto.nombre}
      </h3>
      {presentacion === undefined ? null : (
        <p className="estrella-precio">
          <span className="estrella-presentacion">{presentacion.etiqueta}</span>
          <Precio precio={presentacion.precio} textos={ajustes.textosDePrecios} />
        </p>
      )}
      <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" />
    </div>
  );
}
