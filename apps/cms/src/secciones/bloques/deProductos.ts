import type { Condition, Field, GroupField, RelationshipField, TextField, Where } from "payload";
import {
  MARCADOR_DE_LA_CANTIDAD,
  TEXTOS_DE_DATOS_DE_PERFUME as TEXTOS_DE_DATOS_DE_PERFUME_DEL_CATALOGO,
  TEXTOS_DE_LA_VITRINA_OPCIONALES,
  TEXTOS_DE_PARTIDA_DE_LA_PASARELA,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  elMoldeTieneDatosDePerfume,
} from "@axs/cms-client";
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
  paraCuando: "Línea de «para cuándo»",
  botella: "Texto de la botella",
  prueba: "Leyenda de la foto de prueba",
  mediosDePago: "Rótulo de los medios de pago",
  zonaDeEntrega: "Rótulo de la zona de entrega",
  verLaFicha: "Botón de la ficha",
  presentacion: "Rótulo de la presentación",
  piramide: "Título de la pirámide",
  botellaEnUso: "Rótulo de la botella en uso",
  salidaCuando: "Cuándo se huelen las notas de salida",
  corazonCuando: "Cuándo se huelen las notas de corazón",
  fondoCuando: "Cuándo se huelen las notas de fondo",
  fuenteDeLaPiramide: "Fuente de la pirámide",
  botellaAyuda: "Ayuda del número de botella",
  mensajeQueSeAbre: "Rótulo del mensaje de WhatsApp",
  etiquetaLeyenda: "Leyenda de la etiqueta",
  contador: "Contador de perfumes",
  contadorDeUno: "Contador con un solo perfume",
  pausar: "Para pausar el giro",
  seguir: "Para seguir el giro",
  verElGiro: "Para ver el giro",
  indice: "Nombre del índice de perfumes",
} as const;

export type TextoDeProductos = keyof typeof ETIQUETAS_DE_LOS_TEXTOS;

/** Los textos de la ficha de un producto: los tienen el catálogo y los destacados, que la abren. */
export const TEXTOS_DE_LA_FICHA = ["consultar", "salida", "corazon", "fondo", "cerrar"] as const satisfies readonly TextoDeProductos[];

/** El mensaje cuando el contador de la vitrina no lleva `{n}` (ronda 1 de la tarea 10 del rediseño). */
export const MENSAJE_DEL_MARCADOR_DEL_CONTADOR = `Tiene que incluir ${MARCADOR_DE_LA_CANTIDAD}, el lugar donde va la cantidad de perfumes. Por ejemplo: Se ven ${MARCADOR_DE_LA_CANTIDAD} perfumes`;

/**
 * Los cuatro textos del número de botella (D29 del rediseño de los sitios): ningún sitio dibuja ya el número, así que el panel no los
 * muestra en ninguna variante y Payload no los pide ni los valida. Las columnas y los textos de partida siguen (sin migración): lo que
 * ya estaba guardado sigue guardado, y nada lo usa.
 */
export const TEXTOS_SIN_USO = ["botella", "botellaEnUso", "botellaAyuda", "etiquetaLeyenda"] as const satisfies readonly TextoDeProductos[];

/** La condición de un texto sin uso: nunca se muestra. */
const NUNCA: Condition = () => false;

/** Los tres textos nuevos del catálogo (sitio de decants): se ven en la ficha de un perfume con esos datos. */
export const TEXTOS_DE_DECANTS = ["paraCuando", "botella", "prueba"] as const satisfies readonly TextoDeProductos[];

/**
 * Los trece textos de la vitrina del catálogo (DP13 del rediseño de los sitios, y los dos del contador de la ronda 1 de la tarea 10):
 * los dibuja solo la variante `vitrina`, y en las demás el panel no los muestra. Todo catálogo los guarda, con su texto de partida.
 */
export const TEXTOS_DE_LA_VITRINA = [
  "verLaFicha",
  "presentacion",
  "piramide",
  "botellaEnUso",
  "salidaCuando",
  "corazonCuando",
  "fondoCuando",
  "fuenteDeLaPiramide",
  "botellaAyuda",
  "mensajeQueSeAbre",
  "etiquetaLeyenda",
  "contador",
  "contadorDeUno",
] as const satisfies readonly TextoDeProductos[];

