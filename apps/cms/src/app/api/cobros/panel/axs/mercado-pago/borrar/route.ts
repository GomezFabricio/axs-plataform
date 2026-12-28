import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { CREDENCIALES, borrarCredencial } from "@/cobros/credenciales/credenciales";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../../atender";

/**
 * POST /api/cobros/panel/axs/mercado-pago/borrar
 *
 * Borra una credencial guardada de la cuenta de Mercado Pago de Axs (D92): `{ credencial }`. Sin ella, el CMS vuelve a las del entorno.
 * Pide `cobros.configurarCredenciales` (`borrarCredencial`): sin el permiso, 403. El borrado queda en el registro. Lo demás, en
 * `atender.ts`.
 */

const PedidoDeBorrado = z.object({ credencial: z.enum(CREDENCIALES) });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/mercado-pago/borrar",
    PedidoDeBorrado,
    async (pedido, peticion, deps) => borrarCredencial(peticion, pedido.credencial, { reloj: deps.reloj }),
    PREFIJO_DE_AXS,
  );
}
