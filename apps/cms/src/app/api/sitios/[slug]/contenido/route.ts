import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ContenidoDeSitioSchema } from "@axs/cms-client";
import { consultarRateLimit } from "@/lib/rateLimit";
import { armarContenidoDeSitio } from "@/secciones/contrato/armarContenido";

/**
 * GET /api/sitios/<slug>/contenido
 *
 * El contenido publicado de un sitio, en la forma de `ContenidoDeSitioSchema` (`@axs/cms-client`): lo
 * que lee el sitio de cada cliente. Sirve solo lo publicado: un borrador más nuevo no se ve acá, y un
 * sitio que nunca se publicó responde 404. Es una ruta fija en `sitios/[slug]/contenido`: no choca con
 * `/api/sitios/sabrina` (otra profundidad) ni con la API de Payload (`(payload)/api/[...slug]`), a la
 * que le gana por tener un segmento propio.
 */
type Parametros = { params: Promise<{ slug: string }> };

const NO_ENCONTRADO = { error: "Sitio no encontrado" };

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

    const clientas = await payload.find({
      collection: "clientas",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const clienta = clientas.docs[0];
    if (!clienta) return NextResponse.json(NO_ENCONTRADO, { status: 404, headers: rateLimitHeaders });

    // Lo publicado es la fila de la tabla principal con `_status: "published"` (sin `draft`): un borrador
    // posterior vive en las versiones y no la toca. Profundidad 1 para que las fotos y los videos lleguen
    // poblados; el contenido se arma campo por campo, así lo que traen esos archivos (el cliente, las
    // fechas) no sale.
    const sitios = await payload.find({
      collection: "sitios",
      where: { clienta: { equals: clienta.id }, _status: { equals: "published" } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    });
    const sitio = sitios.docs[0];
    if (!sitio) return NextResponse.json(NO_ENCONTRADO, { status: 404, headers: rateLimitHeaders });

    const contenido = armarContenidoDeSitio(sitio, clienta, { ahora: new Date(), vistaPrevia: false });
    // Se sirve lo que el contrato acepta, no lo que se armó: lo que el esquema no nombra no sale nunca.
    const validado = ContenidoDeSitioSchema.safeParse(contenido);
    if (!validado.success) {
      // Un sitio publicado pasó las reglas de publicación: que el contrato lo rechace es un dato dañado o
      // un defecto, no algo que el público pueda arreglar. Se registra el dónde, nunca el contenido.
      console.error(
        `[GET /api/sitios/${slug}/contenido] el contenido publicado no cumple el contrato:`,
        validado.error.issues.map((problema) => problema.path.join(".")).join(", "),
      );
      return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500 });
    }

    return NextResponse.json(validado.data, { headers: rateLimitHeaders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno del servidor";
    console.error("[GET /api/sitios/[slug]/contenido]", message);
    return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500 });
  }
}
