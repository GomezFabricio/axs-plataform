import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { informarTransferencia } from "@/cobros/servicios/transferencias";
import { atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/transferencias/informar
 *
 * La clienta toca «Ya transferí» en su panel (diseño de suscripciones y cobros, sección 8.3, paso 2): `{ cobroId, datos }`, con lo que
 * escribió de dónde y cuándo transfirió. Pide `cobros.pagar` sobre un cobro de su cliente (`informarTransferencia`). El monto no se
 * lee: es el del cobro. Lo demás, en `atender.ts`.
 */

const PedidoDeInformar = z.object({ cobroId: z.number().int().positive(), datos: z.string() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(req, "POST /api/cobros/panel/transferencias/informar", PedidoDeInformar, (pedido, peticion, deps) =>
    informarTransferencia(peticion, pedido.cobroId, pedido.datos, deps),
  );
}
