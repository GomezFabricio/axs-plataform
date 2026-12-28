import { z } from "zod";
import { ErrorCms, baseUrlDe, segundosQuePideEsperar, type OpcionesCliente } from "../cliente";
import { CLAVES_DE_EXTRA, CLAVES_DE_PLAN, PERIODICIDADES } from "./claves";

/**
 * El contrato público de los cobros (diseño de suscripciones y cobros, sección 19): lo que lee el sitio de Axs (los precios) y lo que
 * llama el alta (cotizar). Los esquemas y las funciones viven acá, aparte de `claves.ts`: el navegador del panel y los sitios importan
 * las claves por `@axs/cms-client/claves` y no pueden cargar Zod (M9; `tests/cobros-claves.test.ts`).
 *
 * Ningún pedido lleva un monto: el CMS calcula todo con sus listas de precios (D1). `PedidoDeCotizacionSchema` ignora lo que no sea suyo.
 */

export const PreciosPublicosSchema = z.object({
  moneda: z.literal("ARS"),
  /** AAAA-MM-DD */
  vigenteDesde: z.string(),
  proximaLista: z.object({ vigenteDesde: z.string() }).nullable(),
  /** Por ciento: 20. */
  descuentoAnual: z.number().int(),
  planes: z.array(
    z.object({
      clave: z.enum(CLAVES_DE_PLAN),
      nombre: z.string(),
      descripcion: z.string(),
      /** 0 en el genérico. */
      pagoInicial: z.number().int(),
      /** 1 en el genérico. */
      cuotasDelPagoInicial: z.number().int(),
      mensual: z.number().int(),
      anual: z.number().int(),
    }),
  ),
  extras: z.array(
    z.object({
      clave: z.enum(CLAVES_DE_EXTRA),
      nombre: z.string(),
      descripcion: z.string(),
      monto: z.number().int(),
      desde: z.boolean(),
    }),
  ),
});
export type PreciosPublicos = z.infer<typeof PreciosPublicosSchema>;

export const CotizacionSchema = z.object({
  plan: z.enum(CLAVES_DE_PLAN),
  periodicidad: z.enum(PERIODICIDADES),
  moneda: z.literal("ARS"),
  precioDeLista: z.number().int(),
  descuentoAnual: z.number().int(),
  cupon: z.object({ codigo: z.string(), descuento: z.number().int(), periodos: z.number().int().nullable() }).nullable(),
  total: z.number().int(),
  totalSiguiente: z.number().int(),
});
export type Cotizacion = z.infer<typeof CotizacionSchema>;

/** Lo único que se manda a cotizar. Lo demás que traiga un pedido (un `total`, por ejemplo) se descarta al leerlo. */
export const PedidoDeCotizacionSchema = z.object({
  plan: z.enum(CLAVES_DE_PLAN),
  periodicidad: z.enum(PERIODICIDADES),
  codigoDeCupon: z.string().optional(),
});
export type PedidoDeCotizacion = z.infer<typeof PedidoDeCotizacionSchema>;

export const RespuestaDeCotizacionSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), cotizacion: CotizacionSchema }),
  z.object({ ok: z.literal(false), mensaje: z.string() }),
]);
export type RespuestaDeCotizacion = z.infer<typeof RespuestaDeCotizacionSchema>;

/**
 * Los precios de Axs: los de la lista vigente y la fecha de la próxima. El sitio de Axs no escribe ningún precio ni nombre de plan:
 * los lee de acá. Con la caché de 5 minutos de siempre (`next: { revalidate: 300 }`, igual que el `max-age` del CMS).
 */
export async function obtenerPrecios(opciones: OpcionesCliente = {}): Promise<PreciosPublicos> {
  // `next: { revalidate }` es una extensión de Next.js al fetch nativo; este paquete es TS plano, por eso se castea (como `obtenerSitio`).
  const res = await fetch(`${baseUrlDe(opciones)}/api/cobros/precios`, { next: { revalidate: 300 } } as RequestInit);
  if (!res.ok) throw new ErrorCms(res.status, "No se pudieron obtener los precios", segundosQuePideEsperar(res));
  return PreciosPublicosSchema.parse(await res.json());
}

/**
 * Cotiza un plan y, con un código, un cupón. Un cupón que no vale (no existe, vencido, agotado, apagado o de otro plan) no lanza: da
 * `{ ok: false, mensaje }` con el mismo mensaje para los cuatro casos. Lanza `ErrorCms` ante cualquier otro estado, un 429 con los
 * segundos que pide esperar. Sin caché y sin cookies: cada cotización es de una persona y un momento.
 */
export async function cotizar(pedido: PedidoDeCotizacion, opciones: OpcionesCliente = {}): Promise<RespuestaDeCotizacion> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/cobros/cotizar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pedido),
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw new ErrorCms(res.status, "No se pudo cotizar", segundosQuePideEsperar(res));
  return RespuestaDeCotizacionSchema.parse(await res.json());
}

/** Lo único que dice el estado de un pago (sección 19): ni el monto ni un dato del cliente. */
export const ESTADOS_DEL_PAGO = ["esperandoPago", "pagado", "rechazado", "vencido"] as const;

export const EstadoDelPagoSchema = z.object({ estado: z.enum(ESTADOS_DEL_PAGO) });
export type EstadoDelPago = z.infer<typeof EstadoDelPagoSchema>;

/**
 * El estado de un pago por su referencia: lo consulta la pantalla de vuelta del checkout hasta que el aviso entra (sección 11). Nunca da
 * por pagado lo que diga la dirección de vuelta: lo dice el CMS. Lanza `ErrorCms` ante cualquier otro estado (404 si la referencia no
 * existe, 429 con los segundos que pide esperar). Sin caché y sin cookies; devuelve solo `{ estado }`.
 */
export async function consultarEstadoDelPago(referencia: string, opciones: OpcionesCliente = {}): Promise<EstadoDelPago> {
  const res = await fetch(`${baseUrlDe(opciones)}/api/cobros/estado/${encodeURIComponent(referencia)}`, {
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw new ErrorCms(res.status, "No se pudo consultar el pago", segundosQuePideEsperar(res));
  const { estado } = EstadoDelPagoSchema.parse(await res.json());
  return { estado };
}
