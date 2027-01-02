import {
  TOKENS_DEL_CATALOGO,
  TOKENS_DE_PALETA,
  type Paleta,
  type PaletaDelCatalogo,
  type TokenDelCatalogo,
  type TokenDePaleta,
} from "./tipos";

/**
 * Cómo se calcula un token derivado: el color de `de` con la transparencia `alfa` (escrita tal
 * cual, para que la paleta de Sabrina salga carácter por carácter igual a la de antes), y, si es
 * una sombra, delante la geometría, que es la misma para toda paleta.
 */
interface Derivacion {
  readonly de: TokenDePaleta | "tinteDeSombra";
  readonly alfa: string;
  readonly geometria?: string;
  /** `rgba(110, 75, 58, 0.4)` en lugar de `rgba(110,75,58,.4)`: las tres sombras que venían de `globals.css`. */
  readonly espaciado?: true;
}

/**
 * Los 36 tokens que son el color de otro token con transparencia. Quien escribe una paleta no los
 * escribe: salen de su base, así un cambio de `fondo` arrastra sus velos y no deja costuras.
 *
 * Las sombras salen de `tinteDeSombra`, no de `textoSecundario` (hoy tienen el mismo valor): en una
 * paleta oscura el texto es claro y la sombra no. Los indicadores inactivos y la pista de progreso
 * sí siguen al texto secundario.
 */
export const DERIVACIONES_DE_PALETA = {
  sombraCard: { de: "tinteDeSombra", alfa: "0.4", geometria: "0 24px 56px -34px", espaciado: true },
  sombraFigura: { de: "tinteDeSombra", alfa: "0.45", geometria: "0 30px 70px -38px", espaciado: true },
  sombraFlecha: { de: "tinteDeSombra", alfa: ".5", geometria: "0 6px 16px -10px" },
  sombraFotoCarrusel: { de: "tinteDeSombra", alfa: ".2", geometria: "0 24px 36px" },
  sombraFotoPortada: { de: "tinteDeSombra", alfa: ".24", geometria: "0 34px 44px" },
  sombraFotoPortadaCelular: { de: "tinteDeSombra", alfa: ".22", geometria: "0 20px 28px" },
  sombraTarjetaDeTexto: { de: "tinteDeSombra", alfa: ".08", geometria: "0 4px 24px" },
  sombraFotoSobreMi: { de: "tinteDeSombra", alfa: ".18", geometria: "0 18px 26px" },
  sombraBanda: { de: "tinteDeSombra", alfa: ".6", geometria: "0 28px 60px -34px" },
  sombraBotonReproducir: { de: "tinteDeSombra", alfa: ".28", geometria: "0 6px 8px -4px" },
  sombraFotoPack: { de: "tinteDeSombra", alfa: ".16", geometria: "0 16px 22px" },
  sombraFotoExperiencia: { de: "tinteDeSombra", alfa: ".5", geometria: "0 28px 60px -36px" },
  sombraDestacado: { de: "tinteDeSombra", alfa: ".45", geometria: "0 26px 58px -38px" },
  sombraTestimonio: { de: "tinteDeSombra", alfa: ".4", geometria: "0 22px 50px -36px" },
  sombraFormulario: { de: "tinteDeSombra", alfa: ".5", geometria: "0 30px 70px -40px" },

  sombraAcento: { de: "acento", alfa: "0.85", geometria: "0 16px 34px -14px", espaciado: true },
  sombraBotonFlotante: { de: "acento", alfa: ".9", geometria: "0 16px 34px -10px" },
  aroPortada: { de: "acento", alfa: ".45" },
  aroSobreMi: { de: "acento", alfa: ".5" },

  puntoInactivo: { de: "textoSecundario", alfa: ".28" },
  barraInactiva: { de: "textoSecundario", alfa: ".22" },
  pistaDeProgreso: { de: "textoSecundario", alfa: ".24" },

  veloFuerte: { de: "fondo", alfa: ".93" },
  veloMedio: { de: "fondo", alfa: ".6" },
  veloTransparente: { de: "fondo", alfa: "0" },
  tarjetaDeTextoFondo: { de: "fondo", alfa: ".96" },
  tarjetaDeTextoBrillo: { de: "fondo", alfa: ".9" },
  tarjetaDeTextoMedio: { de: "fondo", alfa: ".55" },
  botonReproducirFondo: { de: "fondo", alfa: ".88" },

  haloMedio: { de: "acentoSuave", alfa: ".55" },
  haloOrilla: { de: "acentoSuave", alfa: "0" },
  // Los enlaces del pie van en el acento de las bandas (lo claro sobre un fondo oscuro, `Footer.tsx`): sus bordes también. En la
  // Rosa y en Frambuesa es el mismo color que el acento suave, así que no cambian.
  pieBordeEnlace: { de: "bandaAcento", alfa: ".3" },
  pieDivisor: { de: "bandaAcento", alfa: ".16" },

  subrayadoDeEnlace: { de: "acentoTexto", alfa: ".35" },

  botonSecundarioFondo: { de: "superficie", alfa: ".6" },
  botonSecundarioFondoTenue: { de: "superficie", alfa: ".5" },
} as const satisfies Partial<Record<TokenDePaleta, Derivacion>>;

