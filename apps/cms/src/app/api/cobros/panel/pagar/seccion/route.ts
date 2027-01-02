import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { comprarSeccionAdicional } from "@/cobros/servicios/cobroUnico";
import { PREFIJO_DE_PAGAR, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/pagar/seccion
 *
 * Comprar una sección adicional (diseño de suscripciones y cobros, sección 8.4, D19, D80): `{}`. Crea el cobro único con el precio de la
 * lista vigente para el cliente del espacio y responde `{ ok, urlDePago }`. Pide `cobros.pagar` (`comprarSeccionAdicional`). Ningún monto
 * entra. Lo demás, en `atender.ts`.
 */

const PedidoDeComprarUnaSeccion = z.object({});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/pagar/seccion",
    PedidoDeComprarUnaSeccion,
    async (_pedido, peticion, deps) => {
      const { urlDePago } = await comprarSeccionAdicional(peticion, deps);
      return { urlDePago };
    },
    PREFIJO_DE_PAGAR,
  );
}
