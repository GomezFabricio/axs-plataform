import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { resolverRevision } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/revision
 *
 * Resuelve una revisión de «Para revisar» (diseño de suscripciones y cobros, sección 12): `{ revisionId, nota }`; guarda quién y cuándo.
 * Pide `cobros.administrar` (`resolverRevision`). Lo demás, en `atender.ts`.
 */

const PedidoDeResolver = z.object({ revisionId: z.number().int().positive(), nota: z.string().max(400) });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/revision",
    PedidoDeResolver,
    async (pedido, peticion, deps) => resolverRevision(peticion, pedido.revisionId, pedido.nota, deps),
    PREFIJO_DE_AXS,
  );
}
