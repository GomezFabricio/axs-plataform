import type { Block } from "payload";
import type { SeccionDeTestimonios } from "@axs/cms-client";
import type { Testimonios } from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoTexto } from "./comunes";

/** Lo que dicen las personas con las que trabajaste. A lo sumo un testimonio va destacado (regla 6). */
export const BLOQUE_TESTIMONIOS: Block = bloqueDe("testimonios", [
  campoTexto("titulo", "Título", 40),
  {
    name: "testimonios",
    type: "array",
    label: "Testimonios",
    labels: { singular: "Testimonio", plural: "Testimonios" },
    fields: [
      campoTexto("cita", "Cita", 260),
      campoTexto("nombre", "Nombre", 10),
      campoTexto("rol", "Rol o marca", 30),
      { name: "destacado", type: "checkbox", label: "Destacado", defaultValue: false },
    ],
  },
]);

/** El bloque de testimonios guardado, en la forma del contrato. */
export function aContratoTestimonios(bloque: Testimonios, _contexto: ContextoDeArmado): SeccionDeTestimonios {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "testimonios",
    variante: bloque.variante,
    titulo: bloque.titulo,
    testimonios: (bloque.testimonios ?? []).map((testimonio) => ({
      cita: testimonio.cita,
      nombre: testimonio.nombre,
      rol: testimonio.rol,
      destacado: testimonio.destacado === true,
    })),
  };
}
