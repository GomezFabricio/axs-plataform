import type { Block } from "payload";
import type { SeccionDeMarcas } from "@axs/cms-client";
import type { Marcas } from "../../payload-types";
import { aListaDeTextos, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoTexto, listaDeTextos } from "./comunes";

/** Las marcas con las que trabajaste: una franja de nombres. */
export const BLOQUE_MARCAS: Block = bloqueDe("marcas", [
  campoTexto("copete", "Copete", 70),
  listaDeTextos("marcas", "Marcas", "Marca", "Marcas", 40),
]);

/** El bloque de marcas guardado, en la forma del contrato. */
export function aContratoMarcas(bloque: Marcas, _contexto: ContextoDeArmado): SeccionDeMarcas {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "marcas",
    variante: bloque.variante,
    copete: bloque.copete,
    marcas: aListaDeTextos(bloque.marcas),
  };
}
