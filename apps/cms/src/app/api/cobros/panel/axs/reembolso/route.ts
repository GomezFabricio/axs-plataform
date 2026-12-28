import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { marcarReembolso } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/reembolso
 *
 * Marca hecho un reembolso que Axs ya devolvió en Mercado Pago (diseño de suscripciones y cobros, secciones 12 y 14; D14): `{ revisionId,
 * nota }`. No devuelve dinero ni llama al proveedor: cierra la revisión `reembolsoPedido` con quién, cuándo y la nota. Pide
 * `cobros.confirmarTransferencias` (`marcarReembolso`). Lo demás, en `atender.ts`.
 */

const PedidoDeReembolso = z.object({ revisionId: z.number().int().positive(), nota: z.string().max(400) });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/reembolso",
    PedidoDeReembolso,
    async (pedido, peticion, deps) => marcarReembolso(peticion, pedido.revisionId, pedido.nota, deps),
    PREFIJO_DE_AXS,
  );
}
