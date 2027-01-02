import type { Familia } from "../claves";

/**
 * Las secciones exclusivas del sitio de decants (DP1 del sitio de decants): diseño hecho para un negocio que vende perfumes por
 * décimos de ml, una variante cada una. Llevan el prefijo `decants`, la clave neutral de su molde, y no el nombre del negocio
 * (sección 7 del diseño): el nombre visible es contenido. Como toda exclusiva, vive en cuatro lugares: esta clave, su esquema del
 * contrato (`esquemas.ts`), su bloque de Payload y su componente en el sitio.
 */
export const TIPOS_DE_DECANTS = ["decantsQueEs", "decantsComoPedir", "decantsCombos"] as const;

export type TipoDeDecants = (typeof TIPOS_DE_DECANTS)[number];

export const VARIANTES_DE_DECANTS = {
  decantsQueEs: ["fotoYExplicacion", "definicion"],
  decantsComoPedir: ["pasos"],
  decantsCombos: ["porOcasion"],
} as const satisfies Record<TipoDeDecants, readonly string[]>;

export const FAMILIAS_DE_DECANTS = {
  decantsQueEs: { fotoYExplicacion: "imagenYTexto", definicion: "frase" },
  decantsComoPedir: { pasos: "pasos" },
  decantsCombos: { porOcasion: "ofertas" },
} as const satisfies {
  readonly [T in TipoDeDecants]: { readonly [V in (typeof VARIANTES_DE_DECANTS)[T][number]]: Familia };
};

export const ETIQUETAS_DE_DECANTS = {
  decantsQueEs: "Qué es un decant",
  decantsComoPedir: "Cómo pedir",
  decantsCombos: "Combos",
} as const satisfies Record<TipoDeDecants, string>;
