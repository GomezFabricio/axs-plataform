import { z } from "zod";
import { pesos } from "../../dominio/dinero";
import type { EstadoDelDebitoEnElProveedor } from "../../puertos";

/**
 * Las respuestas de Mercado Pago que usamos, validadas en el borde (D24). Cada esquema es un `z.object` con solo los campos que
 * leemos: Zod descarta los demás, así un dato del pagador que venga en la respuesta no sigue de largo. Si Mercado Pago cambia un
 * campo que usamos, la llamada falla fuerte con `ErrorDelProveedor` y la conciliación lo muestra.
 */

/** Los ids de Mercado Pago vienen como número (pagos, cobros del débito) o como texto (débitos, preferencias): los guardamos como texto. */
const id = z.union([z.string().min(1), z.number().int().nonnegative()]).transform(String);

/** Un monto en pesos enteros (D23): un texto o un número con centavos no es un monto que entendamos. */
const monto = z.number().int().nonnegative().transform((valor) => pesos(valor));

const instante = z
  .string()
  .refine((valor) => !Number.isNaN(Date.parse(valor)), { message: "No es una fecha." })
  .transform((valor) => new Date(valor));

const url = z.url();

/** Los estados de un débito (`preapproval`) en Mercado Pago y en nuestras palabras. Otro estado no se conoce y falla. */
const ESTADO_DEL_DEBITO: Readonly<Record<"pending" | "authorized" | "paused" | "cancelled", EstadoDelDebitoEnElProveedor>> = {
  pending: "pendiente",
  authorized: "autorizado",
  paused: "pausado",
  cancelled: "cancelado",
};

/** `POST /preapproval` y `POST /checkout/preferences`: el id y el link del checkout. */
export const esquemaDeLoCreado = z.object({ id, init_point: url });

/** `GET` y `PUT /preapproval/{id}`. */
export const esquemaDelDebito = z
  .object({
    id,
    status: z.enum(["pending", "authorized", "paused", "cancelled"]),
    external_reference: z.string().min(1),
    auto_recurring: z.object({ transaction_amount: monto }),
  })
  .transform((debito) => ({
    id: debito.id,
    estado: ESTADO_DEL_DEBITO[debito.status],
    referencia: debito.external_reference,
    monto: debito.auto_recurring.transaction_amount,
  }));

/** Un cobro de un débito (`authorized_payment`). Su `status` va sin traducir: `processed` no quiere decir aprobado. */
export const esquemaDelCobroDelDebito = z
  .object({
    id,
    preapproval_id: z.string().min(1),
    status: z.string().min(1),
    date_created: instante,
    debit_date: instante.nullish(),
    payment: z.object({ id: id.nullish() }).nullish(),
  })
  .transform((cobro) => ({
    id: cobro.id,
    idDelDebito: cobro.preapproval_id,
    idDelPago: cobro.payment?.id ?? null,
    estado: cobro.status,
    fecha: cobro.debit_date ?? cobro.date_created,
  }));

/**
 * Un pago (`GET /v1/payments/{id}`). El débito del que salió se lee de `point_of_interaction.transaction_data.subscription_id` o,
 * si no está, de `metadata.preapproval_id`: la documentación no lo fija y la tarea 23 lo confirma con un pago de prueba. Su
 * fecha es la de aprobación o, si no se aprobó, la de creación.
 */
export const esquemaDelPago = z
  .object({
    id,
    status: z.string().min(1),
    external_reference: z.string().nullish(),
    transaction_amount: monto,
    date_created: instante,
    date_approved: instante.nullish(),
    point_of_interaction: z
      .object({ transaction_data: z.object({ subscription_id: z.string().nullish() }).nullish() })
      .nullish(),
    metadata: z.object({ preapproval_id: z.string().nullish() }).nullish(),
  })
  .transform((pago) => ({
    id: pago.id,
    estado: pago.status,
    referencia: pago.external_reference || null,
    idDelDebito: pago.point_of_interaction?.transaction_data?.subscription_id || pago.metadata?.preapproval_id || null,
    monto: pago.transaction_amount,
    fecha: pago.date_approved ?? pago.date_created,
  }));

/** Una página de una búsqueda (`/authorized_payments/search`, `/v1/payments/search`). */
export function esquemaDeUnaPagina<T extends z.ZodType>(resultado: T) {
  return z.object({
    paging: z.object({ total: z.number().int().nonnegative() }),
    results: z.array(resultado),
  });
}

/** Lo que contesta un `PUT` que no leemos (cambiar el monto): solo que es un débito. */
export const esquemaDeUnDebitoCualquiera = z.object({ id });
