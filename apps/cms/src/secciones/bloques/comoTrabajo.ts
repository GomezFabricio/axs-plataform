import type { Block } from "payload";
import type { SeccionDeComoTrabajo } from "@axs/cms-client";
import type { ComoTrabajo } from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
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

/** El bloque de «Cómo trabajás» guardado, en la forma del contrato. */
export function aContratoComoTrabajo(bloque: ComoTrabajo, _contexto: ContextoDeArmado): SeccionDeComoTrabajo {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "comoTrabajo",
    variante: bloque.variante,
    copete: bloque.copete,
    titulo: bloque.titulo,
    pasos: (bloque.pasos ?? []).map((paso) => ({ numero: paso.numero, titulo: paso.titulo, descripcion: paso.descripcion })),
  };
}
