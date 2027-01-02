import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11): un gris piedra
 * frío con un acento verde botella, y su versión oscura, elegidas para convivir con el fondo de estudio del material de lujo
 * (gris carbón verdoso, sección 12). Solo los tokens del catálogo: la demo no tiene exclusivas.
 *
 * Cerradas en la tarea 13 con capturas del sitio de la demo (D67). Piedra parte de los valores del plan (D45) con un fondo de piedra
 * más hondo: con el fondo casi blanco, la superficie y el fondo se leían como un solo blanco y el sitio no tenía la piedra que
 * nombra. Noche queda como nació. Todos los pares de D29 y de la sección 5 del diseño pasan AA; el más justo, `textoTenue` sobre
 * `fondoAlterno`, da 5,40:1 en Piedra y 6,61:1 en Noche.
 */

export const BASE_CASA_BENITEZ_PIEDRA: BaseDelCatalogo = {
  fondo: "#E6E9E7",
  fondoAlterno: "#DCE1DE",
  superficie: "#F3F5F4",
  acento: "#1F4D3A",
  acentoSuave: "#CFDDD5",
  acentoTexto: "#1F4D3A",
  texto: "#1B2120",
  textoSecundario: "#3F4846",
  textoTenue: "#505A57",
  borde: "#CBD2CE",
  bordeTenue: "#D8DDDA",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#1B2120",
  fondoTenido: "#DDE4E0",
  fondoTenidoIntenso: "#D0DBD5",
  fondoProposito: "#DDE4E0",
  botonSecundarioBorde: "#B5C0BB",
  marcoFotoFin: "#CFDDD5",
  destacadoInicio: "#F3F5F4",
  destacadoFin: "#E8EEEA",
  franjaBorde: "#D0D7D3",
  campoFondo: "#F3F5F4",
  campoBorde: "#838C88",
  tinteDeSombra: "#16302A",
};

export const BASE_CASA_BENITEZ_NOCHE: BaseDelCatalogo = {
  fondo: "#14181A",
  fondoAlterno: "#1A1F21",
  superficie: "#20262A",
  acento: "#8FC4A8",
  acentoSuave: "#2A3A33",
  acentoTexto: "#9ACDB2",
  texto: "#E9EEEC",
  textoSecundario: "#BAC4C0",
  textoTenue: "#9AA6A1",
  borde: "#2E3639",
  bordeTenue: "#252C2F",
  textoSobreAcento: "#10201A",
  textoDeTarjeta: "#E9EEEC",
  fondoTenido: "#1C2423",
  fondoTenidoIntenso: "#22302B",
  fondoProposito: "#1C2423",
  botonSecundarioBorde: "#3A4648",
  marcoFotoFin: "#2A3A33",
  destacadoInicio: "#20262A",
  destacadoFin: "#1C2624",
  franjaBorde: "#2B3336",
  campoFondo: "#1A1F21",
  campoBorde: "#636E71",
  tinteDeSombra: "#050A08",
};

export const PALETA_CASA_BENITEZ_PIEDRA = armarPaletaDelCatalogo(BASE_CASA_BENITEZ_PIEDRA);
export const PALETA_CASA_BENITEZ_NOCHE = armarPaletaDelCatalogo(BASE_CASA_BENITEZ_NOCHE);
