import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas del molde de marca personal: solo los tokens del catálogo (las secciones de catálogo y los básicos no piden
 * otros), escritos como su base de 24 valores; los 9 derivados salen de ella con `armarPaletaDelCatalogo`.
 */

/**
 * Lapacho: el rosa fuerte de la flor del lapacho sobre un fondo apenas rosado, con un solo acento y sombras tintadas de
 * ciruela. Son los valores de partida (D47): los pares de texto chico pasan AA (`acentoTexto` 6,87:1 sobre el fondo y
 * 7,34:1 sobre la superficie; `textoTenue` 5,92:1 y 6,33:1). La tarea 10 los cierra con capturas.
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
  campoBorde: "#E0CCD6",
  tinteDeSombra: "#5A2A40",
};

export const PALETA_LAPACHO = armarPaletaDelCatalogo(BASE_LAPACHO);
