import type { Block } from "payload";
import { bloqueDe, campoTexto } from "./comunes";

/** Cómo trabajás, paso por paso. */
export const BLOQUE_COMO_TRABAJO: Block = bloqueDe("comoTrabajo", [
  campoTexto("copete", "Copete", 30),
  campoTexto("titulo", "Título", 80),
  {
    name: "pasos",
    type: "array",
    label: "Pasos",
    labels: { singular: "Paso", plural: "Pasos" },
    fields: [campoTexto("numero", "Número", 10), campoTexto("titulo", "Título", 90), campoTexto("descripcion", "Descripción", 240)],
  },
]);
