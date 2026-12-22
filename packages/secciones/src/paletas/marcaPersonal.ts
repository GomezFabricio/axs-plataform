import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas del molde de marca personal: solo los tokens del catálogo (las secciones de catálogo y los básicos no piden
 * otros), escritos como su base de 24 valores; los 9 derivados salen de ella con `armarPaletaDelCatalogo`.
 */

/*
 * Las cuatro salen de la misma estructura (D82): un fondo casi blanco tintado hacia el tono del acento (o, en Noche, un azul
 * tinta), la superficie un paso más arriba, un solo acento con su `acentoTexto` un paso más hondo para el texto chico y los
 * botones llenos, y sombras tintadas del tono de la paleta. Las tres claras tienen casi la misma claridad en cada token, así que
 * el cliente elige un color y no otro contraste. Los cinco colores de texto pasan 4,5:1 sobre cada fondo de la paleta, el
 * acento suave incluido, y el test lo fija (D83). El par más justo es `textoTenue` sobre `acentoSuave` (de 4,91:1 a 5,27:1), que
 * hoy ninguna sección dibuja; de los que se ven, `textoTenue` sobre `fondoAlterno` (el pie), de 5,36:1 a 6,43:1.
 */

/**
 * Lapacho: el rosa fuerte de la flor del lapacho sobre un fondo apenas rosado, con sombras tintadas de ciruela. Quedan los
 * valores de partida (D47), cerrados con capturas en la tarea 10: `acentoTexto` 6,87:1 sobre el fondo y 7,34:1 sobre la
 * superficie; `textoTenue` 5,92:1 y 6,33:1; `textoSobreAcento` 6,04:1 sobre el acento.
 */
export const BASE_LAPACHO: BaseDelCatalogo = {
  fondo: "#FBF6F8",
  fondoAlterno: "#F5ECF0",
  superficie: "#FFFFFF",
  acento: "#B0306A",
  acentoSuave: "#F6DCE7",
  acentoTexto: "#9A2A5C",
  texto: "#2A1E26",
  textoSecundario: "#5A4652",
  textoTenue: "#6E5A66",
  borde: "#E6D6DE",
  bordeTenue: "#F0E4EA",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#2A1E26",
  fondoTenido: "#F8EEF2",
  fondoTenidoIntenso: "#F3E1E9",
  fondoProposito: "#F8EEF2",
  botonSecundarioBorde: "#D9C2CD",
  marcoFotoFin: "#F6DCE7",
  destacadoInicio: "#FFFFFF",
  destacadoFin: "#FBF1F5",
  franjaBorde: "#EADBE2",
  campoFondo: "#FFFFFF",
  campoBorde: "#9F8C96",
  tinteDeSombra: "#5A2A40",
};

export const PALETA_LAPACHO = armarPaletaDelCatalogo(BASE_LAPACHO);

/**
 * Bañado: el verde del agua quieta del bañado sobre un gris verdoso claro, con sombras tintadas de verde hondo. El fondo,
 * el acento, el acento suave y el texto son los de partida del diseño (sección 5). `acentoTexto` 7,19:1 sobre el fondo y
 * 7,76:1 sobre la superficie; `textoTenue` 5,72:1 y 6,17:1; `textoSobreAcento` 6,29:1 sobre el acento.
 */
export const BASE_BANADO: BaseDelCatalogo = {
  fondo: "#F4F7F3",
  fondoAlterno: "#EAF1EC",
  superficie: "#FFFFFF",
  acento: "#2F6B4F",
  acentoSuave: "#DCEAE1",
  acentoTexto: "#285C44",
  texto: "#1C2621",
  textoSecundario: "#415149",
  textoTenue: "#55655C",
  borde: "#D3DED8",
  bordeTenue: "#E2EAE5",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#1C2621",
  fondoTenido: "#ECF3EF",
  fondoTenidoIntenso: "#DEEAE3",
  fondoProposito: "#ECF3EF",
  botonSecundarioBorde: "#BDCEC5",
  marcoFotoFin: "#DCEAE1",
  destacadoInicio: "#FFFFFF",
  destacadoFin: "#EFF6F2",
  franjaBorde: "#D8E3DD",
  campoFondo: "#FFFFFF",
  campoBorde: "#86948C",
  tinteDeSombra: "#1D4633",
};

