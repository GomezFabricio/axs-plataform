import type { Block } from "payload";
import type { SeccionDePropuestas } from "@axs/cms-client";
import type { Propuestas } from "../../payload-types";
import { aBotonOpcional, aListaDeTextos, aPrecio, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoBoton, campoPrecio, campoTexto, listaDeTextos } from "./comunes";

/** Cuántas propuestas entran en la sección y cuántos ítems en lo que incluye cada una (diseño, sección 8.5). */
export const MAXIMO_DE_PROPUESTAS = 4;
export const MAXIMO_DE_ITEMS_DE_UNA_PROPUESTA = 6;

/**
 * Qué le ofrece a una marca y, si quiere, cuánto cuesta (diseño, sección 8.5). Cada propuesta lleva lo que incluye, un
 * precio (sin monto se lee «A consultar») y un botón opcional. A lo sumo una va destacada (la regla la pone la tarea 5).
 */
export const BLOQUE_PROPUESTAS: Block = bloqueDe("propuestas", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 160, { obligatorio: false }),
  {
    name: "propuestas",
    type: "array",
    label: "Propuestas",
    labels: { singular: "Propuesta", plural: "Propuestas" },
    maxRows: MAXIMO_DE_PROPUESTAS,
    admin: { description: `Hasta ${MAXIMO_DE_PROPUESTAS} propuestas, en el orden en que se ven.` },
    fields: [
      campoTexto("nombre", "Nombre", 50),
      campoTexto("descripcion", "Descripción", 200),
      {
        ...listaDeTextos("incluye", "Incluye", "Ítem", "Ítems", 80),
        maxRows: MAXIMO_DE_ITEMS_DE_UNA_PROPUESTA,
        admin: { description: `Hasta ${MAXIMO_DE_ITEMS_DE_UNA_PROPUESTA} ítems. Puede quedar vacía.` },
      },
      campoPrecio(),
      { name: "destacada", type: "checkbox", label: "Destacada", defaultValue: false },
      campoBoton("boton", true),
    ],
  },
]);

/** Las propuestas guardadas, en la forma del contrato. Un botón vacío o a medias es `null`. */
export function aContratoPropuestas(bloque: Propuestas, contexto: ContextoDeArmado): SeccionDePropuestas {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "propuestas",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    propuestas: (bloque.propuestas ?? []).map((propuesta) => ({
      nombre: propuesta.nombre,
      descripcion: propuesta.descripcion,
      incluye: aListaDeTextos(propuesta.incluye),
      precio: aPrecio(propuesta.precio, contexto.ahora),
      destacada: propuesta.destacada === true,
      boton: aBotonOpcional(propuesta.boton),
    })),
  };
}
