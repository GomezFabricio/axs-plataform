import Link from "next/link";
import type { CSSProperties } from "react";
import {
  CLASE_DEL_BOTON_DE_ACCION,
  ESTILO_BASE_DEL_BOTON_DE_ACCION,
  FOCO_DEL_BOTON_DE_ACCION,
  VARIANTES_DEL_BOTON_DE_ACCION,
} from "@axs/secciones/basicos";
import { direccionDelAlta, type ParametrosDelAlta } from "@/lib/alta/direccion";

/**
 * Un botón de la vidriera al alta (sección 9 del diseño, D64): un enlace de Next con el aspecto de `BotonDeAccion`, principal (lleno, con
 * `--acento-texto`) o secundario. `BotonDeAccion` pide una acción del contrato, que no puede ir al alta: este usa los estilos y el foco
 * que el paquete exporta, sin copiarlos. La dirección sale de `direccionDelAlta` con un pedido de `PEDIDOS_DE_LA_VIDRIERA`; el texto, del
 * CMS. Sin ícono: los botones de la maqueta aprobada no lo llevan.
 *
 * Sin prefetch: el alta es otro layout raíz (el grupo `(marco)`), así que entrar es una carga completa igual, y adelantarla en cada
 * visita le pediría al CMS las opciones del alta por nada.
 */
export function BotonAlAlta({
  texto,
  pedido,
  variante = "principal",
  estilo,
}: {
  texto: string;
  pedido: ParametrosDelAlta;
  variante?: "principal" | "secundario";
  /** Lo que pide el lugar donde va (por ejemplo, el tamaño en la cabecera): nunca su color ni su forma. */
  estilo?: CSSProperties;
}) {
  return (
    <Link
      href={direccionDelAlta(pedido)}
      prefetch={false}
      data-boton-al-alta=""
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
