import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { cambiarMedioDePago } from "@/cobros/servicios/pagarDesdeElPanel";
import { PREFIJO_DE_PAGAR, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/pagar/medio
 *
 * «Cambiar el medio de pago» (diseño de suscripciones y cobros, sección 8.5, D34, D47): `{}`. Pide otro débito que empieza en
 * `pagadoHasta` y espera la autorización; el de antes sigue cobrando hasta entonces. Responde `{ ok, urlDePago }`. Pide `cobros.pagar`
 * (`cambiarMedioDePago`). Lo demás, en `atender.ts`.
 */

const PedidoDeCambiarElMedio = z.object({});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/pagar/medio",
    PedidoDeCambiarElMedio,
    (_pedido, peticion, deps) => cambiarMedioDePago(peticion, deps),
    PREFIJO_DE_PAGAR,
  );
}
