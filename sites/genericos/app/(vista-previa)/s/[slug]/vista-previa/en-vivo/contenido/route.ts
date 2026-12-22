import { NextResponse } from "next/server";
import { ErrorCms, TOPE_DEL_CUERPO_EN_VIVO, armarVistaEnVivo, leerCuerpoConTope } from "@axs/cms-client";

// Copiado de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/en-vivo/contenido/route.ts` (DP16, D50), con el slug de la
// ruta interna `/s/<slug>/vista-previa/en-vivo/contenido`, a la que el proxy reescribe `/vista-previa/en-vivo/contenido` según el
// host, en lugar de uno fijo.

/**
 * POST /vista-previa/en-vivo/contenido
 *
 * Cuerpo `{ token, datos }`: el token de la vista al costado y lo que la persona tiene escrito sin guardar. Se lo reenvía al CMS
 * desde el servidor (`armarVistaEnVivo`) y devuelve el contenido armado. El navegador no habla con el CMS: sin CORS y sin cookies,
 * que Safari bloquea en un marco. El sitio no decide nada: el CMS juzga el token en cada pedido y el tope del cuerpo; acá solo se
 * corta lo que el CMS rechazaría de todos modos, para no pasarle un cuerpo enorme.
 *
 * **El slug sale de la ruta (el host) y de nada que traiga el cuerpo** (foco 6): lo que el mensaje diga de otro cliente o de otro
 * molde viaja dentro de `datos`, y el CMS lo reasigna al cliente y al molde guardados. Un token de otro sitio da 401.
 */

/** El largo máximo de un token que vale la pena reenviar: el de un token firmado de verdad mide unos 120. */
const LARGO_MAXIMO_DEL_TOKEN = 1024;

/** Nada de esto lo guarda ningún intermediario: es de una persona y de un momento. */
const SIN_CACHE = { "Cache-Control": "no-store" };

function error(estado: number, mensaje: string, reintentarEnSegundos?: number): NextResponse {
  const cabeceras: Record<string, string> = { ...SIN_CACHE };
  if (estado === 429 && reintentarEnSegundos !== undefined) cabeceras["Retry-After"] = String(reintentarEnSegundos);
  return NextResponse.json({ error: mensaje }, { status: estado, headers: cabeceras });
}

export async function POST(pedido: Request, { params }: { params: Promise<{ slug: string }> }): Promise<NextResponse> {
  const cuerpo = await leerCuerpoConTope(pedido, TOPE_DEL_CUERPO_EN_VIVO);
  if (cuerpo.estado === "grande") return error(413, "Los datos de la vista previa son demasiado grandes.");

  let recibido: unknown;
  try {
    recibido = JSON.parse(cuerpo.texto);
  } catch {
    return error(400, "Los datos de la vista previa no son válidos.");
  }
  const { token, datos } = typeof recibido === "object" && recibido !== null && !Array.isArray(recibido) ? (recibido as { token?: unknown; datos?: unknown }) : {};
  if (typeof token !== "string" || token === "" || token.length > LARGO_MAXIMO_DEL_TOKEN || datos === undefined) {
    return error(400, "Los datos de la vista previa no son válidos.");
  }

  const { slug } = await params;
  try {
    const contenido = await armarVistaEnVivo(slug, datos, { tokenDeVistaPrevia: token });
    if (contenido === null) return error(401, "Vista previa no válida");
    return NextResponse.json(contenido, { headers: SIN_CACHE });
  } catch (falla) {
    // Lo que el CMS dice de tamaño y de cantidad llega igual; el resto es un 502 sin detalles (podrían traer lo escrito).
    if (falla instanceof ErrorCms && (falla.estado === 413 || falla.estado === 429)) return error(falla.estado, "No se pudo armar la vista previa", falla.reintentarEnSegundos);
    return error(502, "No se pudo armar la vista previa");
  }
}
