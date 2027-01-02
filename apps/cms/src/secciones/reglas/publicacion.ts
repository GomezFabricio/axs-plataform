import type { Field } from "payload";
import {
  FAMILIAS,
  TIPOS_DE_AXS,
  TIPOS_DE_CATALOGO,
  TIPOS_DE_DECANTS,
  textosQueSiguenDeEjemplo,
  type Molde,
  type TextoDeUnProducto,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { ETIQUETAS_DE_LAS_PARTES, parteDelCampo } from "../../panel/editorDelSitio";
import { CAMPOS_DE_AJUSTES } from "../ajustes";
import { BLOQUES } from "../bloques";
import { SOLO_EN_LA_VARIANTE } from "../bloques/comunes";
import { contarLugaresUsados } from "../lugares";
import { reglasDeAxsAlPublicar } from "./axs";
import { etiquetaDe, type Incumplimiento } from "./cadaGuardado";
import type { ContextoDePublicacion } from "./contexto";
import { lugarDe } from "./lugarDe";
import { camposDeArriba, etiquetaDelCampo, recorrerCampos } from "./recorrer";
import { CAMPOS_DEL_SITIO, referenciasDe } from "./referencias";

/**
 * Las reglas que valen solo cuando el resultado queda publicado (sección 6 del diseño): 2, 3
 * (obligatorias y mínimo), 4, 5, 6 y 10, la validez de las acciones `seccion` (sección 8), los lugares del plan, el
 * texto de ejemplo (sección 7 del diseño del molde de marca personal), la foto que falta en una sección de catálogo
 * (sección 14), el catálogo sin productos, la pasarela de giros sin un catálogo en vitrina (DP15 del rediseño) y los productos de ejemplo (diseño del molde de perfumerías). Un borrador
 * puede quedar a mitad de camino; lo publicado, nunca. La de las fotos ilustrativas (diseño del sitio de decants, sección 16)
 * mira todo el documento, también lo oculto. (La regla del botón del pack de DP7 se quitó en la
 * tarea 18, cuando se diseñó su aspecto.)
 *
 * Trabajan sobre el documento entero, con la forma que guarda Payload (`blockType`, `variante`,
 * `visible`), y no usan Payload más que sus tipos. Lo oculto no se publica: las reglas que miran el
 * contenido de una sección (3, 4, 5, 6, 10 y las acciones) juzgan solo las visibles. La 2 mira
 * todas, porque un tipo repetido, oculto o no, sigue "en el sitio".
 */

/**
 * Las listas que piden un mínimo de elementos (regla 10), por tipo de sección: el campo de esa sección y cuántos
 * elementos necesita. La sección se dibuja con un título y un cuerpo vacío si la lista no tiene nada; la de reels,
 * sin reels, no se dibuja (DP23: queda oculta, y una visible necesita al menos uno). Las del molde de marca
 * personal piden lo que su diseño necesita para verse bien (diseño, sección 8): tres fotos, dos cifras, dos
 * publicaciones.
 */
export const LISTAS_CON_MINIMO: Readonly<Partial<Record<TipoDeSeccion, { campo: string; minimo: number }>>> = {
  faq: { campo: "items", minimo: 1 },
  testimonios: { campo: "testimonios", minimo: 1 },
  sobreMi: { campo: "parrafos", minimo: 1 },
  marcas: { campo: "marcas", minimo: 1 },
  comoTrabajo: { campo: "pasos", minimo: 1 },
  sabrinaPilares: { campo: "pilares", minimo: 1 },
  sabrinaExperiencias: { campo: "experiencias", minimo: 1 },
  sabrinaPack: { campo: "incluye", minimo: 1 },
  sabrinaReels: { campo: "reels", minimo: 1 },
  // `portada` no tiene listas y `propuestas[].incluye`, que está dentro de otra lista, puede quedar vacía.
  galeria: { campo: "fotos", minimo: 3 },
  enlaces: { campo: "enlaces", minimo: 1 },
  cifras: { campo: "cifras", minimo: 2 },
  propuestas: { campo: "propuestas", minimo: 1 },
  contenidos: { campo: "piezas", minimo: 2 },
  // Las del molde de perfumes (diseño del molde de perfumerías, sección 6): los destacados son una relación con productos, que
  // cuenta como lista (D44), y el local necesita al menos un horario. El catálogo y las promociones no guardan productos: los
  // arma el endpoint, y el catálogo tiene su propia regla (`reglaDelCatalogo`).
  destacados: { campo: "productos", minimo: 1 },
  local: { campo: "horarios", minimo: 1 },
  // Las de lujo (diseño del molde de perfumerías, secciones 8.1 y 8.2): una pasarela con una sola diapositiva no tiene a dónde
  // pasar, y la secuencia del producto estrella cuenta de 2 a 4 momentos.
  pasarelaDeProductos: { campo: "diapositivas", minimo: 2 },
  // Las de decants (sección 8 del diseño del sitio de decants): unos combos visibles sin ningún combo no se publican. «Cómo
  // pedir» no está acá: sus tres pasos los pide Payload (`required` y `minRows`, ver `LISTAS_SIN_MINIMO`).
  decantsCombos: { campo: "combos", minimo: 1 },
  productoEstrella: { campo: "momentos", minimo: 2 },
};

/**
 * Las listas que no piden ningún elemento, con su razón. Un test recorre la configuración y falla si una
 * lista no está en esta ni en `LISTAS_CON_MINIMO`: quien suma una lista decide qué pasa si queda vacía.
 * - `sabrinaHero.escenas`: la pide Payload (`required` y `minRows: 1`), con su propio mensaje.
 * - `sabrinaExperiencias.tambienOrganizo`: la etiqueta de al lado sigue siendo un título válido, y el
 *   contrato de hoy admite la lista vacía.
 * - `decantsComoPedir.pasos`: son exactamente tres y los pide Payload (`required`, `minRows` y `maxRows` de 3), con su propio mensaje.
 * - `decantsQueEs.medidas`: son de cero a tres y la sección se dibuja igual sin ninguna (DP13 del rediseño de los sitios); las pide el
 *   diseño del negocio, no el contrato.
 * - `axsPanel.capturas`, `axsAMedida.puntos` y `axsAMedida.ejemplos`: las pide Payload (`required`, `minRows` y `maxRows`) solo si la
 *   sección se ve, con su propio mensaje (`listaDeAxs`): una oculta puede quedar a medio cargar. Quedan fuera de `LISTAS_CON_MINIMO`
 *   porque esa tabla guarda un solo mínimo por sección y «A medida» tiene dos listas con el suyo.
 * - `axsRubros.rubros`, `axsPlanes.planes` y `axsLegales.documentos`: las pide Payload de la misma manera (los rubros de uno hasta la
 *   cantidad de moldes genéricos; los planes y los documentos, exactamente dos). Las listas de adentro de cada una (las muestras de un rubro,
 *   lo que trae, lo que incluye un plan, los apartados) cuelgan de ellas y se piden con la misma regla.
 * - `ajustes.pie.enlaces`: el pie se dibuja sin enlaces, y quien no tiene redes tiene que poder publicar.
 */
export const LISTAS_SIN_MINIMO: readonly string[] = [
  "sabrinaHero.escenas",
  "sabrinaExperiencias.tambienOrganizo",
  "decantsComoPedir.pasos",
  "decantsQueEs.medidas",
  "axsPanel.capturas",
  "axsAMedida.puntos",
  "axsAMedida.ejemplos",
  "axsRubros.rubros",
  "axsPlanes.planes",
  "axsLegales.documentos",
  "ajustes.pie.enlaces",
];

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Una sección del documento con su lugar (el de `secciones.<indice>`) y si se ve. */
export interface Seccion {
  indice: number;
  tipo: unknown;
  variante: unknown;
  /** Solo `visible: true` se publica: lo que no se eligió no se muestra. */
  visible: boolean;
  datos: Record<string, unknown>;
}

function seccionesDe(datos: Record<string, unknown>): Seccion[] {
  const filas = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  return filas.flatMap((fila, indice): Seccion[] =>
    esRegistro(fila)
      ? [{ indice, tipo: fila["blockType"], variante: fila["variante"], visible: fila["visible"] === true, datos: fila }]
      : [],
  );
}

/** Regla 2: un tipo no se repite. La segunda sección (y cada una de las que siguen) lleva el mensaje. */
function reglaDeLosTiposRepetidos(secciones: Seccion[]): Incumplimiento[] {
  const vistos = new Set<unknown>();
  return secciones.flatMap(({ indice, tipo }): Incumplimiento[] => {
    if (!vistos.has(tipo)) {
      vistos.add(tipo);
      return [];
    }
    return [
      { ruta: `secciones.${indice}`, mensaje: `«${etiquetaDe(tipo)}» ya está en el sitio: cada sección va una sola vez.`, regla: "tiposRepetidos" },
    ];
  });
}

/** Regla 3: las obligatorias del molde no se quitan ni se ocultan, y el sitio muestra al menos el mínimo. */
function reglaDeLasObligatorias(visibles: Seccion[], molde: Molde): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (const tipo of molde.obligatorias) {
    if (!visibles.some((seccion) => seccion.tipo === tipo)) {
      incumplimientos.push({ ruta: "secciones", mensaje: `«${etiquetaDe(tipo)}» no se puede quitar ni ocultar.`, regla: "obligatorias" });
    }
  }
  if (visibles.length < molde.minimoDeVisibles) {
    const cantidad = molde.minimoDeVisibles === 1 ? "1 sección" : `${molde.minimoDeVisibles} secciones`;
    incumplimientos.push({ ruta: "secciones", mensaje: `El sitio tiene que mostrar al menos ${cantidad}.`, regla: "obligatorias" });
  }
  return incumplimientos;
}