export type TokenDerivado = keyof typeof DERIVACIONES_DE_PALETA;

/** Los tokens que escribe quien arma una paleta. */
export type TokenBase = Exclude<TokenDePaleta, TokenDerivado>;

/**
 * Lo que escribe quien arma una paleta: los 40 tokens base, en hexadecimal de 6 dígitos en
 * mayúsculas, y `tinteDeSombra`, el color de las sombras (no es un token: solo tiñe).
 */
export type BaseDePaleta = Readonly<Record<TokenBase | "tinteDeSombra", string>>;

const HEXADECIMAL = /^#[0-9A-F]{6}$/;

/** El color `hex` con transparencia, en `rgba()`. */
function conAlfa(nombre: string, hex: string | undefined, alfa: string, espaciado: boolean): string {
  if (hex === undefined || !HEXADECIMAL.test(hex)) {
    throw new Error(`La base "${nombre}" tiene que ser un color hexadecimal de 6 dígitos en mayúsculas: ${hex}`);
  }
  const [r, g, b] = [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16));
  return espaciado ? `rgba(${r}, ${g}, ${b}, ${alfa})` : `rgba(${r},${g},${b},${alfa})`;
}

const DERIVACIONES: Readonly<Partial<Record<TokenDePaleta, Derivacion>>> = DERIVACIONES_DE_PALETA;

/**
 * Las de una paleta del catálogo: las mismas, salvo la sombra de los botones, que sale del tinte de las sombras (el tono del
 * fondo, oscurecido) y no del acento. Del acento, un acento claro sobre un fondo oscuro (Oud, Noche) o uno violeta (Iris) dejaba
 * un halo de luz bajo cada botón lleno, el «glow» que prohíbe `docs/anti-ia-principios.md` (sección 3). La geometría es la de
 * siempre; el alfa baja a 0.35 porque el tinte es oscuro y el acento no (D70). Sabrina sigue con la suya (`armarPaleta`).
 */
const DERIVACIONES_DEL_CATALOGO: Readonly<Partial<Record<TokenDePaleta, Derivacion>>> = {
  ...DERIVACIONES_DE_PALETA,
  sombraAcento: { de: "tinteDeSombra", alfa: "0.35", geometria: "0 16px 34px -14px", espaciado: true },
};

