import type { PreciosPublicos } from "@axs/cms-client";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

const EN_PESOS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** La línea de precio de un plan: lo que dice la lista vigente del CMS, nunca un monto escrito en el sitio. */
export function lineaDePrecio(plan: PreciosPublicos["planes"][number]): string {
  const textos = TEXTOS_DEL_SITIO.alta.planes;
  const mensual = EN_PESOS.format(plan.mensual);
  return plan.pagoInicial > 0
    ? textos.precioConPagoInicial.replace("{inicial}", EN_PESOS.format(plan.pagoInicial)).replace("{mensual}", mensual)
    : textos.precioMensual.replace("{mensual}", mensual);
}
