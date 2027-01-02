import type { Block } from "payload";
import type { Accion, SeccionDeDestacados } from "@axs/cms-client";
import type { Destacados } from "../../payload-types";
import { aAccion, type ContextoDeArmado } from "../contrato/comunes";
import { productosElegidos } from "../contrato/productos";
import { bloqueDe, campoTexto } from "./comunes";
import { TEXTOS_DE_LA_FICHA, aTextos, campoProductosElegidos, campoTextos, camposDeLaConsulta } from "./deProductos";

/** Cuántos productos elige la sección (diseño, sección 6.2). El mínimo lo pide la regla de las listas al publicar. */
export const MAXIMO_DE_DESTACADOS = 4;

/**
 * Los productos que el cliente elige empujar, en su orden (diseño del molde de perfumerías, sección 6.2). Un producto
 * desactivado después de elegirlo deja de mostrarse. Que cada uno sea del cliente del sitio lo pide la regla de los productos
 * en cada guardado.
 */
export const BLOQUE_DESTACADOS: Block = bloqueDe("destacados", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  campoProductosElegidos("productos", MAXIMO_DE_DESTACADOS),
  ...camposDeLaConsulta(),
  campoTextos(TEXTOS_DE_LA_FICHA),
]);

/** Los destacados guardados: los elegidos que están entre los productos del contexto, en el orden elegido. */
export function aContratoDestacados(bloque: Destacados, contexto: ContextoDeArmado): SeccionDeDestacados {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "destacados",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: aTextos(bloque.textos, TEXTOS_DE_LA_FICHA, contexto.molde),
    productos: productosElegidos(bloque.productos, contexto, MAXIMO_DE_DESTACADOS),
  };
}
