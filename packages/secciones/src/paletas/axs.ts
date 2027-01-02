import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * Las paletas del sitio de Axs (sección 5 del diseño del sitio de Axs, DP4): azul cobalto sobre gris frío, lejos del crema con
 * bronce de las webs de IA y de la paleta de cualquier molde (la vidriera no tiene que parecerse a los sitios que vende). Un solo
 * acento. Solo los tokens del catálogo: las exclusivas de la vidriera pintan con ellos.
 *
 * **Día es `BASE_DE_AXS` del alta (D30 del proyecto 6), entera y sin cambiar un valor** (D56 y D63 del sitio de Axs): los 24
 * valores vivían en `sites/axs/lib/paleta.ts` y pasan acá, que es donde los lee el panel para ofrecerla. La maqueta aprobada la usa
 * tal cual. El par más justo mide 5,17:1 (`textoTenue` sobre `fondoTenidoIntenso`).
 *
 * **Noche es de partida**: la maqueta aprobada dibuja solo Día, así que sus valores son los de la sección 5 del diseño (el fondo
 * `#111318`, la superficie `#1A1D24`, el texto `#ECEEF2`, el acento `#8FA6FF` con su texto `#111318`) y el resto sale de ellos, con
 * el mismo tinte frío y las sombras teñidas de azul casi negro. Es la oscura que exige la regla de que todo molde ofrezca una (D86:
 * la luminancia de su fondo es menor que 0,05). La matriz de contraste de `paletas.test.ts` la mide, con Día, y las capturas de la
 * tarea 14 la ajustan si hace falta (D63).
 */

export const BASE_AXS_DIA: BaseDelCatalogo = {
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

export const BASE_AXS_NOCHE: BaseDelCatalogo = {
  fondo: "#111318",
  fondoAlterno: "#171A21",
  superficie: "#1A1D24",
  acento: "#8FA6FF",
  acentoSuave: "#232B45",
  acentoTexto: "#8FA6FF",
  texto: "#ECEEF2",
  textoSecundario: "#C3C8D3",
  textoTenue: "#A1A8B6",
  borde: "#2C313C",
  bordeTenue: "#22262F",
  textoSobreAcento: "#111318",
  textoDeTarjeta: "#ECEEF2",
  fondoTenido: "#161920",
  fondoTenidoIntenso: "#1D212A",
  fondoProposito: "#161920",
  botonSecundarioBorde: "#3A404D",
  marcoFotoFin: "#232B45",
  destacadoInicio: "#1A1D24",
  destacadoFin: "#171A22",
  franjaBorde: "#272C36",
  campoFondo: "#171A21",
  campoBorde: "#6B7487",
  tinteDeSombra: "#05060A",
};

export const PALETA_AXS_DIA = armarPaletaDelCatalogo(BASE_AXS_DIA);
export const PALETA_AXS_NOCHE = armarPaletaDelCatalogo(BASE_AXS_NOCHE);
