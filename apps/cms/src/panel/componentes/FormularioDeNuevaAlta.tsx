"use client";

import React, { useId, useRef, useState } from "react";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.altas;
const TEXTOS_DEL_FORMULARIO = TEXTOS.formulario;
const MAXIMO_DE_COLORES = 3;
/** La clave es lo último de la dirección del enlace (`/alta/abrir/<clave>`). */
const CLAVE_DEL_ENLACE = /\/alta\/abrir\/([A-Za-z0-9_-]{43})$/;

interface OpcionDeTexto {
  valor: string;
  etiqueta: string;
}

interface OpcionDeColor extends OpcionDeTexto {
  muestra: string;
}

/** Lo que devolvió el servidor al armar el alta: el enlace, que se muestra una sola vez, y a dónde llevar a quien lo copió. */
interface AltaArmada {
  altaId: number;
  enlace: string;
  correo: string | null;
}

/**
 * «Nueva alta» (diseño del alta con vista previa, sección 12): el formulario de Axs para dar de alta a quien lo contactó. Manda un `POST` a
 * `/api/altas/panel` y, si sale, muestra el enlace **una sola vez** («Copiá el enlace ahora: no se vuelve a mostrar.»), con «Mandarlo por
 * correo» si hay correo (el mismo enlace, sin armar otro). Nada de lo que se escribe es un monto, un cliente ni un sitio: el servidor juzga
 * cada dato con los mismos mensajes del formulario público del alta. El enlace vive solo en la memoria de esta pantalla.
 */
