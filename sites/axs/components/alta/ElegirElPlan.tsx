import type { PreciosPublicos } from "@axs/cms-client";
import { direccionDelAlta, type ParametrosDelAlta } from "@/lib/alta/direccion";
import { lineaDePrecio } from "@/lib/alta/precio";
import { CLASE_DEL_BOTON_PRINCIPAL, CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * La primera pregunta de quien llega sin plan: cuál. Los nombres, las descripciones y los precios son los de la lista vigente del CMS
 * (`obtenerPrecios`): el sitio no escribe ninguno. Cada plan es un enlace a `/alta?plan=...`, que conserva la periodicidad y el cupón: no
 * hace falta JavaScript para elegir, y un enlace de una publicidad puede ir directo a uno. Dos opciones, una debajo de la otra y separadas
 * por una línea: no son tarjetas.
 */
export function ElegirElPlan({ planes, parametros }: { planes: PreciosPublicos["planes"]; parametros: ParametrosDelAlta }) {
  const { periodicidad, cupon } = parametros;
  return (
    <section aria-labelledby="titulo-de-los-planes">
      <h2
        id="titulo-de-los-planes"
        data-titulo-del-paso=""
        className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-tight tracking-tight text-[var(--texto)]"
      >
        {TEXTOS_DEL_SITIO.alta.planes.titulo}
      </h2>
      <ul className="m-0 mt-6 flex list-none flex-col divide-y divide-[var(--borde)] p-0">
        {planes.map((plan, indice) => (
          <li key={plan.clave} className="flex flex-col gap-3 py-6 first:pt-0 last:pb-0">
            <h3 className="m-0 font-[family-name:var(--fuente-titulos)] text-xl font-semibold tracking-tight text-[var(--texto)]">{plan.nombre}</h3>
            <p className="m-0 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{plan.descripcion}</p>
            <p className="m-0 text-base font-medium text-[var(--texto)]">{lineaDePrecio(plan)}</p>
            <a
              href={direccionDelAlta({ plan: plan.clave, ...(periodicidad === undefined ? {} : { periodicidad }), ...(cupon === undefined ? {} : { cupon }) })}
              className={`${indice === 0 ? CLASE_DEL_BOTON_PRINCIPAL : CLASE_DEL_BOTON_SECUNDARIO} self-start`}
            >
              {TEXTOS_DEL_SITIO.alta.planes.accion[plan.clave]}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
