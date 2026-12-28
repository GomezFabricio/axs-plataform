import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { borrarContenidoDesdeElPanel } from "@/cobros/servicios/borrarContenido";
import { PREFIJO_DE_AXS, atenderPedidoDelPanel } from "../../atender";

/**
 * POST /api/cobros/panel/axs/borrar-contenido
 *
 * «Borrar el contenido» de un cliente desde la ficha de Axs (diseño de suscripciones y cobros, sección 14; D42): `{ suscripcionId,
 * nombreDelCliente }`, con el nombre del cliente escrito tal como aparece para confirmar. Pide `clientas.borrar` y solo una persona
 * (`borrarContenidoDesdeElPanel`); solo sobre una suscripción vencida o dada de baja con su fecha de borrado pasada. Responde cuántos
 * archivos y cuántas personas se borraron. Lo demás (límite con el prefijo `cobros:axs:`, JSON obligatorio, 401, 403, 400), en `atender.ts`.
 */

const PedidoDelBorrado = z.object({
  suscripcionId: z.number().int().positive(),
  nombreDelCliente: z.string().max(200),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/axs/borrar-contenido",
    PedidoDelBorrado,
    async (pedido, peticion, deps) => ({ ...(await borrarContenidoDesdeElPanel(peticion, pedido, deps)) }),
    PREFIJO_DE_AXS,
  );
}
