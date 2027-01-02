import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CABECERA_DE_VISTA_PREVIA, TOPE_DEL_CUERPO_EN_VIVO, leerCuerpoConTope } from "@axs/cms-client";
import { consultarRateLimit } from "@/lib/rateLimit";
import { tieneFormaDeSlug } from "@/secciones/contrato/slug";
import { armarContenidoEnVivo, sitioDeLaVistaPrevia } from "@/secciones/vistaPrevia/leerBorrador";
import { leerTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";

/**
 * POST /api/sitios/<slug>/vista-previa
 *
 * La vista al costado del editor (DP26): arma el contenido de un sitio con lo que la persona tiene escrito en el
 * formulario sin guardar. Cuerpo `{ datos }`, con los datos tal como los manda el panel. Lleva el mismo token de vista
 * previa que `GET /contenido` (cabecera `X-Vista-Previa`, vida larga) y se decide con las mismas reglas: cualquier falla
 * del token es un 401 con el mismo cuerpo, sin decir cuál. **No escribe nada**: ni borrador, ni versiones, ni lo
 * publicado.
 *
 * El navegador no es de fiar (Foco 6): de `datos` entran solo ajustes y secciones, el cliente y el molde son los
 * guardados y los archivos son solo los del cliente del sitio (los demás se nombran en `avisos`). El cuerpo pesa a lo
 * sumo `TOPE_DEL_CUERPO_EN_VIVO` (413), y el límite de pedidos es por persona y no por dirección, porque todos
 * llegan desde el servidor del sitio.
 *
 * Orden: primero lo que no cuesta nada (la firma y el vencimiento del token), después el límite, después quién es la
 * persona y qué puede ver, y recién entonces se lee el cuerpo: quien no puede no hace trabajar al servidor con un
 * cuerpo enorme.
 */
type Parametros = { params: Promise<{ slug: string }> };

const VISTA_PREVIA_NO_VALIDA = { error: "Vista previa no válida" };

/** Nada de esto lo guarda ningún intermediario: es de una persona y de un momento. */
const SIN_CACHE = { "Cache-Control": "no-store" };

const DEMASIADO_GRANDE = { error: "Los datos de la vista previa son demasiado grandes." };

/** Lo que llegó no es `{ datos }` con JSON. */
const CUERPO_NO_VALIDO = { error: "Los datos de la vista previa no son válidos." };

const NO_SE_PUDO = { error: "No se pudo armar la vista previa" };

/** `datos` del cuerpo, o `undefined` si no es JSON, no es un objeto o no trae `datos`. */
function datosDelCuerpo(texto: string): { datos: unknown } | undefined {
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch {
    return undefined;
  }
  if (typeof valor !== "object" || valor === null || Array.isArray(valor) || !("datos" in valor)) return undefined;
  return { datos: (valor as { datos: unknown }).datos };
}

export async function POST(req: NextRequest, { params }: Parametros): Promise<NextResponse> {
  try {
    const { slug } = await params;
    const token = req.headers.get(CABECERA_DE_VISTA_PREVIA);
    if (token === null || !tieneFormaDeSlug(slug)) return NextResponse.json(VISTA_PREVIA_NO_VALIDA, { status: 401, headers: SIN_CACHE });
    const payload = await getPayload({ config: configPromise });

    const ahora = new Date();
    const delToken = leerTokenDeVistaPrevia(token, payload.secret, ahora);
    if (delToken === null) return NextResponse.json(VISTA_PREVIA_NO_VALIDA, { status: 401, headers: SIN_CACHE });

    // Por persona, no por dirección: todos los pedidos llegan desde el servidor del sitio.
    const { permitido, reiniciaEn } = consultarRateLimit(`vista-en-vivo:${delToken.persona}`);
    if (!permitido) {
      const retryAfterSecs = Math.ceil((reiniciaEn - Date.now()) / 1000);
      return NextResponse.json({ error: "Demasiadas solicitudes" }, { status: 429, headers: { ...SIN_CACHE, "Retry-After": String(retryAfterSecs) } });
    }

    const acceso = await sitioDeLaVistaPrevia(payload, slug, delToken, 0);
    if (acceso === null) return NextResponse.json(VISTA_PREVIA_NO_VALIDA, { status: 401, headers: SIN_CACHE });

    const cuerpo = await leerCuerpoConTope(req, TOPE_DEL_CUERPO_EN_VIVO);
    if (cuerpo.estado === "grande") return NextResponse.json(DEMASIADO_GRANDE, { status: 413, headers: SIN_CACHE });
    const recibido = datosDelCuerpo(cuerpo.texto);
    if (recibido === undefined) return NextResponse.json(CUERPO_NO_VALIDO, { status: 400, headers: SIN_CACHE });

    return NextResponse.json(await armarContenidoEnVivo(payload, acceso, recibido.datos, ahora), { headers: SIN_CACHE });
  } catch (error: unknown) {
    // Nunca el mensaje: podría traer lo que escribió la persona.
    console.error("[POST /api/sitios/[slug]/vista-previa]", error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json(NO_SE_PUDO, { status: 500, headers: SIN_CACHE });
  }
}
