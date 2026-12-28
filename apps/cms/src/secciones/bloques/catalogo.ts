import type { Block, SelectField } from "payload";
import {
  ETIQUETAS_DE_LAS_PRESENTACIONES_SIN_PRECIO,
  ETIQUETAS_DE_LOS_FILTROS,
  GRUPOS_DE_FILTROS,
  GRUPOS_DE_FILTROS_DE_PARTIDA,
  MAXIMO_DE_GRUPOS_DE_FILTROS,
  MINIMO_PARA_FILTROS,
  MOLDES,
  PRESENTACIONES_SIN_PRECIO,
  type Accion,
  type ClaveMoldeVigente,
  type GrupoDeFiltro,
  type SeccionDeCatalogo,
} from "@axs/cms-client";
import type { Catalogo } from "../../payload-types";
import { aAccion, type ContextoDeArmado } from "../contrato/comunes";
import { productosDelContexto, soloLoQueTienePrecio } from "../contrato/productos";
import { bloqueDe, campoTexto } from "./comunes";
import { TEXTOS_DE_DECANTS, TEXTOS_DE_LA_FICHA, aTextos, campoTextos, camposDeLaConsulta } from "./deProductos";

const TEXTOS = ["todos", "verMas", "sinResultados", ...TEXTOS_DE_LA_FICHA, ...TEXTOS_DE_DECANTS] as const;

/**
 * Los grupos por los que filtra el catálogo, de uno a tres y en el orden en que se ven (el del panel es el de la pantalla). Por
 * defecto, los de siempre: género y familia. No se repiten ni son más de tres: Payload no valida un borrador, así que lo hace
 * cumplir la regla de cada guardado (`reglas/cadaGuardado.ts`).
 */
const CAMPO_GRUPOS_DE_FILTROS: SelectField = {
  name: "gruposDeFiltros",
  type: "select",
  label: "Filtros que se ofrecen",
  hasMany: true,
  required: true,
  // Un `select` de varias opciones no tiene `maxRows` en Payload: el tope lo hace cumplir la regla de cada guardado.
  custom: { maximoDeOpciones: MAXIMO_DE_GRUPOS_DE_FILTROS },
  defaultValue: [...GRUPOS_DE_FILTROS_DE_PARTIDA],
  options: GRUPOS_DE_FILTROS.map((grupo) => ({ label: ETIQUETAS_DE_LOS_FILTROS[grupo], value: grupo })),
  admin: {
    isSortable: true,
    description: "De uno a tres, en el orden en que se ven. Un grupo con un solo valor distinto no se muestra.",
  },
};

/**
 * Qué hace el catálogo con una presentación que no tiene monto. «A consultar» es lo de siempre; «No mostrarla» la saca, y saca
 * el producto que no tiene ninguna con monto: lo aplica el endpoint, el sitio no decide qué presentación ver. En un molde que lo
 * declara (`ocultaSinPrecioEnTodoElSitio`, el de decants, D22) vale para todo el sitio: las promociones, los destacados, los combos
 * y el lujo tampoco la muestran. En los demás, solo para el catálogo.
 */
const CAMPO_PRESENTACIONES_SIN_PRECIO: SelectField = {
  name: "presentacionesSinPrecio",
  type: "select",
  label: "Una presentación sin precio",
  defaultValue: "aConsultar",
  options: PRESENTACIONES_SIN_PRECIO.map((opcion) => ({ label: ETIQUETAS_DE_LAS_PRESENTACIONES_SIN_PRECIO[opcion], value: opcion })),
  admin: {
    description:
      "Si no la mostrás, un perfume que no tiene ninguna presentación con precio tampoco se ve. En el sitio de decants vale para todo el sitio (promociones, combos y demás); en los otros sitios, solo para el catálogo.",
  },
};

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
    admin: { description: "Los filtros se ven cuando el catálogo tiene productos suficientes para que sirvan." },
  },
  CAMPO_GRUPOS_DE_FILTROS,
  CAMPO_PRESENTACIONES_SIN_PRECIO,
  ...camposDeLaConsulta(),
  campoTextos(TEXTOS),
]);

/**
 * Los grupos guardados, en su orden, sin repetir y sin lo que no es un grupo (un dato guardado saltando las reglas). Sin ninguno
 * valen los de siempre: género y familia.
 */
function gruposDe(guardados: readonly unknown[] | null | undefined): GrupoDeFiltro[] {
  const grupos = [...new Set((guardados ?? []).filter((grupo): grupo is GrupoDeFiltro => (GRUPOS_DE_FILTROS as readonly unknown[]).includes(grupo)))];
  return grupos.length === 0 ? [...GRUPOS_DE_FILTROS_DE_PARTIDA] : grupos.slice(0, MAXIMO_DE_GRUPOS_DE_FILTROS);
}

/** Desde cuántos productos filtra el catálogo: el mínimo que declara el molde del sitio o, sin molde o sin mínimo, el de siempre. */
function minimoParaFiltrosDe(contexto: ContextoDeArmado): number {
  return (contexto.molde !== undefined && Object.hasOwn(MOLDES, contexto.molde) ? MOLDES[contexto.molde as ClaveMoldeVigente].minimoParaFiltros : undefined) ?? MINIMO_PARA_FILTROS;
}

/**
 * El catálogo guardado, con los productos del contexto. Sin acción completa la sección no cumple el contrato. Con «no mostrar
 * la presentación sin precio», la que no tiene monto no llega y el producto sin ninguna con monto tampoco; la opción misma no
 * viaja: la aplica el CMS.
 */
export function aContratoCatalogo(bloque: Catalogo, contexto: ContextoDeArmado): SeccionDeCatalogo {
  const productos = productosDelContexto(contexto);
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "catalogo",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    mostrarFiltros: bloque.mostrarFiltros !== false,
    gruposDeFiltros: gruposDe(bloque.gruposDeFiltros),
    minimoParaFiltros: minimoParaFiltrosDe(contexto),
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: aTextos(bloque.textos, TEXTOS),
    productos: bloque.presentacionesSinPrecio === "ocultar" ? soloLoQueTienePrecio(productos) : productos,
  };
}
