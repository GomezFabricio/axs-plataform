"use client";

import { useRouter } from "next/navigation";
import React, { useId, useState } from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.suscripcion;
/** Lo que acepta `informarTransferencia` (D81). */
const LARGO_MAXIMO = 300;

/**
 * «Ya transferí» en un cobro por transferencia (diseño de suscripciones y cobros, sección 8.3): la clienta escribe desde qué cuenta y
 * cuándo transfirió, y el servidor lo guarda para que Axs lo confirme (`/api/cobros/panel/transferencias/informar`). No manda un monto:
 * es el del cobro. Al guardar, la pantalla se vuelve a leer y el cobro pasa a «Esperando la confirmación».
 */
export function YaTransferi({ cobroId }: { cobroId: number }): React.ReactElement {
  const router = useRouter();
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState("");
  const [estado, setEstado] = useState<{ enviando: boolean; error: string | null }>({ enviando: false, error: null });

  async function enviar(evento: React.FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setEstado({ enviando: true, error: null });
    try {
      const respuesta = await fetch("/api/cobros/panel/transferencias/informar", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cobroId, datos }),
      });
      if (respuesta.ok) {
        router.refresh();
        return;
      }
      const cuerpo = (await respuesta.json().catch(() => ({}))) as { error?: unknown };
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof cuerpo.error === "string" ? cuerpo.error : null;
      setEstado({ enviando: false, error: delServidor ?? TEXTOS.yaTransferiError });
    } catch {
      setEstado({ enviando: false, error: TEXTOS.yaTransferiError });
    }
  }

  if (!abierto) {
    return (
      <button className="axs-boton axs-boton--secundario" onClick={() => setAbierto(true)} type="button">
        {TEXTOS.yaTransferi}
      </button>
    );
  }
  return (
    <form className="axs-transferi" onSubmit={(evento) => void enviar(evento)}>
      <label className="axs-campo__etiqueta" htmlFor={id}>
        {TEXTOS.yaTransferiCampo}
      </label>
      <textarea
        className="axs-campo__entrada"
        id={id}
        maxLength={LARGO_MAXIMO}
        onChange={(evento) => setDatos(evento.target.value)}
        required
        rows={3}
        value={datos}
        aria-invalid={estado.error ? true : undefined}
      />
      {estado.error ? (
        <p className="axs-pago__error" role="alert">
          {estado.error}
        </p>
      ) : null}
      <button className="axs-boton axs-boton--principal" disabled={estado.enviando || datos.trim() === ""} type="submit">
        {TEXTOS.yaTransferiEnviar}
      </button>
    </form>
  );
}
