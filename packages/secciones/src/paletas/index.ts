import type { ClavePaleta } from "@axs/cms-client";
import { PALETA_SABRINA_ROSA } from "./sabrina";
import { TOKENS_DE_PALETA, type Paleta } from "./tipos";

export { TOKENS_DE_PALETA, type Paleta, type TokenDePaleta } from "./tipos";
export {
  DERIVACIONES_DE_PALETA,
  armarPaleta,
  type BaseDePaleta,
  type TokenBase,
  type TokenDerivado,
} from "./armarPaleta";
export { PALETA_SABRINA_ROSA } from "./sabrina";

/**
 * Los valores de cada paleta del catálogo, por su clave. Viven en código (diseño, sección 16) y
 * esta carpeta no importa React: el CMS los lee para la copia y el adaptador (DP12). Las claves
 * reservadas sin diseñar todavía (`sabrinaAlternativa`, tarea 17) no tienen valores. Quien
 * necesita una paleta que seguro existe la importa por su nombre (`PALETA_SABRINA_ROSA`).
 */
export const PALETAS: Readonly<Partial<Record<ClavePaleta, Paleta>>> = {
  sabrinaRosa: PALETA_SABRINA_ROSA,
};

/** `textoSecundario` -> `--texto-secundario`. */
function nombreDeVariable(token: string): `--${string}` {
  return `--${token.replace(/[A-Z]/g, (mayuscula) => `-${mayuscula.toLowerCase()}`)}`;
}

/** Las variables CSS de una paleta, listas para el `style` de la raíz del sitio. */
export function variablesDePaleta(paleta: Paleta): Readonly<Record<`--${string}`, string>> {
  return Object.fromEntries(TOKENS_DE_PALETA.map((token) => [nombreDeVariable(token), paleta[token]]));
}
