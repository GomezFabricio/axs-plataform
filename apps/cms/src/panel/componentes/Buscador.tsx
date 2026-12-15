"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { filtrarComandos, type Comando } from "../buscador";
import { esAtajoDelBuscador, esMac, moverIndice } from "../teclado";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.menu;

/** La plataforma que informa el navegador: la nueva (`userAgentData`) si está, y si no la de siempre. */
export function plataformaDelNavegador(): string {
  const datos = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  return datos?.platform ?? navigator.platform ?? "";
}

/**
 * El buscador del panel (⌘K, o Ctrl+K fuera de Mac): un `<dialog>` modal con el campo «¿Qué querés
 * hacer?» y la lista de comandos filtrada. El campo es un combobox: las flechas mueven la opción activa
 * (`aria-activedescendant`), Enter la elige y Escape cierra. Al cerrar, el navegador devuelve el foco a
 * donde estaba. Elegir un comando lo hace `alElegir`; si devuelve false (no se pudo cambiar de espacio),
 * el diálogo queda abierto con el error.
 */
export function Buscador({
  comandos,
  abierto,
  alAbrir,
  alCerrar,
  alElegir,
}: {
  comandos: readonly Comando[];
  abierto: boolean;
  alAbrir: () => void;
  alCerrar: () => void;
  alElegir: (comando: Comando) => Promise<boolean>;
}): React.ReactElement {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [activo, setActivo] = useState(0);
  const [eligiendo, setEligiendo] = useState(false);
  const [fallo, setFallo] = useState(false);
  const visibles = useMemo(() => filtrarComandos(comandos, texto), [comandos, texto]);
  const indiceActivo = Math.min(activo, visibles.length - 1);
  const idDeOpcion = (indice: number): string => `${id}-opcion-${indice}`;

  // El atajo se escucha en todo el documento, mientras el menú esté en la página.
  useEffect(() => {
    function alPulsar(evento: KeyboardEvent): void {
      if (evento.defaultPrevented || !esAtajoDelBuscador(evento, esMac(plataformaDelNavegador()))) return;
      evento.preventDefault();
      alAbrir();
    }
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [alAbrir]);

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (abierto && !elemento.open) {
      elemento.showModal();
      campo.current?.focus();
    } else if (!abierto && elemento.open) {
      elemento.close();
    }
  }, [abierto]);

  // La opción activa queda a la vista cuando la lista se desliza.
  useEffect(() => {
    if (indiceActivo >= 0) document.getElementById(`${id}-opcion-${indiceActivo}`)?.scrollIntoView({ block: "nearest" });
  }, [id, indiceActivo]);

  /** Al cerrar (Escape, afuera o al elegir) el buscador vuelve a empezar vacío. */
  function alCerrarElDialogo(): void {
    setTexto("");
    setActivo(0);
    setFallo(false);
    setEligiendo(false);
    alCerrar();
  }

  async function elegir(comando: Comando | undefined): Promise<void> {
    if (!comando || eligiendo) return;
    setEligiendo(true);
    setFallo(false);
    const listo = await alElegir(comando);
    setEligiendo(false);
    if (!listo) setFallo(true);
  }

  function alPulsarEnElCampo(evento: React.KeyboardEvent<HTMLInputElement>): void {
    if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
      evento.preventDefault();
      const siguiente = moverIndice(indiceActivo, visibles.length, evento.key);
      if (siguiente !== null) setActivo(siguiente);
    } else if (evento.key === "Enter") {
      evento.preventDefault();
      void elegir(visibles[indiceActivo]);
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="axs-buscador"
      aria-label={TEXTOS.buscadorEtiqueta}
      onClose={alCerrarElDialogo}
      // Tocar el fondo (el propio diálogo, fuera de su caja) lo cierra; con el teclado se cierra con Escape.
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) evento.currentTarget.close();
      }}
    >
      <div className="axs-buscador__campo">
        <i className="ph ph-magnifying-glass" aria-hidden="true" />
        <input
          ref={campo}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={indiceActivo >= 0 ? idDeOpcion(indiceActivo) : undefined}
          aria-label={TEXTOS.buscadorEtiqueta}
          placeholder={TEXTOS.buscadorCampo}
          autoComplete="off"
          spellCheck={false}
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value);
            setActivo(0);
          }}
          onKeyDown={alPulsarEnElCampo}
        />
        <kbd aria-hidden="true">{TEXTOS.cerrar}</kbd>
      </div>
      <ul id={`${id}-lista`} role="listbox" aria-label={TEXTOS.buscadorResultados} className="axs-buscador__lista">
        {visibles.map((comando, indice) => (
          <li
            key={`${comando.tipo}-${comando.etiqueta}`}
            id={idDeOpcion(indice)}
            role="option"
            aria-selected={indice === indiceActivo}
            className="axs-buscador__opcion"
            onClick={() => void elegir(comando)}
            onMouseMove={() => setActivo(indice)}
          >
            <i className={`ph ph-${comando.icono}`} aria-hidden="true" />
            <span className="axs-buscador__etiqueta">{comando.etiqueta}</span>
            <span className="axs-buscador__tipo">{comando.tipo}</span>
          </li>
        ))}
      </ul>
      <p role="status" className="axs-buscador__vacio">
        {visibles.length === 0 ? TEXTOS.sinResultados : ""}
      </p>
      {fallo ? (
        <p role="alert" className="axs-buscador__error">
          {TEXTOS.errorAlCambiar}
        </p>
      ) : null}
    </dialog>
  );
}
