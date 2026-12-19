import type { Block } from "payload";
import type { Accion, SeccionDeCatalogo } from "@axs/cms-client";
import type { Catalogo } from "../../payload-types";
import { aAccion, type ContextoDeArmado } from "../contrato/comunes";
import { productosDelContexto } from "../contrato/productos";
import { bloqueDe, campoTexto } from "./comunes";
import { TEXTOS_DE_LA_FICHA, aTextos, campoTextos, camposDeLaConsulta } from "./deProductos";

const TEXTOS = ["todos", "verMas", "sinResultados", ...TEXTOS_DE_LA_FICHA] as const;

/**
 * Todos los productos activos del cliente, en el orden del panel, para encontrar uno y consultarlo (diseño del molde de
 * perfumerías, sección 6.1). El bloque no guarda productos: los arma el endpoint. Visible sin ningún producto activo no se
 * publica (regla del catálogo, `reglas/publicacion.ts`).
 */
export const BLOQUE_CATALOGO: Block = bloqueDe("catalogo", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  {
    name: "mostrarFiltros",
    type: "checkbox",
    label: "Mostrar los filtros",
    defaultValue: true,
    admin: { description: "Los filtros de género y de familia se ven con 9 productos o más." },
  },
  ...camposDeLaConsulta(),
  campoTextos(TEXTOS),
]);

/** El catálogo guardado, con los productos del contexto. Sin acción completa la sección no cumple el contrato. */
export function aContratoCatalogo(bloque: Catalogo, contexto: ContextoDeArmado): SeccionDeCatalogo {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "catalogo",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    mostrarFiltros: bloque.mostrarFiltros !== false,
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: aTextos(bloque.textos, TEXTOS),
    productos: productosDelContexto(contexto),
  };
}
