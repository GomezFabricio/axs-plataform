import type { Block } from "payload";
import { bloqueDe, campoTexto } from "./comunes";

/** Cómo trabajás, paso por paso. */
export const BLOQUE_COMO_TRABAJO: Block = bloqueDe("comoTrabajo", [
  campoTexto("copete", "Copete"),
  campoTexto("titulo", "Título"),
  {
    name: "pasos",
    type: "array",
    label: "Pasos",
    labels: { singular: "Paso", plural: "Pasos" },
    fields: [campoTexto("numero", "Número"), campoTexto("titulo", "Título"), campoTexto("descripcion", "Descripción")],
  },
]);
