import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11): un gris piedra
 * frío con un acento verde botella, y su versión oscura, elegidas para convivir con el fondo de estudio del material de lujo
 * (gris carbón verdoso, sección 12). Solo los tokens del catálogo: la demo no tiene exclusivas.
 *
 * Son los valores de partida del plan, medidos (D45): todos los pares de D29 pasan AA y el más justo, `textoTenue` sobre
 * `fondoAlterno`, da 5,51:1 en Piedra y 6,61:1 en Noche. La tarea 13 los cierra con capturas.
 */

export const BASE_CASA_BENITEZ_PIEDRA: BaseDelCatalogo = {
  fondo: "#EEF0EF",
  fondoAlterno: "#E4E8E6",
  superficie: "#F8F9F8",
  acento: "#1F4D3A",
  acentoSuave: "#D3E0D9",
  acentoTexto: "#1F4D3A",
  texto: "#1B2120",
  textoSecundario: "#3F4846",
  textoTenue: "#535D5A",
  borde: "#D2D8D5",
  bordeTenue: "#E2E6E4",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#1B2120",
  fondoTenido: "#E6ECE9",
  fondoTenidoIntenso: "#D9E3DE",
  fondoProposito: "#E6ECE9",
  botonSecundarioBorde: "#BCC7C2",
  marcoFotoFin: "#D3E0D9",
  destacadoInicio: "#F8F9F8",
  destacadoFin: "#EBF0ED",
  franjaBorde: "#D7DEDA",
  campoFondo: "#F8F9F8",
  campoBorde: "#CAD3CF",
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
  campoBorde: "#3A4447",
  tinteDeSombra: "#050A08",
};

export const PALETA_CASA_BENITEZ_PIEDRA = armarPaletaDelCatalogo(BASE_CASA_BENITEZ_PIEDRA);
export const PALETA_CASA_BENITEZ_NOCHE = armarPaletaDelCatalogo(BASE_CASA_BENITEZ_NOCHE);
