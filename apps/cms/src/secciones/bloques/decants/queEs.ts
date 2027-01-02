import type { Block } from "payload";
import type { SeccionDeDecantsQueEs } from "@axs/cms-client";
import type { DecantsQueEs } from "../../../payload-types";
import { aBotonOpcional, aMedioOSilueta, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoBoton, campoFotoDeLaVariante, campoTexto } from "../comunes";

/** La variante que dibuja la foto: en `definicion` no hay foto. */
const VARIANTE_CON_FOTO = "fotoYExplicacion";

/**
 * «Qué es un decant» (sección 8.1 del diseño del sitio de decants): la explicación del brief, la botella y el decant, y que
 * también se vende el frasco cerrado. La foto se pide solo en `fotoYExplicacion` y solo si la sección se ve
 * (`campoFotoDeLaVariante`, como la del local), y nunca puede ser una foto marcada como ilustrativa: lo hace cumplir la regla de
 * publicación, que recorre todo bloque. Sin foto real, la variante es `definicion`.
 */
export const BLOQUE_DECANTS_QUE_ES: Block = bloqueDe("decantsQueEs", [
  campoTexto("titulo", "Título", 60),
  campoTexto("explicacion", "Explicación", 200),
  campoTexto("frasco", "Frasco cerrado", 140, {
    obligatorio: false,
    descripcion: "Una línea para decir que también vendés el frasco cerrado. Puede quedar vacía.",
  }),
  {
    ...campoFotoDeLaVariante(VARIANTE_CON_FOTO),
    admin: { description: "Se ve en el diseño «Foto y explicación». Tiene que ser una foto real, no una ilustrativa. Formatos: JPG, PNG, WebP o AVIF." },
  },
  campoTexto("leyenda", "Leyenda de la foto", 80, { obligatorio: false, descripcion: "Va debajo de la foto. Puede quedar vacía." }),
  campoBoton("boton", true, 28),
]);

/** La sección guardada. En `definicion` la foto no se dibuja y llega nula; en `fotoYExplicacion`, como toda foto de catálogo. */
export function aContratoDecantsQueEs(bloque: DecantsQueEs, contexto: ContextoDeArmado): SeccionDeDecantsQueEs {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "decantsQueEs",
    variante: bloque.variante,
    titulo: bloque.titulo,
    explicacion: bloque.explicacion,
    frasco: bloque.frasco || null,
    imagen: bloque.variante === VARIANTE_CON_FOTO ? aMedioOSilueta(bloque.imagen, contexto) : null,
    leyenda: bloque.leyenda || null,
    boton: aBotonOpcional(bloque.boton),
  };
}
