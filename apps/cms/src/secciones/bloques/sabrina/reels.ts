import type { Block } from "payload";
import { bloqueDe, campoAccion, campoImagen, campoTexto, campoVideo } from "../comunes";

/**
 * Cantidad máxima de reels de la sección. Pasa a ser un parámetro del panel de Axs cuando ese panel
 * exista (README de la pasarela de reels, sección Parámetros).
 */
export const MAXIMO_DE_REELS = 8;

/**
 * Los reels: videos que se ven de a uno. La sección es opcional: sin reels cargados, el sitio no la
 * muestra. La acción de cada reel es opcional y solo abre un enlace (el reel completo, por ejemplo
 * en Instagram).
 */
export const BLOQUE_SABRINA_REELS: Block = bloqueDe("sabrinaReels", [
  campoTexto("titulo", "Título", 60, { obligatorio: false }),
  campoTexto("copete", "Copete", 170, { obligatorio: false }),
  {
    name: "reels",
    type: "array",
    label: "Reels",
    labels: { singular: "Reel", plural: "Reels" },
    maxRows: MAXIMO_DE_REELS,
    admin: { description: `Hasta ${MAXIMO_DE_REELS} reels. El sitio los muestra de a uno, en este orden.` },
    fields: [
      campoTexto("titulo", "Título", 70),
      campoTexto("descripcion", "Descripción", 160, { obligatorio: false }),
      campoVideo(),
      // Se llama `imagen` como las demás fotos del sitio: así hereda el filtro por cliente y lo
      // encuentra la guardia de archivos en uso (D6 de la pasarela de reels).
      {
        ...campoImagen(),
        label: "Portada",
        admin: {
          description:
            "Se ve antes de que arranque el video y cuando no se puede reproducir. Formatos: JPG, PNG, WebP o AVIF.",
        },
      },
      campoAccion("accion", ["enlace"], false),
    ],
  },
]);
