import type { CSSProperties } from "react";
import { CONSULTA_DE_ESCRITORIO } from "../navegador";

/** Lo que comparten el escenario estático y el de video: el tamaño del póster, la curva y cómo una capa llena el escenario. El corte de pantalla está en `../navegador`. */

/** El ancho que ocupa el escenario, para que el navegador elija el tamaño del póster. */
export const TAMANOS_DEL_POSTER = `${CONSULTA_DE_ESCRITORIO} 60vw, 100vw`;

/** Ease-out exponencial (reglas anti-IA, sección 5): ni rebote ni `linear`. */
export const EASE_DE_LA_PASARELA = [0.16, 1, 0.3, 1] as const;

/** Una capa que llena el escenario: el póster, la foto o un tramo del video, uno encima del otro. */
export const CAPA: CSSProperties = { position: "absolute", inset: 0 };

/** Lo que tarda el fundido al póster cuando la pasarela queda quieta; termina justo en el límite del movimiento que arranca solo. */
export const FUNDIDO_AL_DETENERSE = 400;
