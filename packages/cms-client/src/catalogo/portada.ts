/**
 * Lo que dicen los controles del giro de la portada con el texto con que nacen (DP13 del rediseño de los sitios): pausar el giro,
 * seguirlo y, con menos movimiento, verlo. Sin leyenda de imagen ilustrativa (D8). La portada con giro lee los textos de la
 * sección, no de acá: esto es lo que el CMS pone en un sitio nuevo y lo que le queda a uno que ya existía.
 */
export const TEXTOS_DE_PARTIDA_DE_LA_PORTADA = { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" } as const;

/** Hasta cuántos caracteres admite el énfasis de la portada y cada uno de los textos de sus controles. */
export const LARGO_DEL_ENFASIS_DE_LA_PORTADA = 24;
export const LARGO_DE_LOS_TEXTOS_DE_LA_PORTADA = 24;
