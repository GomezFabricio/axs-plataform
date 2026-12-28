import { CLAVES_DE_PLAN, PERIODICIDADES } from "@axs/cms-client/claves";
import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { programarCambioDePlan } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/plan
 *
 * Programa un cambio de plan o de periodicidad (diseño de suscripciones y cobros, sección 12; D21): `{ suscripcionId, plan, periodicidad }`.
 * Vale desde el período siguiente: no cambia nada en el momento. Pide `cobros.administrar` (`programarCambioDePlan`). Lo demás, en
 * `atender.ts`.
 */

const PedidoDeCambio = z.object({ suscripcionId: z.number().int().positive(), plan: z.enum(CLAVES_DE_PLAN), periodicidad: z.enum(PERIODICIDADES) });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/plan",
    PedidoDeCambio,
    async (pedido, peticion, deps) => programarCambioDePlan(peticion, pedido.suscripcionId, { plan: pedido.plan, periodicidad: pedido.periodicidad }, deps),
    PREFIJO_DE_AXS,
  );
}
