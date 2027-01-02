import { armarPaleta, armarPaletaOscura } from "./armarPaleta";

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

/**
 * La alternativa dentro de la marca de Sabrina: frambuesa y cacao. Los mismos dos colores de su marca, con más carácter:
 * el rosa deja de ser un velo sobre un blanco casi crema y pasa a ser el color de la página (un rosado claro con matiz
 * real, nunca el crema genérico con bronce de las reglas anti-IA), el acento es una frambuesa profunda y los marrones son
 * un cacao que tira al mismo rosa (los neutros se tiñen hacia el matiz de la marca). La banda de los pilares y el pie son
 * vino y cacao. Las tarjetas siguen blancas, así se despegan del fondo rosado.
 *
 * Los valores salen de OKLCH (matiz 2 a 24, el de la marca) y se escriben en hexadecimal. Contraste WCAG medido
 * (`decisiones.md`, D94): `acentoTexto` 6,6:1 sobre el fondo y 7,4:1 sobre las tarjetas; `textoSecundario` 7,9:1 y 8,9:1;
 * `textoTenue` 5,3:1 y 6,0:1; el texto blanco de los botones sobre el acento, 5,7:1 (la rosa da 2,6:1). Con el acento
 * profundo, el rosa del texto chico casi no se aleja del acento: un solo acento en toda la página.
 */
export const PALETA_SABRINA_ALTERNATIVA = armarPaleta({
  fondo: "#FEEEF0",
  fondoAlterno: "#FEE6E9",
  superficie: "#FFFFFF",
  acento: "#AE3E65",
  acentoSuave: "#F6CDD4",
  acentoTexto: "#963055",
  texto: "#2D1B1B",
  textoSecundario: "#683F3F",
  textoTenue: "#7F5A57",
  borde: "#F3D8DB",
  bordeTenue: "#F2D6D9",
  // Las sombras, del cacao rosado: tintadas, nunca negras.
  tinteDeSombra: "#66383D",

  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#3C2728",

  fondoTenido: "#FFE1E5",
  fondoTenidoIntenso: "#FFD8DF",
  fondoProposito: "#FFE3E8",
  fondoReels: "#FFE4E7",

  portadaBrillo: "#FFF5F6",
  portadaOrilla: "#FEEAEB",
  haloCentro: "#F9C9D2",
  // El fondo de la página con la transparencia de la rosa.
  flechaFondo: "rgba(254,238,240,.72)",

  botonSecundarioBorde: "#EAC7CB",

  marcoFotoFin: "#FCE2E4",

  bandaInicio: "#491D27",
  bandaFin: "#702E42",
  bandaTitulo: "#FEF1F2",
  bandaTexto: "#ECD2D3",
  bandaAcento: "#F6CDD4",

  packFotoInicio: "#FADADC",
  packFotoFin: "#FDE9EA",

  chipBorde: "#F1D2D5",

  destacadoInicio: "#FFD9E0",
  destacadoFin: "#FDEBEC",

  franjaBorde: "#F3D8DB",

  campoFondo: "#FFF8F9",
  campoBorde: "#EBCBCF",

  pieFondo: "#2D1B1B",
  pieTitulo: "#FEF1F2",
  pieTexto: "#D6B4B5",
  pieTextoTenue: "#B79495",
});

/**
 * La oscura de Sabrina: cacao. El fondo es un marrón muy oscuro de su propia familia (OKLCH, matiz 32: entre el marrón de la Rosa,
 * 45, y el cacao de Frambuesa, 19) y el acento es su rosa llevado a claro (matiz 2, el de su marca), el único acento de la página.
 * Los textos son claros con un poco de su rosa, nunca un blanco crema; las tarjetas y los fondos tenidos suben de a un paso desde el
 * fondo, hacia el rosa. Las sombras salen de un cacao casi negro (`armarPaletaOscura`: ninguna del acento, sin resplandor).
 *
 * El acento suave es un rosa hondo, casi palo de rosa, y no un velo claro: pinta la selección (con el texto claro encima), el halo
 * detrás de la foto de la portada y el marco de los reels, que en una página oscura no pueden ser una mancha de luz. El pie es lo
 * más hondo de la página, como en la Rosa; sus enlaces van en el acento de las bandas (`bandaAcento`, el rosa claro de lo que va
 * sobre un fondo oscuro), igual que el ícono y la frase de la banda de los pilares.
 *
 * Contraste WCAG medido (`decisiones.md` del molde de marca personal, D89): todo texto sobre todo fondo, la banda de los pilares y
 * el pie pasan 4,5:1; el par más justo es `textoTenue` sobre el acento suave (la selección), con 6,05:1.
 */
export const PALETA_SABRINA_CACAO = armarPaletaOscura({
  fondo: "#1F1411",
  fondoAlterno: "#261917",
  superficie: "#2F201F",
  acento: "#EFA6B9",
  acentoSuave: "#472D2F",
  acentoTexto: "#F5B9C8",
  texto: "#F6E9E9",
  textoSecundario: "#E1C9C6",
  textoTenue: "#CBAEAB",
  borde: "#402F2E",
  bordeTenue: "#372827",
  // Un cacao casi negro: tintado, nunca negro puro.
  tinteDeSombra: "#090403",

  textoSobreAcento: "#271216",
  textoDeTarjeta: "#EEDFDE",

  fondoTenido: "#2B191B",
  fondoTenidoIntenso: "#331C20",
  fondoProposito: "#2E1A1D",
  fondoReels: "#281819",

  portadaBrillo: "#331D21",
  portadaOrilla: "#1B100E",
  haloCentro: "#3C2627",
  // El fondo de la página con la transparencia de la rosa.
  flechaFondo: "rgba(31,20,17,.72)",

  botonSecundarioBorde: "#614447",

  marcoFotoFin: "#301D1E",

  // La banda de los pilares: un vino cacao un poco más claro que la página, con el texto claro.
  bandaInicio: "#3C1C24",
  bandaFin: "#4F2732",
  bandaTitulo: "#F9ECEE",
  bandaTexto: "#E9CED0",
  bandaAcento: "#F4B7C7",

  packFotoInicio: "#392326",
  packFotoFin: "#2C1B1C",

  chipBorde: "#50383A",

  destacadoInicio: "#381E24",
  destacadoFin: "#2A1A1B",

  franjaBorde: "#392928",

  campoFondo: "#251917",
  // 3,18:1 sobre el campo: el borde de un campo se ve (WCAG pide 3:1 para lo que no es texto).
  campoBorde: "#7F6465",

  pieFondo: "#120A08",
  pieTitulo: "#F8EBEC",
  pieTexto: "#D1B7B5",
  pieTextoTenue: "#B29795",
});