/**
 * Regla 4: lo que va al principio va al principio, en el orden del molde. Los tipos que el sitio muestra
 * tienen que ser, en ese orden, las primeras secciones visibles: una oculta antes no las corre.
 */
function reglaDeLoQueVaAlPrincipio(visibles: Seccion[], molde: Molde): Incumplimiento[] {
  const presentes = molde.alPrincipio.filter((tipo) => visibles.some((seccion) => seccion.tipo === tipo));
  return presentes.flatMap((tipo, posicion): Incumplimiento[] => {
    if (visibles[posicion]?.tipo === tipo) return [];
    const lugar = visibles.find((seccion) => seccion.tipo === tipo);
    return [{ ruta: `secciones.${lugar?.indice ?? posicion}`, mensaje: `«${etiquetaDe(tipo)}» tiene que ir al principio.`, regla: "alPrincipio" }];
  });
}

/** La familia de diseño de una sección; una variante sin elegir o desconocida no tiene. */
function familiaDe({ tipo, variante }: Seccion): string | undefined {
  if (typeof tipo !== "string" || typeof variante !== "string" || !Object.hasOwn(FAMILIAS, tipo)) return undefined;
  const familias = FAMILIAS[tipo as TipoDeSeccion] as Record<string, string>;
  return Object.hasOwn(familias, variante) ? familias[variante] : undefined;
}

