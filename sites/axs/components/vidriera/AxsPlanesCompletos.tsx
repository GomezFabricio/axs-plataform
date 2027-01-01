import type { ReactNode } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { PlanDeAxs, PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { PEDIDOS_DE_LA_VIDRIERA, type TextoDelGenerico } from "@/lib/paginas";
import { avisoDelCambioDePrecios, montoDelExtra, textosDePrecioDelPlan, type PlanDeLaLista } from "@/lib/textosDePrecio";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, CABEZA_DE_PAGINA, CAJA_DEL_PLAN, COLUMNA_ANCHA, COLUMNAS_DE_LA_GRILLA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, INTRO_DE_SECCION, MITAD, PIE_DEL_PLAN, REVELAR, TITULO_DE_PAGINA, TITULO_DE_SECCION } from "./clases";
import { PrecioDelPlan } from "./PrecioDelPlan";

/**
 * Los planes enteros, la página `/planes` (variante `dosPlanes`, secciones 8.4 y 10, la maqueta aprobada de D63): el título de la
 * sección es el `h1` de la página; debajo, los dos planes en la misma caja y con la misma altura, como en el inicio (D99: el genérico se
 * destaca por su precio y su botón lleno), cada uno con el nombre y la descripción de la lista, su precio (`PrecioDelPlan`), lo que incluye y su
 * botón al alta; y, sobre `--fondo-alterno`, los extras de la lista como una lista de precios con filetes finos, no tarjetas.
 *
 * Sin precios (el CMS no respondió o la lista no tiene la forma del contrato): `textos.sinPrecios` una vez, ningún número, sin la lista
 * de extras; lo que incluye cada plan es del CMS y sigue, con su botón (el alta cotiza con la lista vigente, D7). Un plan que la lista no
 * trae dice `sinPrecios` en lugar de su nombre y su precio (D47). Con `proximaLista`, el aviso del cambio debajo de los planes. Debajo del
 * monto de cada extra, la nota de `textos.notaDeLosExtras` («una sola vez», D3 del cierre), si el CMS la trae. El cierre de la página lo
 * dibuja la página, después de las preguntas.
 */
