import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { CREDENCIALES, LARGO_MAXIMO_DE_UNA_CREDENCIAL, guardarCredencial } from "@/cobros/credenciales/credenciales";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/mercado-pago
 *
 * Guarda una credencial de la cuenta de Mercado Pago de Axs desde «Cobros · Mercado Pago» (D92): `{ credencial, valor }`, con `credencial`
 * `accessToken` o `secretoDeAvisos`. Pide `cobros.configurarCredenciales` (`guardarCredencial`): sin el permiso, 403. Sin la clave de
 * cifrado del servidor, o con un token que Mercado Pago no acepta (`GET /users/me`), 400 con su mensaje y no se guarda nada. La respuesta
 * es `{ ok: true }`: nunca el valor ni el cifrado. Un token de otra cuenta de Mercado Pago con débitos automáticos activos no se guarda:
 * 409 con `{ error: <aviso>, confirmar: true }`, y se guarda recién con `confirmarCambioDeCuenta: true` (D95). Lo demás (límite, JSON,
 * sesión, tamaño), en `atender.ts`.
 */

const PedidoDeCredencial = z.object({
  credencial: z.enum(CREDENCIALES),
  valor: z.string().max(LARGO_MAXIMO_DE_UNA_CREDENCIAL),
  confirmarCambioDeCuenta: z.boolean().optional(),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/mercado-pago",
    PedidoDeCredencial,
    async (pedido, peticion, deps) => {
      await guardarCredencial(peticion, { credencial: pedido.credencial, valor: pedido.valor, confirmarCambioDeCuenta: pedido.confirmarCambioDeCuenta === true }, {
        fetch: (entrada, init) => globalThis.fetch(entrada, init),
        entorno: process.env,
        reloj: deps.reloj,
      });
    },
    PREFIJO_DE_AXS,
  );
}
