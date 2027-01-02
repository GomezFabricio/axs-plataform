"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useId, useRef, useState } from "react";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;
const TEXTOS_DE_LAS_ALTAS = TEXTOS_DEL_PANEL.axs.altas;

/**
 * Un campo del formulario de una acción. `pesos` se manda como número entero; los demás, como texto. `secreto` es una credencial (D92): se
 * escribe sin verse, sin autocompletar, y se borra del formulario al mandarla o al cancelar.
 */
export interface CampoDeLaAccion {
  nombre: string;
  etiqueta: string;
  tipo: "texto" | "correo" | "area" | "opciones" | "pesos" | "secreto";
  opciones?: readonly { valor: string; etiqueta: string }[];
  requerido?: boolean;
  largoMaximo?: number;
  /** El valor con que arranca; en `opciones`, por omisión la primera. */
  inicial?: string;
}

/** El pedido que va al servidor: si está en camino y el error que dio. */
interface EstadoDelPedido {
  yendo: boolean;
  error: string | null;
}

const SIN_PEDIDO: EstadoDelPedido = { yendo: false, error: null };

/**
 * Lo que devolvió el servidor para mostrar una vez: el link de pago o los datos para transferir que Axs le manda al cliente, o el enlace de
 * una vista previa (un alta nueva o un enlace nuevo), que no se vuelve a mostrar.
 */
interface Resultado {
  link: string | null;
  datos: string | null;
  enlace: string | null;
}

/** Con qué arranca cada campo: su valor inicial o, en `opciones`, la primera. */
function valoresIniciales(campos: readonly CampoDeLaAccion[]): Record<string, string> {
  const valores: Record<string, string> = {};
  for (const campo of campos) {
    valores[campo.nombre] = campo.inicial ?? (campo.tipo === "opciones" ? (campo.opciones?.[0]?.valor ?? "") : "");
  }
  return valores;
}

/**
 * Una acción del panel de Axs sobre los cobros (diseño de suscripciones y cobros, sección 12): un botón que, si la acción pide datos o una
 * confirmación, abre en el lugar su formulario o su pregunta (sin ventanas), y manda un `POST` JSON a su ruta con `cuerpo` y lo que se
 * escribió. Nunca manda un monto salvo el campo `pesos` de un extra «desde», que el servidor juzga. Si el servidor devuelve un link de pago
 * o los datos para transferir, los muestra para que Axs se los mande al cliente (Axs no paga: no va al link); si no, la pantalla se vuelve a
 * leer. Si el servidor dice que no, se muestra su motivo.
 */
