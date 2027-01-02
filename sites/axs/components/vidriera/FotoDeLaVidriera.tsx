import type { CSSProperties } from "react";
import Image from "next/image";
import type { Medio } from "@axs/cms-client";
import { ImagenOSilueta, type FormaDeFoto, type MotivoDeSilueta } from "@axs/secciones/basicos";
import { tieneArchivo } from "@/lib/contenido";
import { SOMBRA_DE_CAPTURA } from "./clases";

/**
 * Una foto del CMS en una sección de la vidriera: `next/image`, que la optimiza desde la carpeta de fotos del CMS (D42), diferida y con su
 * tamaño reservado (el ancho y el alto del medio), con el `sizes` del lugar donde va. La única que se pide antes es la de la portada, que
 * no pasa por acá.
 *
 * - `null` (solo en la vista previa): la silueta del paquete, con la forma de la foto que falta.
 * - Una foto sin archivo (la de otro cliente llega con la dirección vacía en lo publicado, D68): nada.
 * - Sin su tamaño (un medio viejo): la foto tal cual, a su ancho, como las de las secciones del catálogo.
 *
 * `principal` es la foto que abre una página (la del a medida, tarea 11): se pide primero (`loading="eager"` y `fetchPriority="high"`), como
 * la portada del inicio y la primera muestra de un rubro. Ninguna otra foto de la página la lleva.
 *
 * Con `recorte` (D97, D98), la foto llena un marco sin deformarse (`object-cover`), recortada desde `foco`: el marco da el alto, con una
 * proporción fija o con el alto de la fila donde va, así dos capturas de proporciones distintas empiezan y terminan a la misma altura. El
 * marco lleva la proporción de la foto en `--proporcion` (`aspect-(--proporcion)` la usa donde no se recorta), o una apaisada de 16 / 10 si
 * el medio no trae su tamaño.
 */
export function FotoDeLaVidriera({
  medio,
  sizes,
  forma,
  motivo = "foto",
  redondeo = "rounded-[var(--radio-lg)]",
  recorte,
  principal = false,
}: {
  medio: Medio | null;
  sizes: string;
  forma: FormaDeFoto;
  motivo?: MotivoDeSilueta;
  /** El radio de la captura: el grande para la principal, el chico para las que la acompañan. */
  redondeo?: string;
  /** Las clases del marco que recorta la foto (su alto o su proporción, por ancho) y de qué lado se recorta (`object-left-top`). */
  recorte?: { marco: string; foco: string };
  /** La imagen principal de la página: se pide primero, sin diferir. */
  principal?: boolean;
}) {
  const pedido = principal ? ({ loading: "eager", fetchPriority: "high" } as const) : {};
  if (medio !== null && !tieneArchivo(medio)) return null;
  if (recorte !== undefined) {
    const proporcion = { "--proporcion": medio?.ancho !== undefined && medio.alto !== undefined ? `${medio.ancho} / ${medio.alto}` : "16 / 10" } as CSSProperties;
    return (
      <div className={`relative overflow-hidden ${redondeo} ${SOMBRA_DE_CAPTURA} ${recorte.marco}`} style={proporcion}>
        {medio === null ? (
          <ImagenOSilueta medio={null} forma={forma} motivo={motivo} carga="lazy" />
        ) : (
          <Image src={medio.url} alt={medio.textoAlternativo} fill sizes={sizes} className={`object-cover ${recorte.foco}`} {...pedido} />
        )}
      </div>
    );
  }
  if (medio === null || medio.ancho === undefined || medio.alto === undefined) {
    return (
      <div className={`overflow-hidden ${redondeo}`}>
        <ImagenOSilueta medio={medio} forma={forma} motivo={motivo} {...(principal ? { prioridad: true } : { carga: "lazy" as const })} />
      </div>
    );
  }
  return (
    <Image
      src={medio.url}
      alt={medio.textoAlternativo}
      width={medio.ancho}
      height={medio.alto}
      sizes={sizes}
      className={`block h-auto w-full ${redondeo} ${SOMBRA_DE_CAPTURA}`}
      {...pedido}
    />
  );
}
