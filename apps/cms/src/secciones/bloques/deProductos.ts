import type { Field, GroupField, RelationshipField, Where } from "payload";
import { idDeRelacion } from "../../permisos/persona";
import { campoAccion, campoTexto } from "./comunes";

/**
 * Lo que comparten los bloques de las secciones de productos (catálogo, destacados y promociones; diseño del molde de
 * perfumerías, sección 6) y la pasarela de lujo (sección 8.1): la acción de consulta con su mensaje y los textos de sus botones y rótulos. Ningún componente
 * escribe un texto, tampoco un `aria-label`: todos vienen de acá (D50).
 */

/** El largo de cada texto de la sección: son rótulos de un botón o de una línea. */
export const LARGO_DE_UN_TEXTO = 24;

const ETIQUETAS_DE_LOS_TEXTOS = {
  todos: "Filtro de todos",
  verMas: "Ver más",
  sinResultados: "Sin resultados",
  consultar: "Botón de consulta",
  salida: "Notas de salida",
  corazon: "Notas de corazón",
  fondo: "Notas de fondo",
  cerrar: "Cerrar la ficha",
  anterior: "Control anterior",
  siguiente: "Control siguiente",
} as const;

export type TextoDeProductos = keyof typeof ETIQUETAS_DE_LOS_TEXTOS;

/** Los textos de la ficha de un producto: los tienen el catálogo y los destacados, que la abren. */
export const TEXTOS_DE_LA_FICHA = ["consultar", "salida", "corazon", "fondo", "cerrar"] as const satisfies readonly TextoDeProductos[];

/** El grupo `textos` con esos textos, cada uno obligatorio y de hasta `LARGO_DE_UN_TEXTO` caracteres. */
export function campoTextos(nombres: readonly TextoDeProductos[]): GroupField {
  return {
    name: "textos",
    type: "group",
    label: "Textos de la sección",
    admin: { description: "Lo que dicen los botones y los rótulos de la sección." },
    fields: nombres.map((nombre) => campoTexto(nombre, ETIQUETAS_DE_LOS_TEXTOS[nombre], LARGO_DE_UN_TEXTO)),
  };
}

/** Los textos guardados, en la forma del contrato. Uno que falta queda ausente y lo rechaza el contrato. */
export function aTextos<T extends TextoDeProductos>(guardados: Partial<Record<T, string | null>> | null | undefined, nombres: readonly T[]): Record<T, string> {
  return Object.fromEntries(nombres.map((nombre) => [nombre, guardados?.[nombre]])) as Record<T, string>;
}

/** El largo del mensaje de consulta: viaja dentro de la dirección de WhatsApp. */
const LARGO_DEL_MENSAJE_DE_CONSULTA = 160;

/**
 * La acción de consulta de la sección (al nacer, WhatsApp) y el mensaje con el que se abre el chat de cada producto. El
 * producto no guarda una acción: la lleva la sección (diseño, sección 3, «Acción de consulta»).
 */
export function camposDeLaConsulta(): Field[] {
  return [
    campoAccion("accion"),
    campoTexto("mensajeDeConsulta", "Mensaje de consulta", LARGO_DEL_MENSAJE_DE_CONSULTA, {
      descripcion: "El mensaje que abre el chat de cada producto. {producto}, {casa} y {presentacion} se cambian por el nombre, la casa y la presentación.",
    }),
  ];
}

/**
 * Solo productos del cliente dueño del sitio, el de `data.clienta`: es lo que el panel ofrece para elegir. Lo que se guarda lo
 * cuida la regla de los productos de cada guardado (`productosDeLaClientaDelSitio`), también en un borrador. Sin cliente no se
 * ofrece nada: `-1` no es el id de ningún cliente.
 */
export function soloProductosDeLaClientaDelSitio({ data }: { data?: unknown }): Where {
  const clienta = typeof data === "object" && data !== null ? (data as Record<string, unknown>)["clienta"] : undefined;
  return { clienta: { equals: idDeRelacion(clienta) ?? -1 } };
}

/**
 * Una lista de productos elegidos, en su orden (los destacados): una relación con la colección de productos. Guarda solo los
 * ids (`maxDepth: 0`): quien arma los busca aparte, del cliente del sitio, y un id no basta para mostrar nada. El mínimo lo
 * pide la regla de las listas al publicar; el máximo, Payload.
 */
export function campoProductosElegidos(nombre: string, maximo: number): RelationshipField {
  return {
    name: nombre,
    type: "relationship",
    label: "Productos",
    relationTo: "productos",
    hasMany: true,
    maxRows: maximo,
    maxDepth: 0,
    filterOptions: soloProductosDeLaClientaDelSitio,
    admin: { description: `Hasta ${maximo}, en el orden en que se ven. Uno desactivado deja de mostrarse.` },
  };
}
