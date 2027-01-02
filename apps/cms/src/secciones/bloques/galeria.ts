import type { Block } from "payload";
import type { SeccionDeGaleria } from "@axs/cms-client";
import type { Galeria } from "../../payload-types";
import { aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoFotoDeCatalogo, campoTexto } from "./comunes";

/** Cuántas fotos entran en la galería (diseño, sección 8.2). El mínimo lo pide la regla de las listas al publicar. */
export const MAXIMO_DE_FOTOS_DE_LA_GALERIA = 12;

/** Su mundo en fotos, con una leyenda opcional que va siempre debajo de cada una (diseño, sección 8.2). */
export const BLOQUE_GALERIA: Block = bloqueDe("galeria", [
  campoTexto("titulo", "Título", 60, { obligatorio: false }),
  {
    name: "fotos",
    type: "array",
    label: "Fotos",
    labels: { singular: "Foto", plural: "Fotos" },
    maxRows: MAXIMO_DE_FOTOS_DE_LA_GALERIA,
    admin: { description: `Hasta ${MAXIMO_DE_FOTOS_DE_LA_GALERIA} fotos, en el orden en que se ven.` },
    fields: [campoFotoDeCatalogo(), campoTexto("leyenda", "Leyenda", 80, { obligatorio: false, descripcion: "Va debajo de la foto. Puede quedar vacía." })],
  },
]);

/** La galería guardada, en la forma del contrato. */
export function aContratoGaleria(bloque: Galeria, contexto: ContextoDeArmado): SeccionDeGaleria {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "galeria",
    variante: bloque.variante,
    titulo: bloque.titulo || null,
    fotos: (bloque.fotos ?? []).map((elemento) => ({ imagen: aMedioOSilueta(elemento.imagen, contexto), leyenda: elemento.leyenda || null })),
  };
}
