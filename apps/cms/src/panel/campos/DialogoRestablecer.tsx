"use client";

import React, { useEffect, useId, useReducer, useRef } from "react";
import { accionAlCerrarElDialogo, ESTADO_INICIAL_DEL_DIALOGO, pedirClaveProvisoria, reducirDialogo, textoDeHoras } from "../restablecer";
import type { ClaveProvisoria } from "../restablecer";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.acceso;

interface Props {
  /** Cómo se nombra a la persona en el diálogo: su nombre, o su correo si no tiene. */
  nombre: string;
  /** `POST /api/usuarios/:id/clave-provisoria`. */
  urlDelEndpoint: string;
  /**
   * Se llama cuando el servidor puso una provisoria, con su vencimiento y sin hacer nada más con ella: la
   * ficha lo usa para decir que hay una pendiente sin releer la página, que borraría lo que se escribió y
   * todavía no se guardó en el resto del formulario.
   */
  alRestablecer?: (provisoria: Pick<ClaveProvisoria, "vence">) => void;
}

/**
 * El botón «Restablecer» de la ficha de una persona y su diálogo. Un `<dialog>` nativo abierto con
 * `showModal`: atrapa el foco, Escape lo cierra y el foco vuelve al botón. Tiene dos pasos:
 *
 * 1. Confirmar. Si el servidor rechaza (siempre el mismo 403, o la red falla), el mensaje se muestra acá y
 *    se puede volver a intentar.
 * 2. La provisoria, una sola vez, con «Copiar contraseña» (que avisa «Copiada» en una región `aria-live`).
 *
 * La contraseña solo vive en el estado del diálogo mientras está abierto en su segundo paso: al cerrarlo
 * (Listo, Escape) el estado vuelve al inicial y ya no está en ninguna parte. Nunca va en una URL, en el
 * almacenamiento del navegador ni en la consola. Mientras se pide no se deja cerrar: la contraseña ya se
 * habría cambiado y nadie la vería. Escape se frena con `cancel`, pero el navegador no siempre lo permite (a
 * la tercera cierra igual), así que si el diálogo se cierra con un pedido en camino, se vuelve a abrir.
 *
 * Que el botón aparezca lo decide el servidor (`AccesoDeLaPersona`); quien decide si se puede restablecer
 * es el endpoint.
 */
export function DialogoRestablecer({ nombre, urlDelEndpoint, alRestablecer }: Props): React.ReactElement {
  const [estado, despachar] = useReducer(reducirDialogo, ESTADO_INICIAL_DEL_DIALOGO);
  const dialogo = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const confirmar = useRef<HTMLButtonElement>(null);
  // Si hay un pedido en camino. Es una referencia y no el estado: `alCerrar` la lee desde un evento del
  // navegador, y tiene que verla al instante.
  const pedidoEnCamino = useRef(false);
  const idDelTitulo = useId();
  const idDeLaDescripcion = useId();
  const pidiendo = estado.fase === "pidiendo";
  const hayError = estado.fase === "confirmar" && estado.error !== null;

  // Con un paso nuevo el botón que tenía el foco ya no está: el foco pasa al título (que lo lee un lector de
  // pantalla) o, si el servidor rechazó, vuelve al botón para intentarlo otra vez.
  useEffect(() => {
    if (estado.fase === "clave") titulo.current?.focus();
    else if (hayError) confirmar.current?.focus();
  }, [estado.fase, hayError]);

  async function restablecer(): Promise<void> {
    if (pidiendo) return;
    despachar({ tipo: "pedir" });
    pedidoEnCamino.current = true;
    const resultado = await pedirClaveProvisoria(urlDelEndpoint).finally(() => {
      pedidoEnCamino.current = false;
    });
    if (resultado.ok) {
      alRestablecer?.({ vence: resultado.provisoria.vence });
      despachar({ tipo: "recibida", provisoria: resultado.provisoria });
    } else {
      despachar({ tipo: "rechazada", mensaje: resultado.mensaje });
    }
  }

  async function copiar(): Promise<void> {
    if (estado.fase !== "clave") return;
    try {
      await navigator.clipboard.writeText(estado.provisoria.clave);
      despachar({ tipo: "copiada" });
    } catch {
      despachar({ tipo: "no-se-copio" });
    }
  }

  /** Se cerró el diálogo (Listo, Escape): la clave se borra del estado y el foco vuelve al botón. */
  function alCerrar(): void {
    if (accionAlCerrarElDialogo(pedidoEnCamino.current) === "reabrir") {
      dialogo.current?.showModal();
      confirmar.current?.focus();
      return;
    }
    despachar({ tipo: "cerrar" });
    disparador.current?.focus();
  }

  const avisoDeLaCopia =
    estado.fase === "clave" ? (estado.copia === "copiada" ? TEXTOS.copiada : estado.copia === "fallo" ? TEXTOS.noSeCopio : "") : "";

  return (
    <>
      <button className="axs-boton axs-boton--secundario" onClick={() => dialogo.current?.showModal()} ref={disparador} type="button">
        {TEXTOS.restablecer}
      </button>
      <dialog
        aria-describedby={idDeLaDescripcion}
        aria-labelledby={idDelTitulo}
        className="axs-dialogo"
        onCancel={(evento) => {
          if (pidiendo) evento.preventDefault();
        }}
        onClose={alCerrar}
        ref={dialogo}
      >
        {estado.fase === "clave" ? (
          <>
            <h2 className="axs-dialogo__titulo" id={idDelTitulo} ref={titulo} tabIndex={-1}>
              {TEXTOS.claveTitulo.replace("{{nombre}}", nombre)}
            </h2>
            <p className="axs-dialogo__descripcion" id={idDeLaDescripcion}>
              {TEXTOS.claveDescripcion.replace("{{horas}}", textoDeHoras(estado.provisoria.horas))}
            </p>
            <div className="axs-clave">
              <code className="axs-clave__texto" translate="no">
                {estado.provisoria.clave}
              </code>
              <button aria-label={TEXTOS.copiar} className="axs-clave__copiar" onClick={() => void copiar()} title={TEXTOS.copiar} type="button">
                <i aria-hidden="true" className={estado.copia === "copiada" ? "ph ph-check" : "ph ph-copy"} />
              </button>
            </div>
            <p aria-live="polite" className="axs-dialogo__aviso" role="status">
              {avisoDeLaCopia}
            </p>
            <div className="axs-dialogo__acciones">
              <button className="axs-boton axs-boton--principal" onClick={() => dialogo.current?.close()} type="button">
                {TEXTOS.listo}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="axs-dialogo__titulo" id={idDelTitulo}>
              {TEXTOS.confirmarTitulo.replace("{{nombre}}", nombre)}
            </h2>
            <p className="axs-dialogo__descripcion" id={idDeLaDescripcion}>
              {TEXTOS.confirmarDescripcion}
            </p>
            {estado.fase === "confirmar" && estado.error !== null ? (
              <p className="axs-campo__error" role="alert">
                {estado.error}
              </p>
            ) : null}
            <div className="axs-dialogo__acciones">
              <button
                aria-disabled={pidiendo}
                className="axs-boton axs-boton--secundario"
                onClick={() => {
                  if (!pidiendo) dialogo.current?.close();
                }}
                type="button"
              >
                {TEXTOS.cancelar}
              </button>
              <button aria-disabled={pidiendo} className="axs-boton axs-boton--principal" onClick={() => void restablecer()} ref={confirmar} type="button">
                {pidiendo ? TEXTOS.restableciendo : TEXTOS.restablecer}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
