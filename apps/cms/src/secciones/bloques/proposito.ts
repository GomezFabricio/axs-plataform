import type { Block } from "payload";
import type { SeccionDeProposito } from "@axs/cms-client";
import type { Proposito } from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoIcono, campoTexto } from "./comunes";

/** Una frase con un ícono: para qué hacés lo que hacés. */
export const BLOQUE_PROPOSITO: Block = bloqueDe("proposito", [campoIcono(), campoTexto("texto", "Frase", 260)]);

/** El bloque de propósito guardado, en la forma del contrato. */
export function aContratoProposito(bloque: Proposito, _contexto: ContextoDeArmado): SeccionDeProposito {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "proposito",
    variante: bloque.variante,
    icono: bloque.icono,
    texto: bloque.texto,
  };
}
