"use client";

import { toast } from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import React, { useId, useRef, useState } from "react";
import { requisitosDeLaClave } from "../requisitosDeClave";
import { TEXTOS_DEL_PANEL } from "../textos";

interface Props {
  /** A dónde va quien guardó la contraseña nueva (el panel). */
  destino: string;
  /** El largo mínimo que exige el servidor. */
  largoMinimo: number;
  /** La ruta de salir (cerrar la sesión). */
  rutaDeSalir: string;
  /** `POST /api/usuarios/clave-nueva`. */
  urlDelEndpoint: string;
}

/** El mensaje del servidor (`{ errors: [{ message }] }`), o ninguno si la respuesta no trae uno. */
async function mensajeDelServidor(respuesta: Response): Promise<string | null> {
  try {
    const cuerpo: unknown = await respuesta.json();
    const errores = (cuerpo as { errors?: { message?: unknown }[] }).errors;
    const mensaje = errores?.[0]?.message;
    return typeof mensaje === "string" && mensaje !== "" ? mensaje : null;
  } catch {
    return null;
  }
}

/**
 * El formulario de la contraseña nueva. Envía `{ clave }` a `POST /api/usuarios/clave-nueva` y muestra
 * junto al campo el mensaje que responde el servidor (él decide: largo, distinta de la provisoria,
 * vencida); los requisitos de la lista solo avisan mientras se escribe. Si sale bien, el servidor deja
 * la sesión nueva en la cookie y se va al panel con el aviso. "Salir" es un enlace: cierra la sesión.
 */
export function FormularioClaveNueva({ destino, largoMinimo, rutaDeSalir, urlDelEndpoint }: Props): React.ReactElement {
  const textos = TEXTOS_DEL_PANEL.axs.claveNueva;
  const router = useRouter();
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const idDelCampo = useId();
  const idDeLosRequisitos = `${idDelCampo}-requisitos`;
  const idDelError = `${idDelCampo}-error`;
  const requisitos = requisitosDeLaClave(clave, largoMinimo);

  /** Con un rechazo, el foco vuelve al campo: el botón se deshabilitó mientras se enviaba y lo perdió. */
  function rechazar(mensaje: string): void {
    setError(mensaje);
    setEnviando(false);
    entrada.current?.focus();
  }

  async function guardar(evento: React.FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const respuesta = await fetch(urlDelEndpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave }),
      });
      if (!respuesta.ok) {
        rechazar((await mensajeDelServidor(respuesta)) ?? textos.errorDeRed);
        return;
      }
      toast.success(textos.aviso);
      router.push(destino);
    } catch {
      rechazar(textos.errorDeRed);
    }
  }

  return (
    <form className="axs-pantalla__formulario" noValidate onSubmit={guardar}>
      <div>
        <h1 className="axs-pantalla__titulo">{textos.titulo}</h1>
        <p className="axs-pantalla__descripcion">{textos.descripcion}</p>
      </div>

      <div className="axs-campo">
        <label className="axs-campo__etiqueta" htmlFor={idDelCampo}>
          {textos.campo}
        </label>
        <input
          aria-describedby={error ? `${idDeLosRequisitos} ${idDelError}` : idDeLosRequisitos}
          aria-invalid={error ? true : undefined}
          autoComplete="new-password"
          autoFocus
          className="axs-campo__entrada"
          id={idDelCampo}
          name="clave"
          ref={entrada}
          onChange={(evento) => {
            setClave(evento.target.value);
            // El mensaje era de lo que se había escrito: al editar deja de valer.
            setError(null);
          }}
          type="password"
          value={clave}
        />
        {error ? (
          <p className="axs-campo__error" id={idDelError} role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <ul className="axs-requisitos" id={idDeLosRequisitos}>
        <Requisito cumplido={requisitos.largo} texto={textos.requisitoLargo.replace("{{largo}}", String(largoMinimo))} />
        {/* Una regla fija: la decide el servidor (el navegador no conoce la provisoria), así que nunca se tilda. */}
        <li className="axs-requisitos__item">
          <i aria-hidden="true" className="ph ph-info" />
          <span>{textos.requisitoDistinta}</span>
        </li>
      </ul>

      <div className="axs-pantalla__acciones">
        <button className="axs-boton axs-boton--principal" disabled={enviando} type="submit">
          {enviando ? textos.guardando : textos.guardar}
        </button>
        <a className="axs-boton axs-boton--simple" href={rutaDeSalir}>
          {textos.salir}
        </a>
      </div>
    </form>
  );
}

function Requisito({ cumplido, texto }: { cumplido: boolean; texto: string }): React.ReactElement {
  return (
    <li className={cumplido ? "axs-requisitos__item axs-requisitos__item--si" : "axs-requisitos__item"}>
      <i aria-hidden="true" className={cumplido ? "ph ph-check-circle" : "ph ph-circle"} />
      <span>
        {texto}
        {cumplido ? <span className="axs-solo-lectores">, {TEXTOS_DEL_PANEL.axs.claveNueva.cumplido}</span> : null}
      </span>
    </li>
  );
}
