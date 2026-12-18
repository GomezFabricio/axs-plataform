import type { Block } from "payload";
import { REDES, type Red, type SeccionDeContenidos } from "@axs/cms-client";
import type { Contenidos } from "../../payload-types";
import { aAccion, aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoAccion, campoFotoDeCatalogo, campoTexto } from "./comunes";

/** Cuántas piezas entran en la sección (diseño, sección 8.6). */
export const MAXIMO_DE_PIEZAS = 8;

const ETIQUETAS_DE_RED: Readonly<Record<Red, string>> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", otra: "Otra" };

/**
 * Sus mejores publicaciones (diseño, sección 8.6): la portada, el título y la red de cada una, con un enlace a la
 * publicación. El sitio no aloja los videos: solo lleva a verlos.
 */
export const BLOQUE_CONTENIDOS: Block = bloqueDe("contenidos", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  {
    name: "piezas",
    type: "array",
    label: "Publicaciones",
    labels: { singular: "Publicación", plural: "Publicaciones" },
    maxRows: MAXIMO_DE_PIEZAS,
    admin: { description: `Hasta ${MAXIMO_DE_PIEZAS} publicaciones, en el orden en que se ven.` },
    fields: [
      { ...campoFotoDeCatalogo("portada"), label: "Portada", admin: { description: "Una foto vertical de la publicación. Formatos: JPG, PNG, WebP o AVIF." } },
      campoTexto("titulo", "Título", 60),
      {
        name: "red",
        type: "select",
        label: "Red",
        required: true,
        options: REDES.map((red) => ({ label: ETIQUETAS_DE_RED[red], value: red })),
      },
      campoAccion("accion", ["enlace"]),
    ],
  },
]);

/** Los contenidos guardados, en la forma del contrato. Una pieza sin enlace queda con la acción nula y la rechaza el contrato. */
export function aContratoContenidos(bloque: Contenidos, contexto: ContextoDeArmado): SeccionDeContenidos {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "contenidos",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    piezas: (bloque.piezas ?? []).map((pieza) => ({
      portada: aMedioOSilueta(pieza.portada, contexto),
      titulo: pieza.titulo,
      red: pieza.red,
      accion: aAccion(pieza.accion) as SeccionDeContenidos["piezas"][number]["accion"],
    })),
  };
}
