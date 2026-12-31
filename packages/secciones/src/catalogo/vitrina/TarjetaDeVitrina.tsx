"use client";

import type { Ajustes, Producto } from "@axs/cms-client";
import { useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { hayArchivo } from "../../archivos";
import { Icono } from "../../basicos/Icono";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { unirLista } from "../../basicos/unirLista";
import { tieneMarca, tieneNombre } from "../catalogo/piezas";

/**
 * Un perfume en la vitrina (tarea 10 del rediseño de los sitios, la tarjeta de «Los perfumes» en `direccion-a-v5.html`): la foto 1 en
 * su pozo de 3:4, la casa, el nombre, las notas simples unidas como las diría una persona (`unirLista`), el precio de la primera
 * presentación con su etiqueta, como en `TarjetaDeProducto`, y «Ver la ficha» con la flecha. Sin borde ni sombra de tarjeta.
 *
 * Es un solo enlace por perfume (DP9): el nombre lleva a `<prefijoDeLaFicha><ancla>` (`#perfume/` en perfumes y decants, `#producto/`
 * en un comercio), con el ancla del contrato (G4), y se estira sobre toda la
 * tarjeta, así tocar la foto o el precio también abre la ficha. Su nombre para el lector lo arman la casa y el nombre; «Ver la ficha»
 * se ve pero no es otro enlace ni se lee dos veces. Sin JavaScript, el enlace lleva a la ficha que el servidor dejó en la página
 * (`:target`); con JavaScript, el clic llama a `alAbrir` en lugar de seguir el enlace: la ficha, su estado y a quién vuelve el foco al
 * cerrarla son de `usarFichaPorDireccion` (L3 del preflight). Un clic con una tecla (Ctrl, Cmd, Mayús) o con la rueda sigue el
 * enlace como siempre.
 *
 * La foto del decant (`imagenDelDecant`) aparece al pasar el puntero, encima de la foto 1, y se baja recién la primera vez que entra un
 * mouse: no está en el HTML del servidor ni se pide con el dedo. Entra cuando terminó de llegar (`data-lista`), así no se ve a medio
 * cargar. No tiene nombre para el lector: la foto 1 ya dice qué perfume es.
 *
 * Con la foto 1 marcada como ilustrativa y el texto de la leyenda escrito por el sitio, la leyenda va debajo de la caja de la foto y
 * fuera de ella (`LeyendaIlustrativa`); decants deja el texto vacío y no se ve (D8).
 *
 * La foto 1 carga siempre en diferido (`loading="lazy"`, I1 de la revisión de la tarea 10): la vitrina nunca abre la página (en decants
 * va debajo de la portada y de la pasarela de giros), y sus fotos no tienen que competir con el cuadro de la portada.
 *
 * Un producto sin marca (un comercio, diseño del molde de comercios 5.2) no dibuja la línea de la casa y el enlace se nombra solo con el
 * nombre; una presentación sin nombre deja solo el precio, sin el punto que la separa.
 *
 * Es el contenido de un `<li>`: quien la usa pone el elemento y su `data-producto`. `prefijo` hace únicos los ids de la casa y el nombre.
 */
export function TarjetaDeVitrina({
  producto,
  prefijo,
  prefijoDeLaFicha,
  verLaFicha,
  textosDePrecios,
  textosDeFotos,
  alAbrir,
}: {
  producto: Producto;
  prefijo: string;
  /** El comienzo de la dirección de la ficha, el de la sección (`#perfume/` o `#producto/`). */
  prefijoDeLaFicha: string;
  verLaFicha: string;
  textosDePrecios: Ajustes["textosDePrecios"];
  textosDeFotos: Ajustes["textosDeFotos"];
  alAbrir?: () => void;
}): ReactNode {
  const [conElDecant, setConElDecant] = useState(false);
  const [decantListo, setDecantListo] = useState(false);
  const casa = `${prefijo}-${producto.id}-casa`;
  const nombre = `${prefijo}-${producto.id}-nombre`;
  const decant = producto.imagenDelDecant !== null && hayArchivo(producto.imagenDelDecant) ? producto.imagenDelDecant : null;
  const primera = producto.presentaciones[0];
  const notas = unirLista(producto.notasSimples);
  const conMarca = tieneMarca(producto);

  function alTocarElEnlace(evento: MouseEvent<HTMLAnchorElement>) {
    if (alAbrir === undefined || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    alAbrir();
  }

  function alEntrarElPuntero(evento: PointerEvent<HTMLElement>) {
    if (decant !== null && evento.pointerType === "mouse") setConElDecant(true);
  }

  return (
    <article className="vitrina-tarjeta" onPointerEnter={alEntrarElPuntero}>
      <span className="vitrina-foto" data-foto="">
        <ImagenOSilueta medio={producto.imagen} forma="retrato" motivo="producto" recorte carga="lazy" tono="acento" />
        {conElDecant && decant !== null ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="vitrina-foto-decant"
            src={decant.url}
            alt=""
            decoding="async"
            {...(decantListo ? { "data-lista": "" } : {})}
            onLoad={() => setDecantListo(true)}
          />
        ) : null}
      </span>
      {hayLeyendaIlustrativa(producto, textosDeFotos) ? <LeyendaIlustrativa textos={textosDeFotos} /> : null}
      {conMarca ? (
        <p id={casa} className="vitrina-casa">
          {producto.casa}
        </p>
      ) : null}
      <h3 className="vitrina-nombre" style={{ fontFamily: "var(--fuente-texto)" }}>
        <a
          id={nombre}
          className="vitrina-enlace"
          href={`${prefijoDeLaFicha}${producto.ancla}`}
          aria-labelledby={conMarca ? `${casa} ${nombre}` : nombre}
          data-abre-la-ficha={producto.id}
          onClick={alTocarElEnlace}
        >
          {producto.nombre}
        </a>
      </h3>
      {notas === "" ? null : (
        <p className="vitrina-notas" data-notas-simples="">
          {notas}
        </p>
      )}
      {primera === undefined ? null : (
        <p className="vitrina-precio">
          <span data-cifra="">
            <Precio precio={primera.precio} textos={textosDePrecios} />
          </span>
          {tieneNombre(primera.etiqueta) ? <span className="vitrina-tarjeta-presentacion">· {primera.etiqueta}</span> : null}
        </p>
      )}
      <p className="vitrina-ver" data-ver-la-ficha="" aria-hidden="true">
        {verLaFicha}
        <Icono nombre="arrow-right" peso="regular" size={15} color="currentColor" />
      </p>
    </article>
  );
}
