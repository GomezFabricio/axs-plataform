import type { ClavePaleta } from "@axs/cms-client";
import { PALETA_SABRINA_ROSA } from "./sabrina";
import { TOKENS_DE_PALETA, type Paleta } from "./tipos";

export { TOKENS_DE_PALETA, type Paleta, type TokenDePaleta } from "./tipos";
export { PALETA_SABRINA_ROSA } from "./sabrina";

/**
 * Los valores de cada paleta del catálogo, por su clave. Viven en código (diseño, sección 16) y
 * esta carpeta no importa React: el CMS los lee para la copia y el adaptador (DP12). Las claves
 * reservadas sin diseñar todavía (`sabrinaAlternativa`, tarea 17) no tienen valores.
 */
export const PALETAS = {
  sabrinaRosa: PALETA_SABRINA_ROSA,
} as const satisfies Readonly<Partial<Record<ClavePaleta, Paleta>>>;

/** `textoSecundario` -> `--texto-secundario`. */
function nombreDeVariable(token: string): `--${string}` {
  return `--${token.replace(/[A-Z]/g, (mayuscula) => `-${mayuscula.toLowerCase()}`)}`;
}

/** Las variables CSS de una paleta, listas para el `style` de la raíz del sitio. */
export function variablesDePaleta(paleta: Paleta): Readonly<Record<`--${string}`, string>> {
  return Object.fromEntries(TOKENS_DE_PALETA.map((token) => [nombreDeVariable(token), paleta[token]]));
}
