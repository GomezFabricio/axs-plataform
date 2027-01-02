import type { Familia, TipoDeSeccion } from "../claves";

/**
 * Las secciones exclusivas del sitio de Axs (DP2 del sitio de Axs): la vidriera de la plataforma, un sitio a medida con diseño propio,
 * una variante cada una (modelo, sección 2.2). Llevan el prefijo `axs`, la clave de su molde. Como toda exclusiva, vive en cuatro
 * lugares: esta clave, su esquema del contrato (`esquemas.ts`), su bloque de Payload y su componente en el sitio.
 *
 * Entran a `TIPOS_DE_SECCION` enteras y en este orden, cada una con su bloque (una exclusiva sin bloque rompe el `Record` de
 * `BLOQUE_POR_TIPO`).
 */
export const TIPOS_DE_AXS = ["axsPortada", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "axsLujo", "axsCierre", "axsLegales"] as const;

export type TipoDeAxs = (typeof TIPOS_DE_AXS)[number];

export const VARIANTES_DE_AXS = {
  axsPortada: ["muestrario"],
  axsRubros: ["filas"],
  axsPanel: ["celulares"],
  axsPlanes: ["dosPlanes"],
  axsAMedida: ["encargo"],
  axsLujo: ["grabacion"],
  axsCierre: ["llamado"],
  axsLegales: ["documento"],
} as const satisfies Record<TipoDeAxs, readonly string[]>;

/** La familia de cada variante. `documento` es nueva (la de los textos legales): ninguna otra sección la comparte. */
export const FAMILIAS_DE_AXS = {
  axsPortada: { muestrario: "portada" },
  axsRubros: { filas: "imagenYTexto" },
  axsPanel: { celulares: "imagenYTexto" },
  axsPlanes: { dosPlanes: "ofertas" },
  axsAMedida: { encargo: "imagenYTexto" },
  axsLujo: { grabacion: "video" },
  axsCierre: { llamado: "frase" },
  axsLegales: { documento: "documento" },
} as const satisfies {
  readonly [T in TipoDeAxs]: { readonly [V in (typeof VARIANTES_DE_AXS)[T][number]]: Familia };
};

/** Lo que lee la persona en el panel al elegir el tipo de la sección (DP3). */
export const ETIQUETAS_DE_AXS = {
  axsPortada: "Portada",
  axsRubros: "Rubros",
  axsPanel: "El panel",
  axsPlanes: "Planes",
  axsAMedida: "A medida",
  axsLujo: "Lujo",
  axsCierre: "Cierre",
  axsLegales: "Legales",
} as const satisfies Record<TipoDeAxs, string>;

/** A dónde puede llevar el enlace secundario de la portada (sección 8.1): una página de la vidriera, de una lista cerrada. */
export const DESTINOS_DEL_ENLACE_SECUNDARIO = ["planes", "aMedida"] as const;

export type DestinoDelEnlaceSecundario = (typeof DESTINOS_DEL_ENLACE_SECUNDARIO)[number];

/** Las marcas que un texto de la vidriera puede llevar: el sitio las reemplaza por el dato (DP5). */
export type MarcaDeAxs = "{monto}" | "{cuotas}" | "{porcentaje}" | "{fecha}" | "{lugares}" | "{plazo}";

/**
 * Las marcas que admite cada texto editable de la vidriera, por el camino del campo en su sección (DP5). Un campo que no está acá no
 * admite ninguna. Sin Zod: las lee también el panel, para decir cuáles se pueden usar, y la regla de cada guardado del CMS, que
 * rechaza una marca de otro campo o inventada.
 */
export const MARCAS_DE_AXS = {
  "axsRubros.rubros.textoDeLugares": ["{lugares}"],
  "axsPlanes.textos.ahorroAnual": ["{porcentaje}"],
  "axsPlanes.textos.conPagoInicial": ["{monto}", "{cuotas}"],
  "axsPlanes.textos.pagoInicialDeContado": ["{monto}"],
  "axsPlanes.textos.cambioDePrecios": ["{fecha}"],
  // El plazo para arrepentirse, que el sitio llena con el parámetro de cobros o, sin él, con el mínimo de la ley (D3 del cierre).
  "axsPlanes.textos.garantia": ["{plazo}"],
  "axsLujo.textoDelPrecio": ["{monto}"],
} as const satisfies Readonly<Record<string, readonly MarcaDeAxs[]>>;

/**
 * Las secciones que dibuja el inicio de la vidriera, en este orden (sección 6 del diseño, D40). Las otras (las preguntas, el lujo, el
 * contacto y los legales) viven en páginas propias. Una regla de publicación corre la de las familias sobre las visibles que están acá:
 * tres «imagen y texto» seguidas en el inicio no se publican aunque entre ellas, en el documento, haya otras que el inicio no dibuja.
 */
export const VAN_AL_INICIO: readonly TipoDeSeccion[] = [
  "axsPortada",
  "proposito",
  "comoTrabajo",
  "axsRubros",
  "axsPanel",
  "axsPlanes",
  "axsAMedida",
  "testimonios",
  "axsCierre",
];

/** Los dos documentos legales que lleva `axsLegales` (sección 8.8): cada uno va una sola vez. Las condiciones del alta no están acá: son del alta. */
export const CLAVES_DE_DOCUMENTO_LEGAL = ["privacidad", "arrepentimiento"] as const;

export type ClaveDeDocumentoLegal = (typeof CLAVES_DE_DOCUMENTO_LEGAL)[number];

/**
 * Las marcas que admite el texto de los apartados de cada documento legal (D111, D112). Van por documento y no en `MARCAS_DE_AXS`, cuyo camino
 * valdría para los dos: solo el arrepentimiento admite `{plazo}` (`cobros.diasDeArrepentimiento`, «10 días corridos»), porque solo su
 * página, la del botón, lo llena. La privacidad no admite ninguna: la regla de cada guardado rechaza ahí cualquier marca.
 */
export const MARCAS_DE_LOS_DOCUMENTOS_LEGALES = {
  privacidad: [],
  arrepentimiento: ["{plazo}"],
} as const satisfies Readonly<Record<ClaveDeDocumentoLegal, readonly MarcaDeAxs[]>>;

/**
 * Cómo se titula cada documento legal al nacer el sitio (sección 8.8 y 15): los títulos de partida. La plantilla los pone en cada
 * documento nuevo, y la regla de publicación los usa para decir cuáles faltan (sección 13). Quien edita puede cambiar el título de un
 * documento; esta lista no cambia con él.
 */
export const TITULOS_DE_LOS_DOCUMENTOS = {
  privacidad: "Política de privacidad",
  arrepentimiento: "Botón de arrepentimiento",
} as const satisfies Record<ClaveDeDocumentoLegal, string>;
