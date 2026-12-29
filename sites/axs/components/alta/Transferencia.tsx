"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA, PedidoDeTransferenciaSchema, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA, type PagoIniciado } from "@axs/cms-client";
import { Campo } from "@/components/alta/Campo";
import { CLASE_DEL_BOTON_PRINCIPAL, CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { dependenciasDelPagoReales, type DependenciasDelPago } from "@/lib/alta/dependencias";
import { interpretarFallo } from "@/lib/alta/fallos";
import { enPesos, fechaYHora } from "@/lib/alta/formato";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

type Fase = "datos" | "escribiendo" | "avisando" | "avisado";

const T = TEXTOS_DEL_SITIO.alta.transferencia;

/**
 * Lo que sigue a «Pagar» con transferencia: los datos de Axs, el monto que cobra el CMS (no el que se mostró) y hasta cuándo vale. «Ya
 * transferí» abre un campo de hasta 300 caracteres (desde qué banco y a qué hora) y avisa a Axs; informar el mismo texto otra vez no
 * cambia nada. Los accesos llegan cuando Axs confirma, no cuando la persona avisa (D19), y la pantalla lo dice.
 *
 * El foco acompaña cada cambio: a los datos al aparecer, al campo al abrirlo, al texto de espera al avisar. La región de estado está
 * siempre dibujada, así lo que se escribe en ella se anuncia.
 */
export function Transferencia({
  clave,
  pago,
  alVencer,
  alElegirOtroMedio,
  dependencias,
}: {
  clave: string;
  pago: Extract<PagoIniciado, { medio: "transferencia" }>;
  alVencer: () => void;
  alElegirOtroMedio: () => void;
  dependencias?: DependenciasDelPago;
}) {
  const deps = dependencias ?? dependenciasDelPagoReales();
  const [fase, setFase] = useState<Fase>("datos");
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const enVuelo = useRef(false);
  const datos = useRef<HTMLDivElement>(null);
  const aviso = useRef<HTMLParagraphElement>(null);
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    datos.current?.focus();
  }, []);

  useEffect(() => {
    if (fase === "escribiendo") formulario.current?.querySelector<HTMLElement>("textarea")?.focus();
    if (fase === "avisado") aviso.current?.focus();
  }, [fase]);

  async function avisar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (enVuelo.current) return;
    const lectura = PedidoDeTransferenciaSchema.shape.datos.safeParse(texto);
    if (!lectura.success) {
      setError(lectura.error.issues[0]?.message ?? MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.transferencia);
      formulario.current?.querySelector<HTMLElement>("textarea")?.focus();
      return;
    }
    enVuelo.current = true;
    setError(null);
    setFase("avisando");
    try {
      await deps.informarTransferencia(clave, lectura.data);
      setFase("avisado");
    } catch (fallo: unknown) {
      const que = interpretarFallo(fallo, T.noSePudo);
      if (que.tipo === "vencida") {
        alVencer();
        return;
      }
      setError(que.mensaje);
      setFase("escribiendo");
    } finally {
      enVuelo.current = false;
    }
  }

  return (
    <section data-transferencia aria-labelledby="titulo-de-la-transferencia" className="grid gap-4">
      <div ref={datos} data-datos-de-la-transferencia tabIndex={-1} className="grid gap-2 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]">
        <h3 id="titulo-de-la-transferencia" className="m-0 font-[family-name:var(--fuente-titulos)] text-xl font-semibold tracking-tight text-[var(--texto)]">
          {T.titulo.replace("{monto}", enPesos(pago.monto))}
        </h3>
        <p className="m-0 text-sm font-medium text-[var(--texto-secundario)]">{T.datos}</p>
        <p className="m-0 whitespace-pre-line break-words rounded-[var(--radio-sm)] bg-[var(--fondo-tenido)] p-4 text-base text-[var(--texto)]">{pago.datosDeTransferencia}</p>
        <p className="m-0 text-sm text-[var(--texto-secundario)]">{T.vence.replace("{fecha}", fechaYHora(pago.venceEl))}</p>
      </div>

      {fase === "datos" ? (
        <div className="flex flex-wrap gap-3">
          <button type="button" data-ya-transferi className={CLASE_DEL_BOTON_PRINCIPAL} onClick={() => setFase("escribiendo")}>
            {T.yaTransferi}
          </button>
          <button type="button" className={CLASE_DEL_BOTON_SECUNDARIO} onClick={alElegirOtroMedio}>
            {T.cambiarElMedio}
          </button>
        </div>
      ) : null}

      {fase === "escribiendo" || fase === "avisando" ? (
        <form ref={formulario} method="post" onSubmit={avisar} noValidate className="grid gap-3">
          <Campo nombre="datos" etiqueta={T.etiqueta} valor={texto} alCambiar={setTexto} error={error} multilinea largoMaximo={LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA} />
          <button type="submit" data-avisar className={CLASE_DEL_BOTON_PRINCIPAL} disabled={fase === "avisando"} aria-busy={fase === "avisando"}>
            {fase === "avisando" ? T.avisando : T.avisar}
          </button>
        </form>
      ) : null}

      <p ref={aviso} role="status" tabIndex={-1} className="m-0 text-base font-medium text-[var(--texto)] outline-none">
        {fase === "avisado" ? T.avisado : null}
      </p>
    </section>
  );
}
