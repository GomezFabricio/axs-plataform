import { z } from "zod";
import type { NextRequest, NextResponse } from "next/server";
import { arrepentirseDesdeElPanel } from "@/cobros/servicios/baja";
import { PREFIJO_DE_LA_BAJA, atenderPedidoDelPanel } from "../atender";

/**
 * POST /api/cobros/panel/arrepentimiento
 *
 * «Arrepentirme de la contratación» desde el panel (diseño de suscripciones y cobros, sección 14; D14, D40, D55): `{}`. Dentro del plazo,
 * el sitio sale del aire en el momento y Axs recibe la revisión con el monto a devolver. Sin confirmación por correo: la persona ya
 * inició sesión. El botón sin sesión del sitio de Axs es otra ruta (`/api/cobros/arrepentimiento`, tarea 21b). Pide `cobros.darDeBaja`
 * (`arrepentirseDesdeElPanel`). Lo demás, en `atender.ts`.
 */

const PedidoDeArrepentimiento = z.object({});

export async function POST(req: NextRequest): Promise<NextResponse> {
  return atenderPedidoDelPanel(
    req,
    "POST /api/cobros/panel/arrepentimiento",
    PedidoDeArrepentimiento,
    (_pedido, peticion, deps) => arrepentirseDesdeElPanel(peticion, deps),
    PREFIJO_DE_LA_BAJA,
  );
}
