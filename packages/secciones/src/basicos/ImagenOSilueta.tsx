import type { Medio } from "@axs/cms-client";
import type { ReactNode } from "react";
import { hayArchivo } from "../archivos";
import { Silueta, type FormaDeFoto, type MotivoDeSilueta, type TonoDeSilueta } from "./Silueta";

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
 * Sin pedirlo, el `<img>` sale con `src`, `alt` y el ancho, nada más: es lo que dibuja el sitio de Sabrina y no cambia. `prioridad`
 * es para la foto que abre la página (`loading="eager"` y `fetchPriority="high"`); `carga` elige `loading` si la sección lo
 * pide. `forma` y `motivo` son lo que la silueta necesita y la foto no usa.
 *
 * `recorte` es para la sección que pone la caja (su proporción o su lugar en una grilla, y su radio): la foto la llena,
 * recortada con `object-fit: cover`, y la silueta también, con el radio de la caja. Como la caja ya tiene su tamaño antes de
 * que llegue la foto, una foto perezosa (`carga="lazy"`) no mueve lo que viene abajo. `tono` elige el relleno de la silueta
 * (las grillas lo alternan).
 */
export function ImagenOSilueta({
  medio,
  forma,
  motivo,
  prioridad = false,
  carga,
  recorte = false,
  tono,
}: {
  medio: Medio | null;
  forma: FormaDeFoto;
  motivo: MotivoDeSilueta;
  prioridad?: boolean;
  carga?: "lazy" | "eager";
  recorte?: boolean;
  tono?: TonoDeSilueta;
}): ReactNode {
  if (medio === null) return <Silueta forma={forma} motivo={motivo} llenar={recorte} tono={tono} />;
  if (!hayArchivo(medio)) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={medio.url}
      alt={medio.textoAlternativo}
      loading={prioridad ? "eager" : carga}
      fetchPriority={prioridad ? "high" : undefined}
      style={recorte ? { display: "block", width: "100%", height: "100%", objectFit: "cover" } : { width: "100%", height: "auto" }}
    />
  );
}
