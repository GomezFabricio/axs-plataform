import type { SeccionDeAxsPlanes } from "@axs/cms-client";
import type { TextosDePrecioDelPlan } from "@/lib/textosDePrecio";

/**
 * El precio de un plan, como lo dibuja la maqueta aprobada (D63, D92): «Desde» chico delante, el mensual grande subrayado con el acento
 * (nunca una franja de color, D38) y el «por mes»; debajo, el anual con su ahorro y, sobre un filete, el pago del diseño con el monto
 * destacado. Los textos llegan armados por `textosDePrecioDelPlan`; acá solo se ubican. Lo usan `/planes`, el resumen del inicio y,
 * desde las tareas 10 y 11, las páginas de los rubros y del a medida.
 *
 * `destacado` es el plan protagonista (el mensual más grande). `conAnual` y `conSinPagoInicial` dejan callar líneas donde la página es
 * un resumen: la maqueta no muestra el anual del a medida en el inicio, ni el «Sin pago inicial» del genérico.
 */
export function PrecioDelPlan({
  textos,
  porMes,
  destacado,
  conAnual = true,
  conSinPagoInicial = true,
}: {
  textos: TextosDePrecioDelPlan;
  porMes: SeccionDeAxsPlanes["textos"]["porMes"];
  destacado: boolean;
  conAnual?: boolean;
  conSinPagoInicial?: boolean;
}) {
  const conPago = textos.montoDelPagoInicial !== null || conSinPagoInicial;
  return (
    <>
      <p className="mt-7 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {textos.desde === null ? null : (
          <>
            <span className="self-center text-base text-[var(--texto-secundario)]">{textos.desde}</span>{" "}
          </>
        )}
        <span
          className={`font-[family-name:var(--fuente-titulos)] leading-none font-bold tracking-[-0.035em] text-[var(--texto)] tabular-nums underline decoration-[var(--acento)] ${
            destacado ? "text-[clamp(2.75rem,4.4vw,4rem)] decoration-[3px] underline-offset-[10px]" : "text-[clamp(2rem,2.8vw,2.6rem)] decoration-2 underline-offset-8"
          }`}
        >
          {textos.mensual}
        </span>{" "}
        <span className="text-lg text-[var(--texto-secundario)]">{porMes}</span>
      </p>
      {conAnual && textos.anual !== null ? (
        <p className="mt-4 mb-0 text-pretty text-[var(--texto-secundario)]">
          <b className="font-semibold text-[var(--texto)] tabular-nums">{textos.anual}</b>
          {textos.ahorro === null ? null : <>, {textos.ahorro}</>}
        </p>
      ) : null}
      {conPago ? (
        <p className="mt-3.5 mb-0 border-t border-[var(--borde-tenue)] pt-3.5 text-pretty text-[var(--texto-secundario)]">
          <ConMontoDestacado texto={textos.pagoInicial} monto={textos.montoDelPagoInicial} />
        </p>
      ) : null}
    </>
  );
}

/**
 * Una frase con su monto en negrita, donde esté: el texto es del CMS y Axs puede mover la marca `{monto}`. La usa también el precio del lujo
 * (tarea 11).
 */
export function ConMontoDestacado({ texto, monto }: { texto: string; monto: string | null }) {
  const donde = monto === null ? -1 : texto.indexOf(monto);
  if (monto === null || donde === -1) return texto;
  return (
    <>
      {texto.slice(0, donde)}
      <b className="font-semibold text-[var(--texto)] tabular-nums">{monto}</b>
      {texto.slice(donde + monto.length)}
    </>
  );
}
