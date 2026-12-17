import type { Block } from "payload";
import type { SeccionDeFaq } from "@axs/cms-client";
import type { Faq } from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoTexto } from "./comunes";

/** Preguntas y respuestas. Las dos variantes muestran las mismas preguntas: una plegada, otra abierta. */
export const BLOQUE_FAQ: Block = bloqueDe("faq", [
  campoTexto("titulo", "Título", 40),
  {
    name: "items",
    type: "array",
    label: "Preguntas",
    labels: { singular: "Pregunta", plural: "Preguntas" },
    fields: [campoTexto("pregunta", "Pregunta", 90), campoTexto("respuesta", "Respuesta", 280)],
  },
]);

/** El bloque de preguntas guardado, en la forma del contrato. */
export function aContratoFaq(bloque: Faq, _contexto: ContextoDeArmado): SeccionDeFaq {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "faq",
    variante: bloque.variante,
    titulo: bloque.titulo,
    items: (bloque.items ?? []).map((item) => ({ pregunta: item.pregunta, respuesta: item.respuesta })),
  };
}
