import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "@axs/secciones/paletas";

/**
 * La paleta del sitio de Axs (D30): azul cobalto sobre gris frío, lejos del crema con bronce de las webs de IA y de la paleta de
 * cualquier molde (el sitio de Axs no tiene que parecerse a los que vende). Un solo acento. Se escribe con `armarPaletaDelCatalogo`,
 * los tokens del catálogo, así el proyecto 7 puede usar secciones de la biblioteca. Los cuatro valores de D30 (fondo, superficie,
 * texto y acento) son los de partida; el resto sale de ellos, con las sombras teñidas de azul tinta. Un test fija el AA de la matriz
 * (el par más justo, `textoTenue` sobre `fondoTenidoIntenso`, da 5,17:1) y la tarea de diseño del 7 los ajusta con capturas.
 */
export const BASE_DE_AXS: BaseDelCatalogo = {
  fondo: "#F4F5F7",
  fondoAlterno: "#E9ECF1",
  superficie: "#FFFFFF",
  acento: "#2346B8",
  acentoSuave: "#DCE3F5",
  acentoTexto: "#1C3AA0",
  texto: "#151A22",
  textoSecundario: "#3D4553",
  textoTenue: "#555D6B",
  borde: "#D3D8E0",
  bordeTenue: "#E2E6EC",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#151A22",
  fondoTenido: "#ECEFF4",
  fondoTenidoIntenso: "#E0E5EE",
  fondoProposito: "#ECEFF4",
  botonSecundarioBorde: "#B7BECA",
  marcoFotoFin: "#DCE3F5",
  destacadoInicio: "#FFFFFF",
  destacadoFin: "#EFF2F8",
  franjaBorde: "#DADFE7",
  campoFondo: "#FFFFFF",
  campoBorde: "#7A8494",
  tinteDeSombra: "#1B2742",
};

export const PALETA_DE_AXS = armarPaletaDelCatalogo(BASE_DE_AXS);
