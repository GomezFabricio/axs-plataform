import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import type { DocumentoLegal } from "@axs/cms-client";
import { AxsDocumentoLegal } from "@/components/vidriera/AxsDocumentoLegal";
import { AxsFormularioDeArrepentimiento } from "@/components/vidriera/AxsFormularioDeArrepentimiento";
import {
  AIRE_DE_SECCION_ABAJO,
  CABEZA_DE_PAGINA,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  COLUMNAS_DE_LA_GRILLA,
  CONTENEDOR,
  DEBAJO_DE_LA_INTRO,
  TITULO_DE_PAGINA,
} from "@/components/vidriera/clases";
import { accionDelFormularioDeArrepentimiento, comprobarElContactoDeAxs, plazoDeArrepentimiento } from "@/lib/arrepentimiento";
import { leerVidriera } from "@/lib/contenido";
import { completarMarcas } from "@/lib/marcas";
import { metadatosSinElCms, tituloConLaMarca } from "@/lib/metadatos";
import { seccionDe } from "@/lib/paginas";
import { leerPrecios } from "@/lib/precios";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

// El botón de arrepentimiento (`RUTA_DEL_ARREPENTIMIENTO`, tarea 12b, sección 15 del diseño). Vive en el grupo `(marco)` del 6, con su
// cabecera y su pie, y no en `(vidriera)`: se dibuja aunque el CMS no responda. Lo que necesita para andar es del código (los textos, el
// destino del formulario); lo que pide al CMS es optativo: el documento `arrepentimiento` de `axsLegales`, que va debajo, y el plazo de
// arrepentimiento, que llega con los precios. Se arma como las páginas de la vidriera y se revalida cada 60 segundos (DP7).

export const revalidate = 60;

const T = TEXTOS_DEL_SITIO.formularioDeArrepentimiento;
const ID_DEL_TITULO = "arrepentimiento-titulo";

/** Los metadatos no le piden nada al CMS (D48): el título y la descripción son del código, con la marca (D109 c) y tal cual (D89). */
export async function generateMetadata(): Promise<Metadata> {
  return metadatosSinElCms({ titulo: tituloConLaMarca(T.titulo, TEXTOS_DEL_SITIO.marca), descripcion: T.descripcion, ruta: RUTA_DEL_ARREPENTIMIENTO }, TEXTOS_DEL_SITIO.marca);
}

/**
 * El documento `arrepentimiento` de lo publicado, o `null` si el CMS falla, si el sitio está `noDisponible` o si `axsLegales` no lo trae:
 * en los tres casos la página queda con el formulario y sus textos del código. La falla queda en el registro, sin el detalle.
 */
async function documentoDelArrepentimiento(): Promise<DocumentoLegal | null> {
  try {
    const lectura = await leerVidriera();
    if (lectura.estado === "noDisponible") return null;
    return seccionDe(lectura.contenido, "axsLegales")?.documentos.find(({ documento }) => documento === "arrepentimiento") ?? null;
  } catch (error) {
    // Lo que Next lanza para sí mismo mientras arma la página sigue de largo.
    unstable_rethrow(error);
    console.error("La página del arrepentimiento no pudo leer el contenido: se dibuja el formulario solo.");
    return null;
  }
}

/**
 * Arriba, el título y una fila de la grilla como las de un documento legal: a la izquierda el plazo y qué hacer, a la derecha el formulario
 * (D102). Debajo, si llega, el documento, con el mismo plazo en su marca `{plazo}`. Con el documento, la sección no suma su aire de abajo:
 * el grupo `(marco)` no carga la regla de `vidriera.css` que deja un solo aire entre dos secciones `base`, y el documento ya trae el suyo.
 */
export default async function PaginaDelArrepentimiento() {
  // Con la señal de indexar, el correo y el WhatsApp de ejemplo no se publican: el build de producción falla acá (D112).
  comprobarElContactoDeAxs();
  const [documento, precios] = await Promise.all([documentoDelArrepentimiento(), leerPrecios()]);
  const plazo = plazoDeArrepentimiento(precios?.diasDeArrepentimiento);
  return (
    <>
      <section aria-labelledby={ID_DEL_TITULO} data-fondo="base" className={documento === null ? `${CABEZA_DE_PAGINA} ${AIRE_DE_SECCION_ABAJO}` : CABEZA_DE_PAGINA}>
        <div className={CONTENEDOR}>
          <h1 id={ID_DEL_TITULO} className={TITULO_DE_PAGINA}>
            {T.titulo}
          </h1>
          <div className={`${COLUMNAS_DE_LA_GRILLA} ${DEBAJO_DE_LA_INTRO} items-start border-t border-[var(--borde)] pt-[clamp(28px,3.4vw,44px)]`}>
            <div className={`${COLUMNA_ANGOSTA_A_LA_IZQUIERDA} max-w-[56ch] max-[1080px]:mb-8`}>
              <p className="m-0 text-[1.1875rem] leading-relaxed font-medium text-pretty text-[var(--texto)]">{completarMarcas(T.plazo, { plazo })}</p>
              <p className="mt-4 mb-0 text-[1.0625rem] leading-relaxed text-pretty text-[var(--texto-secundario)]">{T.instrucciones}</p>
            </div>
            <div className={COLUMNA_ANCHA_A_LA_DERECHA}>
              <AxsFormularioDeArrepentimiento accion={accionDelFormularioDeArrepentimiento()} etiquetadoPor={ID_DEL_TITULO} />
            </div>
          </div>
        </div>
      </section>
      {documento === null ? null : <AxsDocumentoLegal documento={documento} nivel={2} valores={{ plazo }} />}
    </>
  );
}
