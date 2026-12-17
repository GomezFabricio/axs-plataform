import type { Familia } from "../claves";

/**
 * Las secciones exclusivas del molde de Sabrina: diseño hecho para ella, una variante cada una.
 * Llevan el prefijo del sitio para que la portada de un molde futuro no choque con la de Sabrina.
 * Una exclusiva vive en cuatro lugares: esta clave, su esquema del contrato, su bloque de Payload y
 * su componente en el sitio.
 */
export const TIPOS_DE_SABRINA = ["sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels"] as const;

export type TipoDeSabrina = (typeof TIPOS_DE_SABRINA)[number];

export const VARIANTES_DE_SABRINA = {
  sabrinaHero: ["escenas"],
  sabrinaPilares: ["mosaico"],
  sabrinaExperiencias: ["galeria"],
  sabrinaPack: ["destacado"],
  sabrinaReels: ["pasarela"],
} as const satisfies Record<TipoDeSabrina, readonly string[]>;

export const FAMILIAS_DE_SABRINA = {
  sabrinaHero: { escenas: "portada" },
  sabrinaPilares: { mosaico: "mosaico" },
  sabrinaExperiencias: { galeria: "galeria" },
  sabrinaPack: { destacado: "imagenYTexto" },
  sabrinaReels: { pasarela: "video" },
} as const satisfies {
  readonly [T in TipoDeSabrina]: { readonly [V in (typeof VARIANTES_DE_SABRINA)[T][number]]: Familia };
};

export const ETIQUETAS_DE_SABRINA = {
  sabrinaHero: "Portada",
  sabrinaPilares: "Lo que hago",
  sabrinaExperiencias: "Experiencias",
  sabrinaPack: "Pack",
  sabrinaReels: "Reels",
} as const satisfies Record<TipoDeSabrina, string>;
