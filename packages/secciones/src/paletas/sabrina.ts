import type { Paleta } from "./tipos";

/**
 * La paleta de hoy del sitio de Sabrina: rosa empolvado con marrones cálidos, un solo acento y
 * sombras tintadas del marrón, nunca negras. Cada valor es el que el sitio tenía escrito antes
 * de las paletas (en `globals.css` o en un componente), así la página se ve idéntica.
 */
export const PALETA_SABRINA_ROSA: Paleta = {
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
  sombraCard: "0 24px 56px -34px rgba(110, 75, 58, 0.4)",
  sombraFigura: "0 30px 70px -38px rgba(110, 75, 58, 0.45)",
  sombraAcento: "0 16px 34px -14px rgba(217, 139, 160, 0.85)",

  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#3A2E27",

  fondoTenido: "#FCEDED",
  fondoTenidoIntenso: "#FBE7EA",
  fondoProposito: "#FBEFF0",
  fondoReels: "#FBF0F0",

  portadaBrillo: "#FDF4F3",
  portadaOrilla: "#FBF7F4",
  haloCentro: "#F7DCE0",
  haloMedio: "rgba(243,217,221,.55)",
  haloOrilla: "rgba(243,217,221,0)",
  veloFuerte: "rgba(252,249,248,.93)",
  veloMedio: "rgba(252,249,248,.6)",
  veloTransparente: "rgba(252,249,248,0)",
  tarjetaDeTextoFondo: "rgba(252,249,248,.96)",
  tarjetaDeTextoBrillo: "rgba(252,249,248,.9)",
  tarjetaDeTextoMedio: "rgba(252,249,248,.55)",
  aroPortada: "rgba(217,139,160,.45)",
  flechaFondo: "rgba(253,250,249,.72)",
  puntoInactivo: "rgba(110,75,58,.28)",
  barraInactiva: "rgba(110,75,58,.22)",
  sombraFlecha: "0 6px 16px -10px rgba(110,75,58,.5)",
  sombraFotoCarrusel: "0 24px 36px rgba(110,75,58,.2)",
  sombraFotoPortada: "0 34px 44px rgba(110,75,58,.24)",
  sombraFotoPortadaCelular: "0 20px 28px rgba(110,75,58,.22)",
  sombraTarjetaDeTexto: "0 4px 24px rgba(110,75,58,.08)",

  botonSecundarioBorde: "#E7D8D2",
  botonSecundarioFondo: "rgba(255,255,255,.6)",
  botonSecundarioFondoTenue: "rgba(255,255,255,.5)",

  marcoFotoFin: "#F6EDE8",
  aroSobreMi: "rgba(217,139,160,.5)",
  sombraFotoSobreMi: "0 18px 26px rgba(110,75,58,.18)",

  bandaInicio: "#6E4B3A",
  bandaFin: "#8C6A55",
  bandaTitulo: "#FCF1F1",
  bandaTexto: "#EBD9CF",
  bandaAcento: "#F3D9DD",
  sombraBanda: "0 28px 60px -34px rgba(110,75,58,.6)",

  botonReproducirFondo: "rgba(252,249,248,.88)",
  subrayadoDeEnlace: "rgba(168,70,106,.35)",
  pistaDeProgreso: "rgba(110,75,58,.24)",
  sombraBotonReproducir: "0 6px 8px -4px rgba(110,75,58,.28)",

  packFotoInicio: "#F6E7DE",
  packFotoFin: "#FBEFE9",
  sombraFotoPack: "0 16px 22px rgba(110,75,58,.16)",

  chipBorde: "#F0E0DA",
  sombraFotoExperiencia: "0 28px 60px -36px rgba(110,75,58,.5)",

  destacadoInicio: "#FBE9EC",
  destacadoFin: "#FBF2EE",
  sombraDestacado: "0 26px 58px -38px rgba(110,75,58,.45)",
  sombraTestimonio: "0 22px 50px -36px rgba(110,75,58,.4)",

  franjaBorde: "#F2E7E2",

  campoFondo: "#FDFAF9",
  campoBorde: "#EAD9D2",
  sombraFormulario: "0 30px 70px -40px rgba(110,75,58,.5)",

  pieFondo: "#2A211D",
  pieTitulo: "#FCF1F1",
  pieTexto: "#C9A99B",
  pieTextoTenue: "#A8897C",
  pieBordeEnlace: "rgba(243,217,221,.3)",
  pieDivisor: "rgba(243,217,221,.16)",

  sombraBotonFlotante: "0 16px 34px -10px rgba(217,139,160,.9)",
};
