import type { Block } from "payload";
import { bloqueDe, campoImagen, campoTexto, listaDeTextos } from "./comunes";

/** Quién sos: una foto y unos párrafos. */
export const BLOQUE_SOBRE_MI: Block = bloqueDe("sobreMi", [
  campoTexto("copete", "Copete"),
  campoTexto("titulo", "Título"),
  listaDeTextos("parrafos", "Párrafos", "Párrafo", "Párrafos"),
  campoImagen(),
]);
