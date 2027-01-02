import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { marcarElDisenoEmpezado } from "@/cobros/servicios/baja";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/diseno-empezado
 *
 * Axs marca que empezó el trabajo del diseño a medida (diseño de suscripciones y cobros, sección 14; D14, D87): `{ suscripcionId }`. Desde
 * ese momento el arrepentimiento ya no devuelve el diseño. Pide `cobros.administrar` (`marcarElDisenoEmpezado`). Lo demás, en `atender.ts`.
 */

const PedidoDelDiseno = z.object({ suscripcionId: z.number().int().positive() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/diseno-empezado",
    PedidoDelDiseno,
    async (pedido, peticion, deps) => marcarElDisenoEmpezado(peticion, pedido.suscripcionId, deps),
    PREFIJO_DE_AXS,
  );
}
