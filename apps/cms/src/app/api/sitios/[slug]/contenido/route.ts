import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { consultarRateLimit } from "@/lib/rateLimit";
import { CABECERA_DE_VISTA_PREVIA } from "@axs/cms-client";
import { leerContenidoPublicado } from "@/secciones/contrato/contenidoPublicado";
import { leerContenidoDeVistaPrevia } from "@/secciones/vistaPrevia/leerBorrador";

/**
 * GET /api/sitios/<slug>/contenido
 *
 * El contenido publicado de un sitio, en la forma de `ContenidoDeSitioSchema` (`@axs/cms-client`): lo
 * que lee el sitio de cada cliente. Sirve solo lo publicado: un borrador más nuevo no se ve acá, y un
 * sitio que nunca se publicó responde 404. Es una ruta fija en `sitios/[slug]/contenido`: no choca con
 * `/api/sitios/sabrina` (otra profundidad) ni con la API de Payload (`(payload)/api/[...slug]`), a la
 * que le gana por tener un segmento propio.
 *
 * Con la cabecera `X-Vista-Previa` (un token firmado por el CMS, `secciones/vistaPrevia/token.ts`) sirve en cambio
 * el último borrador, sin las secciones ocultas, con los avisos de lo que impediría publicarlo. Cualquier falla del
 * token (firma, vencimiento, otro sitio, una persona que ya no puede ver el sitio o que tiene que elegir su
 * contraseña nueva) es un 401 con el mismo cuerpo, sin decir cuál: nunca se cae a lo publicado.
 */
type Parametros = { params: Promise<{ slug: string }> };

const NO_ENCONTRADO = { error: "Sitio no encontrado" };

const VISTA_PREVIA_NO_VALIDA = { error: "Vista previa no válida" };

/** Una vista previa es de una persona y de un momento: ningún intermediario la guarda ni la comparte. */
const SIN_CACHE = { "Cache-Control": "private, no-store" };

/** El largo máximo de un slug que se busca: uno más largo no es el de ningún cliente y no vale una consulta. */
const LARGO_MAXIMO_DEL_SLUG = 200;

/**
 * ¿Tiene forma de slug? Un texto sin caracteres de control (un NUL hace fallar a Postgres con un 500) y de largo
 * razonable. El slug del cliente es un texto libre del panel de Axs, así que no se le exige más forma que esa.
 */
function tieneFormaDeSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= LARGO_MAXIMO_DEL_SLUG && !Array.from(slug).some((caracter) => {
    const codigo = caracter.charCodeAt(0);
    return codigo < 0x20 || codigo === 0x7f;
  });
}

export async function GET(req: NextRequest, { params }: Parametros): Promise<NextResponse> {
  // ── Rate limit por IP, el mismo de la ruta anterior ────────────────────────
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
      },
    );
  }

  const rateLimitHeaders = { "X-RateLimit-Remaining": String(restantes) };

  try {
    const { slug } = await params;
    if (!tieneFormaDeSlug(slug)) return NextResponse.json(NO_ENCONTRADO, { status: 404, headers: rateLimitHeaders });
    const payload = await getPayload({ config: configPromise });

    // La cabecera presente, aunque vacía, es un pedido de vista previa: nunca se lo responde con lo publicado.
    const token = req.headers.get(CABECERA_DE_VISTA_PREVIA);
    if (token !== null) {
      const vista = await leerContenidoDeVistaPrevia(payload, slug, token, new Date());
      if (vista.estado === "noValida") return NextResponse.json(VISTA_PREVIA_NO_VALIDA, { status: 401, headers: { ...rateLimitHeaders, ...SIN_CACHE } });
      if (vista.estado === "incompleto") {
        return NextResponse.json(
          { error: "El borrador todavía no se puede mostrar", avisos: vista.avisos },
          { status: 422, headers: { ...rateLimitHeaders, ...SIN_CACHE } },
        );
      }
      return NextResponse.json(vista.contenido, { headers: { ...rateLimitHeaders, ...SIN_CACHE } });
    }

    const lectura = await leerContenidoPublicado(payload, slug);
    if (lectura.estado === "noEncontrado") return NextResponse.json(NO_ENCONTRADO, { status: 404, headers: rateLimitHeaders });
    if (lectura.estado === "invalido") {
      // Un sitio publicado pasó las reglas de publicación: que el contrato lo rechace es un dato dañado o
      // un defecto, no algo que el público pueda arreglar. Se registra el dónde, nunca el contenido.
      console.error(`[GET /api/sitios/${slug}/contenido] el contenido publicado no cumple el contrato:`, lectura.rutas.join(", "));
      return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500 });
    }

    return NextResponse.json(lectura.contenido, { headers: rateLimitHeaders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno del servidor";
    console.error("[GET /api/sitios/[slug]/contenido]", message);
    return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500 });
  }
}