export function AxsPlanesCompletos({
  seccion,
  precios,
  textoDelGenerico,
}: PropiedadesDeSeccion<SeccionDeAxsPlanes> & { precios: PreciosPublicos | null; textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  const aviso = precios === null ? null : avisoDelCambioDePrecios(precios, seccion.textos);
  const extras = precios?.extras ?? [];
  return (
    // Termina sobre el fondo alterno si hay extras: las preguntas que siguen arrancan con su aire (`data-fondo`, D102).
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo={extras.length === 0 ? "base" : "alterno"}>
      <div className={`${CONTENEDOR} ${CABEZA_DE_PAGINA} pb-[clamp(40px,5vw,64px)]`}>
        <h1 id={`${ancla}-titulo`} className={TITULO_DE_PAGINA}>
          {seccion.titulo}
        </h1>
        <p className="mt-5 mb-0 max-w-[54ch] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-relaxed text-pretty text-[var(--texto-secundario)]">{seccion.texto}</p>
        {precios === null ? <p className="mt-6 mb-0 max-w-[56ch] text-pretty text-[var(--texto)]">{seccion.textos.sinPrecios}</p> : null}
      </div>
      <div className={`${CONTENEDOR} pb-[clamp(64px,8vw,112px)]`}>
        <div className={`${GRILLA} items-stretch`}>
          {seccion.planes.map((plan) => (
            <Plan
              key={plan.plan}
              columna={MITAD}
              plan={plan}
              precio={precios === null ? undefined : (precios.planes.find((delaLista) => delaLista.clave === plan.plan) ?? null)}
              textos={seccion.textos}
              descuentoAnual={precios?.descuentoAnual ?? 0}
            >
              <BotonDelPlan plan={plan} textoDelGenerico={textoDelGenerico} />
            </Plan>
          ))}
        </div>
        {aviso === null ? null : <p className="mt-9 mb-0 text-[0.9375rem] text-[var(--texto-secundario)]">{aviso}</p>}
      </div>
      {extras.length === 0 ? null : (
        <div className={`bg-[var(--fondo-alterno)] ${AIRE_DE_SECCION}`}>
          <div className={CONTENEDOR}>
            <h2 className={TITULO_DE_SECCION}>{seccion.extras.titulo}</h2>
            <p className={INTRO_DE_SECCION}>{seccion.extras.texto}</p>
            {/* Sobre la grilla de 12, de la 1 a la 8 como las preguntas (D121): los 980 px de la maqueta no caían sobre ninguna línea. */}
            <div className={`${COLUMNAS_DE_LA_GRILLA} ${DEBAJO_DE_LA_INTRO}`}>
              <Reveal className={`${REVELAR} ${COLUMNA_ANCHA}`} {...ENTRADA}>
                <ul className="m-0 list-none border-t border-[var(--texto)] p-0">
                  {extras.map((extra) => (
                    <li
                      key={extra.clave}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-8 gap-y-1 border-b border-[var(--borde)] py-5 max-[640px]:grid-cols-1"
                    >
                      <h3 className="m-0 text-lg font-semibold tracking-[-0.01em] text-[var(--texto)]">{extra.nombre}</h3>
                      <p className="col-start-1 m-0 max-w-[62ch] text-base text-pretty text-[var(--texto-secundario)]">{extra.descripcion}</p>
                      <p className="col-start-2 row-span-2 row-start-1 m-0 text-right text-lg font-semibold whitespace-nowrap text-[var(--texto)] tabular-nums max-[640px]:col-start-1 max-[640px]:row-span-1 max-[640px]:row-start-auto max-[640px]:text-left">
                        {montoDelExtra(extra, seccion.textos)}
                        {seccion.textos.notaDeLosExtras ? (
                          <small className="block text-sm font-normal text-[var(--texto-tenue)]">{seccion.textos.notaDeLosExtras}</small>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * El botón de un plan al alta: el del genérico lleno, con el texto del alta cerrada si hace falta (D37); el del a medida, secundario,
 * porque con las dos cajas iguales el protagonismo lo llevan el precio y el botón (D99).
 */
function BotonDelPlan({ plan, textoDelGenerico }: { plan: PlanDeAxs; textoDelGenerico: TextoDelGenerico }) {
  if (plan.plan === "aMedida") return <BotonAlAlta texto={plan.textoDelBoton} pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} variante="secundario" />;
  return <BotonAlAlta texto={textoDelGenerico(plan.textoDelBoton)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />;
}

/**
 * Un plan. `precio` es el de la lista; `null` si la lista no lo trae (dice `sinPrecios`) y `undefined` si no hay lista (el `sinPrecios`
 * va una sola vez, arriba).
 */
function Plan({
  plan,
  precio,
  textos,
  descuentoAnual,
  columna,
  children,
}: {
  plan: PlanDeAxs;
  precio: PlanDeLaLista | null | undefined;
  /** El lugar del plan en la grilla de la página. */
  columna: string;
  textos: SeccionDeAxsPlanes["textos"];
  descuentoAnual: number;
  children: ReactNode;
}) {
  const protagonista = plan.plan === "generico";
  const titulo = `plan-${plan.plan}`;
  return (
    <article
      aria-labelledby={precio ? titulo : undefined}
      className={`${columna} ${CAJA_DEL_PLAN}`}
    >
      {precio === null ? <p className="m-0 max-w-[50ch] text-[var(--texto-secundario)]">{textos.sinPrecios}</p> : null}
      {precio ? (
        <>
          <h2 id={titulo} className="m-0 font-[family-name:var(--fuente-titulos)] text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-[var(--texto)]">
            {precio.nombre}
          </h2>
          <p className="mt-2.5 mb-0 max-w-[50ch] text-pretty text-[var(--texto-secundario)]">{precio.descripcion}</p>
          <PrecioDelPlan textos={textosDePrecioDelPlan(precio, textos, descuentoAnual)} porMes={textos.porMes} destacado={protagonista} />
        </>
      ) : null}
      <ul className={`${precio === undefined ? "mt-0" : "mt-[26px]"} mb-0 grid list-none gap-2.5 p-0`}>
        {plan.incluye.map((incluye) => (
          <li key={incluye} className="grid grid-cols-[22px_1fr] items-baseline gap-2 text-pretty text-[var(--texto-secundario)]">
            <i aria-hidden="true" className="ph-light ph-check translate-y-0.5 text-base text-[var(--texto-tenue)]" />
            <span>{incluye}</span>
          </li>
        ))}
      </ul>
      <div className={PIE_DEL_PLAN}>{children}</div>
    </article>
  );
}
