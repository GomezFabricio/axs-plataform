import type { Block } from "payload";
import type { SeccionDeProductoEstrella } from "@axs/cms-client";
import type { ProductoEstrella } from "../../../payload-types";
import { aBotonObligatorio, type ContextoDeArmado } from "../../contrato/comunes";
import { productoElegido, productosDisponibles } from "../../contrato/productos";
import { bloqueDe, campoBoton, campoTexto } from "../comunes";
import { ACCESO_DE_AXS, campoMaterial, campoProductoDeLujo } from "./comunes";

/** Cuántos momentos entran (diseño del molde de perfumerías, sección 8.2). El mínimo, 2, lo pide la regla de las listas al publicar. */
export const MAXIMO_DE_MOMENTOS = 4;

/**
 * El producto estrella, variante `secuencia` (diseño del molde de perfumerías, sección 8.2): una secuencia de imágenes que avanza
 * con el scroll. El producto y su material los elige Axs (`ACCESO_DE_AXS`); el título, los momentos y el botón, el cliente.
 */
export const BLOQUE_PRODUCTO_ESTRELLA: Block = bloqueDe("productoEstrella", [
  campoTexto("titulo", "Título", 60),
  campoProductoDeLujo(ACCESO_DE_AXS),
  campoMaterial(ACCESO_DE_AXS),
  {
    name: "momentos",
    type: "array",
    label: "Momentos",
    labels: { singular: "Momento", plural: "Momentos" },
    maxRows: MAXIMO_DE_MOMENTOS,
    admin: { description: `De 2 a ${MAXIMO_DE_MOMENTOS}. Pasan al costado de la secuencia mientras se baja.` },
    fields: [campoTexto("titulo", "Título", 40), campoTexto("texto", "Texto", 160)],
  },
  campoBoton("boton"),
]);

/** El producto estrella guardado. Si su producto no puede salir, llega nulo y el sitio no dibuja la sección. */
export function aContratoProductoEstrella(bloque: ProductoEstrella, contexto: ContextoDeArmado): SeccionDeProductoEstrella {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "productoEstrella",
    variante: bloque.variante,
    titulo: bloque.titulo,
    producto: productoElegido(bloque.producto, productosDisponibles(contexto)),
    material: bloque.material,
    momentos: (bloque.momentos ?? []).map((momento) => ({ titulo: momento.titulo, texto: momento.texto })),
    boton: aBotonObligatorio(bloque.boton),
  };
}
