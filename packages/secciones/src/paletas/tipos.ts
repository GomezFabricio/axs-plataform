/**
 * Los tokens de una paleta, nombrados por función y nunca por color (diseño, sección 7). Cada
 * uno llega al sitio como una variable CSS (`textoSecundario` -> `--texto-secundario`).
 *
 * Los once primeros y las tres sombras de la base son los que pide el diseño. El resto existe
 * para que el sitio de Sabrina se vea igual que antes de las paletas: cada degradado, borde,
 * velo y sombra que hoy tiene un valor propio en un componente lleva su token, con el nombre de
 * lo que pinta. Una paleta de Sabrina no escribe los 76: escribe su base (`BaseDePaleta`, 40 tokens y
 * el tinte de las sombras) y `armarPaleta` deriva los 36 que son el color de otro con transparencia.
 * Una paleta de un molde genérico tiene solo los tokens del catálogo (`TOKENS_DEL_CATALOGO`, más abajo).
 *
 * Los colores van en hexadecimal de 6 dígitos en mayúsculas; los que llevan transparencia, en
 * `rgba()` con el valor exacto de hoy (pasarlos a otra notación puede mover un píxel). Las
 * sombras (los tokens que empiezan con `sombra`) son el valor entero de `box-shadow` o de
 * `drop-shadow()`.
 */
export const TOKENS_DE_PALETA = [
  // La base
  "fondo",
  "fondoAlterno",
  "superficie",
  "acento",
  "acentoSuave",
  "acentoTexto",
  "texto",
  "textoSecundario",
  "textoTenue",
  "borde",
  "bordeTenue",
  "sombraCard",
  "sombraFigura",
  "sombraAcento",
  // Texto sobre el acento (botones llenos) y dentro de tarjetas y chips
  "textoSobreAcento",
  "textoDeTarjeta",
  // Fondos teñidos de las secciones (paradas de sus degradados)
  "fondoTenido",
  "fondoTenidoIntenso",
  "fondoProposito",
  "fondoReels",
  // Portada
  "portadaBrillo",
  "portadaOrilla",
  "haloCentro",
  "haloMedio",
  "haloOrilla",
  "veloFuerte",
  "veloMedio",
  "veloTransparente",
  "tarjetaDeTextoFondo",
  "tarjetaDeTextoBrillo",
  "tarjetaDeTextoMedio",
  "aroPortada",
  "flechaFondo",
  "puntoInactivo",
  "barraInactiva",
  "sombraFlecha",
  "sombraFotoCarrusel",
  "sombraFotoPortada",
  "sombraFotoPortadaCelular",
  "sombraTarjetaDeTexto",
  // Botón secundario (borde fino sobre fondo translúcido)
  "botonSecundarioBorde",
  "botonSecundarioFondo",
  "botonSecundarioFondoTenue",
  // Sobre mí
  "marcoFotoFin",
  "aroSobreMi",
  "sombraFotoSobreMi",
  // Pilares: la banda oscura (su acento también escribe los enlaces del pie)
  "bandaInicio",
  "bandaFin",
  "bandaTitulo",
  "bandaTexto",
  "bandaAcento",
  "sombraBanda",
  // Reels
  "botonReproducirFondo",
  "subrayadoDeEnlace",
  "pistaDeProgreso",
  "sombraBotonReproducir",
  // Pack
  "packFotoInicio",
  "packFotoFin",
  "sombraFotoPack",
  // Experiencias
  "chipBorde",
  "sombraFotoExperiencia",
  // Testimonios
  "destacadoInicio",
  "destacadoFin",
  "sombraDestacado",
  "sombraTestimonio",
  // Marcas
  "franjaBorde",
  // Contacto
  "campoFondo",
  "campoBorde",
  "sombraFormulario",
  // Pie
  "pieFondo",
  "pieTitulo",
  "pieTexto",
  "pieTextoTenue",
  "pieBordeEnlace",
  "pieDivisor",
  // Botón flotante
  "sombraBotonFlotante",
] as const;

export type TokenDePaleta = (typeof TOKENS_DE_PALETA)[number];

export type Paleta = Readonly<Record<TokenDePaleta, string>>;

/**
 * Los tokens que piden las secciones de catálogo y los básicos (un test los busca en su código), más `acentoSuave`
 * (una de las muestras del selector de paletas del panel, y la silueta) y `sombraCard`. Es todo lo que tiene una
 * paleta de un molde genérico: el resto de `TOKENS_DE_PALETA` solo lo pintan las exclusivas de Sabrina. Van en el
 * orden de `TOKENS_DE_PALETA`.
 */
export const TOKENS_DEL_CATALOGO = [
  "fondo",
  "fondoAlterno",
  "superficie",
  "acento",
  "acentoSuave",
  "acentoTexto",
  "texto",
  "textoSecundario",
  "textoTenue",
  "borde",
  "bordeTenue",
  "sombraCard",
  "sombraFigura",
  "sombraAcento",
  "textoSobreAcento",
  "textoDeTarjeta",
  "fondoTenido",
  "fondoTenidoIntenso",
  "fondoProposito",
  "botonSecundarioBorde",
  "botonSecundarioFondo",
  "marcoFotoFin",
  "aroSobreMi",
  "sombraFotoSobreMi",
  "destacadoInicio",
  "destacadoFin",
  "sombraDestacado",
  "sombraTestimonio",
  "franjaBorde",
  "campoFondo",
  "campoBorde",
  "sombraFormulario",
] as const satisfies readonly TokenDePaleta[];

export type TokenDelCatalogo = (typeof TOKENS_DEL_CATALOGO)[number];

/** Una paleta de un molde genérico. Una de Sabrina (`Paleta`) también lo es: tiene todos estos y más. */
export type PaletaDelCatalogo = Readonly<Record<TokenDelCatalogo, string>>;
