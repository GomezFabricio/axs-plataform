import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { deshacerLaBaja } from "@/cobros/servicios/baja";
import { PREFIJO_DE_LA_BAJA, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/baja/deshacer
 *
 * «Deshacer la baja» (diseño de suscripciones y cobros, sección 14): `{}`, mientras no pasó `pagadoHasta`. En una suscripción por débito
 * automático pide un débito nuevo que empieza en esa fecha y responde `{ ok, urlDePago }` para autorizarlo en Mercado Pago; por
 * transferencia, `{ ok }`. Pide `cobros.darDeBaja` (`deshacerLaBaja`). Lo demás, en `atender.ts`.
 */

const PedidoDeDeshacer = z.object({});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/baja/deshacer",
    PedidoDeDeshacer,
    (_pedido, peticion, deps) => deshacerLaBaja(peticion, deps),
    PREFIJO_DE_LA_BAJA,
  );
}
