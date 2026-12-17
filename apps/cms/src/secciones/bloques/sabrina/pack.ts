import type { Block } from "payload";
import type { SeccionDeSabrinaPack } from "@axs/cms-client";
import type { SabrinaPack } from "../../../payload-types";
import { aBotonOpcional, aListaDeTextos, aMedioDto, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoBoton, campoImagen, campoTexto, listaDeTextos } from "../comunes";

/**
 * El pack: lo que incluye, una cita y una foto. El botón es opcional (DP7): hasta que se diseñe su
 * aspecto (tarea 18), un pack con botón no se puede publicar.
 */
export const BLOQUE_SABRINA_PACK: Block = bloqueDe("sabrinaPack", [
  campoTexto("etiqueta", "Etiqueta", 30),
  campoTexto("titulo", "Título", 40),
  campoTexto("descripcion", "Descripción", 240),
  listaDeTextos("incluye", "Incluye", "Ítem", "Ítems", 80),
  campoTexto("cita", "Cita", 80),
  campoImagen(),
  campoBoton("boton", true),
]);

/** El pack guardado, en la forma del contrato. Sin botón, `null`. */
export function aContratoSabrinaPack(bloque: SabrinaPack, contexto: ContextoDeArmado): SeccionDeSabrinaPack {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "sabrinaPack",
    variante: bloque.variante,
    etiqueta: bloque.etiqueta,
    titulo: bloque.titulo,
    descripcion: bloque.descripcion,
    incluye: aListaDeTextos(bloque.incluye),
    cita: bloque.cita,
    imagen: aMedioDto(bloque.imagen, contexto.clientaId),
    boton: aBotonOpcional(bloque.boton),
  };
}
