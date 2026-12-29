import type { Familia } from "../claves";

/**
 * Las secciones exclusivas del sitio de Axs (DP2 del sitio de Axs): la vidriera de la plataforma, un sitio a medida con diseño propio,
 * una variante cada una (modelo, sección 2.2). Llevan el prefijo `axs`, la clave de su molde. Como toda exclusiva, vive en cuatro
 * lugares: esta clave, su esquema del contrato (`esquemas.ts`), su bloque de Payload y su componente en el sitio.
 *
 * **Todavía no están en `TIPOS_DE_SECCION`**: entran de a una con su bloque, en las tareas 3 y 4 (una exclusiva sin bloque rompe el
 * `Record` de `BLOQUE_POR_TIPO`). Hasta entonces `MOLDE_AXS` lista solo sus tipos de catálogo.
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

/** Las marcas que un texto de la vidriera puede llevar: el sitio las reemplaza por el dato (DP5). */
export type MarcaDeAxs = "{monto}" | "{cuotas}" | "{porcentaje}" | "{fecha}" | "{lugares}";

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
  "axsLujo.textoDelPrecio": ["{monto}"],
} as const satisfies Readonly<Record<string, readonly MarcaDeAxs[]>>;
