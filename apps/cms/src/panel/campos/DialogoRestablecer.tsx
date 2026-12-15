"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useId, useReducer, useRef } from "react";
import { ESTADO_INICIAL_DEL_DIALOGO, pedirClaveProvisoria, reducirDialogo, textoDeHoras } from "../restablecer";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.acceso;

interface Props {
  /** Cómo se nombra a la persona en el diálogo: su nombre, o su correo si no tiene. */
  nombre: string;
  /** `POST /api/usuarios/:id/clave-provisoria`. */
  urlDelEndpoint: string;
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
 * almacenamiento del navegador ni en la consola. Mientras se pide, no se puede cerrar: la contraseña ya se
 * habría cambiado y nadie la vería.
 *
 * Que el botón aparezca lo decide el servidor (`AccesoDeLaPersona`); quien decide si se puede restablecer
 * es el endpoint.
 */
export function DialogoRestablecer({ nombre, urlDelEndpoint }: Props): React.ReactElement {
  const router = useRouter();
  const [estado, despachar] = useReducer(reducirDialogo, ESTADO_INICIAL_DEL_DIALOGO);
  const dialogo = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const confirmar = useRef<HTMLButtonElement>(null);
  // Si se generó una provisoria desde que se abrió: al cerrar, la ficha vuelve a leerse para decir que hay una pendiente.
  const seRestablecio = useRef(false);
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
    const resultado = await pedirClaveProvisoria(urlDelEndpoint);
    if (resultado.ok) {
      seRestablecio.current = true;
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
    despachar({ tipo: "cerrar" });
    disparador.current?.focus();
    if (seRestablecio.current) {
      seRestablecio.current = false;
      router.refresh();
    }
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