export function AccionDeAxs({
  ruta,
  cuerpo,
  campos = [],
  etiqueta,
  enviar,
  enviando,
  error,
  icono,
  variante,
  ayuda,
  pregunta,
}: {
  /** La ruta de la API (`/api/cobros/panel/...`). */
  ruta: string;
  /** Lo que va siempre (el id del cliente, de la suscripción, del cobro o de la revisión, o la credencial). */
  cuerpo: Record<string, number | string>;
  campos?: readonly CampoDeLaAccion[];
  etiqueta: string;
  /** El botón que manda el formulario; sin campos ni pregunta no hace falta. */
  enviar?: string;
  /** Lo que dice el botón mientras espera. */
  enviando: string;
  /** Lo que se muestra si el pedido no salió y el servidor no dijo por qué. */
  error: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  variante: "principal" | "secundario" | "simple";
  /** Una línea debajo del formulario. */
  ayuda?: string;
  /** El paso de confirmación de una acción sin campos: la pregunta y los dos botones. */
  pregunta?: { texto: string; confirmar: string; volver: string };
}): React.ReactElement {
  const router = useRouter();
  const id = useId();
  const primero = useRef(null as HTMLElement | null);
  const [abierto, setAbierto] = useState(false);
  const [valores, setValores] = useState(() => valoresIniciales(campos));
  const [estado, setEstado] = useState(SIN_PEDIDO);
  const [resultado, setResultado] = useState(null as Resultado | null);
  /** El servidor pide confirmar antes de hacerlo (409 con `confirmar`, D95): su pregunta, y los campos quedan como estaban para reenviarlos. */
  const [confirmacion, setConfirmacion] = useState(null as string | null);

  useEffect(() => {
    if (abierto) primero.current?.focus();
  }, [abierto]);

  const conFormulario = campos.length !== 0 || pregunta !== undefined;

  /** Un secreto no queda en el formulario: ni después de mandarlo ni al cancelar. */
  function olvidarLosSecretos(): void {
    setValores((antes) => {
      const despues = { ...antes };
      for (const campo of campos) if (campo.tipo === "secreto") despues[campo.nombre] = "";
      return despues;
    });
  }

  function armarCuerpo(): Record<string, unknown> {
    const datos: Record<string, unknown> = { ...cuerpo };
    for (const campo of campos) {
      const valor = (valores[campo.nombre] ?? "").trim();
      if (valor === "" && !campo.requerido) continue;
      datos[campo.nombre] = campo.tipo === "pesos" ? Number(valor) : valor;
    }
    return datos;
  }

  async function pedir(confirmado = false): Promise<void> {
    setEstado({ yendo: true, error: null });
    try {
      const cuerpoDelPedido = confirmado ? { ...armarCuerpo(), confirmarCambioDeCuenta: true } : armarCuerpo();
      const respuesta = await fetch(ruta, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpoDelPedido) });
      const datos = (await respuesta.json().catch(() => ({}))) as { urlDePago?: unknown; datosDeTransferencia?: unknown; enlace?: unknown; error?: unknown; confirmar?: unknown };
      if (respuesta.status === 409 && datos.confirmar === true && typeof datos.error === "string" && !confirmado) {
        // No se hizo nada: se pregunta, y si confirma se manda lo mismo con la confirmación. El secreto sigue en el campo hasta entonces.
        setConfirmacion(datos.error);
        setEstado({ yendo: false, error: null });
        return;
      }
      olvidarLosSecretos();
      setConfirmacion(null);
      if (respuesta.ok) {
        const link = typeof datos.urlDePago === "string" && datos.urlDePago.startsWith("https://") ? datos.urlDePago : null;
        const paraTransferir = typeof datos.datosDeTransferencia === "string" ? datos.datosDeTransferencia : null;
        // El enlace de una vista previa lleva la clave del alta, que no se guarda: es la única vez que se ve.
        const enlace = typeof datos.enlace === "string" && /^https?:\/\//.test(datos.enlace) ? datos.enlace : null;
        setEstado({ yendo: false, error: null });
        setAbierto(false);
        // Con un link o datos para mandarle al cliente, la pantalla se vuelve a leer recién al cerrarlos: leerla antes podría sacar de la
        // lista la fila de esta acción (un cliente sin suscripción deja de serlo) y el link se perdería. La ficha lo sigue mostrando.
        if (link === null && paraTransferir === null && enlace === null) {
          setResultado(null);
          router.refresh();
        } else {
          setResultado({ link, datos: paraTransferir, enlace });
        }
        return;
      }
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof datos.error === "string" ? datos.error : null;
      setEstado({ yendo: false, error: delServidor ?? error });
    } catch {
      olvidarLosSecretos();
      setEstado({ yendo: false, error });
    }
  }

  const mensajeDeError = estado.error ? (
    <p className="axs-pago__error" role="alert">
      {estado.error}
    </p>
  ) : null;

  const lineaDelResultado = resultado ? (
    <div className="axs-aviso axs-accion__resultado" role="status">
      <i aria-hidden="true" className="ph ph-link axs-aviso__icono" />
      <div className="axs-aviso__texto">
        {resultado.link === null ? null : (
          <>
            <p className="axs-aviso__titulo">{TEXTOS.linkTitulo}</p>
            <input aria-label={TEXTOS.linkTitulo} className="axs-campo__entrada axs-accion__link" onFocus={(evento) => evento.currentTarget.select()} readOnly value={resultado.link} />
            <p>{TEXTOS.linkAyuda}</p>
          </>
        )}
        {resultado.datos === null ? null : (
          <>
            <p className="axs-aviso__titulo">{TEXTOS.datosParaTransferir}</p>
            <p className="axs-suscripcion__datos">{resultado.datos}</p>
          </>
        )}
        {resultado.enlace === null ? null : (
          <>
            <p className="axs-aviso__titulo">{TEXTOS_DE_LAS_ALTAS.enlaceTitulo}</p>
            <input aria-label={TEXTOS_DE_LAS_ALTAS.enlaceTitulo} className="axs-campo__entrada axs-accion__link" onFocus={(evento) => evento.currentTarget.select()} readOnly value={resultado.enlace} />
            <p>{TEXTOS_DE_LAS_ALTAS.enlaceAyuda}</p>
          </>
        )}
        <button
          className="axs-boton axs-boton--simple"
          onClick={() => {
            setResultado(null);
            router.refresh();
          }}
          type="button"
        >
          {TEXTOS.listo}
        </button>
      </div>
    </div>
  ) : null;

  if (conFormulario && abierto && confirmacion !== null) {
    return (
      <form
        aria-label={etiqueta}
        className="axs-accion__formulario"
        onSubmit={(evento) => {
          evento.preventDefault();
          void pedir(true);
        }}
      >
        <p className="axs-baja__pregunta" role="alert">
          {confirmacion}
        </p>
        {mensajeDeError}
        <div className="axs-baja__botones">
          <button aria-busy={estado.yendo} className="axs-boton axs-boton--principal" disabled={estado.yendo} type="submit">
            {estado.yendo ? enviando : TEXTOS.guardarIgual}
          </button>
          <button
            className="axs-boton axs-boton--simple"
            disabled={estado.yendo}
            onClick={() => {
              olvidarLosSecretos();
              setConfirmacion(null);
              setAbierto(false);
            }}
            type="button"
          >
            {TEXTOS.cancelar}
          </button>
        </div>
      </form>
    );
  }

  if (conFormulario && abierto) {
    return (
      <form
        aria-label={etiqueta}
        className="axs-accion__formulario"
        onSubmit={(evento) => {
          evento.preventDefault();
          void pedir();
        }}
      >
        {pregunta === undefined ? null : <p className="axs-baja__pregunta">{pregunta.texto}</p>}
        {campos.map((campo, indice) => {
          const idDelCampo = `${id}-${campo.nombre}`;
          const comun = {
            id: idDelCampo,
            className: "axs-campo__entrada",
            required: campo.requerido === true,
            value: valores[campo.nombre] ?? "",
            ref: indice === 0 ? (nodo: HTMLElement | null) => void (primero.current = nodo) : undefined,
            "aria-invalid": estado.error ? true : undefined,
          };
          const cambiar = (evento: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void =>
            setValores((antes) => ({ ...antes, [campo.nombre]: evento.target.value }));
          return (
            <div className="axs-campo" key={campo.nombre}>
              <label className="axs-campo__etiqueta" htmlFor={idDelCampo}>
                {campo.etiqueta}
              </label>
              {campo.tipo === "opciones" ? (
                <select {...comun} onChange={cambiar}>
                  {(campo.opciones ?? []).map((opcion) => (
                    <option key={opcion.valor} value={opcion.valor}>
                      {opcion.etiqueta}
                    </option>
                  ))}
                </select>
              ) : campo.tipo === "area" ? (
                <textarea {...comun} maxLength={campo.largoMaximo} onChange={cambiar} rows={3} />
              ) : (
                <input
                  {...comun}
                  inputMode={campo.tipo === "pesos" ? "numeric" : undefined}
                  maxLength={campo.largoMaximo}
                  min={campo.tipo === "pesos" ? 1 : undefined}
                  onChange={cambiar}
                  step={campo.tipo === "pesos" ? 1 : undefined}
                  type={campo.tipo === "correo" ? "email" : campo.tipo === "pesos" ? "number" : campo.tipo === "secreto" ? "password" : "text"}
                  {...(campo.tipo === "secreto" ? { autoComplete: "off", spellCheck: false, autoCapitalize: "off" } : {})}
                />
              )}
            </div>
          );
        })}
        {ayuda ? <p className="axs-suscripcion__nota">{ayuda}</p> : null}
        {mensajeDeError}
        <div className="axs-baja__botones">
          <button
            aria-busy={estado.yendo}
            className={`axs-boton axs-boton--${variante === "simple" ? "secundario" : variante}`}
            disabled={estado.yendo}
            ref={campos.length === 0 ? (nodo) => void (primero.current = nodo) : undefined}
            type="submit"
          >
            {estado.yendo ? enviando : (pregunta?.confirmar ?? enviar ?? etiqueta)}
          </button>
          <button
            className="axs-boton axs-boton--simple"
            disabled={estado.yendo}
            onClick={() => {
              olvidarLosSecretos();
              setAbierto(false);
            }}
            type="button"
          >
            {pregunta?.volver ?? TEXTOS.cancelar}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="axs-pago">
      <button
        aria-busy={estado.yendo}
        className={`axs-boton axs-boton--${variante}`}
        disabled={estado.yendo}
        onClick={() => {
          setResultado(null);
          if (conFormulario) setAbierto(true);
          else void pedir();
        }}
        type="button"
      >
        <i aria-hidden="true" className={`ph ph-${icono}`} />
        {estado.yendo ? enviando : etiqueta}
      </button>
      {mensajeDeError}
      {lineaDelResultado}
    </div>
  );
}
