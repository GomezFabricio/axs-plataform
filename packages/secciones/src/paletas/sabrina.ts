import { armarPaleta } from "./armarPaleta";

/**
 * La paleta de hoy del sitio de Sabrina: rosa empolvado con marrones cálidos, un solo acento y
 * sombras tintadas del marrón, nunca negras. Se escribe la base; los velos, halos, aros y sombras
 * salen de ella con `armarPaleta`. El resultado es, carácter por carácter, lo que el sitio tenía
 * escrito antes de las paletas (en `globals.css` o en un componente), así la página se ve idéntica.
 */
export const PALETA_SABRINA_ROSA = armarPaleta({
  fondo: "#FCF9F8",
  fondoAlterno: "#FBF4F2",
  superficie: "#FFFFFF",
  acento: "#D98BA0",
  acentoSuave: "#F3D9DD",
  // Rosa oscuro para texto chico: contraste 5.4:1 sobre el fondo (pasa WCAG AA 4.5:1).
  acentoTexto: "#A8466A",
  texto: "#2A211D",
  textoSecundario: "#6E4B3A",
  textoTenue: "#8C6A55",
  borde: "#F0E6E1",
  bordeTenue: "#EFE3DE",
  // El color de todas las sombras de la paleta (hoy, el mismo marrón del texto secundario).
  tinteDeSombra: "#6E4B3A",

  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#3A2E27",

  fondoTenido: "#FCEDED",
  fondoTenidoIntenso: "#FBE7EA",
  fondoProposito: "#FBEFF0",
  fondoReels: "#FBF0F0",

  portadaBrillo: "#FDF4F3",
  portadaOrilla: "#FBF7F4",
  haloCentro: "#F7DCE0",
  // Escrito y no derivado: su color (253,250,249) no es el del fondo (252,249,248).
  flechaFondo: "rgba(253,250,249,.72)",

  botonSecundarioBorde: "#E7D8D2",

  marcoFotoFin: "#F6EDE8",

  bandaInicio: "#6E4B3A",
  bandaFin: "#8C6A55",
  bandaTitulo: "#FCF1F1",
  bandaTexto: "#EBD9CF",
  bandaAcento: "#F3D9DD",

  packFotoInicio: "#F6E7DE",
  packFotoFin: "#FBEFE9",

  chipBorde: "#F0E0DA",

  destacadoInicio: "#FBE9EC",
  destacadoFin: "#FBF2EE",

  franjaBorde: "#F2E7E2",

  campoFondo: "#FDFAF9",
  campoBorde: "#EAD9D2",

  pieFondo: "#2A211D",
  pieTitulo: "#FCF1F1",
  pieTexto: "#C9A99B",
  pieTextoTenue: "#A8897C",
});
