"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  MENSAJES_DE_LOS_CAMPOS_DEL_ALTA,
  PedidoDePagoSchema,
  type Cotizacion,
  type PagoIniciado,
  type PedidoDePago,
  type PreciosPublicos,
  type ResumenDelAlta,
} from "@axs/cms-client";
import { PERIODICIDADES, type Periodicidad } from "@axs/cms-client/claves";
import { Campo } from "@/components/alta/Campo";
import { MensajeDeError } from "@/components/alta/MensajeDeError";
import { Transferencia } from "@/components/alta/Transferencia";
import { CLASE_DE_UNA_OPCION_COMPACTA, CLASE_DEL_BOTON_PRINCIPAL, CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { dependenciasDelPagoReales, type DependenciasDelPago } from "@/lib/alta/dependencias";
import { interpretarFallo } from "@/lib/alta/fallos";
import { ahorroDelAnual, enPesos } from "@/lib/alta/formato";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/** Lo que el CMS dice del pago que ya empezó, si empezó: la pantalla lo dice y ofrece seguir (diseño, sección 9). */
export type EstadoDelPagoQueYaEmpezo = "esperandoPago" | "esperandoTransferencia" | "rechazado";

type Fase = "formulario" | "confirmando" | "enviando" | "transferencia";

const T = TEXTOS_DEL_SITIO.alta.pago;

/** Es lo que se le puede abrir a un navegador: una dirección http(s). Nada de `javascript:` ni `data:`. */
function esUnaDireccionWeb(direccion: string): boolean {
  try {
    const { protocol } = new URL(direccion);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * El pago de `/alta/<clave>` (diseño, sección 9): periodicidad, cupón, medio, correo y condiciones. **El navegador nunca manda un monto**:
 * el total que se ve sale de `cotizar` (el CMS lo calcula con su lista de precios) y el que se cobra, del CMS al iniciar el pago. El pedido
 * lleva solo lo que la persona eligió y la versión de las condiciones que leyó.
 *
 * Qué pasa al tocar «Pagar»: se valida lo que el CMS también valida (el correo, las condiciones) con sus mismos mensajes; después se muestra
 * el correo entero y se pide confirmarlo («¿Está bien escrito?»: es la única revisión de una dirección que nadie verificó, D59); confirmado,
 * el CMS inicia el pago y devuelve adónde ir: Mercado Pago (se navega a la dirección tal cual, sin sumarle nada: la página no manda
 * referente) o los datos de la transferencia. Un rechazo del CMS se muestra con el texto que escribió el CMS.
 *
 * Todo cambio se anuncia en una región que ya existía, y el foco va a donde la persona tiene que seguir.
 */
export function Pago({
  clave,
  resumen,
  condiciones,
  transferenciaDisponible,
  plan,
  inicial,
  estadoDelPago,
  alCambiarElTotal,
  alVencer,
  dependencias,
}: {
  clave: string;
  resumen: ResumenDelAlta;
  condiciones: { version: string };
  transferenciaDisponible: boolean;
  plan: PreciosPublicos["planes"][number];
  inicial: { periodicidad: Periodicidad; codigoDeCupon: string };
  estadoDelPago: EstadoDelPagoQueYaEmpezo | null;
  /** Para la franja del celular: el total de hoy que se ve, o `null` mientras no se sabe. */
  alCambiarElTotal: (total: number | null) => void;
  alVencer: () => void;
  dependencias?: DependenciasDelPago;
}) {
  const deps = dependencias ?? dependenciasDelPagoReales();
  const [periodicidad, setPeriodicidad] = useState<Periodicidad>(inicial.periodicidad);
  const [medio, setMedio] = useState<PedidoDePago["medio"]>("automatico");
  const [cupon, setCupon] = useState(inicial.codigoDeCupon);
  const [correo, setCorreo] = useState(resumen.correo ?? "");
  const [acepta, setAcepta] = useState(false);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  /**
   * Con qué se pidió el total que se ve: la periodicidad, lo que estaba escrito en el cupón y lo que se mandó a cotizar (nada si el cupón no
   * valía). El pago manda exactamente eso, y solo se confirma con un total que corresponde a lo que hay escrito ahora.
   */
  const [cotizadaCon, setCotizadaCon] = useState<{ periodicidad: Periodicidad; escrito: string; aplicado: string } | null>(null);
  const [errorDeLaCotizacion, setErrorDeLaCotizacion] = useState<string | null>(null);
  const [errorDelCupon, setErrorDelCupon] = useState<string | null>(null);
  const [errorDelCorreo, setErrorDelCorreo] = useState<string | null>(null);
  const [errorDeLasCondiciones, setErrorDeLasCondiciones] = useState<string | null>(null);
  const [errorDelPago, setErrorDelPago] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState<string | null>(null);
  const [fase, setFase] = useState<Fase>("formulario");
  const [transferencia, setTransferencia] = useState<Extract<PagoIniciado, { medio: "transferencia" }> | null>(null);
  const enVuelo = useRef(false);
  const secuencia = useRef(0);
  const ultimoCupon = useRef(inicial.codigoDeCupon.trim());
  const formulario = useRef<HTMLFormElement>(null);
  const confirmacion = useRef<HTMLParagraphElement>(null);

  const [cotizandoAhora, setCotizandoAhora] = useState(false);

  /** Pide el total al CMS. Si el cupón no vale, dice por qué (con el mensaje del 5) y deja el total de lista. Una respuesta vieja no pisa una nueva. */
  async function cotizarAhora(deLaPeriodicidad: Periodicidad, delCupon: string): Promise<void> {
    const orden = ++secuencia.current;
    const codigo = delCupon.trim();
    ultimoCupon.current = codigo;
    setCotizandoAhora(true);
    try {
      let respuesta = await deps.cotizar({ plan: "generico", periodicidad: deLaPeriodicidad, ...(codigo === "" ? {} : { codigoDeCupon: codigo }) });
      let mensajeDelCupon: string | null = null;
      if (!respuesta.ok) {
        mensajeDelCupon = respuesta.mensaje;
        respuesta = await deps.cotizar({ plan: "generico", periodicidad: deLaPeriodicidad });
      }
      if (orden !== secuencia.current) return;
      if (respuesta.ok) {
        setCotizacion(respuesta.cotizacion);
        setCotizadaCon({ periodicidad: deLaPeriodicidad, escrito: codigo, aplicado: mensajeDelCupon === null ? codigo : "" });
        setErrorDeLaCotizacion(null);
        setErrorDelCupon(mensajeDelCupon);
      } else {
        setCotizacion(null);
        setCotizadaCon(null);
        setErrorDeLaCotizacion(T.noSePudoCotizar);
      }
    } catch (fallo: unknown) {
      if (orden !== secuencia.current) return;
      // Lo único que se dice distinto es cuánto esperar con un 429: el texto de la aplicación, no el del servidor.
      const que = interpretarFallo(fallo, T.noSePudoCotizar);
      setCotizacion(null);
      setCotizadaCon(null);
      setErrorDeLaCotizacion(que.tipo === "mensaje" && que.estado === 429 && !que.delCms ? que.mensaje : T.noSePudoCotizar);
    } finally {
      if (orden === secuencia.current) {
        setCotizandoAhora(false);
      }
    }
  }

  // El total de hoy se pide al cargar (con lo que traía la dirección) y cada vez que cambia la periodicidad.
  const primera = useRef(true);
  useEffect(() => {
    void cotizarAhora(periodicidad, primera.current ? inicial.codigoDeCupon : cupon);
    primera.current = false;
    // `cupon` se cotiza al salir del campo, no en cada tecla; la periodicidad sí cotiza con el cupón que hay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodicidad]);

  useEffect(() => {
    alCambiarElTotal(cotizacion === null ? null : cotizacion.total);
  }, [cotizacion, alCambiarElTotal]);

  useEffect(() => {
    if (fase === "confirmando") confirmacion.current?.focus();
  }, [fase]);

  function alSalirDelCupon(): void {
    if (cupon.trim() !== ultimoCupon.current) void cotizarAhora(periodicidad, cupon);
  }

  /** El total que se ve es el de la periodicidad y el cupón que están escritos ahora (y no hay otra cotización en camino). */
  const fresca =
    cotizacion !== null &&
    cotizadaCon !== null &&
    !cotizandoAhora &&
    cotizadaCon.periodicidad === periodicidad &&
    cotizadaCon.escrito === cupon.trim();

  function alEnviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    if (fase !== "formulario") return;
    // Se mandó (Enter, o un toque antes de salir del campo) con un cupón que todavía no se cotizó: primero se cotiza y la persona ve el total
    // que corresponde; recién con ese total vuelve a tocar «Pagar».
    if (!fresca) {
      if (!cotizandoAhora) void cotizarAhora(periodicidad, cupon);
      return;
    }
    const delCorreo = PedidoDePagoSchema.shape.correo.safeParse(correo);
    setErrorDelCorreo(delCorreo.success ? null : (delCorreo.error.issues[0]?.message ?? MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo));
    setErrorDeLasCondiciones(acepta ? null : MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.condiciones);
    setErrorDelPago(null);
    if (!delCorreo.success) {
      formulario.current?.querySelector<HTMLElement>("input[name=correo]")?.focus();
      return;
    }
    if (!acepta) {
      formulario.current?.querySelector<HTMLElement>("input[name=condiciones]")?.focus();
      return;
    }
    setFase("confirmando");
  }

  function corregir(): void {
    setFase("formulario");
    // El campo ya está dibujado: el foco va ahí cuando termina el cambio.
    queueMicrotask(() => formulario.current?.querySelector<HTMLElement>("input[name=correo]")?.focus());
  }

  async function confirmar(): Promise<void> {
    if (enVuelo.current) return;
    const delCorreo = PedidoDePagoSchema.shape.correo.safeParse(correo);
    if (!delCorreo.success || cotizadaCon === null || !fresca) {
      setFase("formulario");
      return;
    }
    enVuelo.current = true;
    setFase("enviando");
    setErrorDelPago(null);
    // Exactamente lo que produjo el total que se ve: la periodicidad y el cupón de esa cotización.
    const codigo = cotizadaCon.aplicado;
    const pedido: PedidoDePago = {
      periodicidad: cotizadaCon.periodicidad,
      medio,
      ...(codigo === "" ? {} : { codigoDeCupon: codigo }),
      correo: delCorreo.data,
      aceptaLasCondiciones: true,
      versionDeLasCondiciones: condiciones.version,
    };
    try {
      const pago = await deps.pagar(clave, pedido);
      if (pago.medio === "transferencia") {
        setTransferencia(pago);
        setFase("transferencia");
      } else if (esUnaDireccionWeb(pago.urlDePago)) {
        setAnuncio(T.llevandoAMercadoPago);
        setFase("formulario");
        deps.navegar(pago.urlDePago);
      } else {
        setErrorDelPago(T.errores.general);
        setFase("formulario");
      }
    } catch (fallo: unknown) {
      const que = interpretarFallo(fallo, T.errores.general);
      if (que.tipo === "vencida") {
        alVencer();
        return;
      }
      setFase("formulario");
      if (que.delCms && que.mensaje === MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo) setErrorDelCorreo(que.mensaje);
      else if (que.delCms && que.mensaje === MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.condiciones) setErrorDeLasCondiciones(que.mensaje);
      else if (que.delCms && que.estado === 400 && codigo !== "") setErrorDelCupon(que.mensaje);
      else setErrorDelPago(que.mensaje);
    } finally {
      enVuelo.current = false;
    }
  }

  if (fase === "transferencia" && transferencia !== null) {
    return (
      <Transferencia
        clave={clave}
        pago={transferencia}
        dependencias={dependencias}
        alVencer={alVencer}
        alElegirOtroMedio={() => {
          setTransferencia(null);
          setFase("formulario");
        }}
      />
    );
  }

  const sePuedePagar = cotizacion !== null && !cotizandoAhora;
  const soloLectura = fase !== "formulario";
  // Lo que dice el CMS del pago en camino: un motivo escrito por Axs es una transferencia rechazada, aunque el estado de la vuelta no se haya leído.
  const estadoDeHoy = resumen.motivoDelRechazo !== null ? "rechazado" : estadoDelPago;
  const ahorro = ahorroDelAnual(plan.mensual, plan.anual);
  const trabajando = fase === "enviando";
  const paraBloquear = fase !== "formulario";

  return (
    <form ref={formulario} method="post" data-pago onSubmit={alEnviar} noValidate className="grid gap-4">
      <p role="status" className="sr-only">
        {anuncio}
      </p>
      {estadoDeHoy === "rechazado" ? (
        <div role="status" className="grid gap-1 rounded-[var(--radio-sm)] bg-[var(--acento-suave)] px-3.5 py-3 text-sm text-[var(--texto)]">
          <p className="m-0 font-medium">{resumen.motivoDelRechazo === null ? T.rechazo.tituloGeneral : T.rechazo.titulo}</p>
          {resumen.motivoDelRechazo === null ? null : <p className="m-0 break-words">{T.rechazo.motivo.replace("{motivo}", resumen.motivoDelRechazo)}</p>}
          <p className="m-0">{T.rechazo.seguir}</p>
        </div>
      ) : estadoDeHoy === "esperandoTransferencia" ? (
        <p role="status" className="m-0 rounded-[var(--radio-sm)] bg-[var(--acento-suave)] px-3.5 py-3 text-sm text-[var(--texto)]">
          {T.transferenciaEnCurso}
        </p>
      ) : null}

      <fieldset className="m-0 min-w-0 border-0 p-0" disabled={paraBloquear}>
        <legend className="mb-2 p-0 text-sm font-medium text-[var(--texto)]">{T.periodicidad.leyenda}</legend>
        <div className="grid gap-2">
          {PERIODICIDADES.map((valor) => (
            <label key={valor} className={CLASE_DE_UNA_OPCION_COMPACTA}>
              <input type="radio" name="periodicidad" value={valor} checked={periodicidad === valor} onChange={() => setPeriodicidad(valor)} className="mt-1 size-4 accent-[var(--acento)]" />
              <span className="grid gap-0.5">
                <span className="font-medium">{valor === "mensual" ? T.periodicidad.mensual : T.periodicidad.anual}</span>
                <span className="text-sm text-[var(--texto-secundario)]">
                  {(valor === "mensual" ? T.periodicidad.montoMensual : T.periodicidad.montoAnual).replace("{monto}", enPesos(valor === "mensual" ? plan.mensual : plan.anual))}
                  {valor === "anual" && ahorro > 0 ? `. ${T.periodicidad.ahorro.replace("{monto}", enPesos(ahorro))}` : ""}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div onBlur={alSalirDelCupon}>
        <Campo
          nombre="cupon"
          etiqueta={T.cupon.etiqueta}
          valor={cupon}
          alCambiar={(valor) => {
            if (soloLectura) return;
            setCupon(valor);
            setErrorDelCupon(null);
          }}
          soloLectura={soloLectura}
          error={errorDelCupon}
          ejemplo={T.cupon.ejemplo}
          largoMaximo={20}
        />
      </div>

      {transferenciaDisponible ? (
        <fieldset className="m-0 min-w-0 border-0 p-0" disabled={paraBloquear}>
          <legend className="mb-2 p-0 text-sm font-medium text-[var(--texto)]">{T.medio.leyenda}</legend>
          <div className="grid gap-2">
            {(["automatico", "transferencia"] as const).map((valor) => (
              <label key={valor} className={CLASE_DE_UNA_OPCION_COMPACTA}>
                <input type="radio" name="medio" value={valor} checked={medio === valor} onChange={() => setMedio(valor)} className="mt-1 size-4 accent-[var(--acento)]" />
                <span className="grid gap-0.5">
                  <span className="font-medium">{valor === "automatico" ? T.medio.automatico : T.medio.transferencia}</span>
                  <span className="text-sm text-[var(--texto-secundario)]">{valor === "automatico" ? T.medio.automaticoAyuda : T.medio.transferenciaAyuda}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="medio" value="automatico" />
      )}

      <Campo
        nombre="correo"
        etiqueta={T.correo.etiqueta}
        valor={correo}
        alCambiar={(valor) => {
          if (soloLectura) return;
          setCorreo(valor);
          setErrorDelCorreo(null);
        }}
        soloLectura={soloLectura}
        error={errorDelCorreo}
        tipo="email"
        modoDeEntrada="email"
        autoComplete="email"
        ejemplo={T.correo.ejemplo}
        ayuda={T.correo.ayuda}
        largoMaximo={254}
      />

      <div>
        <label className="flex min-h-12 cursor-pointer items-start gap-3 text-base text-[var(--texto)]">
          <input
            type="checkbox"
            name="condiciones"
            checked={acepta}
            disabled={paraBloquear}
            aria-invalid={errorDeLasCondiciones === null ? undefined : true}
            aria-describedby="error-de-las-condiciones"
            onChange={(evento) => {
              setAcepta(evento.target.checked);
              setErrorDeLasCondiciones(null);
            }}
            className="mt-1 size-5 shrink-0 accent-[var(--acento)]"
          />
          <span>
            {T.condiciones.acepto}
            <a href="/alta/condiciones" data-condiciones target="_blank" rel="noopener" className="text-[var(--acento-texto)] underline underline-offset-4">
              {T.condiciones.enlace}
            </a>
          </span>
        </label>
        <MensajeDeError id="error-de-las-condiciones" mensaje={errorDeLasCondiciones} />
      </div>

      <div className="sticky bottom-0 z-[1] -mx-[var(--relleno-del-pago)] -mb-[var(--relleno-del-pago)] grid gap-3 border-t border-[var(--borde)] bg-[var(--superficie)] px-[var(--relleno-del-pago)] pb-[var(--relleno-del-pago)] pt-4">
      <div data-total className="grid gap-1" aria-live="polite">
        <span className="text-sm font-medium text-[var(--texto-secundario)]">{T.total.hoy}</span>
        <span className="font-[family-name:var(--fuente-titulos)] text-3xl font-semibold tracking-tight text-[var(--texto)]">
          {cotizacion === null ? (errorDeLaCotizacion ?? T.total.calculando) : enPesos(cotizacion.total)}
        </span>
        {cotizacion !== null && cotizacion.cupon !== null ? (
          <span className="text-sm text-[var(--texto-secundario)]">{T.total.cuponAplicado.replace("{codigo}", cotizacion.cupon.codigo)}</span>
        ) : null}
        {cotizacion !== null && cotizacion.totalSiguiente !== cotizacion.total ? (
          <span className="text-sm text-[var(--texto-secundario)]">
            {(cotizacion.periodicidad === "mensual" ? T.total.siguienteMensual : T.total.siguienteAnual).replace("{monto}", enPesos(cotizacion.totalSiguiente))}
          </span>
        ) : null}
      </div>

      {fase === "confirmando" || fase === "enviando" ? (
        <div className="grid gap-3">
          <p
            ref={confirmacion}
            data-confirmar-correo
            role="status"
            tabIndex={-1}
            className="m-0 text-base font-medium text-[var(--texto)] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
          >
            {T.confirmar.pregunta.replace("{correo}", correo.trim())}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" data-confirmar className={CLASE_DEL_BOTON_PRINCIPAL} disabled={trabajando} aria-busy={trabajando} onClick={() => void confirmar()}>
              {trabajando ? T.pagando : T.confirmar.si}
            </button>
            <button type="button" data-corregir className={CLASE_DEL_BOTON_SECUNDARIO} disabled={trabajando} onClick={corregir}>
              {T.confirmar.corregir}
            </button>
          </div>
        </div>
      ) : (
        <button type="submit" className={CLASE_DEL_BOTON_PRINCIPAL} disabled={!sePuedePagar}>
          {estadoDeHoy === "rechazado" ? T.probarDeNuevo : T.pagar}
        </button>
      )}
      <p aria-live="polite" className="m-0 min-h-5 text-sm font-medium text-[var(--acento-texto)]">
        {errorDelPago}
      </p>
      </div>
    </form>
  );
}
