"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { CLASE_DEL_BOTON_DE_ACCION, FOCO_DEL_BOTON_DE_ACCION, VARIANTES_DEL_BOTON_DE_ACCION } from "@axs/secciones/basicos";

/** Nada que escuchar: lo único que cambia es si la página ya corre en el navegador. */
const sinSuscripcion = () => () => {};

/** El círculo del botón lleva el lleno del botón principal (es un control, no una sección, D38): sus colores salen del paquete. */
const CIRCULO = { background: VARIANTES_DEL_BOTON_DE_ACCION.principal.background, color: VARIANTES_DEL_BOTON_DE_ACCION.principal.color };

/**
 * La grabación del lujo (sección 8.6 del diseño, D63): el giro de un producto de decants, que se reproduce solo cuando la persona lo pide.
 *
 * - **Sin JavaScript** (y en el HTML del servidor): el `<video>` con sus controles, el póster y `preload="none"`. Se mira igual.
 * - **Con JavaScript:** un botón con `textoDelBoton` y `detalleDelVideo` tapa el póster y el video espera sin sus controles. Al tocarlo, el
 *   video arranca sin sonido con los controles del navegador, el botón se va y el foco pasa al video, así quien usa el teclado sigue ahí.
 *
 * Nunca arranca solo (ni `autoplay` ni `loop`), así que no hace falta mirar `prefers-reduced-motion`: el movimiento lo pide la persona.
 * `preload="none"` no baja nada del video hasta que se toca; el póster es una foto liviana. El tamaño del video lo pone el marco de
 * `AxsLujo`: este lo llena, recortado sin deformarse.
 */
export function ReproductorDelLujo({
  video,
  poster,
  ancho,
  alto,
  textoDelBoton,
  detalleDelVideo,
  descritoPor,
}: {
  video: string;
  poster: string | undefined;
  /** El tamaño del póster, que es el del video: lo reserva antes de que llegue. */
  ancho: number | undefined;
  alto: number | undefined;
  textoDelBoton: string;
  detalleDelVideo: string;
  /** El `id` del texto de la sección, que describe lo que muestra el video. */
  descritoPor: string;
}) {
  const reproductor = useRef<HTMLVideoElement>(null);
  // En el servidor (y al hidratar) da `false`: el HTML lleva los controles y no el botón, que solo sirve con JavaScript.
  const conJavaScript = useSyncExternalStore(sinSuscripcion, () => true, () => false);
  const [pedido, setPedido] = useState(false);

  function reproducir() {
    const elemento = reproductor.current;
    if (elemento === null) return;
    elemento.controls = true;
    elemento.muted = true;
    setPedido(true);
    elemento.focus();
    // El navegador puede negarse (por ejemplo, sin el formato): quedan los controles para intentarlo de nuevo.
    void elemento.play()?.catch(() => {});
  }

  return (
    <div className="absolute inset-0">
      <video
        ref={reproductor}
        src={video}
        poster={poster}
        width={ancho}
        height={alto}
        controls={!conJavaScript || pedido}
        preload="none"
        playsInline
        aria-describedby={descritoPor}
        // El anillo lo dibuja el marco de `AxsLujo`, con el color de la paleta: el del navegador no.
        className="block h-full w-full object-cover focus-visible:outline-none"
      />
      {conJavaScript && !pedido ? (
        <button
          type="button"
          onClick={reproducir}
          className={`${CLASE_DEL_BOTON_DE_ACCION} absolute bottom-5 left-5 grid min-h-14 cursor-pointer grid-cols-[auto_auto] grid-rows-[auto_auto] items-center gap-x-3 rounded-[var(--radio-sm)] border-0 bg-[var(--superficie)] py-2.5 pr-[18px] pl-3 text-left font-[family-name:var(--fuente-texto)] text-base leading-tight font-semibold text-[var(--texto)] shadow-[var(--sombra-tarjeta-de-texto)]`}
        >
          <style href={CLASE_DEL_BOTON_DE_ACCION} precedence="default">
            {FOCO_DEL_BOTON_DE_ACCION}
          </style>
          <span aria-hidden="true" className="row-span-2 grid size-9 place-items-center rounded-full" style={CIRCULO}>
            <i className="ph-light ph-play text-base" />
          </span>
          <span>{textoDelBoton}</span>
          <small className="text-[0.8125rem] font-normal text-[var(--texto-tenue)]">{detalleDelVideo}</small>
        </button>
      ) : null}
    </div>
  );
}
