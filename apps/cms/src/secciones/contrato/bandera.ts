import type { Ajustes } from "@axs/cms-client";
import type { Sitio } from "../../payload-types";
import { aAccion } from "./comunes";
import { finDelDia } from "./promocion";

/**
 * La bandera vence al terminar el día `venceEl`, en hora de Argentina (DP16): el mismo fin de día que la promoción de un
 * precio, `finDelDia`. Vive en `promocion.ts` (que explica cómo guarda Payload una fecha de solo día) porque `comunes.ts`
 * lo necesita y este archivo importa `comunes.ts`; se reexporta acá, junto a `banderaVigente`.
 */
export { finDelDia };

/**
 * La bandera que se muestra ahora, o `null` si no hay: sin texto, o vencida. Sin vencimiento se ve
 * siempre. Una fecha que no se puede leer no muestra la bandera (falla cerrado: la regla de forma de
 * cada guardado ya impide guardarla, así que solo llegaría de un dato dañado).
 */
export function banderaVigente(bandera: Sitio["bandera"], ahora: Date): Ajustes["bandera"] {
  const texto = bandera?.texto;
  if (!bandera || !texto?.trim()) return null;
  if (bandera.venceEl) {
    const fin = finDelDia(bandera.venceEl);
    if (fin === null || ahora.getTime() >= fin) return null;
  }
  return { texto, accion: aAccion(bandera.accion) };
}
