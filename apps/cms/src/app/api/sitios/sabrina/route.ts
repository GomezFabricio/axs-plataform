import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { consultarRateLimit } from "@/lib/rateLimit";
import { armarContratoViejo } from "@/secciones/contrato/adaptadorViejo";
import { leerContenidoPublicado } from "@/secciones/contrato/contenidoPublicado";

/** El cliente dueño de este sitio: la ruta es de un solo sitio. Un slug, no un texto visible (DP24). */
const SLUG_DEL_SITIO = "sabrina";

/**
 * GET /api/sitios/sabrina
 * Sirve el sitio publicado de Sabrina con la forma exacta de SitioSabrinaSchema (validado en el borde por
 * cms-client), que es lo que lee el sitio de hoy. Desde la tarea 11 sale de la colección `sitios`: la misma
 * lectura que `/api/sitios/sabrina/contenido` (`leerContenidoPublicado`), pasada por el adaptador al contrato
 * viejo. Se va con el contrato viejo (tarea 19). Sin sitio publicado, 404 (DP19).
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  // ── Rate limit por IP ──────────────────────────────────────────────────────
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "desconocido";

  const { permitido, restantes, reiniciaEn } = consultarRateLimit(ip);

  if (!permitido) {
    const retryAfterSecs = Math.ceil((reiniciaEn - Date.now()) / 1000);
    return NextResponse.json(
      { error: "Demasiadas solicitudes" },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSecs),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // Para requests permitidas, exponemos cuántas quedan (útil para debug/monitoreo)
  const rateLimitHeaders = {
    "X-RateLimit-Remaining": String(restantes),
  };

  try {
    const payload = await getPayload({ config: configPromise });

    const lectura = await leerContenidoPublicado(payload, SLUG_DEL_SITIO);
    if (lectura.estado === "noEncontrado") {
      return NextResponse.json({ error: "Sitio no encontrado" }, { status: 404, headers: rateLimitHeaders });
    }
    if (lectura.estado === "invalido") {
      // Un sitio publicado pasó las reglas de publicación: que el contrato lo rechace es un dato dañado o un
      // defecto, no algo que el público pueda arreglar. Se registra el dónde, nunca el contenido.
      console.error("[GET /api/sitios/sabrina] el contenido publicado no cumple el contrato:", lectura.rutas.join(", "));
      return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500 });
    }

    const dto = armarContratoViejo(lectura.contenido);

    return NextResponse.json(dto, { headers: rateLimitHeaders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno del servidor";
    console.error("[GET /api/sitios/sabrina]", message);
    return NextResponse.json(
      { error: "No se pudo obtener el sitio" },
      { status: 500 }
    );
  }
}