/**
 * Los textos que solo usan los datos de perfume de un producto (DP3 del molde de comercios), los del catálogo (`@axs/cms-client`):
 * las capas de la ficha, «Para cuándo», la botella, la prueba y los de la pirámide y la etiqueta de la vitrina. En un molde sin datos
 * de perfume el contrato los manda vacíos (`aTextos`): nada los dibuja sin esos datos.
 */
export const TEXTOS_DE_DATOS_DE_PERFUME = TEXTOS_DE_DATOS_DE_PERFUME_DEL_CATALOGO satisfies readonly TextoDeProductos[];

/** Los textos de la pasarela de giros: pausar, seguir, ver el giro, abrir la ficha y el nombre del índice. */
export const TEXTOS_DE_LOS_GIROS = ["pausar", "seguir", "verElGiro", "verLaFicha", "indice"] as const satisfies readonly TextoDeProductos[];

/** El largo de los textos que no son el rótulo de un botón: frases y leyendas, cada una con su tope (DP13). */
const LARGO_DE_LOS_TEXTOS_LARGOS: Partial<Record<TextoDeProductos, number>> = {
  prueba: 80,
  salidaCuando: 40,
  corazonCuando: 40,
  fondoCuando: 40,
  fuenteDeLaPiramide: 60,
  botellaAyuda: 120,
  mensajeQueSeAbre: 60,
  etiquetaLeyenda: 80,
  contador: 40,
  contadorDeUno: 40,
  indice: 40,
};

/** Los textos de partida de un campo: los del catálogo y los de la pasarela de giros, que comparten `verLaFicha` con el mismo texto. */
const TEXTOS_DE_PARTIDA: Readonly<Record<string, string>> = { ...TEXTOS_DE_PARTIDA_DEL_CATALOGO, ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA };

/** Lo que cada texto nuevo explica en el panel. */
const DESCRIPCION_DE_LOS_TEXTOS: Partial<Record<TextoDeProductos, string>> = {
  paraCuando: "Encabeza la línea de momentos y estaciones de la ficha. Ej: Para cuándo",
  botella: "Ya no se usa: el número de botella no se muestra en ningún sitio.",
  prueba: "Va debajo de la foto de prueba. Ej: El decant junto a la botella de la que sale.",
  salidaCuando: "Va junto al título de las notas de salida de la ficha. Ej: lo primero que olés",
  corazonCuando: "Va junto al título de las notas de corazón de la ficha. Ej: cuando se asienta",
  fondoCuando: "Va junto al título de las notas de fondo de la ficha. Ej: lo que queda en la piel",
  fuenteDeLaPiramide: "Va debajo de la pirámide. Vacío, no se muestra. Ej: Pirámide según Fragrantica.",
  botellaAyuda: "Ya no se usa: el número de botella no se muestra en ningún sitio.",
  mensajeQueSeAbre: "Va antes del mensaje que se escribe al abrir WhatsApp. Ej: Se abre WhatsApp con este mensaje:",
  etiquetaLeyenda: "Ya no se usa: el número de botella no se muestra en ningún sitio.",
  contador: `Va junto a los filtros y dice cuántos perfumes se ven. ${MARCADOR_DE_LA_CANTIDAD} se cambia por la cantidad. Ej: Se ven ${MARCADOR_DE_LA_CANTIDAD} perfumes`,
  contadorDeUno: "El contador cuando se ve un solo perfume. Ej: Se ve 1 perfume",
  indice: "Lo lee quien usa un lector de pantalla para nombrar la lista de perfumes.",
};

function esSinUso(nombre: TextoDeProductos): boolean {
  return (TEXTOS_SIN_USO as readonly string[]).includes(nombre);
}

/**
 * El campo de un texto de la sección. Los de decants llevan su texto de partida (así un catálogo que no los trae, y los que ya
 * existían, los tienen). Los de `TEXTOS_SIN_USO` no se muestran nunca; el contador de la vitrina tiene que llevar el marcador de la
 * cantidad, y lo hace cumplir la regla de cada guardado (`reglas/cadaGuardado.ts`), que también corre en un borrador.
 */
