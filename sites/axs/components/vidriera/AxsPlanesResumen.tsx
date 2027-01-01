import type { ReactNode } from "react";
import Link from "next/link";
import { RUTA_DEL_ARREPENTIMIENTO, anclaDe } from "@axs/cms-client/claves";
import type { PlanDeAxs, PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { plazoDeArrepentimiento } from "@/lib/arrepentimiento";
import { completarMarcas, sinMarcasSueltas } from "@/lib/marcas";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS, type TextoDelGenerico } from "@/lib/paginas";
import { textosDePrecioDelPlan, type PlanDeLaLista } from "@/lib/textosDePrecio";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, CAJA_DEL_PLAN, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, INTRO_DE_SECCION, MITAD, PIE_DEL_PLAN, REVELAR, TITULO_DE_SECCION } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { PrecioDelPlan } from "./PrecioDelPlan";

/**
 * Los planes en el inicio, variante `dosPlanes` (secciones 8.4 y 10, D63, D99): los dos en la misma caja, a media página cada uno y con
 * la misma altura. El genérico es el protagonista por su precio más grande y su botón lleno; el a medida, con el botón secundario. Cada
 * uno con el nombre y la descripción de la lista de precios y su precio armado con `textosDePrecioDelPlan`, como en la maqueta (D92): el genérico con el mensual y el anual con su ahorro;
 * el a medida con «Desde», el mensual y el pago del diseño. Lo que incluye cada plan y los extras están en `/planes`, adonde lleva el
 * enlace de arriba.
 *
 * Sin precios (el CMS no respondió o la lista no tiene la forma del contrato) se lee `textos.sinPrecios` y ningún número: ni un monto de
 * respaldo ni uno viejo (D7). Un plan que la lista no trae, igual. Los botones al alta siguen: el alta cotiza con la lista vigente.
 *
 * Debajo de los dos planes, la garantía de `textos.garantia` (D3 del cierre, la línea chica de la maqueta): `{plazo}` es el de los documentos
 * legales (`plazoDeArrepentimiento`, con los días de los precios o, sin ellos, el mínimo de la ley), así que nunca dice un número que el
 * CMS no mandó; va también sin precios, porque es un derecho y no un precio. Con `textoDelEnlaceDeLaGarantia`, el enlace a la página del
 * botón de arrepentimiento. Vacía (una vidriera cargada antes del campo), no se dibuja.
 */
export function AxsPlanesResumen({
  seccion,
  precios,
  textoDelGenerico,
}: PropiedadesDeSeccion<SeccionDeAxsPlanes> & { precios: PreciosPublicos | null; textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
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
          <Reveal className={`${REVELAR} ${DEBAJO_DE_LA_INTRO}`} {...ENTRADA}>
            <p className="m-0 max-w-[56ch] text-[1.1875rem] leading-relaxed text-[var(--texto-secundario)]">{seccion.textos.sinPrecios}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">{seccion.planes.map((plan) => (
                <BotonDelPlan key={plan.plan} plan={plan} textoDelGenerico={textoDelGenerico} />
              ))}</div>
          </Reveal>
        ) : (
          <div className={`${DEBAJO_DE_LA_INTRO} ${GRILLA} items-stretch`}>
            {seccion.planes.map((plan) => (
              <Reveal key={plan.plan} className={`${REVELAR} ${MITAD}`} {...ENTRADA}>
                <Plan
                  plan={plan}
                  precio={precios.planes.find((delaLista) => delaLista.clave === plan.plan) ?? null}
                  textos={seccion.textos}
                  descuentoAnual={precios.descuentoAnual}
                >
                  <BotonDelPlan plan={plan} textoDelGenerico={textoDelGenerico} />
                </Plan>
              </Reveal>
            ))}
          </div>
        )}
        <Garantia textos={seccion.textos} diasDeArrepentimiento={precios?.diasDeArrepentimiento} />
      </div>
    </section>
  );
}

/** Lo que dice un enlace de texto de la vidriera dentro de una frase: el acento, con el subrayado suave de `EnlaceConFlecha`. */
const ENLACE_EN_LA_FRASE =
  "font-semibold text-[var(--acento-texto)] underline decoration-[color-mix(in_srgb,var(--acento-texto)_40%,transparent)] underline-offset-[5px] hover:decoration-current";

/** La garantía de debajo de los planes, o nada si el CMS no la trae. */
function Garantia({ textos, diasDeArrepentimiento }: { textos: SeccionDeAxsPlanes["textos"]; diasDeArrepentimiento: number | undefined }) {
  if (!textos.garantia) return null;
  const garantia = sinMarcasSueltas(completarMarcas(textos.garantia, { plazo: plazoDeArrepentimiento(diasDeArrepentimiento) }));
  return (
    <p data-garantia="" className="mt-9 mb-0 flex flex-wrap items-baseline gap-x-7 gap-y-1.5 text-[0.9375rem] text-pretty text-[var(--texto-secundario)]">
      <span>{garantia}</span>
      {/* El botón de arrepentimiento es del marco, otro layout raíz: sin prefetch, como el alta. */}
      {textos.textoDelEnlaceDeLaGarantia ? (
        <Link href={RUTA_DEL_ARREPENTIMIENTO} prefetch={false} className={ENLACE_EN_LA_FRASE}>
          {textos.textoDelEnlaceDeLaGarantia}
        </Link>
      ) : null}
    </p>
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
  descuentoAnual,
  children,
}: {
  plan: PlanDeAxs;
  precio: PlanDeLaLista | null;
  textos: SeccionDeAxsPlanes["textos"];
  descuentoAnual: number;
  children: ReactNode;
}) {
  const protagonista = plan.plan === "generico";
  const titulo = `plan-${plan.plan}-resumen`;
  return (
    <article
      aria-labelledby={precio === null ? undefined : titulo}
      className={CAJA_DEL_PLAN}
    >
      {precio === null ? (
        <p className="m-0 max-w-[50ch] text-[var(--texto-secundario)]">{textos.sinPrecios}</p>
      ) : (
        <>
          <h3 id={titulo} className="m-0 font-[family-name:var(--fuente-titulos)] text-2xl font-bold tracking-[-0.02em] text-[var(--texto)]">
            {precio.nombre}
          </h3>
          <p className="mt-2.5 mb-0 max-w-[50ch] text-[var(--texto-secundario)]">{precio.descripcion}</p>
          <PrecioDelPlan
            textos={textosDePrecioDelPlan(precio, textos, descuentoAnual)}
            porMes={textos.porMes}
            destacado={protagonista}
            conAnual={protagonista}
            conSinPagoInicial={false}
          />
        </>
      )}
      <div className={PIE_DEL_PLAN}>{children}</div>
    </article>
  );
}
