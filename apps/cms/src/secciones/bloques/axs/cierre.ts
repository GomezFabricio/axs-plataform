import type { Block } from "payload";
import type { SeccionDeAxsCierre } from "@axs/cms-client";
import type { AxsCierre } from "../../../payload-types";
import type { ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoTexto } from "../comunes";

/**
 * El cierre de la vidriera (sección 8.7 del diseño del sitio de Axs): el llamado final, que se dibuja sobre la superficie y no sobre el
 * acento (D38). Dos botones, los dos al alta y los dos con solo su texto: el del plan genérico y el del plan a medida. La dirección
 * la arma el sitio.
 */
export const BLOQUE_AXS_CIERRE: Block = bloqueDe("axsCierre", [
  campoTexto("titulo", "Título", 80),
  campoTexto("texto", "Texto", 160),
  campoTexto("textoDelBoton", "Texto del botón", 30, { descripcion: "Lleva al alta con el plan genérico." }),
  campoTexto("textoDelSecundario", "Texto del botón secundario", 40, { descripcion: "Lleva al alta con el plan a medida." }),
]);

/** El cierre guardado, en la forma del contrato. */
export function aContratoAxsCierre(bloque: AxsCierre, _contexto: ContextoDeArmado): SeccionDeAxsCierre {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsCierre",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    textoDelBoton: bloque.textoDelBoton,
    textoDelSecundario: bloque.textoDelSecundario,
  };
}
