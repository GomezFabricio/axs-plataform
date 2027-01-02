import type { Block } from "payload";
import type { SeccionDeCifras } from "@axs/cms-client";
import type { Cifras } from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoIcono, campoTexto } from "./comunes";

/** Cuántas cifras entran en la sección (diseño, sección 8.4). */
export const MAXIMO_DE_CIFRAS = 5;

/**
 * Los números que una marca pregunta antes de contratar (diseño, sección 8.4). El valor es un texto: el creador lo
 * escribe como lo dice («12,8 mil»). El ícono de cada cifra es opcional.
 */
export const BLOQUE_CIFRAS: Block = bloqueDe("cifras", [
  campoTexto("titulo", "Título", 60, { obligatorio: false }),
  {
    name: "cifras",
    type: "array",
    label: "Cifras",
    labels: { singular: "Cifra", plural: "Cifras" },
    maxRows: MAXIMO_DE_CIFRAS,
    admin: { description: `Hasta ${MAXIMO_DE_CIFRAS} cifras, en el orden en que se ven.` },
    fields: [
      campoTexto("valor", "Valor", 12, { descripcion: "Como lo decís vos. Ej: 12,8 mil" }),
      campoTexto("etiqueta", "Qué cuenta", 60),
      { ...campoIcono(), required: false },
    ],
  },
  campoTexto("nota", "Nota", 120, { obligatorio: false, descripcion: "Por ejemplo, de cuándo son los datos." }),
]);

/** La sección de cifras guardada, en la forma del contrato. */
export function aContratoCifras(bloque: Cifras, _contexto: ContextoDeArmado): SeccionDeCifras {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "cifras",
    variante: bloque.variante,
    titulo: bloque.titulo || null,
    cifras: (bloque.cifras ?? []).map((cifra) => ({ valor: cifra.valor, etiqueta: cifra.etiqueta, icono: cifra.icono ?? null })),
    nota: bloque.nota || null,
  };
}
