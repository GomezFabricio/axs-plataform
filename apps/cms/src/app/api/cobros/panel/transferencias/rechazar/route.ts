import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/transferencias/rechazar
 *
 * Axs rechaza una transferencia que no encontró (diseño de suscripciones y cobros, sección 8.3, paso 3): `{ cobroId, motivo }`, con el
 * motivo que le llega a la clienta. Pide `cobros.confirmarTransferencias` (`rechazarTransferencia`), que anota
 * `transferenciaRechazada` para el correo con el motivo. Lo demás, en `atender.ts`.
 */

const PedidoDeRechazar = z.object({ cobroId: z.number().int().positive(), motivo: z.string() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(req, "POST /api/cobros/panel/transferencias/rechazar", PedidoDeRechazar, (pedido, peticion, deps) =>
    rechazarTransferencia(peticion, pedido.cobroId, pedido.motivo, deps),
  );
}
