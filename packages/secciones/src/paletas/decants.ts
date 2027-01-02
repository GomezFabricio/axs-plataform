import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas del sitio de decants (sección 12 del diseño del sitio de decants): un fondo casi blanco con un leve tinte verde y el
 * verde botella `#1E3B34` como único acento, y su versión oscura, la misma botella llevada a la noche. El ámbar del brief no es un
 * token de ninguna: aparece solo en el líquido de las fotos y del video. Solo los tokens del catálogo: las exclusivas del sitio
 * pintan con ellos. La banda de estudio (D7 del rediseño de los sitios) vive aparte, en `estudio.ts`.
 *
 * **Botella es la de la dirección A de la maqueta aprobada (`direccion-a-v5.html`)**, pasada de OKLCH a hexadecimal: el fondo
 * `oklch(0.985 0.005 165)`, el pozo de las fotos (`fondoAlterno`) `oklch(0.958 0.009 165)`, el texto `oklch(0.22 0.02 170)`, el
 * secundario `oklch(0.40 0.022 170)`, el tenue `oklch(0.49 0.02 170)`, el borde `oklch(0.86 0.012 168)` y `oklch(0.92 0.01 168)`, y el
 * tinte de las sombras `oklch(0.33 0.04 176)`. El acento y los demás derivados son los de siempre. Con ellos el texto mide 16,44:1
 * sobre el fondo, el secundario 8,69:1, el tenue 5,51:1 sobre el pozo y el acento 11,63:1. Noche no cambia.
 *
 * Los valores de Noche son los de la sección 12 salvo `campoBorde` (en las dos), que la matriz de contraste de D83 del proyecto 4
 * exige de 3:1 sobre `campoFondo` (WCAG 1.4.11): con los del diseño daba 1,66:1 en Botella y 1,77:1 en Noche. El molde no tiene
 * formulario y el borde no se dibuja, pero la matriz recorre todas las paletas del catálogo (D58 del sitio de decants).
 *
 * Contraste de los pares que miden los tests: el más justo es `textoTenue` sobre `fondoTenidoIntenso` en Botella (4,65:1) y sobre
 * `acentoSuave` en Noche (4,96:1). El fondo de Botella mide en OKLCH claridad 0,985, croma 0,005 y tono 165°, lejos de la familia de
 * los cremas (82° a 85°); el de Noche tiene una luminancia relativa de 0,0145, menor que el 0,05 de D86.
 */

export const BASE_DECANTS_BOTELLA: BaseDelCatalogo = {
  fondo: "#F7FBF9",
  fondoAlterno: "#ECF3F0",
  superficie: "#FAFCFB",
  acento: "#1E3B34",
  acentoSuave: "#DAE6E0",
  acentoTexto: "#1E3B34",
  texto: "#111E19",
  textoSecundario: "#3C4C46",
  textoTenue: "#56645F",
  borde: "#CAD4CF",
  bordeTenue: "#DFE7E3",
  textoSobreAcento: "#F7FBF9",
  textoDeTarjeta: "#111E19",
  fondoTenido: "#E5EDE9",
  fondoTenidoIntenso: "#D5E2DC",
  fondoProposito: "#E5EDE9",
  botonSecundarioBorde: "#A8B8B1",
  marcoFotoFin: "#DAE6E0",
  destacadoInicio: "#FAFCFB",
  destacadoFin: "#E9F0EC",
  franjaBorde: "#D2DCD7",
  campoFondo: "#FAFCFB",
  campoBorde: "#7E8E87",
  tinteDeSombra: "#1D3C35",
};

export const BASE_DECANTS_NOCHE: BaseDelCatalogo = {
  fondo: "#14231F",
  fondoAlterno: "#1A2B26",
  superficie: "#1E302A",
  acento: "#A8CDBE",
  acentoSuave: "#2A3F38",
  acentoTexto: "#B4D5C7",
  texto: "#ECF2EF",
  textoSecundario: "#C0CEC8",
  textoTenue: "#9FB0A9",
  borde: "#2F433C",
  bordeTenue: "#263832",
  textoSobreAcento: "#10201B",
  textoDeTarjeta: "#ECF2EF",
  fondoTenido: "#1B2C27",
  fondoTenidoIntenso: "#22362F",
  fondoProposito: "#1B2C27",
  botonSecundarioBorde: "#3C524A",
  marcoFotoFin: "#2A3F38",
  destacadoInicio: "#1E302A",
  destacadoFin: "#1B2E28",
  franjaBorde: "#2D4039",
  campoFondo: "#1A2B26",
  campoBorde: "#62796F",
  tinteDeSombra: "#050C0A",
};

export const PALETA_DECANTS_BOTELLA = armarPaletaDelCatalogo(BASE_DECANTS_BOTELLA);
export const PALETA_DECANTS_NOCHE = armarPaletaDelCatalogo(BASE_DECANTS_NOCHE);
