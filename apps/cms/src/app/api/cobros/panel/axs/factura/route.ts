import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { anotarFactura } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/factura
 *
 * Anota la factura de un cobro (diseño de suscripciones y cobros, sección 12): `{ cobroId, texto }`, el texto que Axs escribe al emitirla a
 * mano, de 1 a 300 caracteres. No cambia el estado del cobro. Pide `cobros.administrar` (`anotarFactura`). Lo demás, en `atender.ts`.
 */

const PedidoDeFactura = z.object({ cobroId: z.number().int().positive(), texto: z.string().max(400) });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/factura",
    PedidoDeFactura,
    async (pedido, peticion) => anotarFactura(peticion, pedido.cobroId, pedido.texto),
    PREFIJO_DE_AXS,
  );
}
