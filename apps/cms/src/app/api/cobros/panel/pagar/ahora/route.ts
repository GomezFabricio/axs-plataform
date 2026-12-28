import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { pagarAhora } from "@/cobros/servicios/pagarDesdeElPanel";
import { PREFIJO_DE_PAGAR, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/pagar/ahora
 *
 * «Pagar ahora» desde la suscripción del panel (diseño de suscripciones y cobros, sección 11): `{}` para la suscripción del cliente del
 * espacio, o `{ cobroId }` para un cobro único suyo (un extra o el diseño que cargó Axs). Responde `{ ok, urlDePago }`, el link de Mercado
 * Pago. Pide `cobros.pagar` (`pagarAhora`). Ningún monto entra: lo que el esquema no nombra se descarta. Lo demás, en `atender.ts`.
 */

const PedidoDePagarAhora = z.object({ cobroId: z.number().int().positive().optional() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/pagar/ahora",
    PedidoDePagarAhora,
    (pedido, peticion, deps) => pagarAhora(peticion, { cobroId: pedido.cobroId }, deps),
    PREFIJO_DE_PAGAR,
  );
}
