import type { Block } from "payload";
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