function campoDeUnTexto(nombre: TextoDeProductos, condicion?: Condition): TextField {
  const largo = LARGO_DE_LOS_TEXTOS_LARGOS[nombre] ?? LARGO_DE_UN_TEXTO;
  const opcional = (TEXTOS_DE_LA_VITRINA_OPCIONALES as readonly string[]).includes(nombre);
  const campo = campoTexto(nombre, ETIQUETAS_DE_LOS_TEXTOS[nombre], largo, { descripcion: DESCRIPCION_DE_LOS_TEXTOS[nombre], obligatorio: !opcional });
  return {
    ...campo,
    ...(Object.hasOwn(TEXTOS_DE_PARTIDA, nombre) ? { defaultValue: TEXTOS_DE_PARTIDA[nombre] } : {}),
    ...(esSinUso(nombre) ? { admin: { ...campo.admin, condition: NUNCA } } : condicion ? { admin: { ...campo.admin, condition: condicion } } : {}),
    ...(nombre === "contador" ? { custom: { marcadorObligatorio: MARCADOR_DE_LA_CANTIDAD, mensajeDelMarcador: MENSAJE_DEL_MARCADOR_DEL_CONTADOR } } : {}),
  };
}

/**
 * El grupo `textos` con esos textos, cada uno obligatorio y de hasta `LARGO_DE_UN_TEXTO` caracteres (más los de las frases, cada uno
 * con su tope). Los de la fuente de la pirámide y la leyenda de la etiqueta pueden quedar vacíos. `condiciones` esconde del panel
 * los textos de una variante que la sección no tiene puesta (y Payload no los valida): lleva los de la vitrina y los de los giros,
 * y el resto del grupo se ve siempre.
 */
export function campoTextos(nombres: readonly TextoDeProductos[], condiciones: Partial<Record<TextoDeProductos, Condition>> = {}): GroupField {
  return {
    name: "textos",
    type: "group",
    label: "Textos de la sección",
    admin: { description: "Lo que dicen los botones y los rótulos de la sección." },
    fields: nombres.map((nombre) => campoDeUnTexto(nombre, condiciones[nombre])),
  };
}

/**
 * Los textos guardados, en la forma del contrato. Uno que falta queda ausente y lo rechaza el contrato. Con el molde del sitio, en
 * uno sin datos de perfume (comercios) los de `TEXTOS_DE_DATOS_DE_PERFUME` salen vacíos, guardados o no (DP3); sin molde, o en uno
 * con datos de perfume, salen los guardados, como siempre.
 */
export function aTextos<T extends TextoDeProductos>(guardados: Partial<Record<T, string | null>> | null | undefined, nombres: readonly T[], molde?: unknown): Record<T, string> {
  const vaciar = molde !== undefined && !elMoldeTieneDatosDePerfume(molde);
  const dePerfume = new Set<string>(TEXTOS_DE_DATOS_DE_PERFUME);
  return Object.fromEntries(nombres.map((nombre) => [nombre, vaciar && dePerfume.has(nombre) ? "" : guardados?.[nombre]])) as Record<T, string>;
}

/** El largo del mensaje de consulta: viaja dentro de la dirección de WhatsApp. */
const LARGO_DEL_MENSAJE_DE_CONSULTA = 160;

/**
 * La acción de consulta de la sección (al nacer, WhatsApp) y el mensaje con el que se abre el chat de cada producto. El
 * producto no guarda una acción: la lleva la sección (diseño, sección 3, «Acción de consulta»).
 */
export function camposDeLaConsulta(
  descripcionDelMensaje = "El mensaje que abre el chat de cada producto. {producto}, {casa} y {presentacion} se cambian por el nombre, la casa y la presentación.",
): Field[] {
  return [campoAccion("accion"), campoTexto("mensajeDeConsulta", "Mensaje de consulta", LARGO_DEL_MENSAJE_DE_CONSULTA, { descripcion: descripcionDelMensaje })];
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
