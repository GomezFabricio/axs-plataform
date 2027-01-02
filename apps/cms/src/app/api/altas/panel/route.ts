import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { nuevaAltaDeAxs } from "@/altas/servicios/panel";
import { MENSAJE_DE_UN_ALTA_QUE_NO_EXISTE } from "@/altas/textos";
import { atenderPedidoDelPanel } from "../../cobros/panel/atender";
import { PREFIJO_DE_LAS_ALTAS_DEL_PANEL } from "../comun";

/**
 * POST /api/altas/panel
 *
 * «Nueva alta» del panel de Axs (diseño del alta con vista previa, sección 12): `{ rubro, nombre, marca, colores, prefiereOscuro, correo?,
 * whatsapp? }`. Crea el cliente, su sitio y el alta del origen `axs` (`nuevaAltaDeAxs`) y responde `{ ok, altaId, referencia, enlace }`: el
 * enlace que abre la vista previa, **una sola vez** (la clave no se guarda). Pide `altas.administrar` (lo juzga el servicio). El esquema de
 * acá solo da forma; el servicio juzga cada dato con los mismos mensajes del formulario del alta. Lo demás (límite por dirección, JSON
 * obligatorio, 401, 403, 400), en `atender.ts` del 5.
 *
 * No es `POST /api/altas`, que es el REST de la colección (D69).
 */

const PedidoDeNuevaAlta = z.object({
  rubro: z.string().max(60),
  nombre: z.string().max(200),
  marca: z.string().max(200),
  colores: z.array(z.string().max(30)).max(20),
  prefiereOscuro: z.boolean(),
  correo: z.string().max(300).optional(),
  whatsapp: z.string().max(200).optional(),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/altas/panel",
    PedidoDeNuevaAlta,
    async (pedido, peticion, deps) => ({ ...(await nuevaAltaDeAxs(peticion, pedido, deps)) }),
    PREFIJO_DE_LAS_ALTAS_DEL_PANEL,
    MENSAJE_DE_UN_ALTA_QUE_NO_EXISTE,
  );
}
