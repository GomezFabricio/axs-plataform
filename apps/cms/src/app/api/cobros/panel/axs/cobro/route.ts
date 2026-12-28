import { CLAVES_DE_EXTRA } from "@axs/cms-client/claves";
import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { pesos } from "@/cobros/dominio/dinero";
import { MENSAJE_DEL_MONTO_DE_LA_LISTA, cobrarElDisenoPorTransferencia, crearCobroUnico } from "@/cobros/servicios/cobroUnico";
import { ReglaIncumplida } from "@/permisos/errores";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/cobro
 *
 * Axs le crea a un cliente un cobro del diseño o de un extra (diseño de suscripciones y cobros, secciones 8.2, 8.4 y 12): `{ clientaId,
 * cobro, medio, monto? }`, donde `cobro` es `diseno` o la clave de un extra. El monto sale de la lista de precios; solo un extra «desde»
 * lleva el acordado, en pesos enteros, que el servicio exige no menor que el de la lista (D80). El diseño por transferencia son sus dos
 * mitades. Por Mercado Pago responde el link para mandarle al cliente. Pide `cobros.administrar` (`crearCobroUnico`). Lo demás, en
 * `atender.ts`.
 */

/** Lo más que se acepta como monto acordado de un extra: cien millones de pesos. Es un tope de cordura, no un precio. */
export const MONTO_MAXIMO_DE_UN_EXTRA = 100_000_000;

const PedidoDeCobro = z.object({
  clientaId: z.number().int().positive(),
  cobro: z.enum(["diseno", ...CLAVES_DE_EXTRA]),
  medio: z.enum(["mercadoPago", "transferencia"]),
  monto: z.number().int().positive().max(MONTO_MAXIMO_DE_UN_EXTRA).optional(),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/cobro",
    PedidoDeCobro,
    async (pedido, peticion, deps) => {
      // Sin tarjeta, el diseño se cobra en dos mitades por transferencia (sección 8.2): nunca entero por transferencia.
      if (pedido.cobro === "diseno" && pedido.medio === "transferencia") {
        if (pedido.monto !== undefined) throw new ReglaIncumplida(MENSAJE_DEL_MONTO_DE_LA_LISTA);
        return { ...(await cobrarElDisenoPorTransferencia(peticion, pedido.clientaId, deps)) };
      }
      const concepto = pedido.cobro === "diseno" ? ("diseno" as const) : ("extra" as const);
      return {
        ...(await crearCobroUnico(
          peticion,
          {
            clientaId: pedido.clientaId,
            concepto,
            ...(concepto === "extra" ? { extra: pedido.cobro as (typeof CLAVES_DE_EXTRA)[number] } : {}),
            ...(pedido.monto === undefined ? {} : { monto: pesos(pedido.monto) }),
            medio: pedido.medio,
          },
          deps,
        )),
      };
    },
    PREFIJO_DE_AXS,
  );
}
