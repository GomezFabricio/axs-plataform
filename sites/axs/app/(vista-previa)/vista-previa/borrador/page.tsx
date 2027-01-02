import type { Metadata } from "next";
import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { ErrorCms, obtenerSitio, type ContenidoDeSitio } from "@axs/cms-client";
import { VistaDelBorrador } from "@/components/VistaDelBorrador";
import { opcionesDelCms } from "@/lib/cms";
import { leerOpcionesDelAlta } from "@/lib/contenido";
import { leerPrecios } from "@/lib/precios";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { COOKIE_DE_VISTA_PREVIA, RUTA_PARA_CERRAR_LA_VISTA_PREVIA } from "@/lib/vistaPrevia";

// La pestaña de la vista previa (B3, D64): la que abre el botón «Vista previa» del panel, después de que `/vista-previa` aceptó el token.
// Hace lo que en decants hace `lib/contenido.ts` (`contenidoParaMostrar`, de donde sale la lógica), pero solo acá: las páginas de la
// vidriera no leen el modo borrador y siguen estáticas.

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Se arma en cada pedido, nunca al construir: sin el modo borrador la página lleva a cerrar sin leer la cookie, y Next la armaba entonces
 * como una página estática que siempre redirige (se veía el borrador solo porque la cookie del modo borrador salta la caché).
 */
export const dynamic = "force-dynamic";

/**
 * El borrador con el token de la cookie. **Nunca dibuja lo publicado en nombre del borrador:** sin el modo borrador o sin la cookie (venció
 * con el token), o si el CMS dice 401 (el token venció o la persona perdió el permiso), lleva a `/vista-previa/cerrar`, que apaga el modo y
 * explica qué pasó. El sitio no decide qué permite el token: el CMS lo vuelve a juzgar en cada pedido. Cualquier otro error no se disfraza.
 */
async function borradorDeLaPestana(): Promise<ContenidoDeSitio> {
  const token = (await draftMode()).isEnabled ? (await cookies()).get(COOKIE_DE_VISTA_PREVIA)?.value : undefined;
  if (token === undefined || token === "") redirect(RUTA_PARA_CERRAR_LA_VISTA_PREVIA);
  try {
    return await obtenerSitio(SLUG_DEL_SITIO, { ...opcionesDelCms(), tokenDeVistaPrevia: token });
  } catch (error) {
    if (!(error instanceof ErrorCms && error.estado === 401)) throw error;
  }
  redirect(RUTA_PARA_CERRAR_LA_VISTA_PREVIA);
}

/**
 * Todas las secciones visibles del borrador, una debajo de otra, cada una con el componente de su página, con los precios y las opciones
 * del alta que se leen en el servidor (sección 20 del diseño).
 */
export default async function PestanaDelBorrador() {
  const contenido = await borradorDeLaPestana();
  const [precios, opciones] = await Promise.all([leerPrecios(), leerOpcionesDelAlta()]);
  return <VistaDelBorrador contenido={contenido} precios={precios} opciones={opciones} />;
}
