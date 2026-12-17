import type { Block } from "payload";
import { bloqueDe, campoTexto, listaDeTextos } from "./comunes";

/** Las marcas con las que trabajaste: una franja de nombres. */
export const BLOQUE_MARCAS: Block = bloqueDe("marcas", [
  campoTexto("copete", "Copete", 70),
  listaDeTextos("marcas", "Marcas", "Marca", "Marcas", 40),
]);
