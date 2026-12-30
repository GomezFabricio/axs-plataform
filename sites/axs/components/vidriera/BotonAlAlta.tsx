import type { CSSProperties } from "react";
import { direccionDelAlta, type ParametrosDelAlta } from "@/lib/alta/direccion";
import { EnlaceComoBoton } from "./EnlaceComoBoton";

/**
 * Un botón de la vidriera al alta (sección 9 del diseño, D64): un enlace de Next con el aspecto de `BotonDeAccion`, principal (lleno, con
 * `--acento-texto`) o secundario. `BotonDeAccion` pide una acción del contrato, que no puede ir al alta: este usa los estilos y el foco
 * que el paquete exporta, sin copiarlos (`EnlaceComoBoton`). La dirección sale de `direccionDelAlta` con un pedido de
 * `PEDIDOS_DE_LA_VIDRIERA`; el texto, del CMS. Sin ícono: los botones de la maqueta aprobada no lo llevan.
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
  return <EnlaceComoBoton texto={texto} href={direccionDelAlta(pedido)} variante={variante} estilo={estilo} prefetch={false} alAlta />;
}
