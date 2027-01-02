import { armarPaletaDelCatalogo, type BaseDelCatalogo } from "./armarPaleta";

/**
 * La paleta neutra: la de la página que ve el público de un sitio sin servicio (diseño de suscripciones y cobros, sección 18, y G5 de
 * su preflight). Grises sin tinte de marca: ni la del cliente, para que nadie confunda un sitio pausado con un negocio cerrado, ni la
 * de Axs, para no exponer la situación del cliente (D12). No la ofrece el panel: no está en `PALETAS` y ningún molde la lista.
 *
 * Tiene los tokens del catálogo, como cualquier paleta de un molde genérico, así se pinta con las mismas variables CSS y la misma
 * función de la raíz. La página neutra usa el fondo y el texto (15,15:1); el par más justo de la matriz es `textoTenue` sobre
 * `fondoTenidoIntenso` (4,94:1).
 */
export const BASE_NEUTRA: BaseDelCatalogo = {
  fondo: "#F4F5F6",
  fondoAlterno: "#E9EBED",
  superficie: "#FBFBFC",
  acento: "#3B4148",
  acentoSuave: "#DDE0E4",
  acentoTexto: "#3B4148",
  texto: "#1C1F23",
  textoSecundario: "#454B52",
  textoTenue: "#565C64",
  borde: "#CDD1D6",
  bordeTenue: "#DFE2E6",
  textoSobreAcento: "#F4F5F6",
  textoDeTarjeta: "#1C1F23",
  fondoTenido: "#E7E9EC",
  fondoTenidoIntenso: "#D9DDE1",
  fondoProposito: "#E7E9EC",
  botonSecundarioBorde: "#A9AFB6",
  marcoFotoFin: "#DDE0E4",
  destacadoInicio: "#FBFBFC",
  destacadoFin: "#EDEFF1",
  franjaBorde: "#D4D8DC",
  campoFondo: "#FBFBFC",
  campoBorde: "#7D848C",
  tinteDeSombra: "#1C1F23",
};

export const PALETA_NEUTRA = armarPaletaDelCatalogo(BASE_NEUTRA);
