import type { PreciosPublicos } from "@axs/cms-client";
import { enPesos } from "@/lib/alta/formato";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/** La línea de precio de un plan: lo que dice la lista vigente del CMS, nunca un monto escrito en el sitio. */
export function lineaDePrecio(plan: PreciosPublicos["planes"][number]): string {
  const textos = TEXTOS_DEL_SITIO.alta.planes;
  const mensual = enPesos(plan.mensual);
  return plan.pagoInicial > 0
    ? textos.precioConPagoInicial.replace("{inicial}", enPesos(plan.pagoInicial)).replace("{mensual}", mensual)
    : textos.precioMensual.replace("{mensual}", mensual);
}
