import { CLAVES_DE_PLAN, PERIODICIDADES } from "@axs/cms-client/claves";
import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { crearSuscripcionDeAxs } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/suscripcion
 *
 * Axs crea la suscripción de un cliente desde su panel (diseño de suscripciones y cobros, sección 12): `{ clientaId, plan, periodicidad,
 * medio, codigoDeCupon?, correoDelPagador }`. Ningún monto entra: sale de la lista vigente y el cupón. El genérico responde el link del
 * débito (o el cobro y los datos para transferir) para mandarle al cliente; el a medida queda pendiente hasta que el sitio se publique.
 * Pide `cobros.administrar` (`crearSuscripcionDeAxs`). Lo demás, en `atender.ts`.
 */

const PedidoDeSuscripcion = z.object({
  clientaId: z.number().int().positive(),
  plan: z.enum(CLAVES_DE_PLAN),
  periodicidad: z.enum(PERIODICIDADES),
  medio: z.enum(["automatico", "transferencia"]),
  codigoDeCupon: z.string().max(40).optional(),
  correoDelPagador: z.string().max(254),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/suscripcion",
    PedidoDeSuscripcion,
    async (pedido, peticion, deps) => ({ ...(await crearSuscripcionDeAxs(peticion, pedido, deps)) }),
    PREFIJO_DE_AXS,
  );
}
