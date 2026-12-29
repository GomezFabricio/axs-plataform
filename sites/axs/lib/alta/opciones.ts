import { obtenerOpcionesDelAlta, type OpcionesCliente, type OpcionesDelAlta } from "@axs/cms-client";

/**
 * Lo que dura en la memoria del servidor la lectura de `GET /api/altas/opciones`: lo mismo que el CMS deja guardar (`max-age=60`, la
 * respuesta no depende de quien pregunta). Sin esto, cada visita a `/alta` hacía su propia llamada desde el servidor de Axs, que el CMS
 * ve siempre desde la misma dirección: pasadas 60 visitas en un minuto, el límite por dirección (60 por minuto) le habría cerrado la
 * puerta a todas.
 */
const VIDA_DE_LAS_OPCIONES_EN_MS = 60_000;

const guardadas = new Map<string, { vencen: number; lectura: Promise<OpcionesDelAlta> }>();

/**
 * Las opciones del alta, de la memoria si se leyeron hace menos de 60 s y si no del CMS. La lectura en curso también se comparte (la
 * página y su `generateMetadata` piden lo mismo a la vez). Una falla no se guarda: el pedido siguiente vuelve a intentar.
 */
export function leerLasOpcionesDelAlta(cms: OpcionesCliente, ahora: number = Date.now()): Promise<OpcionesDelAlta> {
  const clave = cms.baseUrl ?? "";
  const guardada = guardadas.get(clave);
  if (guardada !== undefined && guardada.vencen > ahora) return guardada.lectura;
  const lectura = obtenerOpcionesDelAlta(cms);
  guardadas.set(clave, { vencen: ahora + VIDA_DE_LAS_OPCIONES_EN_MS, lectura });
  lectura.catch(() => {
    if (guardadas.get(clave)?.lectura === lectura) guardadas.delete(clave);
  });
  return lectura;
}

/** Para los tests: olvida lo guardado. */
export function olvidarLasOpciones(): void {
  guardadas.clear();
}
