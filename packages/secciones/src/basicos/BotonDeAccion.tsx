import type { CSSProperties } from "react";
import type { Ajustes, Boton } from "@axs/cms-client";
import { atributosDeAccion, iconoDeAccion } from "../enlaces";
import { Icono } from "./Icono";

/** La clase que lleva todo botón con el aspecto de `BotonDeAccion`: la que marca su foco. */
export const CLASE_DEL_BOTON_DE_ACCION = "axs-boton-de-accion";

/*
 * El foco del teclado, que los estilos en línea no pueden marcar. Va acá porque el paquete no importa CSS: React 19
 * sube este `<style>` al `<head>` una sola vez por página (`href` + `precedence`). Sale del paquete, con la clase, los estilos de la
 * base y de las variantes, para el botón al alta del sitio de Axs: un enlace de Next que no lleva una acción del contrato y se ve igual
 * (D64 del sitio de Axs). Quien los usa dibuja este `<style>` con el mismo `href`, así React lo escribe una sola vez.
 */
export const FOCO_DEL_BOTON_DE_ACCION = `.${CLASE_DEL_BOTON_DE_ACCION}:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}`;

export const ESTILO_BASE_DEL_BOTON_DE_ACCION: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  padding: "15px 26px",
  borderRadius: "var(--radio-pill, 999px)",
  fontFamily: "var(--fuente-texto)",
  fontWeight: 600,
  fontSize: 15,
  lineHeight: 1.3,
  textDecoration: "none",
};

/**
 * Cómo se ve cada variante. Las dos tienen la forma de los botones de la portada (píldora, 15 px, seminegrita).
 * - `principal`: lleno, con el ícono de lo que hace (el de WhatsApp o una flecha). El fondo es el rosa del texto chico
 *   (`--acento-texto`, el mismo matiz del acento, apenas más oscuro), no `--acento`: el texto blanco pasa AA en cada
 *   paleta (5,6:1 en la rosa, 7,4:1 en la frambuesa), y sobre el acento de la rosa daría 2,6:1 (D94).
 * - `secundario`: un borde fino sobre un velo de la superficie, sin ícono, como el secundario de la portada.
 */
export const VARIANTES_DEL_BOTON_DE_ACCION: Readonly<Record<"principal" | "secundario", CSSProperties>> = {
  principal: {
    background: "var(--acento-texto)",
    color: "var(--texto-sobre-acento)",
    boxShadow: "var(--sombra-acento)",
  },
  secundario: {
    background: "var(--boton-secundario-fondo)",
    color: "var(--texto-secundario)",
    border: "1px solid var(--boton-secundario-borde)",
    padding: "15px 22px",
  },
};

/**
 * El botón grande (la sección de enlaces con foto, como su maqueta): más alto, de letra más grande y con el ícono a 1,25 veces la
 * letra. Solo cambia el tamaño: el color y la forma siguen siendo los de la variante.
 */
const GRANDE: CSSProperties = { minHeight: 56, fontSize: "1.375rem", paddingInline: "1.6em" };

/**
 * Un botón con una acción del contrato (diseño, sección 8): lleva a donde dice `enlaceDeAccion` (WhatsApp y los enlaces
 * en otra pestaña, una sección de la página en la misma). El texto es el del CMS.
 */
export function BotonDeAccion({
  boton,
  ajustes,
  variante,
  estilo,
  descritoPor,
  icono = "segunLaVariante",
  tamano = "normal",
}: {
  boton: Boton;
  ajustes: Ajustes;
  variante: "principal" | "secundario";
  /** Lo que pide el lugar donde va (por ejemplo, que no se achique en una fila): nunca su color ni su forma. */
  estilo?: CSSProperties;
  /**
   * El `id` de lo que describe a este botón (`aria-describedby`): para cuando varios botones dicen lo mismo («Consultar») y un lector
   * de pantalla no los distingue. Sin él, el botón no lleva el atributo.
   */
  descritoPor?: string;
  /**
   * Qué botón lleva ícono. `segunLaVariante` (el de siempre): el principal, con el de lo que hace (el logo de WhatsApp o una flecha), y
   * el secundario ninguno. `soloWhatsApp` (la portada con giro, como su maqueta): el que lleva a WhatsApp, con su logo, sea principal o
   * secundario, y ninguno el que lleva a una sección o a un enlace. El ícono toma el color del texto del botón.
   */
  icono?: "segunLaVariante" | "soloWhatsApp";
  /** `normal` (el de siempre) o `grande` (`GRANDE`: lo que pide la sección de enlaces con foto). Un `estilo` del lugar gana sobre los dos. */
  tamano?: "normal" | "grande";
}) {
  const conIcono = icono === "soloWhatsApp" ? boton.accion.tipo === "whatsapp" : variante === "principal";
  return (
    <a
      {...atributosDeAccion(boton.accion, ajustes)}
      data-boton-de-accion=""
      {...(descritoPor === undefined ? {} : { "aria-describedby": descritoPor })}
      className={CLASE_DEL_BOTON_DE_ACCION}
      style={{ ...ESTILO_BASE_DEL_BOTON_DE_ACCION, ...VARIANTES_DEL_BOTON_DE_ACCION[variante], ...(tamano === "grande" ? GRANDE : {}), ...estilo }}
    >
      <style href={CLASE_DEL_BOTON_DE_ACCION} precedence="default">
        {FOCO_DEL_BOTON_DE_ACCION}
      </style>
      {conIcono ? (
        <Icono
          nombre={iconoDeAccion(boton.accion)}
          size={19}
          color={icono === "soloWhatsApp" ? "currentColor" : "var(--texto-sobre-acento)"}
          {...(tamano === "grande" ? { style: { fontSize: "1.25em" } } : {})}
        />
      ) : null}
      {boton.texto}
    </a>
  );
}
