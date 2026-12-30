import type { ReactNode } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { PlanDeAxs, PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { enPesos } from "@/lib/alta/formato";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS, type TextoDelGenerico } from "@/lib/paginas";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, CONTENEDOR, ENTRADA, INTRO_DE_SECCION, REVELAR, TITULO_DE_SECCION } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";

/**
 * Los planes en el inicio, variante `dosPlanes` (secciones 8.4 y 10, D63): los dos, asimétricos. El genérico va sobre la superficie y
 * es el protagonista; el a medida, sobre un filete, al costado y más callado. Cada uno con el nombre y la descripción de la lista de
 * precios y su mensual (`enPesos`), subrayado con el acento; el anual, el ahorro y el pago del diseño están en `/planes`, adonde lleva el
 * enlace de arriba.
 *
 * Sin precios (el CMS no respondió o la lista no tiene la forma del contrato) se lee `textos.sinPrecios` y ningún número: ni un monto de
 * respaldo ni uno viejo (D7). Un plan que la lista no trae, igual. Los botones al alta siguen: el alta cotiza con la lista vigente.
 */
export function AxsPlanesResumen({
  seccion,
  precios,
  textoDelGenerico,
}: PropiedadesDeSeccion<SeccionDeAxsPlanes> & { precios: PreciosPublicos | null; textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} className={AIRE_DE_SECCION}>
      <div className={CONTENEDOR}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-6 max-[760px]:grid-cols-1">
          <div>
            <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
              {seccion.titulo}
            </h2>
            <p className={INTRO_DE_SECCION}>{seccion.texto}</p>
          </div>
          <EnlaceConFlecha texto={seccion.textoDelEnlace} href={RUTAS.planes} />
        </div>
        {precios === null ? (
          <Reveal className={`${REVELAR} mt-[52px]`} {...ENTRADA}>
            <p className="m-0 max-w-[56ch] text-[1.1875rem] leading-relaxed text-[var(--texto-secundario)]">{seccion.textos.sinPrecios}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">{seccion.planes.map((plan) => (
                <BotonDelPlan key={plan.plan} plan={plan} textoDelGenerico={textoDelGenerico} />
              ))}</div>
          </Reveal>
        ) : (
          <div className="mt-[52px] grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-start gap-[clamp(24px,3vw,48px)] max-[1080px]:grid-cols-1">
            {seccion.planes.map((plan) => (
              <Reveal key={plan.plan} className={REVELAR} {...ENTRADA}>
                <Plan plan={plan} precio={precios.planes.find((delaLista) => delaLista.clave === plan.plan) ?? null} textos={seccion.textos}>
                  <BotonDelPlan plan={plan} textoDelGenerico={textoDelGenerico} />
                </Plan>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** El botón de un plan al alta: el genérico, lleno y con el texto del alta cerrada si hace falta (D37); el a medida, secundario. */
function BotonDelPlan({ plan, textoDelGenerico }: { plan: PlanDeAxs; textoDelGenerico: TextoDelGenerico }) {
  if (plan.plan === "aMedida") return <BotonAlAlta texto={plan.textoDelBoton} pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} variante="secundario" />;
  return <BotonAlAlta texto={textoDelGenerico(plan.textoDelBoton)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />;
}

function Plan({
  plan,
  precio,
  textos,
  children,
}: {
  plan: PlanDeAxs;
  precio: PreciosPublicos["planes"][number] | null;
  textos: SeccionDeAxsPlanes["textos"];
  children: ReactNode;
}) {
  const protagonista = plan.plan === "generico";
  const titulo = `plan-${plan.plan}-resumen`;
  return (
    <article
      aria-labelledby={precio === null ? undefined : titulo}
      className={
        protagonista
          ? "rounded-[var(--radio-lg)] bg-[var(--superficie)] p-[clamp(28px,3.4vw,52px)]"
          : "border-t border-[var(--borde)] pt-[clamp(28px,3vw,44px)]"
      }
    >
      {precio === null ? (
        <p className="m-0 max-w-[50ch] text-[var(--texto-secundario)]">{textos.sinPrecios}</p>
      ) : (
        <>
          <h3 id={titulo} className="m-0 font-[family-name:var(--fuente-titulos)] text-2xl font-bold tracking-[-0.02em] text-[var(--texto)]">
            {precio.nombre}
          </h3>
          <p className="mt-2.5 mb-0 max-w-[50ch] text-[var(--texto-secundario)]">{precio.descripcion}</p>
          <p className="mt-7 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className={`font-[family-name:var(--fuente-titulos)] leading-none font-bold tracking-[-0.035em] text-[var(--texto)] tabular-nums underline decoration-[var(--acento)] ${
                protagonista ? "text-[clamp(2.75rem,4.4vw,4rem)] decoration-[3px] underline-offset-[10px]" : "text-[clamp(2rem,2.8vw,2.6rem)] decoration-2 underline-offset-8"
              }`}
            >
              {enPesos(precio.mensual)}
            </span>
            <span className="text-lg text-[var(--texto-secundario)]">{textos.porMes}</span>
          </p>
        </>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-1.5">{children}</div>
    </article>
  );
}
