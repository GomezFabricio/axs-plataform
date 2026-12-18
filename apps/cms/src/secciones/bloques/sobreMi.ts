import type { Block } from "payload";
import type { SeccionDeSobreMi } from "@axs/cms-client";
import type { SobreMi } from "../../payload-types";
import { aListaDeTextos, aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoFotoDeCatalogo, campoTexto, listaDeTextos } from "./comunes";

/** Quién sos: una foto y unos párrafos. */
export const BLOQUE_SOBRE_MI: Block = bloqueDe("sobreMi", [
  campoTexto("copete", "Copete", 40),
  campoTexto("titulo", "Título", 140),
  listaDeTextos("parrafos", "Párrafos", "Párrafo", "Párrafos", 410),
  campoFotoDeCatalogo(),
]);

/** El bloque de «Sobre mí» guardado, en la forma del contrato. */
export function aContratoSobreMi(bloque: SobreMi, contexto: ContextoDeArmado): SeccionDeSobreMi {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "sobreMi",
    variante: bloque.variante,
    copete: bloque.copete,
    titulo: bloque.titulo,
    parrafos: aListaDeTextos(bloque.parrafos),
    imagen: aMedioOSilueta(bloque.imagen, contexto),
  };
}