/** Los `tokens` de una paleta, en ese orden: los de la base tal cual y los derivados con `derivaciones`. */
function armarCon<T extends TokenDePaleta>(
  tokens: readonly T[],
  base: Readonly<Record<string, string>>,
  derivaciones: Readonly<Partial<Record<TokenDePaleta, Derivacion>>>,
): Record<T, string> {
  const paleta = {} as Record<T, string>;
  for (const token of tokens) {
    const derivacion = derivaciones[token];
    if (!derivacion) {
      paleta[token] = base[token]!;
      continue;
    }
    const color = conAlfa(derivacion.de, base[derivacion.de], derivacion.alfa, derivacion.espaciado === true);
    paleta[token] = derivacion.geometria ? `${derivacion.geometria} ${color}` : color;
  }
  return paleta;
}

/**
 * Las de una paleta oscura de Sabrina: las mismas, salvo las dos sombras que salen del acento (la de los botones llenos y la del
 * botón de WhatsApp), que salen del tinte de las sombras. Sobre un fondo oscuro, una sombra del acento claro se lee como luz debajo
 * de cada botón: el resplandor que prohíbe `docs/anti-ia-principios.md` (sección 3), igual que en las paletas del catálogo (D70 del
 * molde de perfumerías). La geometría es la de siempre. Los aros (`aroPortada`, `aroSobreMi`) siguen en el acento: son una línea
 * de un píxel, no una sombra.
 */
const DERIVACIONES_OSCURAS: Readonly<Partial<Record<TokenDePaleta, Derivacion>>> = {
  ...DERIVACIONES_DE_PALETA,
  sombraAcento: { de: "tinteDeSombra", alfa: "0.35", geometria: "0 16px 34px -14px", espaciado: true },
  sombraBotonFlotante: { de: "tinteDeSombra", alfa: ".5", geometria: "0 16px 34px -10px" },
};

/** La paleta completa (los 76 tokens) a partir de su base. */
export function armarPaleta(base: BaseDePaleta): Paleta {
  return armarCon(TOKENS_DE_PALETA, base, DERIVACIONES);
}

/** Una paleta oscura de Sabrina (los 76 tokens) a partir de su base: toda sombra sale del tinte, ninguna del acento. */
export function armarPaletaOscura(base: BaseDePaleta): Paleta {
  return armarCon(TOKENS_DE_PALETA, base, DERIVACIONES_OSCURAS);
}

/** Los tokens del catálogo que escribe quien arma la paleta de un molde genérico: los 23 que no se derivan. */
export type TokenBaseDelCatalogo = Exclude<TokenDelCatalogo, TokenDerivado>;

/**
 * Lo que escribe quien arma la paleta de un molde genérico: los 23 tokens base del catálogo, en hexadecimal de 6
 * dígitos en mayúsculas, y `tinteDeSombra` (24 valores). Ninguno de los colores que solo pintan las exclusivas de
 * Sabrina.
 */
export type BaseDelCatalogo = Readonly<Record<TokenBaseDelCatalogo | "tinteDeSombra", string>>;

/**
 * La paleta de un molde genérico (los 32 tokens del catálogo) a partir de su base, con las derivaciones de `armarPaleta` salvo
 * la sombra de los botones (`DERIVACIONES_DEL_CATALOGO`): los 9 derivados del catálogo salen de `tinteDeSombra`, `acento` y
 * `superficie`, que están en la base.
 */
export function armarPaletaDelCatalogo(base: BaseDelCatalogo): PaletaDelCatalogo {
  // Un token base que falta saldría vacío sin que nada lo note (los que no se derivan no pasan por `conAlfa`): falla acá.
  const requeridos = [...TOKENS_DEL_CATALOGO.filter((token) => !Object.hasOwn(DERIVACIONES, token)), "tinteDeSombra"];
  const valores: Readonly<Record<string, string | undefined>> = base;
  const falta = requeridos.find((token) => !Object.hasOwn(valores, token) || valores[token] === undefined);
  if (falta !== undefined) throw new Error(`La base de la paleta no tiene el token "${falta}".`);
  return armarCon(TOKENS_DEL_CATALOGO, base, DERIVACIONES_DEL_CATALOGO);
}
