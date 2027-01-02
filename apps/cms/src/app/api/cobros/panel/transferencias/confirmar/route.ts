import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { confirmarTransferencia } from "@/cobros/servicios/transferencias";
import { atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/transferencias/confirmar
 *
 * Axs confirma una transferencia que vio en la cuenta (diseño de suscripciones y cobros, sección 8.3, paso 3): `{ cobroId }`. Pide
 * `cobros.confirmarTransferencias` (`confirmarTransferencia`); el período se extiende con `informadaEn` como fecha del pago (D39). Lo
 * demás, en `atender.ts`.
 */

const PedidoDeConfirmar = z.object({ cobroId: z.number().int().positive() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(req, "POST /api/cobros/panel/transferencias/confirmar", PedidoDeConfirmar, (pedido, peticion, deps) =>
    confirmarTransferencia(peticion, pedido.cobroId, deps),
  );
}
