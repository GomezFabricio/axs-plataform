import type { Block, TextareaField } from "payload";
import {
  CANTIDAD_DE_DOCUMENTOS_LEGALES,
  CLAVES_DE_DOCUMENTO_LEGAL,
  MAXIMO_DE_APARTADOS_LEGALES,
  MINIMO_DE_APARTADOS_LEGALES,
  type ClaveDeDocumentoLegal,
  type SeccionDeAxsLegales,
} from "@axs/cms-client";
import type { AxsLegales } from "../../../payload-types";
import { diaDeCalendario } from "../../contrato/promocion";
import type { ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoTexto } from "../comunes";
import { listaDeAxs } from "./comunes";

/** Cómo se llama cada documento en el panel. */
const ETIQUETAS_DE_DOCUMENTO = { privacidad: "Política de privacidad", arrepentimiento: "Botón de arrepentimiento" } as const satisfies Record<ClaveDeDocumentoLegal, string>;

/** El largo máximo del texto de un apartado: alcanza para varios párrafos de un documento legal. */
const MAXIMO_DEL_TEXTO_DE_UN_APARTADO = 3000;

/** Un texto de varias líneas: cada línea en blanco separa un párrafo. Obligatorio, con su tope (la regla de cada guardado lo hace cumplir también en un borrador). */
function campoTextoLargo(nombre: string, etiqueta: string, maximo: number, descripcion: string): TextareaField {
  return { name: nombre, type: "textarea", label: etiqueta, maxLength: maximo, required: true, admin: { description: descripcion } };
}

/**
 * Los textos legales (sección 8.8 del diseño del sitio de Axs): la política de privacidad y el texto del arrepentimiento, uno de cada
 * uno. Cada documento tiene su título, el día de su última revisión (se ve arriba) y de 1 a 30 apartados con texto plano: sin HTML.
 * Cada uno se dibuja solo en su página. Son textos que revisa un abogado, y por eso no se escriben en el código ni cambian con la
 * plantilla. Las condiciones de contratación no están acá: son del alta. Las listas se piden solo si la sección se ve (D64).
 */
export const BLOQUE_AXS_LEGALES: Block = bloqueDe("axsLegales", [
  listaDeAxs({
    nombre: "documentos",
    etiqueta: "Documentos",
    singular: "Documento",
    plural: "Documentos",
    minimo: CANTIDAD_DE_DOCUMENTOS_LEGALES,
    maximo: CANTIDAD_DE_DOCUMENTOS_LEGALES,
    descripcion: "Son dos, uno por documento. Cada uno se ve en su página.",
    campos: [
      {
        name: "documento",
        type: "select",
        label: "Documento",
        required: true,
        options: CLAVES_DE_DOCUMENTO_LEGAL.map((clave) => ({ label: ETIQUETAS_DE_DOCUMENTO[clave], value: clave })),
      },
      campoTexto("titulo", "Título", 80),
      {
        name: "actualizadoEl",
        type: "date",
        label: "Actualizado el",
        required: true,
        admin: { description: "El día de la última revisión. Se ve arriba del documento.", date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } },
      },
      listaDeAxs({
        nombre: "apartados",
        etiqueta: "Apartados",
        singular: "Apartado",
        plural: "Apartados",
        minimo: MINIMO_DE_APARTADOS_LEGALES,
        maximo: MAXIMO_DE_APARTADOS_LEGALES,
        descripcion: `De ${MINIMO_DE_APARTADOS_LEGALES} a ${MAXIMO_DE_APARTADOS_LEGALES}, en el orden en que se leen.`,
        campos: [
          campoTexto("titulo", "Título", 80, { obligatorio: false, descripcion: "Opcional. Si lo dejás vacío, el apartado sigue al anterior sin título." }),
          campoTextoLargo(
            "texto",
            "Texto",
            MAXIMO_DEL_TEXTO_DE_UN_APARTADO,
            "Texto plano, sin formato. Cada línea en blanco separa un párrafo. En el documento del arrepentimiento se puede usar {plazo}: la página lo cambia por el plazo de los parámetros de cobros (por ejemplo «10 días corridos»).",
          ),
        ],
      }),
    ],
  }),
]);

/** Los legales guardados, en la forma del contrato. Un apartado sin título llega con el título nulo. */
export function aContratoAxsLegales(bloque: AxsLegales, _contexto: ContextoDeArmado): SeccionDeAxsLegales {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsLegales",
    variante: bloque.variante,
    documentos: (bloque.documentos ?? []).map((documento) => ({
      documento: documento.documento,
      titulo: documento.titulo,
      // Sin día, sale vacío y el contrato lo rechaza (`z.iso.date()`): en lo publicado es un contenido inválido y en la vista previa, una sección incompleta.
      actualizadoEl: (documento.actualizadoEl ? diaDeCalendario(documento.actualizadoEl) : null) ?? "",
      apartados: (documento.apartados ?? []).map((apartado) => ({ titulo: apartado.titulo || null, texto: apartado.texto })),
    })),
  };
}
