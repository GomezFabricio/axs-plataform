"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ErrorCms, PedidoDeArrepentimientoSchema, pedirArrepentimiento } from "@axs/cms-client";
import { CLASE_DEL_BOTON_DE_ACCION, FOCO_DEL_BOTON_DE_ACCION } from "@axs/secciones/basicos";
import { CLASE_DE_LA_ETIQUETA, CLASE_DEL_CAMPO, CLASE_DEL_ERROR } from "@/components/alta/estilos";
import { OTROS_CAMINOS } from "@/lib/arrepentimiento";
import { opcionesDelCms } from "@/lib/cms";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { estiloDelBotonDelSitio } from "./EnlaceComoBoton";

const T = TEXTOS_DEL_SITIO.formularioDeArrepentimiento;

type Campo = "correo" | "sitio";
type Fase = "escribiendo" | "enviando" | "enviado";

/** Nada que escuchar: lo único que cambia es si la página ya corre en el navegador (como en `ReproductorDelLujo`). */
const sinSuscripcion = () => () => {};

/** El enlace de los otros caminos: en el acento y subrayado, como el del contacto. */
const ENLACE =
  "font-semibold text-[var(--acento-texto)] underline decoration-[color-mix(in_srgb,var(--acento-texto)_40%,transparent)] underline-offset-[5px] hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acento-texto)]";

/** Los campos que no pasan el esquema del CMS (`PedidoDeArrepentimientoSchema`, el mismo que valida el pedido), con su mensaje. */
function erroresDe(datos: Record<Campo, string>): Partial<Record<Campo, string>> {
  const errores: Partial<Record<Campo, string>> = {};
  if (!PedidoDeArrepentimientoSchema.shape.correo.safeParse(datos.correo).success) errores.correo = T.errores.correo;
  if (!PedidoDeArrepentimientoSchema.shape.sitio.safeParse(datos.sitio).success) errores.sitio = T.errores.sitio;
  return errores;
}

