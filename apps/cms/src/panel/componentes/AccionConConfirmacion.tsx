"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

/**
 * Un botón de la suscripción que hace un pedido al servidor sin datos (`{}`), con un paso de confirmación si lleva `pregunta` (diseño de
 * suscripciones y cobros, sección 14): «Arrepentirme de la contratación» pregunta antes, porque el sitio sale del aire en el momento;
 * «Deshacer la baja» no. Si el servidor devuelve un link de Mercado Pago (un débito que hay que autorizar), va a él; si no, la pantalla se
 * vuelve a leer. Si el servidor dice que no, se muestra su motivo.
 */
export function AccionConConfirmacion({
  ruta,
  etiqueta,
  icono,
  variante,
  enviando,
  error,
  pregunta,
}: {
  /** La ruta de la API (`/api/cobros/panel/...`). */
  ruta: string;
  etiqueta: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  variante: "principal" | "secundario";
  /** Lo que dice el botón mientras espera. */
  enviando: string;
  /** Lo que se muestra si el pedido no salió y el servidor no dijo por qué. */
  error: string;
  /** El paso de confirmación: la pregunta y los dos botones. Sin él, el botón hace el pedido al primer clic. */
  pregunta?: { texto: string; confirmar: string; volver: string };
}): React.ReactElement {
  const router = useRouter();
  const confirmar = useRef<HTMLButtonElement>(null);
  const [preguntando, setPreguntando] = useState(false);
  const [estado, setEstado] = useState<{ yendo: boolean; error: string | null }>({ yendo: false, error: null });

  useEffect(() => {
    if (preguntando) confirmar.current?.focus();
  }, [preguntando]);

  async function pedir(): Promise<void> {
    setEstado({ yendo: true, error: null });
    try {
      const respuesta = await fetch(ruta, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}" });
      const datos = (await respuesta.json().catch(() => ({}))) as { urlDePago?: unknown; error?: unknown };
      if (respuesta.ok) {
        if (typeof datos.urlDePago === "string" && datos.urlDePago.startsWith("https://")) {
          window.location.assign(datos.urlDePago);
          return;
        }
        setPreguntando(false);
        setEstado({ yendo: false, error: null });
        router.refresh();
        return;
      }
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof datos.error === "string" ? datos.error : null;
      setEstado({ yendo: false, error: delServidor ?? error });
    } catch {
      setEstado({ yendo: false, error });
    }
  }

  const mensajeDeError = estado.error ? (
    <p className="axs-pago__error" role="alert">
      {estado.error}
    </p>
  ) : null;

  if (pregunta !== undefined && preguntando) {
    return (
      <div className="axs-baja__formulario" role="group" aria-label={etiqueta}>
        <p className="axs-baja__pregunta">{pregunta.texto}</p>
        {mensajeDeError}
        <div className="axs-baja__botones">
          <button className={`axs-boton axs-boton--${variante}`} disabled={estado.yendo} onClick={() => void pedir()} ref={confirmar} type="button" aria-busy={estado.yendo}>
            {estado.yendo ? enviando : pregunta.confirmar}
          </button>
          <button className="axs-boton axs-boton--simple" disabled={estado.yendo} onClick={() => setPreguntando(false)} type="button">
            {pregunta.volver}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="axs-pago">
      <button
        className={`axs-boton axs-boton--${variante}`}
        disabled={estado.yendo}
        onClick={() => (pregunta === undefined ? void pedir() : setPreguntando(true))}
        type="button"
        aria-busy={estado.yendo}
      >
        <i aria-hidden="true" className={`ph ph-${icono}`} />
        {estado.yendo ? enviando : etiqueta}
      </button>
      {mensajeDeError}
    </div>
  );
}