/**
 * Regla 5: no más de dos secciones visibles seguidas de la misma familia. Una oculta no corta la seguidilla:
 * quien visita el sitio no la ve y las que quedan juntas se ven juntas. Cada tercia se nombra en el lugar de
 * su tercera sección.
 */
function reglaDeLaMismaFamilia(visibles: Seccion[]): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (let i = 2; i < visibles.length; i++) {
    const tercia = [visibles[i - 2], visibles[i - 1], visibles[i]] as [Seccion, Seccion, Seccion];
    const [a, b, c] = tercia.map(familiaDe);
    if (a !== undefined && a === b && b === c) {
      const [uno, dos, tres] = tercia.map(({ tipo }) => `«${etiquetaDe(tipo)}»`);
      incumplimientos.push({
        ruta: `secciones.${tercia[2].indice}`,
        mensaje: `No pueden ir más de dos secciones seguidas con el mismo diseño: ${uno}, ${dos} y ${tres}.`,
        regla: "mismaFamilia",
      });
    }
  }
  return incumplimientos;
}

function lista(seccion: Seccion, campo: string): Array<Record<string, unknown>> {
  const valor = seccion.datos[campo];
  return Array.isArray(valor) ? valor.filter(esRegistro) : [];
}

/** Regla 6: un destacado por lista. */
function reglaDelDestacado(visibles: Seccion[]): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (const seccion of visibles) {
    if (seccion.tipo === "testimonios") {
      if (lista(seccion, "testimonios").filter((testimonio) => testimonio["destacado"] === true).length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.testimonios`, mensaje: "Solo un testimonio puede ir destacado.", regla: "destacado" });
      }
    } else if (seccion.tipo === "propuestas") {
      if (lista(seccion, "propuestas").filter((propuesta) => propuesta["destacada"] === true).length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.propuestas`, mensaje: "Solo una propuesta puede ir destacada.", regla: "destacado" });
      }
    } else if (seccion.tipo === "enlaces") {
      if (lista(seccion, "enlaces").filter((enlace) => enlace["destacado"] === true).length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.enlaces`, mensaje: "Solo un enlace puede ir destacado.", regla: "destacado" });
      }
    } else if (seccion.tipo === "sabrinaPilares") {
      const pilares = lista(seccion, "pilares");
      if (pilares.filter((pilar) => pilar["lugar"] === "grande").length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.pilares`, mensaje: "Solo un pilar puede ocupar el lugar grande.", regla: "destacado" });
      }
      if (pilares.filter((pilar) => pilar["lugar"] === "banda").length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.pilares`, mensaje: "Solo un pilar puede ocupar la banda.", regla: "destacado" });
      }
    }
  }
  return incumplimientos;
}

/** Regla 10: las listas de `LISTAS_CON_MINIMO` necesitan sus elementos. Una que ni viaja cuenta como vacía. */
function reglaDeLasListasVacias(visibles: Seccion[]): Incumplimiento[] {
  return visibles.flatMap((seccion): Incumplimiento[] => {
    const lista = typeof seccion.tipo === "string" && Object.hasOwn(LISTAS_CON_MINIMO, seccion.tipo)
      ? LISTAS_CON_MINIMO[seccion.tipo as TipoDeSeccion]
      : undefined;
    if (lista === undefined) return [];
    const valor = seccion.datos[lista.campo];
    if (Array.isArray(valor) && valor.length >= lista.minimo) return [];
    const mensaje = lista.minimo === 1 ? "Esta lista necesita al menos un elemento." : `Esta lista necesita al menos ${lista.minimo} elementos.`;
    return [{ ruta: `secciones.${seccion.indice}.${lista.campo}`, mensaje, regla: "listaVacia" }];
  });
}

/**
 * Un campo de foto que la sección no puede publicar sin: un archivo de la biblioteca de fotos, obligatorio o marcado para la
 * variante con la que se ve la sección (`SOLO_EN_LA_VARIANTE`: la foto del local, solo en `fotoYDatos`).
 */
function esFotoObligatoria(campo: Field, variante: unknown): boolean {
  if (campo.type !== "upload" || campo.relationTo !== "medios") return false;
  return campo.required === true || (typeof variante === "string" && campo.custom?.[SOLO_EN_LA_VARIANTE] === variante);
}

/** Las secciones a las que se les pide su foto al publicar: las de catálogo, las tres de decants y las de Axs. */
const CON_LA_REGLA_DE_LA_FOTO: readonly unknown[] = [...TIPOS_DE_CATALOGO, ...TIPOS_DE_DECANTS, ...TIPOS_DE_AXS];

/**
 * Regla de la foto faltante (diseño, sección 14): una sección visible de catálogo no se publica sin las fotos que
 * su bloque pide. Se mira cada campo de foto obligatorio, también el de cada elemento de una lista. Lo que publica
 * el contrato nunca trae una foto nula (DP11): esta regla frena antes de guardar lo que no la tiene. Las exclusivas de Sabrina
 * y de lujo siguen con lo que pide Payload; las tres de decants (`TIPOS_DE_DECANTS`) también la cumplen, porque la foto de «Qué
 * es un decant» se pide solo en una variante y Payload no sabe de variantes. Las de Axs (`TIPOS_DE_AXS`) la cumplen para dar el mensaje de siempre
 * («Falta la foto en «Portada»») también en la vista al costado y en «Primeros pasos», que no pasan por Payload.
 */
function reglaDeLaFotoFaltante(visibles: Seccion[]): Incumplimiento[] {
  return visibles.flatMap((seccion): Incumplimiento[] => {
    const bloque = CON_LA_REGLA_DE_LA_FOTO.includes(seccion.tipo) ? BLOQUES.find((candidato) => candidato.slug === seccion.tipo) : undefined;
    if (!bloque) return [];
    return recorrerCampos(bloque.fields, BLOQUES, seccion.datos, { ausentes: true })
      .filter(({ campo, valor }) => esFotoObligatoria(campo, seccion.variante) && (valor === undefined || valor === null || valor === ""))
      .map(({ ruta }): Incumplimiento => ({ ruta: `secciones.${seccion.indice}.${ruta}`, mensaje: `Falta la foto en «${etiquetaDe(seccion.tipo)}».`, regla: "fotoFaltante" }));
  });
}

/**
 * Regla del catálogo (diseño del molde de perfumerías, sección 6.1): un catálogo visible sin ningún producto que el público
 * pueda ver no se publica. Cuántos hay lo cuenta quien arma el contexto, y sin el dato, ninguno. Lo que el público vería depende
 * de la opción del catálogo (diseño del sitio de decants, sección 8.4): con «no mostrar la presentación sin precio» (`ocultar`)
 * solo cuentan los productos con alguna presentación con monto (`productosConPrecio`), y no los diez activos que no tienen
 * ninguno; con «a consultar», todos los activos (`productosActivos`).
 */
function reglaDelCatalogo(visibles: Seccion[], contexto: ContextoDePublicacion): Incumplimiento[] {
  return visibles
    .filter((seccion) => seccion.tipo === "catalogo")
    .filter((seccion) => (seccion.datos["presentacionesSinPrecio"] === "ocultar" ? (contexto.productosConPrecio ?? 0) : (contexto.productosActivos ?? 0)) === 0)
    .map((seccion): Incumplimiento => ({ ruta: `secciones.${seccion.indice}`, mensaje: "El catálogo necesita al menos un producto activo.", regla: "catalogo" }));
}

/** Lo que se dice cuando la pasarela de giros no tiene un catálogo en vitrina que abra sus fichas (DP15 del rediseño de los sitios). */
export const MENSAJE_DE_LA_PASARELA_SIN_VITRINA =
  "La pasarela de giros abre las fichas del catálogo: mostrá el catálogo en la variante «Vitrina» para publicar.";

/**
 * Regla de la pasarela de giros (DP15): «Ver la ficha» de cada perfume abre la ficha del catálogo (`#perfume/<ancla>`), que solo
 * existe en el catálogo `vitrina`. Una pasarela `giros` visible necesita un catálogo `vitrina` visible: con el catálogo oculto, o en
 * otra variante, tampoco se publica. Una pasarela oculta o en `escenario` no lo pide. El mensaje va en la pasarela.
 */
function reglaDeLaPasarelaDeGiros(visibles: Seccion[]): Incumplimiento[] {
  const hayVitrina = visibles.some((seccion) => seccion.tipo === "catalogo" && seccion.variante === "vitrina");
  if (hayVitrina) return [];
  return visibles
    .filter((seccion) => seccion.tipo === "pasarelaDeProductos" && seccion.variante === "giros")
    .map((seccion) => ({ ruta: `secciones.${seccion.indice}`, mensaje: MENSAJE_DE_LA_PASARELA_SIN_VITRINA, regla: "pasarelaDeGiros" }));
}

/**
 * Regla de los productos de ejemplo (diseño del molde de perfumerías, secciones 7 y 10): un sitio no se publica mientras su
 * cliente tenga un producto de ejemplo activo, se vea o no en una sección. Cuáles son lo dice quien arma el contexto
 * (`productosDeEjemplo`); sin el dato, ninguno.
 */
function reglaDeLosProductosDeEjemplo(contexto: ContextoDePublicacion): Incumplimiento[] {
  const nombres = contexto.productosDeEjemplo ?? [];
  if (nombres.length === 0) return [];
  const lista = nombres.map((nombre) => `«${nombre}»`).join(", ");
  return [{ ruta: "secciones", mensaje: `Hay productos de ejemplo activos: ${lista}. Cambialos por los tuyos o borralos.`, regla: "productoDeEjemplo" }];
}

/**
 * Regla de las fotos ilustrativas (diseño del sitio de decants, sección 16): una foto marcada como ilustrativa va solo como la
 * foto de un producto, así que ningún sitio se publica con una en una sección o en los ajustes (la imagen al compartir). Se
 * miran todas las secciones, también las ocultas: el documento publicado las guarda y bastaría con mostrarlas. Qué fotos están
 * marcadas lo dice quien arma el contexto (`fotosIlustrativas`); sin el dato, ninguna. La foto de prueba de un producto la
 * frena el guardado del producto y el endpoint. Un molde que las acepta en todo el sitio (`fotosIlustrativasEnTodoElSitio`, el
 * de decants por D8 del rediseño) no tiene esta regla.
 */
function reglaDeLasFotosIlustrativas(datos: Record<string, unknown>, molde: Molde, contexto: ContextoDePublicacion): Incumplimiento[] {
  if (molde.fotosIlustrativasEnTodoElSitio === true) return [];
  const marcadas = contexto.fotosIlustrativas;
  if (marcadas === undefined || marcadas.size === 0) return [];
  return referenciasDe(datos, CAMPOS_DEL_SITIO)
    .filter(({ biblioteca, id }) => biblioteca === "medios" && marcadas.has(id))
    .map(({ ruta, etiqueta }): Incumplimiento => ({
      ruta,
      mensaje: `«${lugarDe(ruta, datos, CAMPOS_DEL_SITIO) ?? etiqueta}» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto.`,
      regla: "fotoIlustrativa",
    }));
}

/** Cómo se llama cada texto de un producto en los mensajes. */
const ETIQUETAS_DE_LOS_TEXTOS_DEL_PRODUCTO: Readonly<Record<TextoDeUnProducto, string>> = {
  casa: "Casa",
  descripcion: "Descripción",
  salida: "Notas de salida",
  corazon: "Notas de corazón",
  fondo: "Notas de fondo",
};

/**
 * Regla de los textos de ejemplo de un producto (D72): un producto que dejó de ser de ejemplo (el cliente le cambió el nombre y le
 * puso foto) no se publica con la casa, la descripción o una nota de uno de ejemplo. Un mensaje por producto y texto. Los que
 * siguen siendo de ejemplo ya los frena `reglaDeLosProductosDeEjemplo`. Sin el dato, ninguno.
 */
function reglaDeLosTextosDeEjemploDeLosProductos(contexto: ContextoDePublicacion): Incumplimiento[] {
  return (contexto.productosConTextoDeEjemplo ?? []).map(({ nombre, texto }): Incumplimiento => ({
    ruta: "secciones",
    mensaje: `El producto «${nombre}» todavía tiene el texto de ejemplo en «${ETIQUETAS_DE_LOS_TEXTOS_DEL_PRODUCTO[texto]}».`,
    regla: "textoDeEjemploDeUnProducto",
  }));
}

/** Cada acción `seccion` que hay en `valor` y la ruta de su grupo. Un destino guardado en una acción de otro tipo no cuenta. */
function accionesHacia(valor: unknown, ruta: string, salida: Array<{ ruta: string; destino: string }>): void {
  if (Array.isArray(valor)) {
    valor.forEach((elemento, indice) => accionesHacia(elemento, `${ruta}.${indice}`, salida));
  } else if (esRegistro(valor)) {
    if (valor["tipo"] === "seccion" && typeof valor["destino"] === "string") salida.push({ ruta, destino: valor["destino"] });
    for (const [nombre, hijo] of Object.entries(valor)) accionesHacia(hijo, ruta ? `${ruta}.${nombre}` : nombre, salida);
  }
}

/**
 * La acción que lleva a una sección (sección 8): la sección de destino tiene que estar visible en el sitio.
 * Se miran las acciones de los ajustes (la cabecera, la bandera) y las de las secciones visibles; las de una
 * sección oculta no se publican. Un destino que falta lo rechaza Payload (es obligatorio), no esta regla.
 */
function reglaDeLasAccionesHaciaSecciones(datos: Record<string, unknown>, visibles: Seccion[]): Incumplimiento[] {
  const acciones: Array<{ ruta: string; destino: string }> = [];
  for (const [nombre, valor] of Object.entries(datos)) {
    if (nombre !== "secciones") accionesHacia(valor, nombre, acciones);
  }
  for (const seccion of visibles) accionesHacia(seccion.datos, `secciones.${seccion.indice}`, acciones);
  return acciones
    .filter(({ destino }) => !visibles.some((seccion) => seccion.tipo === destino))
    .map(({ ruta, destino }): Incumplimiento => ({
      ruta,
      mensaje: `El botón lleva a «${etiquetaDe(destino)}», que no está visible en el sitio.`,
      regla: "accionHaciaSeccion",
    }));
}

/**
 * Regla de los lugares (diseño, sección 4): el sitio no muestra más secciones que los lugares de su plan. Un lugar es
 * una sección visible, la portada incluida; las ocultas no ocupan lugar. Sin límite (`null`, un sitio a medida) no hay nada que juzgar.
 */
function reglaDeLosLugares(secciones: Seccion[], lugares: number | null): Incumplimiento[] {
  if (lugares === null) return [];
  const usados = contarLugaresUsados(secciones);
  if (usados <= lugares) return [];
  return [
    {
      ruta: "secciones",
      mensaje: `Tu plan incluye ${lugares} lugares y el sitio muestra ${usados} secciones. Ocultá ${usados - lugares} para publicar.`,
      regla: "lugares",
    },
  ];
}

/**
 * La etiqueta del campo `nombre` que está en el camino de `ruta` (sin los números de las filas), buscada en `campos`. Para
 * un texto suelto de una lista (`parrafos.0.texto`, con `nombre` `parrafos`) es la de la lista. Sin un campo con ese nombre
 * en el camino, el nombre tal cual.
 */
function etiquetaEnElCamino(campos: Field[], ruta: string[], nombre: string): string {
  let etiqueta = nombre;
  let actuales = campos;
  for (const segmento of ruta.filter((parte) => !/^\d+$/.test(parte))) {
    const campo = camposDeArriba(actuales).find((candidato) => "name" in candidato && candidato.name === segmento);
    if (!campo) break;
    if (segmento === nombre) etiqueta = etiquetaDelCampo(campo);
    actuales = "fields" in campo ? campo.fields : [];
  }
  return etiqueta;
}

/**
 * Regla del texto de ejemplo (diseño, sección 7): una sección visible o un ajuste no se publica con un texto a reemplazar
 * igual al de la plantilla de su molde, con los marcadores puestos con la generación del sitio. Qué sigue de ejemplo lo
 * decide `textosQueSiguenDeEjemplo`; acá se arma cada mensaje con la etiqueta de la sección (o el nombre de la parte del
 * editor donde está el ajuste) y la del campo. Sin plantilla o sin generación (Sabrina, un sitio creado a mano) no pide
 * nada: no hay con qué comparar.
 */
export function reglaDelTextoDeEjemplo(datos: Record<string, unknown>, contexto: ContextoDePublicacion): Incumplimiento[] {
  if (!contexto.plantilla || !contexto.generacion) return [];
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  return textosQueSiguenDeEjemplo(datos, contexto.plantilla, contexto.generacion).map(({ ruta, campo }): Incumplimiento => {
    const [primero = "", ...resto] = ruta.split(".");
    let lugar: string;
    let etiqueta: string;
    if (primero === "secciones") {
      const [indice, ...enLaSeccion] = resto;
      const fila: unknown = secciones[Number(indice)];
      const tipo = esRegistro(fila) ? fila["blockType"] : undefined;
      const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
      lugar = etiquetaDe(tipo);
      etiqueta = etiquetaEnElCamino(bloque?.fields ?? [], enLaSeccion, campo);
    } else {
      const parte = parteDelCampo(primero);
      lugar = parte ? ETIQUETAS_DE_LAS_PARTES[parte] : etiquetaEnElCamino(CAMPOS_DE_AJUSTES, [primero], primero);
      etiqueta = etiquetaEnElCamino(CAMPOS_DE_AJUSTES, [primero, ...resto], campo);
    }
    return { ruta, mensaje: `«${lugar}» todavía tiene el texto de ejemplo en «${etiqueta}».`, regla: "textoDeEjemplo" };
  });
}

/**
 * Regla del nombre provisorio (sitio de decants, secciones 15 y 20 del diseño): el negocio todavía puede no haber elegido su nombre, y
 * un sitio que nace con el nombre provisorio de su plantilla (`Plantilla.nombreProvisorio`) no se publica mientras lo conserve. La
 * plantilla de su molde es la que lo declara: sin plantilla, o con una que no tiene nombre provisorio (todas menos la de decants), no
 * pide nada. Un sitio que Axs creó con un nombre propio no lo tiene, así que no se toma por provisorio. Se comparan sin los espacios de
 * las puntas ni las mayúsculas.
 */
export function reglaDelNombreProvisorio(datos: Record<string, unknown>, contexto: ContextoDePublicacion): Incumplimiento[] {
  const provisorio = contexto.plantilla?.nombreProvisorio;
  const nombre = datos["nombre"];
  if (provisorio === undefined || typeof nombre !== "string") return [];
  if (nombre.trim().toLocaleLowerCase("es-AR") !== provisorio.trim().toLocaleLowerCase("es-AR")) return [];
  return [{ ruta: "nombre", mensaje: `Falta el nombre del negocio: el sitio todavía se llama «${provisorio}». Cambialo en «Nombre del sitio» antes de publicar.`, regla: "nombreProvisorio" }];
}

/**
 * Regla del diseño pagado (sección 8.2 del diseño de cobros, D20, G6): la primera publicación de un plan a medida que se paga necesita
 * el diseño pagado entero. Vale para todos, también para el actor de sistema. Lo dice quien arma el contexto; sin el dato, no es la
 * primera publicación de un plan a medida y no pide nada.
 */
function reglaDelDisenoPagado(contexto: ContextoDePublicacion): Incumplimiento[] {
  if (contexto.primeraPublicacionAMedida !== true || contexto.disenoPagado === true) return [];
  return [{ ruta: "_status", mensaje: MENSAJE_FALTA_EL_DISENO, regla: "disenoPagado" }];
}

/**
 * Los incumplimientos de publicación de un documento. `datos` es el documento entero (lo guardado con el
 * cambio encima), `molde`, el de su sitio, y `contexto`, lo que no está en el documento y arma quien llama (los
 * lugares del plan, la plantilla del molde y la generación del sitio).
 */
export function incumplimientosDePublicacion(
  datos: Record<string, unknown>,
  molde: Molde,
  contexto: ContextoDePublicacion,
): Incumplimiento[] {
  const secciones = seccionesDe(datos);
  const visibles = secciones.filter((seccion) => seccion.visible);
  return [
    ...reglaDeLosTiposRepetidos(secciones),
    ...reglaDeLasObligatorias(visibles, molde),
    ...reglaDeLoQueVaAlPrincipio(visibles, molde),
    ...reglaDeLaMismaFamilia(visibles),
    ...reglaDelDestacado(visibles),
    ...reglasDeAxsAlPublicar(visibles, reglaDeLaMismaFamilia),
    ...reglaDeLasListasVacias(visibles),
    ...reglaDelNombreProvisorio(datos, contexto),
    ...reglaDelTextoDeEjemplo(datos, contexto),
    ...reglaDeLaFotoFaltante(visibles),
    ...reglaDelCatalogo(visibles, contexto),
    ...reglaDeLaPasarelaDeGiros(visibles),
    ...reglaDeLosProductosDeEjemplo(contexto),
    ...reglaDeLosTextosDeEjemploDeLosProductos(contexto),
    ...reglaDeLasFotosIlustrativas(datos, molde, contexto),
    ...reglaDeLasAccionesHaciaSecciones(datos, visibles),
    ...reglaDeLosLugares(secciones, contexto.lugares),
    ...reglaDelDisenoPagado(contexto),
  ];
}

/** La regla del diseño pagado (sección 8.2 del diseño de cobros, D20). */
export const MENSAJE_FALTA_EL_DISENO = "Para publicar el sitio por primera vez falta el pago del diseño.";

/** La advertencia de D57: se puede publicar el sitio de un cliente sin suscripción, pero el público no lo ve hasta que tenga una. */
export const ADVERTENCIA_SIN_SUSCRIPCION =
  "Este cliente no tiene suscripción: el sitio queda guardado pero no sale al público hasta que tenga una.";

/**
 * Lo que conviene saber antes de publicar y no lo impide (M7 del preflight de cobros): a diferencia de `incumplimientosDePublicacion`,
 * ninguna de estas cosas rechaza el guardado. La vista al costado y la vista previa las muestran aparte de lo que impediría
 * publicar, y el editor del sitio las muestra en un aviso. Es pura, como las reglas: lo que no está en el documento llega en el
 * contexto.
 */
export function advertenciasDePublicacion(contexto: Pick<ContextoDePublicacion, "sinSuscripcion">): string[] {
  return contexto.sinSuscripcion === true ? [ADVERTENCIA_SIN_SUSCRIPCION] : [];
}
