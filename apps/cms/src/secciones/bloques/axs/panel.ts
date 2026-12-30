import type { Block } from "payload";
import { MAXIMO_DE_CAPTURAS_DEL_PANEL, MINIMO_DE_CAPTURAS_DEL_PANEL, type SeccionDeAxsPanel } from "@axs/cms-client";
import type { AxsPanel } from "../../../payload-types";
import { aMedioOSilueta, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoFotoDeCatalogo, campoTexto } from "../comunes";
import { listaDeAxs } from "./comunes";

/**
 * «El panel» (sección 8.3 del diseño del sitio de Axs): lo que la clienta hace sola, con capturas del panel de sitios de muestra, la
 * primera grande y las otras más chicas. De 2 a 3 capturas (D116), que Payload pide solo si la sección se ve: así nace oculta sin ellas. Cada
 * foto es obligatoria con el mismo criterio (`campoFotoDeCatalogo`).
 */
export const BLOQUE_AXS_PANEL: Block = bloqueDe("axsPanel", [
  campoTexto("titulo", "Título", 60),
  campoTexto("texto", "Texto", 200),
  listaDeAxs({
    nombre: "capturas",
    etiqueta: "Capturas",
    singular: "Captura",
    plural: "Capturas",
    minimo: MINIMO_DE_CAPTURAS_DEL_PANEL,
    maximo: MAXIMO_DE_CAPTURAS_DEL_PANEL,
    descripcion: `De ${MINIMO_DE_CAPTURAS_DEL_PANEL} a ${MAXIMO_DE_CAPTURAS_DEL_PANEL}. La primera se ve grande y las demás, más chicas. Solo de sitios de muestra.`,
    campos: [{ ...campoFotoDeCatalogo("imagen"), label: "Captura del panel" }, campoTexto("titulo", "Título", 60), campoTexto("texto", "Texto", 160)],
  }),
]);

/** El panel guardado, en la forma del contrato. */
export function aContratoAxsPanel(bloque: AxsPanel, contexto: ContextoDeArmado): SeccionDeAxsPanel {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsPanel",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    capturas: (bloque.capturas ?? []).map((captura) => ({ imagen: aMedioOSilueta(captura.imagen, contexto), titulo: captura.titulo, texto: captura.texto })),
  };
}
