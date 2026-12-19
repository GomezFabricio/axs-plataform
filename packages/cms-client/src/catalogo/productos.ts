/**
 * El vocabulario de un producto de perfumería (diseño del molde de perfumerías, sección 3): el género y la familia olfativa
 * son listas cerradas, porque los filtros del catálogo solo funcionan con valores fijos. Sus etiquetas viven acá y viajan
 * en el contrato junto a la clave: ningún componente las escribe.
 */

export const GENEROS = ["femenino", "masculino", "unisex"] as const;
export type Genero = (typeof GENEROS)[number];

export const FAMILIAS_OLFATIVAS = [
  "floral",
  "frutal",
  "citrica",
  "amaderada",
  "oriental",
  "gourmand",
  "aromatica",
  "acuatica",
  "chipre",
] as const;
export type FamiliaOlfativa = (typeof FAMILIAS_OLFATIVAS)[number];

export const ETIQUETAS_DE_GENERO = {
  femenino: "Femenino",
  masculino: "Masculino",
  unisex: "Unisex",
} as const satisfies Record<Genero, string>;

export const ETIQUETAS_DE_FAMILIA_OLFATIVA = {
  floral: "Floral",
  frutal: "Frutal",
  citrica: "Cítrica",
  amaderada: "Amaderada",
  oriental: "Oriental",
  gourmand: "Gourmand",
  aromatica: "Aromática",
  acuatica: "Acuática",
  chipre: "Chipre",
} as const satisfies Record<FamiliaOlfativa, string>;

/**
 * Cómo se llaman el género y la familia de un producto: los rótulos de esos campos en el panel y el nombre que un lector de
 * pantalla anuncia para cada grupo de filtros del catálogo (revisión de la tarea 8, D59). Son del catálogo, como
 * `ETIQUETAS_DE_TIPO`: el componente no los escribe. Salen también por `@axs/cms-client/claves`, que usan los componentes de
 * cliente.
 */
export const ETIQUETAS_DE_LOS_FILTROS = { genero: "Género", familia: "Familia olfativa" } as const satisfies Record<"genero" | "familia", string>;
