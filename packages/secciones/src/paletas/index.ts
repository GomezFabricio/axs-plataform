import type { ClavePaleta } from "@axs/cms-client";
import { PALETA_CASA_BENITEZ_NOCHE, PALETA_CASA_BENITEZ_PIEDRA } from "./casaBenitez";
import { PALETA_DECANTS_BOTELLA, PALETA_DECANTS_NOCHE } from "./decants";
import { PALETA_BANADO, PALETA_LAGUNA, PALETA_LAPACHO, PALETA_NOCHE } from "./marcaPersonal";
import { PALETA_AZAHAR, PALETA_IRIS, PALETA_OUD } from "./perfumes";
import { PALETA_SABRINA_ALTERNATIVA, PALETA_SABRINA_CACAO, PALETA_SABRINA_ROSA } from "./sabrina";
import { TOKENS_DE_PALETA, type Paleta, type PaletaDelCatalogo } from "./tipos";

export {
  TOKENS_DEL_CATALOGO,
  TOKENS_DE_PALETA,
  type Paleta,
  type PaletaDelCatalogo,
  type TokenDelCatalogo,
  type TokenDePaleta,
} from "./tipos";
export {
  DERIVACIONES_DE_PALETA,
  armarPaleta,
  armarPaletaDelCatalogo,
  armarPaletaOscura,
  type BaseDePaleta,
  type BaseDelCatalogo,
  type TokenBase,
  type TokenBaseDelCatalogo,
  type TokenDerivado,
} from "./armarPaleta";
export { PALETA_SABRINA_ALTERNATIVA, PALETA_SABRINA_CACAO, PALETA_SABRINA_ROSA } from "./sabrina";
export {
  BASE_BANADO,
  BASE_LAGUNA,
  BASE_LAPACHO,
  BASE_NOCHE,
  PALETA_BANADO,
  PALETA_LAGUNA,
  PALETA_LAPACHO,
  PALETA_NOCHE,
} from "./marcaPersonal";
export { BASE_AZAHAR, BASE_IRIS, BASE_OUD, PALETA_AZAHAR, PALETA_IRIS, PALETA_OUD } from "./perfumes";
export {
  BASE_CASA_BENITEZ_NOCHE,
  BASE_CASA_BENITEZ_PIEDRA,
  PALETA_CASA_BENITEZ_NOCHE,
  PALETA_CASA_BENITEZ_PIEDRA,
} from "./casaBenitez";

export { BASE_DECANTS_BOTELLA, BASE_DECANTS_NOCHE, PALETA_DECANTS_BOTELLA, PALETA_DECANTS_NOCHE } from "./decants";

export { BASE_NEUTRA, PALETA_NEUTRA } from "./neutra";

/**
 * Las paletas de Sabrina, enteras (los 76 tokens): las que lee su sitio, porque sus exclusivas pintan con tokens que
 * una paleta de un molde genérico no tiene. Cacao es la oscura (D86).
 */
export const PALETAS_DE_SABRINA: Readonly<Record<"sabrinaRosa" | "sabrinaAlternativa" | "sabrinaCacao", Paleta>> = {
  sabrinaRosa: PALETA_SABRINA_ROSA,
  sabrinaAlternativa: PALETA_SABRINA_ALTERNATIVA,
  sabrinaCacao: PALETA_SABRINA_CACAO,
};

/**
 * Los valores de cada paleta del catálogo, por su clave. Viven en código (diseño, sección 16) y
 * esta carpeta no importa React: el CMS los lee para la copia y el adaptador (DP12). Una clave
 * reservada sin diseñar todavía no tiene valores, y ningún molde la lista hasta que los tenga (un
 * test lo exige). Toda paleta trae al menos los tokens del catálogo, que es lo que piden las secciones
 * de catálogo y los básicos; las de Sabrina entran tal cual, con los 76. Quien necesita una paleta que
 * seguro existe la importa por su nombre (`PALETA_SABRINA_ROSA`).
 */
export const PALETAS: Readonly<Partial<Record<ClavePaleta, PaletaDelCatalogo>>> = {
  ...PALETAS_DE_SABRINA,
  lapacho: PALETA_LAPACHO,
  banado: PALETA_BANADO,
  laguna: PALETA_LAGUNA,
  noche: PALETA_NOCHE,
  azahar: PALETA_AZAHAR,
  iris: PALETA_IRIS,
  oud: PALETA_OUD,
  casaBenitezPiedra: PALETA_CASA_BENITEZ_PIEDRA,
  casaBenitezNoche: PALETA_CASA_BENITEZ_NOCHE,
  decantsBotella: PALETA_DECANTS_BOTELLA,
  decantsNoche: PALETA_DECANTS_NOCHE,
};

/** `textoSecundario` -> `--texto-secundario`. */
function nombreDeVariable(token: string): `--${string}` {
  return `--${token.replace(/[A-Z]/g, (mayuscula) => `-${mayuscula.toLowerCase()}`)}`;
}

/**
 * Las variables CSS de una paleta, listas para el `style` de la raíz del sitio: las de los tokens que la paleta tiene,
 * en el orden de `TOKENS_DE_PALETA`. Para una de Sabrina son las 76 de siempre; para una de un molde genérico, las 32
 * del catálogo.
 */
export function variablesDePaleta(paleta: PaletaDelCatalogo): Readonly<Record<`--${string}`, string>> {
  const valores: Readonly<Partial<Record<string, string>>> = paleta;
  return Object.fromEntries(
    TOKENS_DE_PALETA.flatMap((token) => {
      const valor = Object.hasOwn(valores, token) ? valores[token] : undefined;
      return valor === undefined ? [] : [[nombreDeVariable(token), valor]];
    }),
  );
}

/** La luminancia relativa de un color hexadecimal de 6 dígitos (WCAG 2.1). */
function luminanciaRelativa(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Una paleta es oscura cuando la luminancia relativa de su fondo es menor que 0,05 (D86), la misma medida de los tests. */
const LUMINANCIA_DE_UN_FONDO_OSCURO = 0.05;

/**
 * `"dark"` si la paleta es oscura, para el `color-scheme` de la raíz: así las barras de scroll, los controles y el fondo del
 * navegador también son oscuros (P8 de la revisión final). Una clara no pide nada: queda como estaba.
 */
export function esquemaDeColorDe(paleta: PaletaDelCatalogo): "dark" | null {
  return luminanciaRelativa(paleta.fondo) < LUMINANCIA_DE_UN_FONDO_OSCURO ? "dark" : null;
}

/**
 * El `style` de la raíz de un sitio (`<html>`, o el contenedor de una vista previa): las variables de la paleta y, si es oscura,
 * `color-scheme: dark`. Con una clara son exactamente sus variables.
 */
export function estiloDeLaRaiz(paleta: PaletaDelCatalogo): Readonly<Record<string, string>> {
  const esquema = esquemaDeColorDe(paleta);
  return esquema === null ? variablesDePaleta(paleta) : { ...variablesDePaleta(paleta), colorScheme: esquema };
}
