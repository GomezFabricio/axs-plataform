import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas del molde de perfumes: solo los tokens del catálogo (las secciones de catálogo y los básicos no piden otros),
 * escritos como su base de 24 valores; los 9 derivados salen de ella con `armarPaletaDelCatalogo`.
 */

/**
 * Azahar: el verde de la hoja del naranjo sobre un blanco verdoso, con un solo acento y sombras tintadas de verde oscuro.
 * Son los valores de partida del plan, medidos: pasan AA en los pares de D29 del molde de perfumerías (`acentoTexto`
 * 7,62:1 sobre el fondo y 8,22:1 sobre la superficie; `textoTenue` 5,41:1 y 5,84:1; `textoSobreAcento` 7,66:1 sobre el
 * acento y 8,22:1 sobre `acentoTexto`). La tarea 7 los cierra con capturas.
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
