import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErrorCms } from "@axs/cms-client";
import { origenDelPanel } from "@axs/secciones/panel";
import { VistaEnVivoGenerica } from "@/components/VistaEnVivoGenerica";
import { sitioGenericoConToken } from "@/lib/contenido";

// Copiado de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/en-vivo/page.tsx` (DP16, D50), con el slug de la ruta
// interna, a la que el proxy reescribe `/vista-previa/en-vivo` según el host.

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** El largo máximo de un token que vale la pena preguntarle al CMS: el de un token firmado de verdad mide unos 120. */
const LARGO_MAXIMO_DEL_TOKEN = 1024;

/**
 * GET /vista-previa/en-vivo?token=<token de vida larga del CMS>
 *
 * El sitio que el panel muestra al costado del formulario del editor y que cambia mientras se escribe (tarea 9b). Lo enmarca solo
 * el panel (`proxy.ts`). Le pide al CMS lo guardado del sitio del host con el token (el CMS lo juzga: firma, vencimiento, persona,
 * permiso y que el token sea de ese sitio) y lo dibuja; lo que se escribe sin guardar llega después, por mensajes del panel
 * (`VistaEnVivo`). Sin `URL_DEL_PANEL`, sin un token que parezca uno, con uno que el CMS rechaza, para un sitio que el CMS no
 * tiene o que es de un molde a medida, la página no existe: nada del contenido se ve.
 */
export default async function PaginaEnVivo({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const origen = origenDelPanel();
  const { token } = await searchParams;
  if (origen === undefined || typeof token !== "string" || token === "" || token.length > LARGO_MAXIMO_DEL_TOKEN) notFound();

  const { slug } = await params;
  let inicial;
  try {
    inicial = await sitioGenericoConToken(slug, token);
  } catch (error) {
    // El CMS dice que el token no vale (401) o que el sitio no existe (404): la página no existe. Cualquier otro error no se disfraza.
    if (error instanceof ErrorCms && (error.estado === 401 || error.estado === 404)) notFound();
    throw error;
  }
  if (inicial === null) notFound();
  return <VistaEnVivoGenerica inicial={inicial} token={token} origenDelPanel={origen} />;
}
