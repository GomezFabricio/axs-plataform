import type { Block } from "payload";
import { bloqueDe, campoBoton, campoImagen, campoTexto, listaDeTextos } from "../comunes";

/**
 * El pack: lo que incluye, una cita y una foto. El botón es opcional (DP7): hasta que se diseñe su
 * aspecto (tarea 18), un pack con botón no se puede publicar.
 */
export const BLOQUE_SABRINA_PACK: Block = bloqueDe("sabrinaPack", [
  campoTexto("etiqueta", "Etiqueta"),
  campoTexto("titulo", "Título"),
  campoTexto("descripcion", "Descripción"),
  listaDeTextos("incluye", "Incluye", "Ítem", "Ítems"),
  campoTexto("cita", "Cita"),
  campoImagen(),
  campoBoton("boton", true),
]);
