import type { ContenidoDeSitio } from "@axs/cms-client";

/**
 * Lo que el sitio de decants le sumó al contrato (diseño del sitio de decants, sección 11): todas llegan siempre, nulas, vacías o con
 * el valor de siempre, para que el sitio no pregunte si existen. Acosta no las usa, así que «no cambia» quiere decir
 * que lo publicado, sin estas claves, es igual al de antes de decants (sección 3).
 */
const CLAVES_NUEVAS_DEL_PRODUCTO = ["notasSimples", "paraCuando", "numeroDeBotella", "imagenIlustrativa", "imagenDePrueba", "imagenDelDecant", "imagenDelDecantIlustrativa", "ancla"] as const;
const CLAVES_NUEVAS_DE_LA_PORTADA = ["enfasis", "giro", "textos"] as const;
const CLAVES_NUEVAS_DEL_CATALOGO = ["gruposDeFiltros", "minimoParaFiltros", "ayuda"] as const;
const TEXTOS_NUEVOS_DEL_CATALOGO = [
  "paraCuando",
  "botella",
  "prueba",
  // Los de la vitrina (tarea 4 del rediseño).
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
  // Los del contador de la vitrina (ronda 1 de la tarea 10 del rediseño).
  "contador",
  "contadorDeUno",
] as const;
const CLAVES_NUEVAS_DE_LA_PASARELA = ["nota", "bajada"] as const;
const TEXTOS_NUEVOS_DE_LA_PASARELA = ["pausar", "seguir", "verElGiro", "verLaFicha", "indice"] as const;

type Objeto = Record<string, unknown>;

function esObjeto(valor: unknown): valor is Objeto {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function quitar(objeto: Objeto, claves: readonly string[]): void {
  for (const clave of claves) delete objeto[clave];
}

/** Un producto de cualquier sección: la lista de un catálogo, la de los destacados, las diapositivas de la pasarela, la estrella. */
function quitarDelProducto(producto: unknown): void {
  if (esObjeto(producto)) quitar(producto, CLAVES_NUEVAS_DEL_PRODUCTO);
}

/**
 * El mismo contenido sin las claves que sumó el sitio de decants: de cada producto `notasSimples`, `paraCuando`, `numeroDeBotella`,
 * `imagenIlustrativa`, `imagenDePrueba`, `imagenDelDecant`, `imagenDelDecantIlustrativa` y `ancla` (rediseño de los sitios); de la portada `enfasis`, `giro` y `textos`
 * (tarea 3 del rediseño); del catálogo `gruposDeFiltros`, `minimoParaFiltros` y los textos `paraCuando`, `botella` y
 * `prueba`, y desde la tarea 4 del rediseño la `ayuda` y los once textos de la vitrina; de la pasarela `nota` (tarea 17), la `bajada` y los
 * cinco textos de los giros; de «Qué es un decant» las `medidas`; de los enlaces la `imagen`; de los ajustes `textosDeFotos`. No toca el original. Sirve también para el JSON que servía el CMS antes de decants (que
 * no las traía), por eso no pasa por el esquema: recorre lo que hay.
 */
export function sinLasClavesNuevas(contenido: ContenidoDeSitio): ContenidoDeSitio {
  const copia: unknown = structuredClone(contenido);
  if (!esObjeto(copia)) return copia as ContenidoDeSitio;
  if (esObjeto(copia["ajustes"])) delete copia["ajustes"]["textosDeFotos"];
  const secciones = Array.isArray(copia["secciones"]) ? copia["secciones"] : [];
  for (const seccion of secciones) {
    if (!esObjeto(seccion)) continue;
    if (seccion["tipo"] === "portada") quitar(seccion, CLAVES_NUEVAS_DE_LA_PORTADA);
    if (seccion["tipo"] === "catalogo") {
      quitar(seccion, CLAVES_NUEVAS_DEL_CATALOGO);
      if (esObjeto(seccion["textos"])) quitar(seccion["textos"], TEXTOS_NUEVOS_DEL_CATALOGO);
    }
    if (seccion["tipo"] === "pasarelaDeProductos") {
      quitar(seccion, CLAVES_NUEVAS_DE_LA_PASARELA);
      if (esObjeto(seccion["textos"])) quitar(seccion["textos"], TEXTOS_NUEVOS_DE_LA_PASARELA);
    }
    if (seccion["tipo"] === "decantsQueEs") delete seccion["medidas"];
    if (seccion["tipo"] === "enlaces") delete seccion["imagen"];
    if (Array.isArray(seccion["productos"])) seccion["productos"].forEach(quitarDelProducto);
    if (Array.isArray(seccion["diapositivas"])) for (const diapositiva of seccion["diapositivas"]) if (esObjeto(diapositiva)) quitarDelProducto(diapositiva["producto"]);
    quitarDelProducto(seccion["producto"]);
  }
  return copia as ContenidoDeSitio;
}
