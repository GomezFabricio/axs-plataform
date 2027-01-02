import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { consultarRateLimit } from "@/lib/rateLimit";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { CABECERA_DE_VISTA_PREVIA } from "@axs/cms-client";
import { tieneFormaDeSlug } from "@/secciones/contrato/slug";
import { leerContenidoPublicado } from "@/secciones/contrato/contenidoPublicado";
import { leerContenidoDeVistaPrevia } from "@/secciones/vistaPrevia/leerBorrador";

/**
 * GET /api/sitios/<slug>/contenido
 *
 * El contenido publicado de un sitio, en la forma de `ContenidoDeSitioSchema` (`@axs/cms-client`): lo
 * que lee el sitio de cada cliente. Sirve solo lo publicado: un borrador más nuevo no se ve acá, y un
 * sitio que nunca se publicó responde 404. Es una ruta fija en `sitios/[slug]/contenido`: le gana a la API
 * de Payload (`(payload)/api/[...slug]`) por tener un segmento propio. `/api/sitios/<slug>` sin el segmento sí es
 * la API de Payload (la ruta del contrato viejo, `/api/sitios/sabrina`, se quitó en la tarea 19).
 *
 * Con la cabecera `X-Vista-Previa` (un token firmado por el CMS, `secciones/vistaPrevia/token.ts`) sirve en cambio
 * el último borrador, sin las secciones ocultas, con los avisos de lo que impediría publicarlo. Cualquier falla del
 * token (firma, vencimiento, otro sitio, una persona que ya no puede ver el sitio o que tiene que elegir su
 * contraseña nueva) es un 401 con el mismo cuerpo, sin decir cuál: nunca se cae a lo publicado. Un borrador con
 * ajustes que el contrato no admite se sirve igual, con valores de reemplazo y avisos que lo dicen. Toda respuesta
 * declara `Vary: X-Vista-Previa`.
 *
 * Sin token, un sitio cuyo cliente no tiene el servicio disponible responde **200** con `{ estado: "noDisponible", mensaje }` y
 * nunca el contenido, con las mismas cabeceras que lo publicado (diseño de cobros, sección 18, D61): un 200 reemplaza en la caché de
 * datos del sitio a lo que estaba guardado en la revalidación siguiente; un error podría no reemplazarlo. La vista previa con token
 * no cambia: el cliente pausado sigue viendo su borrador (D11).
 */
type Parametros = { params: Promise<{ slug: string }> };

const NO_ENCONTRADO = { error: "Sitio no encontrado" };

const VISTA_PREVIA_NO_VALIDA = { error: "Vista previa no válida" };

/** La respuesta depende de la cabecera de vista previa: un intermediario no puede servirle a uno lo que era del otro. */
const VARY = "X-Vista-Previa";

/** Una vista previa es de una persona y de un momento: ningún intermediario la guarda ni la comparte. */
const SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function GET(req: NextRequest, { params }: Parametros): Promise<NextResponse> {
  // ── Rate limit por dirección de confianza (D54), 60 por minuto ─────────────
  // La dirección sale de lo que agregaron los proxies propios, nunca del primer valor de `x-forwarded-for` que manda el cliente, y la
  // clave lleva el prefijo de esta ruta: el limitador es uno para todas y nadie llena desde acá el de otra (I1 de la revisión de la
  // tarea 11 de cobros).
  const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
  const { permitido, restantes, reiniciaEn } = consultarRateLimit(`contenido:${direccion}`);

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

  const rateLimitHeaders = { "X-RateLimit-Remaining": String(restantes), Vary: VARY };

  try {
    const { slug } = await params;
    if (!tieneFormaDeSlug(slug)) return NextResponse.json(NO_ENCONTRADO, { status: 404, headers: rateLimitHeaders });
    const payload = await getPayload({ config: configPromise });

    // La cabecera presente, aunque vacía, es un pedido de vista previa: nunca se lo responde con lo publicado.
    const token = req.headers.get(CABECERA_DE_VISTA_PREVIA);
    if (token !== null) {
      const vista = await leerContenidoDeVistaPrevia(payload, slug, token, new Date());
      if (vista.estado === "noValida") return NextResponse.json(VISTA_PREVIA_NO_VALIDA, { status: 401, headers: { ...rateLimitHeaders, ...SIN_CACHE } });
      return NextResponse.json(vista.contenido, { headers: { ...rateLimitHeaders, ...SIN_CACHE } });
    }

    const lectura = await leerContenidoPublicado(payload, slug);
    if (lectura.estado === "noEncontrado") return NextResponse.json(NO_ENCONTRADO, { status: 404, headers: rateLimitHeaders });
    if (lectura.estado === "noDisponible") {
      return NextResponse.json({ estado: "noDisponible", mensaje: lectura.mensaje }, { headers: rateLimitHeaders });
    }
    if (lectura.estado === "invalido") {
      // Un sitio publicado pasó las reglas de publicación: que el contrato lo rechace es un dato dañado o
      // un defecto, no algo que el público pueda arreglar. Se registra el dónde, nunca el contenido.
      console.error(`[GET /api/sitios/${slug}/contenido] el contenido publicado no cumple el contrato:`, lectura.rutas.join(", "));
      return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500, headers: { Vary: VARY } });
    }

    return NextResponse.json(lectura.contenido, { headers: rateLimitHeaders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno del servidor";
    console.error("[GET /api/sitios/[slug]/contenido]", message);
    return NextResponse.json({ error: "No se pudo obtener el sitio" }, { status: 500, headers: { Vary: VARY } });
  }
}
