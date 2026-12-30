import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { obtenerSitio } from "@axs/cms-client";
import { opcionesDelCms } from "@/lib/cms";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { CAMINO_DE_LA_VISTA_PREVIA, COOKIE_DE_VISTA_PREVIA, RUTA_DE_LA_PESTANA, RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA, apagarLaVistaPrevia } from "@/lib/vistaPrevia";

// Copiado de `sites/perfumerias/decants/app/(vista-previa)/vista-previa/route.ts` (D23, D57), con la dirección del CMS de `opcionesDelCms`,
// la cookie solo debajo de `/vista-previa` (D113) y la redirección a la pestaña, no al inicio (B3, D64).

/**
 * GET /vista-previa?token=<token del CMS>
 *
 * Entrada de la vista previa del borrador en una pestaña (sección 20 del diseño): el botón «Vista previa» del panel abre esta dirección. Le
 * pregunta al CMS si el token vale (pidiéndole el contenido con él) y solo entonces enciende el modo borrador de Next, guarda el token en
 * una cookie `httpOnly` y lleva a la pestaña (`/vista-previa/borrador`), que dibuja el borrador. Un token que no vale, o que ni se puede
 * preguntar, no enciende nada y lleva a la página que explica que la vista previa venció o no se pudo abrir (no a lo publicado, como si
 * nada).
 *
 * Redirige siempre a la pestaña o a esa página, nunca a una dirección que venga en el pedido ni al inicio, que es lo publicado: las páginas
 * de la vidriera no leen el modo borrador (D64). El token no se guarda en ninguna dirección después de este paso: queda en la cookie.
 */

/** El largo máximo de un token que vale la pena preguntarle al CMS: el de un token firmado de verdad mide unos 120. */
const LARGO_MAXIMO_DEL_TOKEN = 1024;

/** Lo que dura la cookie si el vencimiento del token no se puede leer: la vida de un token de vista previa. */
const VIDA_POR_OMISION_EN_SEGUNDOS = 10 * 60;

/** Lo máximo que dura la cookie, aunque el token diga más: ningún token de vista previa vive tanto. */
const VIDA_MAXIMA_EN_SEGUNDOS = 24 * 60 * 60;

/**
 * Cuánto le queda al token, leído de sus datos (la primera parte, sin la firma). No se verifica nada acá: solo decide hasta cuándo se
 * guarda la cookie, y el CMS vuelve a juzgar el token en cada pedido.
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

/**
 * La vista previa no se pudo abrir (sin token, un token que el CMS no acepta o un CMS que no responde): se sale de cualquier vista previa
 * que hubiera quedado abierta y se lleva a la página que explica qué pasó y cómo se abre de nuevo. Quien apretó «Vista previa» tiene que
 * enterarse.
 */
async function noSePudoAbrir(): Promise<never> {
  await apagarLaVistaPrevia();
  redirect(RUTA_DE_LA_VISTA_PREVIA_QUE_NO_ESTA);
}

export async function GET(pedido: Request): Promise<never> {
  const token = new URL(pedido.url).searchParams.get("token") ?? "";
  if (token === "" || token.length > LARGO_MAXIMO_DEL_TOKEN) await noSePudoAbrir();

  let acepta = false;
  try {
    await obtenerSitio(SLUG_DEL_SITIO, { ...opcionesDelCms(), tokenDeVistaPrevia: token });
    acepta = true;
  } catch {
    // Un token que no vale y un CMS que no responde dan lo mismo: no se enciende nada.
  }

  // `redirect` lanza: la redirección va fuera del `try` y no la atrapa su `catch`.
  if (!acepta) await noSePudoAbrir();

  (await draftMode()).enable();
  (await cookies()).set(COOKIE_DE_VISTA_PREVIA, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: CAMINO_DE_LA_VISTA_PREVIA,
    maxAge: segundosQueLeQuedanA(token),
  });
  redirect(RUTA_DE_LA_PESTANA);
}
