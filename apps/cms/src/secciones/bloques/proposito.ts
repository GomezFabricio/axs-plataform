import type { Block } from "payload";
import { bloqueDe, campoIcono, campoTexto } from "./comunes";

/** Una frase con un ícono: para qué hacés lo que hacés. */
export const BLOQUE_PROPOSITO: Block = bloqueDe("proposito", [campoIcono(), campoTexto("texto", "Frase", 260)]);
