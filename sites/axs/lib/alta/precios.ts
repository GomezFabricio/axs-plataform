import { obtenerPrecios, type OpcionesCliente, type PreciosPublicos } from "@axs/cms-client";

/**
 * Lo que dura en la memoria del servidor la lectura de `GET /api/cobros/precios`: lo mismo que el CMS deja guardar (`max-age=300`, la
 * respuesta no depende de quien pregunta). `/alta/<clave>` es `force-dynamic` (necesita la clave de cada carga) y eso anula la caché de
 * 300 s del `fetch`: sin esto, cada carga hacía su propia llamada desde el servidor de Axs, que el CMS ve siempre desde la misma
 * dirección, y pasadas 60 cargas en un minuto el límite por dirección le habría cerrado la puerta a todas.
 */
const VIDA_DE_LOS_PRECIOS_EN_MS = 300_000;

const guardados = new Map<string, { vencen: number; lectura: Promise<PreciosPublicos> }>();

/**
 * Los precios, de la memoria si se leyeron hace menos de 300 s y si no del CMS. La lectura en curso también se comparte. Una falla no se
 * guarda: el pedido siguiente vuelve a intentar.
 */
export function leerLosPrecios(cms: OpcionesCliente, ahora: number = Date.now()): Promise<PreciosPublicos> {
  const clave = cms.baseUrl ?? "";
  const guardada = guardados.get(clave);
  if (guardada !== undefined && guardada.vencen > ahora) return guardada.lectura;
  const lectura = obtenerPrecios(cms);
  guardados.set(clave, { vencen: ahora + VIDA_DE_LOS_PRECIOS_EN_MS, lectura });
  lectura.catch(() => {
    if (guardados.get(clave)?.lectura === lectura) guardados.delete(clave);
  });
  return lectura;
}

/** Para los tests: olvida lo guardado. */
export function olvidarLosPrecios(): void {
  guardados.clear();
}
