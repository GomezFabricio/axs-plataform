import type { Block } from "payload";
import { bloqueDe, campoTexto } from "./comunes";

/** Lo que dicen las personas con las que trabajaste. A lo sumo un testimonio va destacado (regla 6). */
export const BLOQUE_TESTIMONIOS: Block = bloqueDe("testimonios", [
  campoTexto("titulo", "Título"),
  {
    name: "testimonios",
    type: "array",
    label: "Testimonios",
    labels: { singular: "Testimonio", plural: "Testimonios" },
    fields: [
      campoTexto("cita", "Cita"),
      campoTexto("nombre", "Nombre"),
      campoTexto("rol", "Rol o marca"),
      { name: "destacado", type: "checkbox", label: "Destacado", defaultValue: false },
    ],
  },
]);
