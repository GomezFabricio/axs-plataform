import type { Block } from "payload";
import type { SeccionDeSabrinaPilares } from "@axs/cms-client";
import type { SabrinaPilares } from "../../../payload-types";
import type { ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoIcono, campoTexto } from "../comunes";

/** Lo que hacés, en un mosaico. A lo sumo un pilar ocupa el lugar grande y uno la banda (regla 6). */
export const BLOQUE_SABRINA_PILARES: Block = bloqueDe("sabrinaPilares", [
  campoTexto("titulo", "Título", 40),
  campoTexto("copete", "Copete", 230),
  {
    name: "pilares",
    type: "array",
    label: "Pilares",
    labels: { singular: "Pilar", plural: "Pilares" },
    fields: [
      campoIcono(),
      campoTexto("titulo", "Título", 50),
      campoTexto("descripcion", "Descripción", 260),
      campoTexto("nota", "Nota", 30, { obligatorio: false }),
      {
        name: "lugar",
        type: "select",
        label: "Lugar en el mosaico",
        required: true,
        defaultValue: "compacto",
        options: [
          { label: "Grande", value: "grande" },
          { label: "Compacto", value: "compacto" },
          { label: "Banda", value: "banda" },
        ],
      },
    ],
  },
]);

/** Los pilares guardados, en la forma del contrato. La nota vacía es `null`. */
export function aContratoSabrinaPilares(bloque: SabrinaPilares, _contexto: ContextoDeArmado): SeccionDeSabrinaPilares {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "sabrinaPilares",
    variante: bloque.variante,
    titulo: bloque.titulo,
    copete: bloque.copete,
    pilares: (bloque.pilares ?? []).map((pilar) => ({
      icono: pilar.icono,
      titulo: pilar.titulo,
      descripcion: pilar.descripcion,
      nota: pilar.nota || null,
      lugar: pilar.lugar,
    })),
  };
}
