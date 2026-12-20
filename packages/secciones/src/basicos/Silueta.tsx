import type { ReactNode } from "react";
import { Icono } from "./Icono";

/**
 * La proporción de la foto que la silueta reemplaza (diseño, sección 6): con la misma forma, la página tiene el mismo ritmo
 * con fotos y sin ellas.
 */
export type FormaDeFoto = "retrato" | "vertical" | "cuadrada" | "paisaje" | "panoramica";

/** Qué foto falta: una persona, una foto cualquiera, la portada de un video, un producto (un frasco, en perfumes) o un lugar (un local). */
export type MotivoDeSilueta = "persona" | "foto" | "video" | "producto" | "lugar";

const PROPORCION: Record<FormaDeFoto, string> = {
  retrato: "4 / 5",
  vertical: "9 / 16",
  cuadrada: "1 / 1",
  paisaje: "3 / 2",
  panoramica: "16 / 9",
};

/** Un ícono de Phosphor por motivo. El nombre es el de la clase `ph-<nombre>` de la hoja de trazo fino. */
const ICONO: Record<MotivoDeSilueta, string> = { persona: "user", foto: "image", video: "play", producto: "drop", lugar: "storefront" };

/**
 * El relleno: la superficie con el velo del acento suave (la de siempre) o la superficie sola. Una grilla de fotos alterna
 * los dos para que se lea como grilla y no como un solo bloque (diseño, sección 8.2).
 */
export type TonoDeSilueta = "acento" | "superficie";

const FONDO: Record<TonoDeSilueta, string> = {
  acento: "color-mix(in srgb, var(--acento-suave) 55%, var(--superficie))",
  superficie: "var(--superficie)",
};

/**
 * Lo que se dibuja en lugar de una foto que todavía no está: una superficie con un velo del acento suave y un ícono de trazo
 * fino a media opacidad. Va con `aria-hidden`: no hay foto que describir. No tiene animación: no es una carga, es un lugar
 * que espera su foto. Todo sale de tokens del catálogo, así que se ve bien con cada paleta, la oscura incluida.
 *
 * Solo la dibuja `ImagenOSilueta`: ninguna sección arma la suya (un test lo vigila). La silueta nunca llega al público: una
 * sección visible con una foto obligatoria vacía no se publica (diseño, sección 7).
 *
 * El ícono se mide contra el ancho de la silueta (`cqw`), no contra el de la pantalla: la misma silueta sirve en una portada
 * entera y en la miniatura de una tira.
 *
 * Con `llenar`, la caja es de la sección (su proporción y su radio, como la de la foto recortada que reemplaza): la silueta
 * la ocupa entera y hereda el radio, sin imponer su forma.
 */
export function Silueta({
  forma,
  motivo,
  llenar = false,
  tono = "acento",
}: {
  forma: FormaDeFoto;
  motivo: MotivoDeSilueta;
  llenar?: boolean;
  tono?: TonoDeSilueta;
}): ReactNode {
  return (
    <div
      aria-hidden="true"
      style={{
        boxSizing: "border-box",
        width: "100%",
        ...(llenar ? { height: "100%" } : { aspectRatio: PROPORCION[forma] }),
        containerType: "inline-size",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: llenar ? "inherit" : "var(--radio-lg, 20px)",
        border: "1px solid var(--borde-tenue)",
        background: FONDO[tono],
      }}
    >
      <Icono nombre={ICONO[motivo]} peso="light" color="var(--acento-texto)" style={{ fontSize: "clamp(32px, 22cqw, 72px)", opacity: 0.5 }} />
    </div>
  );
}