/** El correo y el WhatsApp de Axs: lo que se ve sin JavaScript y cuando el pedido no sale. Nunca el panel, que pide iniciar sesión (D48). */
function OtrosCaminos() {
  return (
    <div className="mt-5 text-[var(--texto-secundario)]">
      <p className="m-0">{T.otrosCaminos}</p>
      <ul className="m-0 mt-2 grid list-none gap-2 p-0">
        {OTROS_CAMINOS.map(({ direccion, texto }) => (
          <li key={direccion}>
            <a href={direccion} className={ENLACE}>
              {texto}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * El formulario del botón de arrepentimiento (sección 15 del diseño, D32, D48): sin sesión, con el correo con que se pagó y el nombre o la
 * dirección del sitio. El navegador le manda directo al CMS, nunca una acción de servidor: así el límite por dirección del CMS ve a la
 * persona y nadie puede dejar el botón sin servicio para todos.
 *
 * - **Sin JavaScript** (o antes de hidratar) es un `<form method="post">` común hacia `accion` (`POST /api/cobros/arrepentimiento`), con la
 *   validación del navegador (`required`, `type="email"`): el CMS responde su página con el mensaje y un enlace de vuelta (D65 del 5). Nada
 *   de lo escrito va en la dirección. El `<noscript>` suma el correo y el WhatsApp de Axs.
 * - **Con JavaScript** valida con el esquema del CMS, marca cada campo con su error (`aria-invalid` y `aria-describedby`, solo mientras está
 *   mal), lleva el foco al primero y llama `pedirArrepentimiento` con lo escrito tal cual (sin cookies). El mensaje del CMS sale en una
 *   región `aria-live` que ya estaba en la página, y el foco va ahí; si el pedido falla, el error de red con los otros dos caminos.
 */
export function AxsFormularioDeArrepentimiento({ accion, etiquetadoPor }: { accion: string; etiquetadoPor?: string }) {
  const id = useId();
  const ids = { correo: `${id}-correo`, sitio: `${id}-sitio`, ayudaDelSitio: `${id}-ayuda-del-sitio` };
  // En el servidor (y al hidratar) da `false`: hasta acá valida el navegador, que es lo que queda si el script no llega. Después valida
  // el formulario, con sus propios errores.
  const conJavaScript = useSyncExternalStore(sinSuscripcion, () => true, () => false);
  const [fase, setFase] = useState<Fase>("escribiendo");
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [errorDelPedido, setErrorDelPedido] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const respuesta = useRef<HTMLDivElement>(null);
  const error = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (fase === "enviado") respuesta.current?.focus();
  }, [fase]);

  // El botón se deshabilita mientras manda y pierde el foco: si el pedido no sale, el foco va al error.
  useEffect(() => {
    if (errorDelPedido !== null) error.current?.focus();
  }, [errorDelPedido]);

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (fase !== "escribiendo") return;
    const leidos = new FormData(evento.currentTarget);
    const datos = { correo: String(leidos.get("correo") ?? ""), sitio: String(leidos.get("sitio") ?? "") };
    const encontrados = erroresDe(datos);
    setErrores(encontrados);
    const primero = (["correo", "sitio"] as const).find((campo) => encontrados[campo] !== undefined);
    if (primero !== undefined) {
      formulario.current?.querySelector<HTMLInputElement>(`[name="${primero}"]`)?.focus();
      return;
    }
    setErrorDelPedido(null);
    setFase("enviando");
    try {
      const respondido = await pedirArrepentimiento(datos, opcionesDelCms());
      setMensaje(respondido.mensaje);
      setFase("enviado");
    } catch (falla: unknown) {
      setFase("escribiendo");
      setErrorDelPedido(falla instanceof ErrorCms && falla.estado === 429 ? T.errores.demasiados : T.errores.red);
    }
  }

  function corregir(campo: Campo): void {
    if (errores[campo] !== undefined) setErrores(({ [campo]: _corregido, ...resto }) => resto);
  }

  /** Lo que lee un lector de pantalla con el campo: la ayuda, si tiene, y el error solo mientras está mal. */
  const descritoPor = (campo: Campo, ayuda?: string): string | undefined =>
    [ayuda, errores[campo] === undefined ? undefined : `${ids[campo]}-error`].filter(Boolean).join(" ") || undefined;

  const enviando = fase === "enviando";
  return (
    <>
      {fase === "enviado" ? null : (
        <>
          <form
            ref={formulario}
            method="post"
            action={accion}
            noValidate={conJavaScript}
            aria-labelledby={etiquetadoPor}
            onSubmit={(evento) => void enviar(evento)}
            className="grid gap-5"
          >
            <div className="grid grid-cols-2 items-start gap-5 max-[760px]:grid-cols-1">
              <div>
                <label htmlFor={ids.correo} className={CLASE_DE_LA_ETIQUETA}>
                  {T.correo.etiqueta}
                </label>
                <input
                  id={ids.correo}
                  name="correo"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  placeholder={T.correo.ejemplo}
                  aria-invalid={errores.correo !== undefined}
                  aria-describedby={descritoPor("correo")}
                  onChange={() => corregir("correo")}
                  className={CLASE_DEL_CAMPO}
                />
                <p id={`${ids.correo}-error`} className={CLASE_DEL_ERROR}>
                  {errores.correo}
                </p>
              </div>
              <div>
                <label htmlFor={ids.sitio} className={CLASE_DE_LA_ETIQUETA}>
                  {T.sitio.etiqueta}
                </label>
                <input
                  id={ids.sitio}
                  name="sitio"
                  type="text"
                  required
                  maxLength={200}
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  aria-invalid={errores.sitio !== undefined}
                  aria-describedby={descritoPor("sitio", ids.ayudaDelSitio)}
                  onChange={() => corregir("sitio")}
                  className={CLASE_DEL_CAMPO}
                />
                <p id={ids.ayudaDelSitio} className="m-0 mt-2 text-sm text-[var(--texto-secundario)]">
                  {T.sitio.ayuda}
                </p>
                <p id={`${ids.sitio}-error`} className={CLASE_DEL_ERROR}>
                  {errores.sitio}
                </p>
              </div>
            </div>
            <div>
              {/* Hasta 760 px, al ancho entero, como los botones de un grupo (D102 c). */}
              <button
                type="submit"
                disabled={enviando}
                className={`${CLASE_DEL_BOTON_DE_ACCION} max-[760px]:w-full`}
                style={{ ...estiloDelBotonDelSitio("principal"), border: 0, cursor: enviando ? "progress" : "pointer", opacity: enviando ? 0.8 : 1 }}
              >
                <style href={CLASE_DEL_BOTON_DE_ACCION} precedence="default">
                  {FOCO_DEL_BOTON_DE_ACCION}
                </style>
                {enviando ? T.enviando : T.enviar}
              </button>
            </div>
          </form>
          {/* Un pedido que no sale: el error y los otros dos caminos, en una región que ya estaba para que se anuncie. */}
          <div aria-live="polite">
            {errorDelPedido === null ? null : (
              <div className="mt-6 border-t border-[var(--borde)] pt-5">
                <p
                  ref={error}
                  data-error-del-pedido=""
                  tabIndex={-1}
                  className="m-0 font-medium text-[var(--acento-texto)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
                >
                  {errorDelPedido}
                </p>
                <OtrosCaminos />
              </div>
            )}
          </div>
          <noscript>
            <OtrosCaminos />
          </noscript>
        </>
      )}
      <div
        ref={respuesta}
        aria-live="polite"
        data-respuesta=""
        tabIndex={-1}
        className={mensaje === null ? undefined : "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"}
      >
        {mensaje === null ? null : (
          <p className="m-0 max-w-[40ch] font-[family-name:var(--fuente-titulos)] text-[clamp(1.375rem,2.2vw,1.75rem)] leading-[1.2] font-bold tracking-[-0.02em] text-balance text-[var(--texto)]">
            {mensaje}
          </p>
        )}
      </div>
    </>
  );
}
