import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { LARGO_MAXIMO_DEL_MOTIVO, darDeBaja } from "@/cobros/servicios/baja";
import { PREFIJO_DE_LA_BAJA, atenderPedidoDelPanel } from "../atender";

/**
 * POST /api/cobros/panel/baja
 *
 * «Dar de baja el sitio» (diseño de suscripciones y cobros, sección 14; D13, D40, D47): `{ nombreDelSitio, motivo? }`. La clienta confirma
 * escribiendo el nombre del sitio; el débito se cancela en el momento y el sitio sigue hasta `pagadoHasta`. Responde `{ ok, terminaEn }`.
 * Pide `cobros.darDeBaja` (`darDeBaja`). Lo demás, en `atender.ts`.
 */

const PedidoDeBaja = z.object({ nombreDelSitio: z.string().max(200), motivo: z.string().max(LARGO_MAXIMO_DEL_MOTIVO).optional() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(req, "POST /api/cobros/panel/baja", PedidoDeBaja, (pedido, peticion, deps) => darDeBaja(peticion, pedido, deps), PREFIJO_DE_LA_BAJA);
}
