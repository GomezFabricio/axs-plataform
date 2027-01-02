import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErrorCms, obtenerSitio } from "@axs/cms-client";
import { origenDelPanel } from "@axs/secciones/panel";
import { VistaEnVivoDeCasaBenitez } from "@/components/VistaEnVivoDeCasaBenitez";
import { SLUG_DEL_SITIO } from "@/lib/sitio";

// Copiado de `sites/influencers/sabrina/app/(vista-previa)/vista-previa/en-vivo/page.tsx` (D36).

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** El largo máximo de un token que vale la pena preguntarle al CMS: el de un token firmado de verdad mide unos 120. */
const LARGO_MAXIMO_DEL_TOKEN = 1024;

/**
 * GET /vista-previa/en-vivo?token=<token de vida larga del CMS>
 *
 * El sitio que el panel muestra al costado del formulario del editor y que cambia mientras se escribe (DP26). Lo enmarca solo el
 * panel (`proxy.ts`). Le pide al CMS lo guardado con el token (el CMS lo juzga: firma, vencimiento, persona y permiso) y lo dibuja; lo
 * que se escribe sin guardar llega después, por mensajes del panel (`VistaEnVivo`). Sin `URL_DEL_PANEL`, sin un token que parezca uno
 * o con uno que el CMS rechaza, la página no existe: nada del contenido se ve.
 */
export default async function PaginaEnVivo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const origen = origenDelPanel();
  const { token } = await searchParams;
  if (origen === undefined || typeof token !== "string" || token === "" || token.length > LARGO_MAXIMO_DEL_TOKEN) notFound();

  let inicial;
  try {
    inicial = await obtenerSitio(SLUG_DEL_SITIO, { tokenDeVistaPrevia: token });
  } catch (error) {
    // El CMS dice que el token no vale: la página no existe. Cualquier otro error no se disfraza.
    if (error instanceof ErrorCms && error.estado === 401) notFound();
    throw error;
  }
  return <VistaEnVivoDeCasaBenitez inicial={inicial} token={token} origenDelPanel={origen} />;
}
