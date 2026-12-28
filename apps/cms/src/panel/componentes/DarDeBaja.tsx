"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useId, useRef, useState } from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.suscripcion.baja;
/** Lo que acepta la ruta de la baja (`LARGO_MAXIMO_DEL_MOTIVO` de `cobros/servicios/baja.ts`). */
const LARGO_MAXIMO_DEL_MOTIVO = 300;

/**
 * «Dar de baja el sitio» en dos pasos (diseño de suscripciones y cobros, sección 14): el botón abre el formulario y la baja se confirma
 * escribiendo el nombre del sitio tal como aparece, con un motivo si se quiere. El botón de confirmar se habilita recién con el nombre
 * escrito; el servidor lo vuelve a comprobar (`darDeBaja`). Al confirmar, la pantalla se vuelve a leer y dice hasta cuándo sigue el sitio.
 */
export function DarDeBaja({ nombreDelSitio }: { nombreDelSitio: string }): React.ReactElement {
  const router = useRouter();
  const idDelNombre = useId();
  const idDelMotivo = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [motivo, setMotivo] = useState("");
  const [estado, setEstado] = useState<{ enviando: boolean; error: string | null }>({ enviando: false, error: null });

  useEffect(() => {
    if (abierto) campo.current?.focus();
  }, [abierto]);

  async function enviar(evento: React.FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setEstado({ enviando: true, error: null });
    try {
      const respuesta = await fetch("/api/cobros/panel/baja", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombreDelSitio: nombre, ...(motivo.trim() === "" ? {} : { motivo }) }),
      });
      if (respuesta.ok) {
        router.refresh();
        return;
      }
      const cuerpo = (await respuesta.json().catch(() => ({}))) as { error?: unknown };
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof cuerpo.error === "string" ? cuerpo.error : null;
      setEstado({ enviando: false, error: delServidor ?? TEXTOS.error });
    } catch {
      setEstado({ enviando: false, error: TEXTOS.error });
    }
  }

  if (!abierto) {
    return (
      <button className="axs-boton axs-boton--secundario" onClick={() => setAbierto(true)} type="button">
        <i aria-hidden="true" className="ph ph-power" />
        {TEXTOS.abrir}
      </button>
    );
  }
  return (
    <form className="axs-baja__formulario" onSubmit={(evento) => void enviar(evento)}>
      <label className="axs-campo__etiqueta" htmlFor={idDelNombre}>
        {TEXTOS.campo} <strong className="axs-baja__nombre">{nombreDelSitio}</strong>
      </label>
      <input
        autoComplete="off"
        className="axs-campo__entrada"
        id={idDelNombre}
        onChange={(evento) => setNombre(evento.target.value)}
        ref={campo}
        required
        spellCheck={false}
        type="text"
        value={nombre}
        aria-invalid={estado.error ? true : undefined}
      />
      <label className="axs-campo__etiqueta" htmlFor={idDelMotivo}>
        {TEXTOS.motivo}
      </label>
      <textarea
        className="axs-campo__entrada"
        id={idDelMotivo}
        maxLength={LARGO_MAXIMO_DEL_MOTIVO}
        onChange={(evento) => setMotivo(evento.target.value)}
        rows={3}
        value={motivo}
      />
      {estado.error ? (
        <p className="axs-pago__error" role="alert">
          {estado.error}
        </p>
      ) : null}
      <div className="axs-baja__botones">
        <button className="axs-boton axs-boton--principal" disabled={estado.enviando || nombre.trim() !== nombreDelSitio.trim()} type="submit" aria-busy={estado.enviando}>
          {estado.enviando ? TEXTOS.enviando : TEXTOS.confirmar}
        </button>
        <button className="axs-boton axs-boton--simple" disabled={estado.enviando} onClick={() => setAbierto(false)} type="button">
          {TEXTOS.volver}
        </button>
      </div>
    </form>
  );
}
