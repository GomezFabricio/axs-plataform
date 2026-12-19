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
