import type { PayloadRequest } from "payload";
import type { PedidoDeCotizacion } from "@axs/cms-client";
import { restarAlRateLimit, sumarAlRateLimit } from "@/lib/rateLimit";
import { cotizarParaElPublico } from "./preciosPublicos";

/**
 * El tope de cupones fallidos, compartido por todo camino que deje probar un código (D52 del alta con vista previa): la ruta de
 * `cotizar` y la pantalla de pago del alta. Probar códigos tiene que ser caro, y si cada camino llevara su cuenta, quien prueba
 * tendría el doble. 200 por hora en total, para todos; cotizar sin código no entra.
 */

/** La clave de los cupones fallidos: una sola para todas las direcciones y todos los caminos. */
export const CLAVE_DE_CUPONES_FALLIDOS = "cobros:cuponesFallidos";
export const LIMITE_DE_CUPONES_FALLIDOS = { tope: 200, ventanaMs: 3_600_000 } as const;

export type ResultadoDelTope<T> = { ok: true; resultado: T } | { ok: false; reiniciaEn: number };

/**
 * Corre `fn` bajo el tope de cupones fallidos. Con un código (`traeCupon`), el lugar se reserva **antes de todo `await`**: preguntar
 * primero y sumar después de esperar a la base dejaba pasar a todos los pedidos en paralelo que llegaban con el contador en 199. Se
 * devuelve cuando `fn` dice que no fue un fallido, cuando `fn` lanza y cuando el pedido se rechaza por el tope (en ese caso `fn` no
 * corre). Sin código, `fn` corre sin tocar el contador.
 */
export async function conElTopeDeCuponesFallidos<T>(
  ahora: Date,
  traeCupon: boolean,
  fn: () => Promise<{ resultado: T; fallido: boolean }>,
): Promise<ResultadoDelTope<T>> {
  if (!traeCupon) return { ok: true, resultado: (await fn()).resultado };

  const instante = ahora.getTime();
  const lugar = sumarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, instante, LIMITE_DE_CUPONES_FALLIDOS);
  if (!lugar.permitido) {
    restarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, instante);
    return { ok: false, reiniciaEn: lugar.reiniciaEn };
  }
  let fallido = false;
  try {
    const hecho = await fn();
    fallido = hecho.fallido;
    return { ok: true, resultado: hecho.resultado };
  } finally {
    if (!fallido) restarAlRateLimit(CLAVE_DE_CUPONES_FALLIDOS, instante);
  }
}

export type ResultadoDeProbarUnCupon = { resultado: "vale" } | { resultado: "noVale"; mensaje: string } | { resultado: "tope"; reiniciaEn: number };

/**
 * Prueba el cupón de un pedido con el mismo control que `cotizar`: cuenta contra el mismo tope de 200 por hora y devuelve `tope` con
 * la hora en que se reinicia cuando está cerrado. Un pedido sin código `vale` (no hay cupón que probar) y no gasta un lugar.
 */
export async function probarCupon(req: PayloadRequest, pedido: PedidoDeCotizacion, ahora: Date): Promise<ResultadoDeProbarUnCupon> {
  const traeCupon = (pedido.codigoDeCupon ?? "").trim() !== "";
  const hecho = await conElTopeDeCuponesFallidos(ahora, traeCupon, async () => {
    const respuesta = await cotizarParaElPublico(req, pedido, ahora);
    // Lo único que no es ok es un cupón que no vale: es lo que se cuenta.
    return { resultado: respuesta, fallido: !respuesta.ok };
  });
  if (!hecho.ok) return { resultado: "tope", reiniciaEn: hecho.reiniciaEn };
  return hecho.resultado.ok ? { resultado: "vale" } : { resultado: "noVale", mensaje: hecho.resultado.mensaje };
}
