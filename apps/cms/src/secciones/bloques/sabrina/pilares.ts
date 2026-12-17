import type { Block } from "payload";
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
