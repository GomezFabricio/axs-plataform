import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas del molde de perfumes: solo los tokens del catálogo (las secciones de catálogo y los básicos no piden otros),
 * escritos como su base de 24 valores; los 9 derivados salen de ella con `armarPaletaDelCatalogo`.
 */

/**
 * Azahar: el verde de la hoja del naranjo sobre un blanco verdoso, con un solo acento y sombras tintadas de verde oscuro, el
 * clima fresco del molde. Los valores de partida del plan quedaron tal cual con las capturas de la tarea 7: pasan AA en todo
 * texto sobre todo fondo (el par más justo, `textoTenue` sobre `acentoSuave`, da 4,72:1) y en el texto sobre el acento
 * (`textoSobreAcento` 7,66:1 sobre el acento y 8,22:1 sobre `acentoTexto`).
 */
export const BASE_AZAHAR: BaseDelCatalogo = {
  fondo: "#F5F7F2",
  fondoAlterno: "#EDF1E8",
  superficie: "#FFFFFF",
  acento: "#3E5B2E",
  acentoSuave: "#E1EAD8",
  acentoTexto: "#3A5630",
  texto: "#1E241B",
  textoSecundario: "#4A5444",
  textoTenue: "#5E6858",
  borde: "#D9E0D2",
  bordeTenue: "#E8EDE3",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#1E241B",
  fondoTenido: "#EEF3E9",
  fondoTenidoIntenso: "#E3EBDA",
  fondoProposito: "#EEF3E9",
  botonSecundarioBorde: "#C9D4BF",
  marcoFotoFin: "#E1EAD8",
  destacadoInicio: "#FFFFFF",
  destacadoFin: "#F3F7EE",
  franjaBorde: "#DDE5D5",
  campoFondo: "#FFFFFF",
  campoBorde: "#D3DCCB",
  tinteDeSombra: "#2E3F24",
};

export const PALETA_AZAHAR = armarPaletaDelCatalogo(BASE_AZAHAR);

/**
 * Iris: un violeta tinta sobre un gris lila claro, el clima empolvado. El fondo y el acento suave llevan apenas el tono del
 * acento (croma 0,005 en el fondo): un gris con intención, ni el blanco cálido de siempre ni un lila de golosina. El texto es un
 * tinta violeta casi negro y las sombras, de un violeta hondo. Pasa AA en todo texto sobre todo fondo (el par más justo,
 * `textoTenue` sobre `acentoSuave`, da 5,14:1) y `textoSobreAcento` blanco da 7,51:1 sobre el acento y 8,37:1 sobre
 * `acentoTexto`. El fondo, el acento, el acento suave y el texto son los de partida del diseño (sección 5).
 */
export const BASE_IRIS: BaseDelCatalogo = {
  fondo: "#F5F4F8",
  fondoAlterno: "#EEECF3",
  superficie: "#FFFFFF",
  acento: "#5B4A8B",
  acentoSuave: "#E4DFF0",
  acentoTexto: "#54447F",
  texto: "#211D2B",
  textoSecundario: "#4A4558",
  textoTenue: "#5F596D",
  borde: "#DCD8E4",
  bordeTenue: "#E9E6EF",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#211D2B",
  fondoTenido: "#EFECF5",
  fondoTenidoIntenso: "#E6E1F0",
  fondoProposito: "#EFECF5",
  botonSecundarioBorde: "#CCC5DB",
  marcoFotoFin: "#E4DFF0",
  destacadoInicio: "#FFFFFF",
  destacadoFin: "#F4F1F8",
  franjaBorde: "#DFDAE8",
  campoFondo: "#FFFFFF",
  campoBorde: "#D5CFE0",
  tinteDeSombra: "#2A2340",
};

export const PALETA_IRIS = armarPaletaDelCatalogo(BASE_IRIS);

/**
 * Oud: un rosa empolvado sobre un negro azulado, la oscura del molde. Un perfume de oud se suele vestir de dorado, y es justo el
 * cliché de las perfumerías hechas con IA: acá el acento es un rosa de croma bajo (0,04), lejos del bronce y del ocre (un test
 * lo mide). La superficie es un paso más clara que el fondo (en lo oscuro, lo que está más cerca es más claro). El acento es
 * claro, así que `textoSobreAcento` es oscuro (un tinta ciruela): 10,03:1 sobre el acento y 11,29:1 sobre `acentoTexto`. El
 * acento suave es un ciruela apagado, no un rosa pálido: la silueta y el marco de la foto quedan oscuros. Pasa AA en todo texto
 * sobre todo fondo (el par más justo, `textoTenue` sobre `acentoSuave`, da 4,80:1). El fondo, la superficie, el acento y el
 * texto son los de partida del diseño (sección 5).
 */
export const BASE_OUD: BaseDelCatalogo = {
  fondo: "#121316",
  fondoAlterno: "#16171B",
  superficie: "#1B1C21",
  acento: "#D9B8C4",
  acentoSuave: "#352A31",
  acentoTexto: "#E3C4CF",
  texto: "#EDEBEF",
  textoSecundario: "#B9B6BF",
  textoTenue: "#9A97A2",
  borde: "#2C2D34",
  bordeTenue: "#232429",
  textoSobreAcento: "#1A1418",
  textoDeTarjeta: "#EDEBEF",
  fondoTenido: "#18171C",
  fondoTenidoIntenso: "#211E25",
  fondoProposito: "#18171C",
  botonSecundarioBorde: "#3A3B43",
  marcoFotoFin: "#352A31",
  destacadoInicio: "#1B1C21",
  destacadoFin: "#201E25",
  franjaBorde: "#26272D",
  campoFondo: "#16171B",
  campoBorde: "#34353D",
  tinteDeSombra: "#050507",
};

export const PALETA_OUD = armarPaletaDelCatalogo(BASE_OUD);
