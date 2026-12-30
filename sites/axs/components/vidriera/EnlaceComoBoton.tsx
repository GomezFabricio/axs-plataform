import Link from "next/link";
import type { CSSProperties } from "react";
import {
  CLASE_DEL_BOTON_DE_ACCION,
  ESTILO_BASE_DEL_BOTON_DE_ACCION,
  FOCO_DEL_BOTON_DE_ACCION,
  VARIANTES_DEL_BOTON_DE_ACCION,
} from "@axs/secciones/basicos";

/** Lo que el sitio cambia de la forma del botón del paquete (D100): el radio y la sombra, y el texto centrado cuando ocupa la fila entera. */
const FORMA_DEL_SITIO: CSSProperties = { borderRadius: "var(--radio-boton)", boxShadow: "none", justifyContent: "center" };

/** El alto de todo botón del sitio, el de la maqueta aprobada (D115). */
const ALTO_DEL_BOTON = 48;

/** El relleno de arriba y de abajo: con el borde y un renglón queda por debajo de `ALTO_DEL_BOTON`, que manda. */
const RELLENO_VERTICAL = 12;

/**
 * El estilo de todo botón del sitio: el de `BotonDeAccion` en su variante, con la forma del sitio encima (D100). Lo usan los enlaces con
 * aspecto de botón y el botón del formulario de contacto (D106).
 *
 * El lleno y el secundario miden lo mismo en la misma fila (D115): el secundario del paquete suma un borde de 1 px y el lleno no, así que el
 * lleno lleva acá un borde transparente del mismo ancho, y los dos el mismo relleno vertical y el alto de la maqueta, 48 px. El relleno de
 * los costados sigue siendo el de cada variante. Los estilos del paquete no cambian: los otros sitios siguen igual.
 */
export function estiloDelBotonDelSitio(variante: "principal" | "secundario"): CSSProperties {
  const { padding, ...delPaquete } = { ...ESTILO_BASE_DEL_BOTON_DE_ACCION, ...VARIANTES_DEL_BOTON_DE_ACCION[variante] };
  const costados = String(padding).split(/\s+/)[1] ?? String(padding);
  return {
    ...delPaquete,
    ...(variante === "principal" ? { border: "1px solid transparent" } : {}),
    padding: `${RELLENO_VERTICAL}px ${costados}`,
    minHeight: ALTO_DEL_BOTON,
    ...FORMA_DEL_SITIO,
  };
}

/**
 * Un enlace de Next con el aspecto de `BotonDeAccion` (D64): principal (lleno, con `--acento-texto`) o secundario (un borde fino). Usa los
 * estilos y el foco que el paquete exporta, sin copiarlos; el `<style>` del foco lleva el `href` del paquete, así React lo escribe una
 * sola vez por página. Lo usan `BotonAlAlta` y el enlace secundario de la portada, que lleva a otra página de la vidriera.
 *
 * La forma es la del sitio y no la del paquete (D100): el radio de `--radio-boton` (en Axs, el rectángulo de 6 px de la maqueta, el mismo
 * de los botones del alta y del de arrepentimiento) y sin la sombra del acento debajo del lleno. `BotonDeAccion` sigue igual para los otros
 * sitios.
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
      style={{ ...estiloDelBotonDelSitio(variante), ...estilo }}
    >
      <style href={CLASE_DEL_BOTON_DE_ACCION} precedence="default">
        {FOCO_DEL_BOTON_DE_ACCION}
      </style>
      {texto}
    </Link>
  );
}
