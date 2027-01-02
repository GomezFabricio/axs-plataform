import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { cancelarCambioDePlan } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../../atender";

/**
 * POST /api/cobros/panel/axs/plan/cancelar
 *
 * Cancela el cambio de plan pedido (diseño de suscripciones y cobros, sección 12): `{ suscripcionId }`. Pide `cobros.administrar`
 * (`cancelarCambioDePlan`). Lo demás, en `atender.ts`.
 */

const PedidoDeCancelar = z.object({ suscripcionId: z.number().int().positive() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/plan/cancelar",
    PedidoDeCancelar,
    async (pedido, peticion, deps) => cancelarCambioDePlan(peticion, pedido.suscripcionId, deps),
    PREFIJO_DE_AXS,
  );
}
