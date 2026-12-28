import type { ClavePaleta } from "@axs/cms-client";

/**
 * La banda de estudio de decants (D7 del rediseño de los sitios, DP10 del plan): el verde botella llevado a la profundidad del fondo
 * de los giros. Es la única banda oscura de una página clara, y va solo donde está el material (la portada con giro y la pasarela
 * de giros): la sección que va sobre ella lleva `data-estudio`. Es la excepción a la regla anti-IA de las bandas oscuras, aprobada
 * con la dirección A de la maqueta (`direccion-a-v5.html`).
 *
 * Son seis tokens aparte de los de la paleta (que es el catálogo, 32 tokens): una paleta de un sitio sin giros no los tiene y su
 * página no cambia. Los colores son los de las variables de la maqueta, pasados de OKLCH al formato de la paleta (hexadecimal, y
 * `rgba` para la línea, que lleva alfa):
 *
 * | token | maqueta | contraste |
 * |---|---|---|
 * | `estudio` | `oklch(0.225 0.036 172)` | la base de la banda |
 * | `estudioLuz` | `oklch(0.30 0.048 170)` | el brillo de la banda, detrás del producto |
 * | `textoSobreEstudio` | `oklch(0.985 0.005 165)` | 16,22:1 sobre `estudio` |
 * | `textoSobreEstudioSecundario` | `oklch(0.86 0.022 168)` | 11,17:1 sobre `estudio` |
 * | `textoSobreEstudioTenue` | `oklch(0.78 0.026 168)` | 8,55:1 sobre `estudio` y 6,70:1 sobre `estudioLuz` |
 * | `bordeSobreEstudio` | `oklch(0.86 0.022 168 / .22)` | línea, no texto |
 *
 * **El texto de lo que va lleno sobre el estudio** (el botón invertido, el de la cabecera, el flotante) es `--estudio` sobre
 * `--texto-sobre-estudio` (16,22:1 en las dos paletas), nunca `--acento`: la maqueta escribe `color: var(--acento)` sobre ese claro
 * (`direccion-a-v5.html:61`, `:89`, `:405`), que en Botella da 11,63:1 porque el acento es el verde botella, pero en Noche el acento
 * es claro y da 1,66:1.
 *
 * Los valores son los mismos en las dos paletas de decants (la clara y la oscura): el estudio viene horneado en el video de los
 * giros, y no cambia con la paleta. Los tests los miden a partir de los OKLCH de la maqueta (`tests/paletas.test.ts`).
 */
export const TOKENS_DEL_ESTUDIO = [
  "estudio",
  "estudioLuz",
  "textoSobreEstudio",
  "textoSobreEstudioSecundario",
  "textoSobreEstudioTenue",
  "bordeSobreEstudio",
] as const;

export type TokenDelEstudio = (typeof TOKENS_DEL_ESTUDIO)[number];

/** Los seis colores de la banda de estudio de una paleta. */
export type PaletaDeEstudio = Readonly<Record<TokenDelEstudio, string>>;

const ESTUDIO_DE_DECANTS: PaletaDeEstudio = {
  estudio: "#06211A",
  estudioLuz: "#0F362A",
  textoSobreEstudio: "#F7FBF9",
  textoSobreEstudioSecundario: "#C4D6CE",
  textoSobreEstudioTenue: "#A8BDB4",
  bordeSobreEstudio: "rgba(196, 214, 206, 0.22)",
};

/**
 * Las paletas que tienen banda de estudio, por su clave. Toda paleta de un molde que ofrece `portada.giro` o
 * `pasarelaDeProductos.giros` tiene que estar acá (un test lo exige): sin estudio, el texto de esas secciones iría sobre un video
 * que no tiene el fondo para el que se lo diseñó.
 */
export const PALETAS_DE_ESTUDIO: Readonly<Partial<Record<ClavePaleta, PaletaDeEstudio>>> = {
  decantsBotella: ESTUDIO_DE_DECANTS,
  decantsNoche: ESTUDIO_DE_DECANTS,
};

/** `textoSobreEstudio` -> `--texto-sobre-estudio`. */
function nombreDeVariable(token: TokenDelEstudio): `--${string}` {
  return `--${token.replace(/[A-Z]/g, (mayuscula) => `-${mayuscula.toLowerCase()}`)}`;
}

/** Las seis variables CSS de la banda de estudio de una paleta, en el orden de `TOKENS_DEL_ESTUDIO`, para el `style` de la raíz. */
export function variablesDelEstudio(estudio: PaletaDeEstudio): Readonly<Record<`--${string}`, string>> {
  return Object.fromEntries(TOKENS_DEL_ESTUDIO.map((token) => [nombreDeVariable(token), estudio[token]]));
}
