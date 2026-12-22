import type { Block } from "payload";
import type { SeccionDePortada } from "@axs/cms-client";
import type { Portada } from "../../payload-types";
import { aBotonObligatorio, aBotonOpcional, aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoBoton, campoFotoDeCatalogo, campoTexto } from "./comunes";

/** El largo del texto de los botones de la portada: entran los dos en una fila del celular (diseño, sección 8.1). */
const MAXIMO_DEL_TEXTO_DE_UN_BOTON = 28;

/**
 * La portada genérica (diseño, sección 8.1): quién es y qué hace, con un botón. Hasta cuatro elementos de texto: el
 * copete, el título, la bajada y los botones. El botón secundario es opcional.
 */
export const BLOQUE_PORTADA: Block = bloqueDe("portada", [
  campoTexto("copete", "Copete", 40, { obligatorio: false, descripcion: "Una línea chica arriba del título. Puede quedar vacía." }),
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140),
  { ...campoBoton("botonPrincipal", false, MAXIMO_DEL_TEXTO_DE_UN_BOTON), label: "Botón principal" },
  { ...campoBoton("botonSecundario", true, MAXIMO_DEL_TEXTO_DE_UN_BOTON), label: "Botón secundario" },
  campoFotoDeCatalogo(),
]);

/** La portada guardada, en la forma del contrato. Un botón secundario a medias o vacío es `null`. */
export function aContratoPortada(bloque: Portada, contexto: ContextoDeArmado): SeccionDePortada {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "portada",
    variante: bloque.variante,
    copete: bloque.copete || null,
    titulo: bloque.titulo,
    bajada: bloque.bajada,
    botonPrincipal: aBotonObligatorio(bloque.botonPrincipal),
    botonSecundario: aBotonOpcional(bloque.botonSecundario),
    imagen: aMedioOSilueta(bloque.imagen, contexto),
  };
}
