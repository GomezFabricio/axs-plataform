"use client";

import React, { useState } from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.suscripcion;

/**
 * Un botón de la suscripción que pide un pago al servidor y lleva a quien paga a Mercado Pago (diseño de suscripciones y cobros,
 * sección 11): «Pagar ahora», «Cambiar el medio de pago», comprar una sección adicional o pagar un extra. Manda solo lo que dice qué se
 * paga (nunca un monto: lo pone el servidor) y va al link que el servidor devuelve. Volver de Mercado Pago no da nada por pagado: lo dice
 * la pantalla cuando entra el aviso.
 *
 * Mientras espera, el botón queda deshabilitado y dice que está abriendo Mercado Pago; si el servidor dice que no, se muestra su motivo.
 */
export function AccionDePago({
  ruta,
  cuerpo,
  etiqueta,
  icono,
  variante,
}: {
  /** La ruta de la API que pide el pago (`/api/cobros/panel/pagar/...`). */
  ruta: string;
  cuerpo: Record<string, number>;
  etiqueta: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  variante: "principal" | "secundario";
}): React.ReactElement {
  const [estado, setEstado] = useState<{ yendo: boolean; error: string | null }>({ yendo: false, error: null });

  async function pedir(): Promise<void> {
    setEstado({ yendo: true, error: null });
    try {
      const respuesta = await fetch(ruta, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
      const datos = (await respuesta.json().catch(() => ({}))) as { urlDePago?: unknown; error?: unknown };
      if (respuesta.ok && typeof datos.urlDePago === "string" && datos.urlDePago.startsWith("https://")) {
        window.location.assign(datos.urlDePago);
        return;
      }
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof datos.error === "string" ? datos.error : null;
      setEstado({ yendo: false, error: delServidor ?? TEXTOS.errorAlPagar });
    } catch {
      setEstado({ yendo: false, error: TEXTOS.errorAlPagar });
    }
  }

  return (
    <div className="axs-pago">
      <button className={`axs-boton axs-boton--${variante}`} disabled={estado.yendo} onClick={() => void pedir()} type="button" aria-busy={estado.yendo}>
        <i aria-hidden="true" className={`ph ph-${icono}`} />
        {estado.yendo ? TEXTOS.yendo : etiqueta}
      </button>
      {estado.error ? (
        <p className="axs-pago__error" role="alert">
          {estado.error}
        </p>
      ) : null}
    </div>
  );
}