export function FormularioDeNuevaAlta({
  rubros,
  colores,
  rutaDeLaApi,
  rutaDeLaFicha,
  rutaDeLasAltas,
}: {
  rubros: readonly OpcionDeTexto[];
  colores: readonly OpcionDeColor[];
  /** La dirección de `POST` de «Nueva alta», que también es la base de las de la ficha (`<base>/<id>/mandar-enlace`). */
  rutaDeLaApi: string;
  /** La ficha de un alta, con `:id` donde va su número. */
  rutaDeLaFicha: string;
  rutaDeLasAltas: string;
}): React.ReactElement {
  const id = useId();
  const primero = useRef<HTMLSelectElement | null>(null);
  const avisoDelEnlace = useRef<HTMLDivElement | null>(null);
  const [valores, setValores] = useState({ rubro: rubros[0]?.valor ?? "", nombre: "", marca: "", correo: "", whatsapp: "", prefiereOscuro: false });
  const [elegidos, setElegidos] = useState<readonly string[]>([]);
  const [estado, setEstado] = useState<{ yendo: boolean; error: string | null }>({ yendo: false, error: null });
  const [armada, setArmada] = useState<AltaArmada | null>(null);
  const [mandado, setMandado] = useState<{ yendo: boolean; listo: boolean; error: string | null }>({ yendo: false, listo: false, error: null });
  const [copiado, setCopiado] = useState(false);

  function cambiar(campo: "nombre" | "marca" | "correo" | "whatsapp" | "rubro"): (evento: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void {
    return (evento) => setValores((antes) => ({ ...antes, [campo]: evento.target.value }));
  }

  function marcar(color: string, marcado: boolean): void {
    setElegidos((antes) => (marcado ? (antes.includes(color) || antes.length >= MAXIMO_DE_COLORES ? antes : [...antes, color]) : antes.filter((otro) => otro !== color)));
  }

  async function armar(evento: React.FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setEstado({ yendo: true, error: null });
    try {
      const cuerpo = {
        rubro: valores.rubro,
        nombre: valores.nombre.trim(),
        marca: valores.marca.trim(),
        colores: elegidos,
        prefiereOscuro: valores.prefiereOscuro,
        ...(valores.correo.trim() === "" ? {} : { correo: valores.correo.trim() }),
        ...(valores.whatsapp.trim() === "" ? {} : { whatsapp: valores.whatsapp.trim() }),
      };
      const respuesta = await fetch(rutaDeLaApi, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
      const datos = (await respuesta.json().catch(() => ({}))) as { enlace?: unknown; altaId?: unknown; error?: unknown };
      if (respuesta.ok && typeof datos.enlace === "string" && typeof datos.altaId === "number") {
        setArmada({ altaId: datos.altaId, enlace: datos.enlace, correo: valores.correo.trim() === "" ? null : valores.correo.trim() });
        setEstado({ yendo: false, error: null });
        // El aviso del enlace se anuncia y toma el foco: es lo único que importa después de armar el alta.
        queueMicrotask(() => avisoDelEnlace.current?.focus());
        return;
      }
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof datos.error === "string" ? datos.error : null;
      setEstado({ yendo: false, error: delServidor ?? TEXTOS_DEL_FORMULARIO.error });
    } catch {
      setEstado({ yendo: false, error: TEXTOS_DEL_FORMULARIO.error });
    }
  }

  async function copiar(enlace: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
    } catch {
      // Sin permiso del navegador: el campo queda seleccionado para copiarlo a mano.
      setCopiado(false);
    }
  }

  async function mandar(alta: AltaArmada): Promise<void> {
    const clave = CLAVE_DEL_ENLACE.exec(alta.enlace)?.[1];
    if (clave === undefined) return;
    setMandado({ yendo: true, listo: false, error: null });
    try {
      const respuesta = await fetch(`${rutaDeLaApi}/${alta.altaId}/mandar-enlace`, {
        method: "POST",
        credentials: "same-origin",
        // La clave del alta va solo en su cabecera (D54), nunca en el cuerpo.
        headers: { "Content-Type": "application/json", [CABECERA_DE_LA_CLAVE_DEL_ALTA]: clave },
        body: "{}",
      });
      if (respuesta.ok) {
        setMandado({ yendo: false, listo: true, error: null });
        return;
      }
      const datos = (await respuesta.json().catch(() => ({}))) as { error?: unknown };
      const delServidor = (respuesta.status < 500 || respuesta.status === 503) && typeof datos.error === "string" ? datos.error : null;
      setMandado({ yendo: false, listo: false, error: delServidor ?? TEXTOS.mandarEnlace.error });
    } catch {
      setMandado({ yendo: false, listo: false, error: TEXTOS.mandarEnlace.error });
    }
  }

  function otra(): void {
    setArmada(null);
    setMandado({ yendo: false, listo: false, error: null });
    setCopiado(false);
    setElegidos([]);
    setValores((antes) => ({ ...antes, nombre: "", marca: "", correo: "", whatsapp: "", prefiereOscuro: false }));
    queueMicrotask(() => primero.current?.focus());
  }

  if (armada !== null) {
    return (
      <section aria-labelledby={`${id}-listo`} className="axs-alta-nueva axs-aviso axs-suscripcion__aviso">
        <i aria-hidden="true" className="ph ph-link axs-aviso__icono" />
        <div className="axs-aviso__texto" ref={avisoDelEnlace} role="status" tabIndex={-1}>
          <p className="axs-aviso__titulo" id={`${id}-listo`}>
            {TEXTOS_DEL_FORMULARIO.listo}
          </p>
          <p className="axs-aviso__titulo">{TEXTOS.enlaceTitulo}</p>
          <input aria-label={TEXTOS.enlaceTitulo} className="axs-campo__entrada axs-accion__link" onFocus={(evento) => evento.currentTarget.select()} readOnly value={armada.enlace} />
          <p>{TEXTOS.enlaceAyuda}</p>
          <div className="axs-baja__botones">
            <button className="axs-boton axs-boton--principal" onClick={() => void copiar(armada.enlace)} type="button">
              <i aria-hidden="true" className="ph ph-copy" />
              {copiado ? TEXTOS_DEL_FORMULARIO.copiado : TEXTOS_DEL_FORMULARIO.copiar}
            </button>
            {armada.correo === null ? null : (
              <button aria-busy={mandado.yendo} className="axs-boton axs-boton--secundario" disabled={mandado.yendo || mandado.listo} onClick={() => void mandar(armada)} type="button">
                <i aria-hidden="true" className="ph ph-envelope-simple" />
                {mandado.yendo ? TEXTOS_DEL_FORMULARIO.mandando : TEXTOS_DEL_FORMULARIO.mandar}
              </button>
            )}
          </div>
          {mandado.listo ? <p>{TEXTOS_DEL_FORMULARIO.mandado}</p> : null}
          {mandado.error === null ? null : (
            <p className="axs-pago__error" role="alert">
              {mandado.error}
            </p>
          )}
          <div className="axs-baja__botones">
            <a className="axs-boton axs-boton--simple" href={rutaDeLaFicha.replace(":id", String(armada.altaId))}>
              {TEXTOS_DEL_FORMULARIO.verFicha}
            </a>
            <button className="axs-boton axs-boton--simple" onClick={otra} type="button">
              {TEXTOS_DEL_FORMULARIO.otra}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <form aria-label={TEXTOS_DEL_FORMULARIO.etiqueta} className="axs-alta-nueva axs-accion__formulario" onSubmit={(evento) => void armar(evento)}>
      <div className="axs-campo">
        <label className="axs-campo__etiqueta" htmlFor={`${id}-rubro`}>
          {TEXTOS_DEL_FORMULARIO.rubro}
        </label>
        <select className="axs-campo__entrada" id={`${id}-rubro`} onChange={cambiar("rubro")} ref={primero} required value={valores.rubro}>
          {rubros.map((rubro) => (
            <option key={rubro.valor} value={rubro.valor}>
              {rubro.etiqueta}
            </option>
          ))}
        </select>
      </div>
      <div className="axs-campo">
        <label className="axs-campo__etiqueta" htmlFor={`${id}-nombre`}>
          {TEXTOS_DEL_FORMULARIO.nombre}
        </label>
        <input autoComplete="off" className="axs-campo__entrada" id={`${id}-nombre`} maxLength={30} minLength={2} onChange={cambiar("nombre")} required type="text" value={valores.nombre} />
      </div>
      <div className="axs-campo">
        <label className="axs-campo__etiqueta" htmlFor={`${id}-marca`}>
          {TEXTOS_DEL_FORMULARIO.marca}
        </label>
        <input autoComplete="off" className="axs-campo__entrada" id={`${id}-marca`} maxLength={30} minLength={2} onChange={cambiar("marca")} required type="text" value={valores.marca} />
      </div>
      <fieldset className="axs-alta-colores">
        <legend className="axs-campo__etiqueta">{TEXTOS_DEL_FORMULARIO.colores}</legend>
        <div className="axs-alta-colores__lista">
          {colores.map((color) => {
            const marcado = elegidos.includes(color.valor);
            return (
              <label className="axs-alta-color" key={color.valor}>
                <input
                  checked={marcado}
                  disabled={!marcado && elegidos.length >= MAXIMO_DE_COLORES}
                  onChange={(evento) => marcar(color.valor, evento.target.checked)}
                  type="checkbox"
                />
                <span aria-hidden="true" className="axs-alta-color__muestra" style={{ backgroundColor: color.muestra }} />
                {color.etiqueta}
              </label>
            );
          })}
        </div>
      </fieldset>
      <label className="axs-alta-color">
        <input checked={valores.prefiereOscuro} onChange={(evento) => setValores((antes) => ({ ...antes, prefiereOscuro: evento.target.checked }))} type="checkbox" />
        {TEXTOS_DEL_FORMULARIO.oscuro}
      </label>
      <div className="axs-campo">
        <label className="axs-campo__etiqueta" htmlFor={`${id}-correo`}>
          {TEXTOS_DEL_FORMULARIO.correo}
        </label>
        <input autoComplete="off" className="axs-campo__entrada" id={`${id}-correo`} maxLength={254} onChange={cambiar("correo")} type="email" value={valores.correo} />
      </div>
      <div className="axs-campo">
        <label className="axs-campo__etiqueta" htmlFor={`${id}-whatsapp`}>
          {TEXTOS_DEL_FORMULARIO.whatsapp}
        </label>
        <input autoComplete="off" className="axs-campo__entrada" id={`${id}-whatsapp`} inputMode="tel" maxLength={30} onChange={cambiar("whatsapp")} type="text" value={valores.whatsapp} />
      </div>
      {estado.error === null ? null : (
        <p className="axs-pago__error" role="alert">
          {estado.error}
        </p>
      )}
      <div className="axs-baja__botones">
        <button aria-busy={estado.yendo} className="axs-boton axs-boton--principal" disabled={estado.yendo} type="submit">
          {estado.yendo ? TEXTOS_DEL_FORMULARIO.creando : TEXTOS_DEL_FORMULARIO.crear}
        </button>
        <a className="axs-boton axs-boton--simple" href={rutaDeLasAltas}>
          {TEXTOS_DEL_FORMULARIO.cancelar}
        </a>
      </div>
    </form>
  );
}
