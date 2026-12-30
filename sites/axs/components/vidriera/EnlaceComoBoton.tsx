import Link from "next/link";
import type { CSSProperties } from "react";
import {
  CLASE_DEL_BOTON_DE_ACCION,
  ESTILO_BASE_DEL_BOTON_DE_ACCION,
  FOCO_DEL_BOTON_DE_ACCION,
  VARIANTES_DEL_BOTON_DE_ACCION,
} from "@axs/secciones/basicos";

/**
 * Un enlace de Next con el aspecto de `BotonDeAccion` (D64): principal (lleno, con `--acento-texto`) o secundario (un borde fino). Usa los
 * estilos y el foco que el paquete exporta, sin copiarlos; el `<style>` del foco lleva el `href` del paquete, así React lo escribe una
 * sola vez por página. Lo usan `BotonAlAlta` y el enlace secundario de la portada, que lleva a otra página de la vidriera.
 */
export function EnlaceComoBoton({
  texto,
  href,
  variante = "principal",
  estilo,
  prefetch,
  alAlta = false,
}: {
  texto: string;
  href: string;
  variante?: "principal" | "secundario";
  /** Lo que pide el lugar donde va (por ejemplo, el tamaño en la cabecera): nunca su color ni su forma. */
  estilo?: CSSProperties;
  prefetch?: false;
  /** Marca los botones que van al alta (`data-boton-al-alta`). */
  alAlta?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      data-boton-al-alta={alAlta ? "" : undefined}
      className={CLASE_DEL_BOTON_DE_ACCION}
      style={{ ...ESTILO_BASE_DEL_BOTON_DE_ACCION, ...VARIANTES_DEL_BOTON_DE_ACCION[variante], ...estilo }}
    >
      <style href={CLASE_DEL_BOTON_DE_ACCION} precedence="default">
        {FOCO_DEL_BOTON_DE_ACCION}
      </style>
      {texto}
    </Link>
  );
}
