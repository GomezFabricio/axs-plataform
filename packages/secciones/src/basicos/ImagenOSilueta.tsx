import type { Medio } from "@axs/cms-client";
import type { ReactNode } from "react";
import { hayArchivo } from "../archivos";
import { Silueta, type FormaDeFoto, type MotivoDeSilueta } from "./Silueta";

/**
 * La foto de una sección de catálogo, o su silueta si todavía no hay. Es el único lugar que decide qué dibujar:
 *
 * - `medio` con archivo: la foto, con su texto alternativo.
 * - `null`: la silueta. Solo la vista previa arma una foto nula (`aMedioOSilueta` del CMS, DP11); lo publicado trae siempre
 *   un medio.
 * - `medio` con la dirección vacía (un archivo que cambió de dueño o ya no existe, D74 del proyecto 3): nada. No es una foto
 *   que falte de cargar sino un archivo que ya no está, y una silueta en lo publicado sería el defecto que el diseño evita.
 *   La sección que dibuja una figura alrededor se la saca con `hayArchivo`.
 *
 * La foto va en línea, como cualquier `<img>`, y a su ancho: la sección que la quiera en bloque o recortada la envuelve.
 * `prioridad` es para la foto que abre la página (se pide ya); las demás se cargan al llegar. `forma` y `motivo` son lo que la
 * silueta necesita y la foto no usa.
 */
export function ImagenOSilueta({
  medio,
  forma,
  motivo,
  prioridad = false,
  tamanos,
}: {
  medio: Medio | null;
  forma: FormaDeFoto;
  motivo: MotivoDeSilueta;
  prioridad?: boolean;
  tamanos?: string;
}): ReactNode {
  if (medio === null) return <Silueta forma={forma} motivo={motivo} />;
  if (!hayArchivo(medio)) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={medio.url}
      alt={medio.textoAlternativo}
      sizes={tamanos}
      loading={prioridad ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={prioridad ? "high" : undefined}
      style={{ width: "100%", height: "auto" }}
    />
  );
}
