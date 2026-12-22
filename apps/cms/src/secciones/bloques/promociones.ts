import type { Block } from "payload";
import type { Accion, SeccionDePromociones } from "@axs/cms-client";
import type { Promociones } from "../../payload-types";
import { aAccion, type ContextoDeArmado } from "../contrato/comunes";
import { productosEnPromocion } from "../contrato/productos";
import { bloqueDe, campoTexto } from "./comunes";
import { aTextos, campoTextos, camposDeLaConsulta } from "./deProductos";

const TEXTOS = ["consultar"] as const;

/**
 * Lo que está en promoción ahora (diseño del molde de perfumerías, sección 6.3): se llena sola con los productos activos que
 * tienen alguna presentación en promoción vigente, hasta 8, en el orden del panel. Sin ninguna vigente se publica igual y no
 * trae productos: la sección no se dibuja.
 */
export const BLOQUE_PROMOCIONES: Block = bloqueDe("promociones", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  ...camposDeLaConsulta(),
  campoTextos(TEXTOS),
]);

/** Las promociones guardadas, con los productos en promoción vigente del contexto. */
export function aContratoPromociones(bloque: Promociones, contexto: ContextoDeArmado): SeccionDePromociones {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "promociones",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: aTextos(bloque.textos, TEXTOS),
    productos: productosEnPromocion(contexto),
  };
}
