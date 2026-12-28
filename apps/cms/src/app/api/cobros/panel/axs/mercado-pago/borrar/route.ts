import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { CREDENCIALES, borrarCredencial } from "@/cobros/credenciales/credenciales";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../../atender";

/**
 * POST /api/cobros/panel/axs/mercado-pago/borrar
 *
 * Borra una credencial guardada de la cuenta de Mercado Pago de Axs (D92): `{ credencial }`. Sin ella, el CMS vuelve a las del entorno.
 * Pide `cobros.configurarCredenciales` (`borrarCredencial`): sin el permiso, 403. El borrado queda en el registro. Lo demás, en
 * `atender.ts`. Si borrarla cambia la cuenta de Mercado Pago que se usa y hay débitos atados a la de hoy, 409 con el aviso, y se borra con
 * `confirmarCambioDeCuenta: true` (D95).
 */

const PedidoDeBorrado = z.object({ credencial: z.enum(CREDENCIALES), confirmarCambioDeCuenta: z.boolean().optional() });

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/mercado-pago/borrar",
    PedidoDeBorrado,
    async (pedido, peticion, deps) =>
      borrarCredencial(
        peticion,
        pedido.credencial,
        { fetch: (entrada, init) => globalThis.fetch(entrada, init), entorno: process.env, reloj: deps.reloj },
        { confirmarCambioDeCuenta: pedido.confirmarCambioDeCuenta === true },
      ),
    PREFIJO_DE_AXS,
  );
}
