"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorCms, type EstadoDelAlta } from "@axs/cms-client";
import type { EstadoDeLaVueltaDelAlta } from "@axs/cms-client/claves";
import { EnlaceVencido } from "@/components/alta/EnlaceVencido";
import { CLASE_DEL_BOTON_PRINCIPAL, CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { dependenciasDeLaVueltaReales, type DependenciasDeLaVuelta } from "@/lib/alta/dependencias";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { MAXIMO_DE_ESPERA_MS, esperaHastaLaProxima, esperaTrasUnFallo } from "@/lib/alta/espera";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

const T = TEXTOS_DEL_SITIO.alta.vuelta;

/** En estos estados no hay nada más que esperar: la pantalla deja de preguntar. */
const ESTADOS_FINALES: ReadonlySet<EstadoDeLaVueltaDelAlta> = new Set(["accesosEnviados", "accesosDemorados", "rechazado", "vencido"]);

/** Lo que dice la pantalla según lo que contestó el CMS (`correoOculto` ya viene con la parte del medio tapada). */
function mensajeDe(respuesta: EstadoDelAlta | null): string {
  if (respuesta === null) return T.revisando;
  const { estado, correoOculto } = respuesta;
  switch (estado) {
    case "esperandoPago":
      return T.esperandoPago;
    case "esperandoTransferencia":
      return T.esperandoTransferencia;
    case "pagado":
      return correoOculto === null ? T.pagadoSinCorreo : T.pagado.replace("{correo}", correoOculto);
    case "accesosEnviados":
      return correoOculto === null ? T.accesosEnviadosSinCorreo : T.accesosEnviados.replace("{correo}", correoOculto);
    case "accesosDemorados":
      return T.accesosDemorados;
    case "rechazado":
      return TEXTOS_DEL_SITIO.alta.pago.rechazo.tituloGeneral;
    case "vencido":
      return TEXTOS_DEL_SITIO.alta.enlaceVencido.titulo;
  }
}

/**
 * La vuelta del pago (`/alta/listo/<referencia>`, diseño sección 9; D59). Le pregunta al CMS `GET /api/altas/estado/<referencia>` desde el
 * navegador, con el ritmo de `lib/alta/espera.ts`, y dice lo que contesta: **nada más que el estado y el correo tapado**. Lo que traiga la
 * dirección de vuelta (lo que Mercado Pago le agrega) no se lee jamás, y antes de la primera respuesta no se afirma nada.
 *
 * - Se detiene al llegar a un estado final (`accesosEnviados`, `accesosDemorados`, `rechazado`, `vencido`) y a la media hora, cuando ofrece
 *   «Revisar de nuevo». Una pregunta no sale hasta que la anterior contestó.
 * - Un 404 es una referencia que no vale: se dice como vencida. Cualquier otro fallo (la red, un 500, un 429) avisa que no se pudo revisar y
 *   sigue intentando sin apurar al CMS (nunca antes de 15 segundos; un 429 con `Retry-After`, lo que pida).
 * - `rechazado` ofrece volver a la vista previa con la clave que guardó la cookie (`direccionDeLaVista`, que pone la página de servidor
 *   cuando la hay) o, sin ella, armar otra. El motivo del rechazo no se cuenta: esta ruta no lo conoce.
 * - Lo que cambia se anuncia en una región que ya existía, y el foco va al título solo cuando la pantalla pasa a algo que pide actuar
 *   (rechazado o vencido).
 */
export function Esperando({
  referencia,
  direccionDeLaVista,
  dependencias,
}: {
  referencia: string;
  /** `/alta/<clave>` si la cookie `axs_alta` la dejó, o `null`. Solo se usa si el pago fue rechazado. */
  direccionDeLaVista: string | null;
  dependencias?: DependenciasDeLaVuelta;
}) {
  const [deps] = useState(() => dependencias ?? dependenciasDeLaVueltaReales());
  const [respuesta, setRespuesta] = useState<EstadoDelAlta | null>(null);
  const [sinConexion, setSinConexion] = useState(false);
  const [cansada, setCansada] = useState(false);
  const [ronda, setRonda] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let vivo = true;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const inicio = Date.now();

    async function preguntar(): Promise<void> {
      let espera: number;
      try {
        const nueva = await deps.consultarEstado(referencia);
        if (!vivo) return;
        setRespuesta(nueva);
        setSinConexion(false);
        if (ESTADOS_FINALES.has(nueva.estado)) return;
        espera = esperaHastaLaProxima(Date.now() - inicio);
      } catch (fallo: unknown) {
        if (!vivo) return;
        // Un 404 es una referencia que no vale: se lee como vencida, no como una caída.
        if (fallo instanceof ErrorCms && fallo.estado === 404) {
          setRespuesta({ estado: "vencido", correoOculto: null });
          setSinConexion(false);
          return;
        }
        setSinConexion(true);
        espera = esperaTrasUnFallo(Date.now() - inicio, fallo instanceof ErrorCms ? fallo.reintentarEnSegundos : undefined);
      }
      if (Date.now() - inicio + espera > MAXIMO_DE_ESPERA_MS) {
        setCansada(true);
        return;
      }
      temporizador = setTimeout(() => void preguntar(), espera);
    }

    void preguntar();
    return () => {
      vivo = false;
      clearTimeout(temporizador);
    };
  }, [deps, referencia, ronda]);

  const estado = respuesta?.estado ?? null;
  useEffect(() => {
    if (estado === "rechazado" || estado === "vencido") titulo.current?.focus();
  }, [estado]);

  if (estado === "vencido") return <EnlaceVencido refDelTitulo={titulo} />;

  return (
    <div className="mx-auto w-full max-w-[40rem] px-[clamp(20px,5vw,56px)] py-16">
      <h1
        ref={titulo}
        tabIndex={-1}
        className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight text-[var(--texto)] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
      >
        {T.titulo}
      </h1>

      <div role="status" aria-live="polite" className="mt-3 grid gap-3">
        <p key={estado ?? "revisando"} className="entrada-de-paso m-0 max-w-[60ch] text-base leading-relaxed text-[var(--texto)]">
          {mensajeDe(respuesta)}
        </p>
        {estado === "accesosEnviados" ? <p className="m-0 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{T.revisarNoDeseado}</p> : null}
        {estado === "rechazado" ? (
          <p className="m-0 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">
            {direccionDeLaVista === null ? T.rechazado.sinVista : TEXTOS_DEL_SITIO.alta.pago.rechazo.seguir}
          </p>
        ) : null}
        {sinConexion && !cansada ? <p className="m-0 max-w-[60ch] text-sm font-medium text-[var(--acento-texto)]">{T.sinConexion}</p> : null}
        {cansada ? <p className="m-0 max-w-[60ch] text-sm text-[var(--texto-secundario)]">{T.dejamosDeRevisar}</p> : null}
      </div>

      {estado === "rechazado" ? (
        <div className="mt-8">
          {direccionDeLaVista === null ? (
            <a data-armar-otra="" href={direccionDelAlta({ plan: "generico" })} className={CLASE_DEL_BOTON_PRINCIPAL}>
              {T.rechazado.empezarDeNuevo}
            </a>
          ) : (
            <a data-volver-a-la-vista="" href={direccionDeLaVista} className={CLASE_DEL_BOTON_PRINCIPAL}>
              {T.rechazado.volver}
            </a>
          )}
        </div>
      ) : null}

      {cansada ? (
        <div className="mt-8">
          <button
            type="button"
            data-revisar-de-nuevo=""
            className={CLASE_DEL_BOTON_SECUNDARIO}
            onClick={() => {
              setCansada(false);
              setRonda((anterior) => anterior + 1);
            }}
          >
            {T.revisarDeNuevo}
          </button>
        </div>
      ) : null}

      <noscript>
        <p className="m-0 mt-3 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{T.sinJavaScript}</p>
      </noscript>
    </div>
  );
}