export const PALETA_BANADO = armarPaletaDelCatalogo(BASE_BANADO);

/**
 * Laguna: el azul petróleo de la laguna sobre un gris azulado claro, con sombras tintadas de azul hondo. El fondo, el
 * acento, el acento suave y el texto son los de partida del diseño (sección 5). `acentoTexto` 7,95:1 sobre el fondo y
 * 8,62:1 sobre la superficie; `textoTenue` 5,69:1 y 6,17:1; `textoSobreAcento` 7,13:1 sobre el acento.
 */
export const BASE_LAGUNA: BaseDelCatalogo = {
  fondo: "#F3F6F8",
  fondoAlterno: "#E9F0F3",
  superficie: "#FFFFFF",
  acento: "#1E5F74",
  acentoSuave: "#D8E8EE",
  acentoTexto: "#1A5264",
  texto: "#18242B",
  textoSecundario: "#3E5057",
  textoTenue: "#53646B",
  borde: "#D1DEE3",
  bordeTenue: "#E0EAED",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#18242B",
  fondoTenido: "#EBF3F6",
  fondoTenidoIntenso: "#DBE9EF",
  fondoProposito: "#EBF3F6",
  botonSecundarioBorde: "#BBCDD4",
  marcoFotoFin: "#D8E8EE",
  destacadoInicio: "#FFFFFF",
  destacadoFin: "#EEF6F9",
  franjaBorde: "#D6E2E7",
  campoFondo: "#FFFFFF",
  campoBorde: "#849399",
  tinteDeSombra: "#124352",
};

export const PALETA_LAGUNA = armarPaletaDelCatalogo(BASE_LAGUNA);

/**
 * Noche: la única oscura. Un rosa claro sobre un azul tinta, con la superficie un paso más clara que el fondo (en lo oscuro,
 * lo que está más cerca es más claro). El acento es claro, así que `textoSobreAcento` es oscuro (un tinta ciruela): 9,08:1
 * sobre el acento y 10,68:1 sobre `acentoTexto`. El acento suave es un ciruela apagado, no un rosa pálido: la silueta y el
 * marco de la foto quedan oscuros, sin un rectángulo claro en la página. Las sombras, de un tinta casi negro pero tintado.
 * El fondo, la superficie, el acento y el texto son los de partida del diseño (sección 5).
 */
export const BASE_NOCHE: BaseDelCatalogo = {
  fondo: "#151B24",
  fondoAlterno: "#19202A",
  superficie: "#1D2530",
  acento: "#E9A3B8",
  acentoSuave: "#3A2A36",
  acentoTexto: "#F0B6C7",
  texto: "#EEF0F3",
  textoSecundario: "#BAC1CC",
  textoTenue: "#9AA3B0",
  borde: "#2F3947",
  bordeTenue: "#252E3A",
  textoSobreAcento: "#1A1219",
  textoDeTarjeta: "#EEF0F3",
  fondoTenido: "#1C1E29",
  fondoTenidoIntenso: "#252330",
  fondoProposito: "#1C1E29",
  botonSecundarioBorde: "#3C4757",
  marcoFotoFin: "#3A2A36",
  destacadoInicio: "#1D2530",
  destacadoFin: "#221F2C",
  franjaBorde: "#29323F",
  campoFondo: "#19202A",
  campoBorde: "#626E7D",
  tinteDeSombra: "#06090E",
};

export const PALETA_NOCHE = armarPaletaDelCatalogo(BASE_NOCHE);
