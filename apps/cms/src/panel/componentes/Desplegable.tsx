"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { moverIndice, posicionDelMenu } from "../teclado";

/**
 * Un botón que abre un menú desplegable (el selector de espacio, la cuenta): un `popover` nativo con
 * `role="menu"`. El navegador lo pone en la capa superior (no lo recorta el menú lateral), lo cierra con
 * Escape o al tocar afuera, y el botón lo abre y lo cierra con `popovertarget`. Acá se suma lo que el
 * navegador no hace: ubicarlo junto al botón, llevar el foco a la primera opción, moverse con las flechas
 * y devolver el foco al botón al cerrar.
 */
export function Desplegable({
  etiqueta,
  claseDelBoton,
  etiquetaDelBoton,
  tituloDelBoton,
  contenidoDelBoton,
  children,
}: {
  /** El nombre del menú, para un lector de pantalla. */
  etiqueta: string;
  claseDelBoton: string;
  /** El nombre del botón, si su contenido no alcanza (un botón de solo ícono). */
  etiquetaDelBoton?: string;
  tituloDelBoton?: string;
  contenidoDelBoton: React.ReactNode;
  /** Las opciones: elementos con `role="menuitem"` o `"menuitemradio"`. Elegir una cierra el menú. */
  children: React.ReactNode;
}): React.ReactElement {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const elemento = menu.current;
    if (!elemento) return;
    function opciones(): HTMLElement[] {
      return [...(elemento?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
    }
    function alCambiar(evento: Event): void {
      if (!elemento || !boton.current) return;
      const abre = (evento as ToggleEvent).newState === "open";
      setAbierto(abre);
      if (abre) {
        const posicion = posicionDelMenu(
          boton.current.getBoundingClientRect(),
          { ancho: window.innerWidth, alto: window.innerHeight },
          { ancho: elemento.offsetWidth, alto: elemento.offsetHeight },
        );
        elemento.style.left = `${posicion.left}px`;
        elemento.style.top = "top" in posicion ? `${posicion.top}px` : "auto";
        elemento.style.bottom = "bottom" in posicion ? `${posicion.bottom}px` : "auto";
        (opciones().find((opcion) => opcion.getAttribute("aria-checked") === "true") ?? opciones()[0])?.focus();
        return;
      }
      // Si el foco quedó adentro (o se perdió), vuelve al botón; si se tocó otra cosa, queda ahí.
      const conFoco = document.activeElement;
      if (conFoco === null || conFoco === document.body || elemento.contains(conFoco)) boton.current.focus();
    }
    elemento.addEventListener("toggle", alCambiar);
    return () => elemento.removeEventListener("toggle", alCambiar);
  }, []);

  function cerrar(): void {
    menu.current?.hidePopover();
  }

  function alPulsar(evento: React.KeyboardEvent<HTMLDivElement>): void {
    if (evento.key === "Tab") {
      evento.preventDefault();
      cerrar();
      return;
    }
    const opciones = [...(menu.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
    const actual = Math.max(0, opciones.indexOf(document.activeElement as HTMLElement));
    const siguiente = moverIndice(actual, opciones.length, evento.key);
    if (siguiente === null) return;
    evento.preventDefault();
    opciones[siguiente]?.focus();
  }

  return (
    <>
      <button
        ref={boton}
        type="button"
        className={claseDelBoton}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={etiquetaDelBoton}
        title={tituloDelBoton}
        popoverTarget={id}
      >
        {contenidoDelBoton}
      </button>
      {/* Las teclas y los clics se escuchan en el menú: las opciones son sus hijos y el foco siempre está en una. */}
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={etiqueta}
        className="axs-desplegable"
        onKeyDown={alPulsar}
        onClick={(evento) => {
          if ((evento.target as Element).closest('[role^="menuitem"]')) cerrar();
        }}
      >
        {children}
      </div>
    </>
  );
}
