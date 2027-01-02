import type { Block } from "payload";
import { array, type ArrayFieldValidation } from "payload/shared";
import { PASOS_DE_COMO_PEDIR, type SeccionDeDecantsComoPedir } from "@axs/cms-client";
import type { DecantsComoPedir } from "../../../payload-types";
import { aBotonOpcional, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoBoton, campoTexto } from "../comunes";
import { aTextos, campoTextos } from "../deProductos";

const TEXTOS = ["mediosDePago", "zonaDeEntrega"] as const;

/**
 * Al publicar, unos pasos de una sección visible son exactamente tres (`required`, `minRows` y `maxRows`: la validación de Payload
 * de una lista). Una sección oculta puede quedar a medio cargar y no frena la publicación del resto, como la foto de una sección
 * de catálogo: lo oculto no se publica.
 */
const validarLosPasos: ArrayFieldValidation = (valor, opciones) => {
  const bloque = opciones.blockData as Record<string, unknown> | undefined;
  return bloque?.["visible"] === false ? true : array(valor, opciones);
};

/**
 * «Cómo pedir» (sección 8.2 del diseño del sitio de decants): los tres pasos del brief y, cuando están, los medios de pago y la
 * zona de entrega (pendientes del cliente: sin ellos no se dibuja esa fila). Exactamente tres pasos: `required`, `minRows` y
 * `maxRows` de 3. Como toda lista que pide Payload, se valida al publicar y no en un borrador, y solo si la sección se ve.
 */
export const BLOQUE_DECANTS_COMO_PEDIR: Block = bloqueDe("decantsComoPedir", [
  campoTexto("titulo", "Título", 60),
  {
    name: "pasos",
    type: "array",
    label: "Pasos",
    labels: { singular: "Paso", plural: "Pasos" },
    required: true,
    minRows: PASOS_DE_COMO_PEDIR,
    maxRows: PASOS_DE_COMO_PEDIR,
    validate: validarLosPasos,
    admin: { description: `Son ${PASOS_DE_COMO_PEDIR}, en el orden en que se ven.` },
    fields: [campoTexto("titulo", "Título", 40), campoTexto("texto", "Texto", 140)],
  },
  campoTexto("mediosDePago", "Medios de pago", 120, { obligatorio: false, descripcion: "Si lo dejás vacío, esa fila no se ve." }),
  campoTexto("zonaDeEntrega", "Zona de entrega", 120, { obligatorio: false, descripcion: "Si lo dejás vacía, esa fila no se ve." }),
  campoTextos(TEXTOS),
  campoBoton("boton", true, 28),
]);

/** Los pasos guardados, en la forma del contrato. Un dato o un botón sin completar es `null`. */
export function aContratoDecantsComoPedir(bloque: DecantsComoPedir, _contexto: ContextoDeArmado): SeccionDeDecantsComoPedir {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "decantsComoPedir",
    variante: bloque.variante,
    titulo: bloque.titulo,
    pasos: (bloque.pasos ?? []).map((paso) => ({ titulo: paso.titulo, texto: paso.texto })),
    mediosDePago: bloque.mediosDePago || null,
    zonaDeEntrega: bloque.zonaDeEntrega || null,
    textos: aTextos(bloque.textos, TEXTOS),
    boton: aBotonOpcional(bloque.boton),
  };
}
