import type { Block } from "payload";
import type { SeccionDeEnlaces } from "@axs/cms-client";
import type { Enlaces } from "../../payload-types";
import { aAccion, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoAccion, campoIcono, campoTexto } from "./comunes";

/** Cuántos enlaces entran en la sección (diseño, sección 8.3). */
export const MAXIMO_DE_ENLACES = 10;

/**
 * El destino del «link en la bio» (diseño, sección 8.3): sus redes, su tienda, su último video. Cada enlace abre un
 * enlace, WhatsApp o lleva a una sección del sitio. A lo sumo uno va destacado (la regla la pone la tarea 5).
 */
export const BLOQUE_ENLACES: Block = bloqueDe("enlaces", [
  campoTexto("titulo", "Título", 60, { obligatorio: false }),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  {
    name: "enlaces",
    type: "array",
    label: "Enlaces",
    labels: { singular: "Enlace", plural: "Enlaces" },
    maxRows: MAXIMO_DE_ENLACES,
    admin: { description: `Hasta ${MAXIMO_DE_ENLACES} enlaces, en el orden en que se ven.` },
    fields: [
      campoTexto("texto", "Texto", 40),
      campoIcono(),
      campoAccion("accion"),
      { name: "destacado", type: "checkbox", label: "Destacado", defaultValue: false },
    ],
  },
]);

/** La sección de enlaces guardada, en la forma del contrato. Una acción a medias queda nula y la rechaza el contrato. */
export function aContratoEnlaces(bloque: Enlaces, _contexto: ContextoDeArmado): SeccionDeEnlaces {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "enlaces",
    variante: bloque.variante,
    titulo: bloque.titulo || null,
    bajada: bloque.bajada || null,
    enlaces: (bloque.enlaces ?? []).map((elemento) => ({
      texto: elemento.texto,
      icono: elemento.icono,
      accion: aAccion(elemento.accion) as SeccionDeEnlaces["enlaces"][number]["accion"],
      destacado: elemento.destacado === true,
    })),
  };
}
