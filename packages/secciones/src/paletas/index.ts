import type { ClavePaleta } from "@axs/cms-client";
import { PALETA_CASA_BENITEZ_NOCHE, PALETA_CASA_BENITEZ_PIEDRA } from "./casaBenitez";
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
