import type { Block } from "payload";
import {
  MAXIMO_DE_EJEMPLOS_A_MEDIDA,
  MAXIMO_DE_PUNTOS_A_MEDIDA,
  MINIMO_DE_EJEMPLOS_A_MEDIDA,
  MINIMO_DE_PUNTOS_A_MEDIDA,
  type SeccionDeAxsAMedida,
} from "@axs/cms-client";
import type { AxsAMedida } from "../../../payload-types";
import { aMedioOSilueta, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoFotoDeCatalogo, campoTexto } from "../comunes";
import { aCierreDePagina, aEjemplos, aSeo, campoCierreDePagina, campoEjemplos, campoSeo, listaDeAxs } from "./comunes";

/**
 * «A medida» (sección 8.5 del diseño del sitio de Axs): cómo es el encargo, los ejemplos, el plazo y el botón al alta con el plan a
 * medida. Es dueña de la página `/a-medida`, así que lleva su `seo`, su entrada del menú y su cierre (opcional, D3 del cierre). El pago
 * inicial y sus cuotas salen de los precios, con los textos de «Planes». La foto, los puntos y los ejemplos se piden solo si la sección
 * se ve: nace oculta sin ellos.
 */
export const BLOQUE_AXS_A_MEDIDA: Block = bloqueDe("axsAMedida", [
  campoTexto("titulo", "Título", 60),
  campoTexto("texto", "Texto", 200),
  campoTexto("etiquetaDelMenu", "Texto del menú", 20, { descripcion: "Lo que dice el menú de la cabecera para llegar a esta página." }),
  campoFotoDeCatalogo("imagen"),
  listaDeAxs({
    nombre: "puntos",
    etiqueta: "Puntos del encargo",
    singular: "Punto",
    plural: "Puntos",
    minimo: MINIMO_DE_PUNTOS_A_MEDIDA,
    maximo: MAXIMO_DE_PUNTOS_A_MEDIDA,
    descripcion: `De ${MINIMO_DE_PUNTOS_A_MEDIDA} a ${MAXIMO_DE_PUNTOS_A_MEDIDA}, en el orden en que se ven: cómo es el encargo, paso a paso.`,
    campos: [campoTexto("titulo", "Título", 60), campoTexto("texto", "Texto", 200)],
  }),
  campoEjemplos(MINIMO_DE_EJEMPLOS_A_MEDIDA, MAXIMO_DE_EJEMPLOS_A_MEDIDA),
  campoTexto("plazo", "Plazo de entrega", 120, { descripcion: "Por ejemplo «Lo entregamos en 15 días desde que nos mandás tu material.»." }),
  campoTexto("textoDelBoton", "Texto del botón", 30, { descripcion: "Lleva al alta con el plan a medida." }),
  campoTexto("textoDelEnlace", "Texto del enlace del resumen", 40, { descripcion: "El enlace del resumen del inicio a la página de «A medida»." }),
  campoCierreDePagina("Lleva al alta con el plan a medida."),
  campoSeo(),
]);

/** «A medida» guardado, en la forma del contrato. */
export function aContratoAxsAMedida(bloque: AxsAMedida, contexto: ContextoDeArmado): SeccionDeAxsAMedida {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsAMedida",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    etiquetaDelMenu: bloque.etiquetaDelMenu,
    seo: aSeo(bloque.seo, contexto),
    imagen: aMedioOSilueta(bloque.imagen, contexto),
    puntos: (bloque.puntos ?? []).map((punto) => ({ titulo: punto.titulo, texto: punto.texto })),
    ejemplos: aEjemplos(bloque.ejemplos, contexto),
    plazo: bloque.plazo,
    textoDelBoton: bloque.textoDelBoton,
    textoDelEnlace: bloque.textoDelEnlace,
    cierre: aCierreDePagina(bloque.cierre),
  };
}
