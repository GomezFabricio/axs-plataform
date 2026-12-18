"use client";

import React, { useEffect, useRef } from "react";
import type { Icono } from "@axs/cms-client/claves";
import { TEXTOS_DEL_PANEL } from "../textos";
import { buscarIconos, llevaBuscador, type OpcionDeIcono } from "./opcionesVisuales";

const TEXTOS = TEXTOS_DEL_PANEL.axs.elegir.icono;

export interface PropsDeLaGrilla {
  /** El `name` de los radios: el camino del campo, único en el formulario (hay uno por pilar, por enlace...). */
  nombre: string;
  /** La etiqueta del campo («Ícono»). */
  leyenda: string;
  obligatorio: boolean;
  opciones: readonly OpcionDeIcono[];
  elegido: string | null | undefined;
  busqueda: string;
  alBuscar: (busqueda: string) => void;
  /** El campo es de solo lectura para esta persona: no se elige ni se busca. */
  soloLectura: boolean;
  /** El formulario está ocupado (guardando): no se elige, pero el buscador sigue con lo escrito. */
  deshabilitada: boolean;
  alElegir: (icono: Icono) => void;
}

/** Enter en el buscador enviaría el formulario de Payload, que guarda el documento: acá solo busca. */
function sinEnviar(evento: React.KeyboardEvent<HTMLInputElement>): void {
  if (evento.key === "Enter") evento.preventDefault();
}

/** Cuánto desplazar la grilla para que el elegido quede en el medio. */
export function desplazamientoAlElegido(caja: Pick<HTMLElement, "clientHeight">, elegido: Pick<HTMLElement, "offsetTop" | "offsetHeight">): number {
  return elegido.offsetTop - (caja.clientHeight - elegido.offsetHeight) / 2;
}

type Observador = new (alCambiar: (entradas: Array<{ contentRect: { height: number } }>) => void) => Pick<ResizeObserver, "observe" | "disconnect">;

/**
 * Corre `accion` una vez, apenas el elemento tiene alto: enseguida si ya se ve, o la primera vez que lo tenga. Una fila
 * plegada de Payload se dibuja con `display: none` (alto cero) y se despliega después, así que medir al montar no sirve.
 * Devuelve cómo dejar de esperar.
 */
export function alHacerseVisible(elemento: HTMLElement, accion: () => void, Observar: Observador = ResizeObserver): () => void {
  if (elemento.clientHeight > 0) {
    accion();
    return () => {};
  }
  const observador = new Observar((entradas) => {
    if (!entradas.some((entrada) => entrada.contentRect.height > 0)) return;
    observador.disconnect();
    accion();
  });
  observador.observe(elemento);
  return () => observador.disconnect();
}

/**
 * Lleva el elegido a la vista dentro de la grilla (que en un campo angosto se recorre adentro), sin mover la página,
 * la primera vez que la grilla se ve. Después, el que elige es quien está mirando.
 */
function useElegidoALaVista(): React.RefObject<HTMLDivElement | null> {
  const grilla = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const caja = grilla.current;
    if (!caja) return undefined;
    return alHacerseVisible(caja, () => {
      const elegido = caja.querySelector<HTMLElement>("input:checked")?.closest("label");
      if (elegido) caja.scrollTop = desplazamientoAlElegido(caja, elegido);
    });
  }, []);
  return grilla;
}

/**
 * Los íconos de la lista como una grilla de radios (el selector de «Sobre mí» de la maqueta): un botón de 52 px con el
 * glifo de Phosphor, el elegido con el borde y el fondo del acento. En un campo angosto la grilla tiene
 * alto fijo y se recorre adentro, y abre mostrando el elegido. El nombre de cada uno es su nombre accesible y su
 * `title`, y debajo de la leyenda se dice con palabras cuál está elegido. Con más de `UMBRAL_DEL_BUSCADOR` íconos lleva
 * un buscador por nombre. Son radios nativos: Tab entra a la grilla y las flechas recorren los íconos.
 */
export function GrillaDeIconos({
  nombre,
  leyenda,
  obligatorio,
  opciones,
  elegido,
  busqueda,
  alBuscar,
  soloLectura,
  deshabilitada,
  alElegir,
}: PropsDeLaGrilla): React.ReactElement {
  const visibles = buscarIconos(opciones, busqueda);
  const actual = opciones.find((opcion) => opcion.nombre === elegido);
  const conBuscador = !soloLectura && llevaBuscador(opciones.length);
  const grilla = useElegidoALaVista();

  return (
    <fieldset className="axs-elegir">
      <legend className="field-label axs-elegir__leyenda">
        {leyenda}
        {obligatorio ? <span className="required">*</span> : null}
      </legend>
      {actual ? <p className="axs-elegir__elegido">{TEXTOS.elegido.replace("{{icono}}", actual.etiqueta)}</p> : null}
      {conBuscador ? (
        <div className="axs-elegir__buscador">
          <i aria-hidden="true" className="ph ph-magnifying-glass" />
          <input
            aria-label={TEXTOS.buscar}
            autoComplete="off"
            onChange={(evento) => alBuscar(evento.target.value)}
            onKeyDown={sinEnviar}
            placeholder={TEXTOS.buscar}
            type="search"
            value={busqueda}
          />
        </div>
      ) : null}
      {/* Siempre en la página: un lector de pantalla anuncia un cambio de una región que ya estaba, no una que aparece. */}
      <p className="axs-elegir__ayuda axs-elegir__estado" role="status">
        {visibles.length === 0 ? TEXTOS.sinResultados : ""}
      </p>
      {visibles.length === 0 ? null : (
        <div className="axs-elegir__iconos" ref={grilla}>
          {visibles.map((opcion) => (
            <label className="axs-icono-opcion" key={opcion.nombre} title={opcion.etiqueta}>
              <input
                aria-label={opcion.etiqueta}
                checked={elegido === opcion.nombre}
                className="axs-elegir__radio"
                disabled={soloLectura || deshabilitada}
                name={nombre}
                onChange={() => alElegir(opcion.nombre)}
                type="radio"
                value={opcion.nombre}
              />
              <span className="axs-icono-opcion__caja">
                <i aria-hidden="true" className={opcion.clase} />
              </span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
