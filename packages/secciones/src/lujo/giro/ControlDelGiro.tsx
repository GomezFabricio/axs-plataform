"use client";

import type { ReactNode } from "react";
import { Icono } from "../../basicos/Icono";
import { useNavegador } from "../navegador";
import { conexionSinGiro } from "./fuente";
import { pausarLosGiros, seguirLosGiros, useGirosEnPausa, verSoloEsteGiro } from "./pausa";

/**
 * El control de los giros (DP7 del rediseño de los sitios, WCAG 2.2.2): un botón con su ícono y su texto, que llegan del CMS. Dos modos,
 * que elige quien lo usa:
 * - `pausa`, con movimiento: «Pausar el giro» (ícono `pause`) pausa todos los giros de la página y pasa a «Seguir el giro» (`play`),
 *   que los vuelve a andar. Lo pausado desde el control de otra sección también se ve acá.
 * - `pedido`, con menos movimiento: «Ver el giro» (`play`) le avisa a quien lo usa (`alPedir`), que pone ese giro en bucle y pasa el
 *   control a `pausa`. Lo pedido anda aunque antes se hubieran pausado los giros: con el nombre del giro (`idDelGiro`, el mismo que lleva
 *   su `VideoDelGiro`), solo ese sale de la pausa y los demás siguen pausados (`verSoloEsteGiro`); sin nombre, saca la pausa de todos.
 *
 * La etiqueta cambia con el estado, así que no lleva `aria-pressed` (el lector diría «Seguir el giro, presionado»). Sin JavaScript, o con
 * ahorro de datos o una conexión lenta, no hay giro que pausar: el botón va `hidden`. Si un giro falla, quien lo usa deja de dibujar
 * su control (lo sabe por `alFallar`).
 */
export function ControlDelGiro({
  textos,
  modo,
  alPedir,
  idDelGiro,
}: {
  textos: { pausar: string; seguir: string; verElGiro: string };
  modo: "pausa" | "pedido";
  alPedir?: () => void;
  /** El nombre del giro que controla, el mismo que su `VideoDelGiro`: así «Ver el giro» saca de la pausa solo a ese. */
  idDelGiro?: string;
}): ReactNode {
  const enPausa = useGirosEnPausa(idDelGiro);
  const navegador = useNavegador();
  const pide = modo === "pedido";
  const estado = pide ? "pedido" : enPausa ? "seguir" : "pausar";

  const alTocar = () => {
    if (pide) {
      if (idDelGiro === undefined) seguirLosGiros();
      else verSoloEsteGiro(idDelGiro);
      alPedir?.();
    } else if (enPausa) {
      seguirLosGiros();
    } else {
      pausarLosGiros();
    }
  };

  return (
    <>
      <style href="axs-giro-control" precedence="default">
        {ESTILO_DEL_CONTROL}
      </style>
      <button type="button" className="giro-control" data-control-giro={estado} hidden={conexionSinGiro(navegador)} onClick={alTocar}>
        <Icono nombre={estado === "pausar" ? "pause" : "play"} peso="regular" size={18} color="currentColor" />
        <span>{pide ? textos.verElGiro : enPausa ? textos.seguir : textos.pausar}</span>
      </button>
    </>
  );
}

/*
 * Un enlace de texto con su ícono, del color de lo que lo rodea: la sección le da el tono (sobre el estudio, el claro). Al menos 44 px de
 * alto para el dedo. Con `:where` para que la sección lo cambie con su propia clase; `[hidden]` gana sobre el `display` de acá.
 */
const ESTILO_DEL_CONTROL = `:where(.giro-control) {
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
  min-height: 44px;
  padding: 0.4em 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
:where(.giro-control[hidden]) {
  display: none;
}
:where(.giro-control > span) {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.3em;
}
:where(.giro-control:focus-visible) {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}`;
