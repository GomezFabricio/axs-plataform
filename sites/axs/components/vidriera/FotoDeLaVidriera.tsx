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
 */
export function FotoDeLaVidriera({
  medio,
  sizes,
  forma,
  motivo = "foto",
  redondeo = "rounded-[var(--radio-lg)]",
}: {
  medio: Medio | null;
  sizes: string;
  forma: FormaDeFoto;
  motivo?: MotivoDeSilueta;
  /** El radio de la captura: el grande para la principal, el chico para las que la acompañan. */
  redondeo?: string;
}) {
  if (medio !== null && !tieneArchivo(medio)) return null;
  if (medio === null || medio.ancho === undefined || medio.alto === undefined) {
    return (
      <div className={`overflow-hidden ${redondeo}`}>
        <ImagenOSilueta medio={medio} forma={forma} motivo={motivo} carga="lazy" />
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
    />
  );
}
