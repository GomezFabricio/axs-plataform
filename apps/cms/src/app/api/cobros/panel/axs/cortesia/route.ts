import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { pasarACortesia } from "@/cobros/servicios/panelDeAxs";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/cortesia
 *
 * Pasa a cortesía a un cliente (diseño de suscripciones y cobros, secciones 8.6 y 12; D18): `{ clientaId, motivo }`, con el motivo
 * obligatorio, de 5 a 200 caracteres. Sin suscripción viva le da una; con una que cobra, la convierte y cancela sus débitos. Pide
 * `cobros.administrar` (`pasarACortesia`). Lo demás, en `atender.ts`.
 */

const PedidoDeCortesia = z.object({ clientaId: z.number().int().positive(), motivo: z.string().max(400) });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/cortesia",
    PedidoDeCortesia,
    async (pedido, peticion, deps) => pasarACortesia(peticion, pedido.clientaId, pedido.motivo, deps),
    PREFIJO_DE_AXS,
  );
}
