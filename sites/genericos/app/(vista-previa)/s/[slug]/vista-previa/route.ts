import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { ErrorCms } from "@axs/cms-client";
import { sitioGenericoConToken } from "@/lib/contenido";
import { apagarLaVistaPrevia, COOKIE_DE_VISTA_PREVIA, RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA } from "@/lib/vistaPrevia";

// Copiado de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/route.ts` (DP16, D50), con el slug del host (la ruta
// interna `/s/<slug>/vista-previa`, a la que el proxy reescribe `/vista-previa`) en lugar de uno fijo.

/**
 * GET /vista-previa?token=<token del CMS>
 *
 * Entrada de la vista previa del borrador (sección 10 del diseño): el botón «Vista previa» del panel abre esta dirección, en el
 * subdominio del sitio. Le pregunta al CMS si el token vale para el slug de ese host (pidiéndole el contenido con él) y solo
 * entonces enciende el modo borrador de Next y guarda el token en una cookie `httpOnly` sin `Domain`, y redirige a la portada. Un
 * token que no vale (también el de otro sitio: el CMS responde 401), que es de un sitio a medida o que ni se puede preguntar, no
 * enciende nada y lleva a la página que explica que la vista previa venció o no se pudo abrir (no a lo publicado, como si nada).
 *
 * Redirige siempre a `/` o a esa página, nunca a una dirección que venga en el pedido ni a `/s/<slug>/...`, que el proxy rechaza.
 * El token no se guarda en ninguna dirección después de este paso: queda en la cookie.
 */

/** El largo máximo de un token que vale la pena preguntarle al CMS: el de un token firmado de verdad mide unos 120. */
const LARGO_MAXIMO_DEL_TOKEN = 1024;

/** Lo que dura la cookie si el vencimiento del token no se puede leer: la vida de un token de vista previa. */
const VIDA_POR_OMISION_EN_SEGUNDOS = 10 * 60;

/** Lo máximo que dura la cookie, aunque el token diga más: ningún token de vista previa vive tanto. */
const VIDA_MAXIMA_EN_SEGUNDOS = 24 * 60 * 60;

/**
 * Cuánto le queda al token, leído de sus datos (la primera parte, sin la firma). No se verifica nada acá: solo
 * decide hasta cuándo se guarda la cookie, y el CMS vuelve a juzgar el token en cada pedido.
 */
function segundosQueLeQuedanA(token: string): number {
  try {
    const datos: unknown = JSON.parse(Buffer.from(token.split(".")[0] ?? "", "base64url").toString("utf8"));
    const vence = typeof datos === "object" && datos !== null ? (datos as Record<string, unknown>)["vence"] : undefined;
    if (typeof vence !== "number" || !Number.isFinite(vence)) return VIDA_POR_OMISION_EN_SEGUNDOS;
    return Math.min(VIDA_MAXIMA_EN_SEGUNDOS, Math.max(0, Math.floor((vence - Date.now()) / 1000)));
  } catch {
    return VIDA_POR_OMISION_EN_SEGUNDOS;
  }
}

/** Lo que de un error se puede escribir en el registro: su tipo y, si es del CMS, su estado. Nunca su mensaje. */
function descripcionDelError(error: unknown): string {
  if (error instanceof ErrorCms) return `${error.name} ${error.estado}`;
  return error instanceof Error ? error.name : "error desconocido";
}

/**
 * La vista previa no se pudo abrir (sin token, un token que el CMS no acepta o un CMS que no responde): se sale de
 * cualquier vista previa que hubiera quedado abierta y se lleva a la página que explica qué pasó y cómo se abre de
 * nuevo. Nunca se cae a la portada publicada como si nada: quien apretó «Vista previa» tiene que enterarse.
 */
async function noSePudoAbrir(): Promise<never> {
  await apagarLaVistaPrevia();
  redirect(RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA);
}

export async function GET(pedido: Request, { params }: { params: Promise<{ slug: string }> }): Promise<never> {
  const token = new URL(pedido.url).searchParams.get("token") ?? "";
  if (token === "" || token.length > LARGO_MAXIMO_DEL_TOKEN) await noSePudoAbrir();

  const { slug } = await params;
  let acepta = false;
  try {
    acepta = (await sitioGenericoConToken(slug, token)) !== null;
  } catch (error) {
    // Un token que no vale y un CMS que no responde dan lo mismo: no se enciende nada. Pero una falla que no es del token (el CMS
    // caído, un 500, un contrato que ya no se cumple) deja rastro: sin él, «la vista previa venció» tapa un defecto. Solo el tipo y el
    // estado: ni el token ni el mensaje, que puede traer lo que el cliente escribió. Que el token no valga (401) o que el sitio no
    // exista (404) es lo esperable y no se registra.
    if (!(error instanceof ErrorCms && (error.estado === 401 || error.estado === 404))) console.error(`[vista previa] no se pudo preguntarle al CMS por el token: ${descripcionDelError(error)}`);
  }

  // `redirect` lanza: la redirección va fuera del `try` y no la atrapa su `catch`.
  if (!acepta) await noSePudoAbrir();

  (await draftMode()).enable();
  (await cookies()).set(COOKIE_DE_VISTA_PREVIA, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: segundosQueLeQuedanA(token),
  });
  redirect("/");
}
