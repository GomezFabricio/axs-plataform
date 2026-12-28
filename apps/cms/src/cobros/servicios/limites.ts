import { NextResponse } from "next/server";

/**
 * La respuesta de las rutas públicas de cobros cuando una dirección pasó su límite (D54): 429 con los segundos que faltan para que la
 * ventana se reinicie, y sin caché (un intermediario no puede guardar el rechazo de uno y dárselo a otro).
 */
export function respuestaDeDemasiadasSolicitudes(reiniciaEn: number, ahora: number): NextResponse {
  const segundos = Math.max(1, Math.ceil((reiniciaEn - ahora) / 1000));
  return NextResponse.json(
    { error: "Demasiadas solicitudes" },
    { status: 429, headers: { "Retry-After": String(segundos), "Cache-Control": "no-store" } },
  );
}
