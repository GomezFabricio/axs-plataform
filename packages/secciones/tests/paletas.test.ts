import { CLAVES_DE_MOLDE_GENERICO, CLAVES_DE_PALETA, MOLDES, type ClavePaleta } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import {
  BASE_AXS_DIA,
  BASE_AXS_NOCHE,
  BASE_DECANTS_BOTELLA,
  PALETAS,
  PALETAS_DE_ESTUDIO,
  PALETAS_DE_SABRINA,
  PALETA_AXS_DIA,
  PALETA_AXS_NOCHE,
  PALETA_SABRINA_ALTERNATIVA,
  PALETA_SABRINA_CACAO,
  PALETA_SABRINA_ROSA,
  TOKENS_DEL_CATALOGO,
  TOKENS_DEL_ESTUDIO,
  TOKENS_DE_PALETA,
  esquemaDeColorDe,
  estiloDeLaRaiz,
  variablesDelEstudio,
  variablesDePaleta,
  type PaletaDelCatalogo,
  type TokenDePaleta,
} from "../src/paletas";
import { contraste, hexDeOklch, luminancia, oklchDe, rgbLinealDeOklch, type Oklch } from "./soporte/contraste";

const PALETAS_DEFINIDAS = CLAVES_DE_PALETA.flatMap((clave): [ClavePaleta, PaletaDelCatalogo][] => {
  const paleta = PALETAS[clave];
  return paleta ? [[clave, paleta]] : [];
});

/** Los 32 de DP10 (`decisiones.md` del molde de marca personal), en el orden de `TOKENS_DE_PALETA`. */
const LOS_TOKENS_DE_DP10 = [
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
];

/** Una paleta de Sabrina tiene los 76 tokens (sus exclusivas los piden); cualquier otra, solo los del catálogo. */
function esDeSabrina(clave: ClavePaleta): boolean {
  return Object.hasOwn(PALETAS_DE_SABRINA, clave);
}

/** El nombre de la variable CSS de un token, escrito aparte del paquete (`textoSecundario` -> `--texto-secundario`). */
function variableDe(token: string): string {
  return `--${token.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`;
}

/** Hexadecimal de 6 dígitos en mayúsculas, o `rgba()` con canales de 0 a 255 y alfa de 0 a 1. */
function esColorValido(valor: string): boolean {
  if (/^#[0-9A-F]{6}$/.test(valor)) return true;
  const rgba = /^rgba\((\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3}),\s*(0|1|0?\.\d+)\)$/.exec(valor);
  if (!rgba) return false;
  const [, r, g, b, alfa] = rgba.map(Number);
  return [r, g, b].every((canal) => canal !== undefined && canal <= 255) && alfa !== undefined && alfa <= 1;
}

/** Una sombra: de dos a cuatro largos y un color válido al final. */
function esSombraValida(valor: string): boolean {
  const sombra = /^((?:-?\d+(?:px)?\s+){2,4})(.+)$/.exec(valor);
  return sombra?.[2] !== undefined && esColorValido(sombra[2]);
}

/**
 * Las paletas armadas con la base del catálogo (`armarPaletaDelCatalogo`): las de los moldes genéricos, las de decants y las de Axs.
 * Las de Sabrina no entran: se arman con los 76 tokens (`armarPaleta`) y su Rosa da 2,58:1 en los botones (D95 del
 * proyecto 3), un seguimiento aparte.
 */
const PALETAS_DEL_CATALOGO = CLAVES_DE_PALETA.filter((clave) => Object.hasOwn(PALETAS, clave) && !Object.hasOwn(PALETAS_DE_SABRINA, clave));

/** Los moldes que existen: los de `MOLDES` (la base acepta además `casaBenitez`, sin molde, D4 del rediseño de los sitios). */
const CLAVES_DE_LOS_MOLDES = Object.keys(MOLDES) as Array<keyof typeof MOLDES>;

/** Las paletas de los moldes genéricos, cada una una vez. */
const PALETAS_DE_LOS_GENERICOS = [...new Set(CLAVES_DE_MOLDE_GENERICO.flatMap((molde) => MOLDES[molde].paletas))];

/** Los colores con que las secciones y los básicos escriben texto de tamaño normal. */
const TEXTOS = ["texto", "textoSecundario", "textoTenue", "acentoTexto", "textoDeTarjeta"] as const;

/** Todo lo que pinta el fondo detrás de un texto: la página, las bandas, las tarjetas, los tenidos, el campo y la selección. */
const FONDOS_CON_TEXTO = [
  "fondo",
  "fondoAlterno",
  "superficie",
  "fondoTenido",
  "fondoTenidoIntenso",
  "fondoProposito",
  "destacadoInicio",
  "destacadoFin",
  "campoFondo",
  "acentoSuave",
] as const;

/**
 * Los pares que el diseño dibuja siempre como texto grande (desde 24 px, WCAG 2.1), a los que alcanza 3:1, cada uno con su
 * motivo. Un par que no está acá pide 4,5:1.
 */
const PARES_DE_TEXTO_GRANDE = [
  {
    texto: "acento",
    fondos: ["fondo", "fondoAlterno", "superficie"],
    motivo: "los números de «Cómo trabajo» van en el acento a clamp(34px,4vw,52px) (comoTrabajo/Pasos.tsx)",
  },
] as const;

/** Los fondos del cliché «cálido» de IA (`docs/anti-ia-principios.md`, sección 1). */
const FONDOS_PROHIBIDOS = ["#F5F1EA", "#FAF7F1", "#EFEAE0"] as const;

/**
 * Los fondos de una paleta: lo que pinta una página o una sección entera, y el acento suave, que llena la silueta, el marco de
 * la foto y la selección (un acento suave crema es el mismo fondo crema en otro lugar).
 */
const FONDOS_DE_UNA_PALETA = ["fondo", "fondoAlterno", "superficie", "fondoTenido", "fondoTenidoIntenso", "fondoProposito", "acentoSuave"] as const;

/** Los acentos del cliché «cálido» de IA: bronce, arcilla y ocre (`docs/anti-ia-principios.md`, sección 1). */
const ACENTOS_PROHIBIDOS = ["#B08947", "#B6553A", "#9C6E2A"] as const;

/** Los acentos de una paleta: el que pinta los números grandes y el botón del formulario, y el de los enlaces y los botones llenos. */
const ACENTOS_DE_UNA_PALETA = ["acento", "acentoTexto"] as const;

/**
 * Cuándo un acento es de la familia del bronce, la arcilla y el ocre (el dorado de las perfumerías hechas con IA), medido en
 * OKLCH. Los tres de referencia tienen tono de 36° (la arcilla) a 79° (el bronce) y croma de 0,10 a 0,13:
 * - **tono a 25° o menos** de uno de ellos: toma la banda entera de los metales y las tierras, de 11° a 104° (el cobre, el
 *   terracota, el oro viejo y el amarillo dorado). El rosa de Lapacho y de Oud (354° a 358°) queda afuera por 38° o más del de
 *   la arcilla; un rojo puro (29°) cae, y está bien: un rojo ladrillo es una arcilla.
 * - **croma desde 0,04:** con menos tinte es un gris cálido (un topo, un piedra), no un metal; ese lo mira la regla del fondo.
 * Sin límite de claridad: un dorado claro sobre un fondo oscuro es el mismo cliché que uno oscuro sobre un crema.
 */
const VECINO_DE_ACENTO = { tono: 25, cromaMinima: 0.04 } as const;

/**
 * Cuándo un color es vecino de un fondo prohibido, medido en OKLCH. Los tres de referencia tienen tono de 82° a 85° y croma
 * de 0,009 a 0,014:
 * - **tono a 30° o menos** de uno de ellos: toma la banda entera de crema, arena y hueso (de 52° a 115°). El verde de
 *   Azahar (124°) queda afuera por 39° y el de Bañado (138°), por 53°.
 * - **croma a 0,03 o menos** del suyo: un crema con el doble o el triple de tinte sigue siendo crema; con más ya es un
 *   color (un durazno, un amarillo), no el blanco cálido de siempre.
 * - **claridad desde 0,84:** más abajo ya no es un fondo casi blanco.
 * - **croma desde 0,003:** un gris sin tinte, o el blanco, no tiene tono; es el blanco neutro que la regla permite.
 */
const VECINO = { tono: 30, croma: 0.03, claridadMinima: 0.84, cromaDeUnGris: 0.003 } as const;

/** Una paleta es oscura cuando la luminancia relativa de su fondo es menor que 0,05 (D86). */
const LUMINANCIA_DE_UN_FONDO_OSCURO = 0.05;

function esOscura(clave: ClavePaleta): boolean {
  const paleta = PALETAS[clave];
  return paleta !== undefined && luminancia(paleta.fondo) < LUMINANCIA_DE_UN_FONDO_OSCURO;
}

/** Las paletas oscuras que ofrece el molde de Sabrina, enteras (los 76 tokens). */
const OSCURAS_DE_SABRINA = MOLDES.sabrina.paletas.filter(esOscura);

/**
 * Los colores con que las exclusivas de Sabrina escriben texto de tamaño normal, además de los del catálogo: el acento, que
 * escribe en itálica a `clamp(20px,2.2vw,26px)` la frase de cada pilar sobre la tarjeta (`Pilares.tsx`). A 20 px no es texto
 * grande: pide 4,5:1.
 */
const TEXTOS_DE_SABRINA = [...TEXTOS, "acento"] as const;

/**
 * Los fondos de Sabrina detrás de un texto, además de los del catálogo: el degradé de la portada (su brillo y su orilla,
 * `Hero.tsx`) y el de los reels (`Reels.tsx`).
 */
const FONDOS_DE_SABRINA = [...FONDOS_CON_TEXTO, "fondoReels", "portadaBrillo", "portadaOrilla"] as const;

/**
 * Los pares de las exclusivas de Sabrina que tienen fondo propio: la banda de los pilares (título, texto e ícono sobre las dos
 * puntas de su degradé, `Pilares.tsx`) y el pie (título, texto, el texto tenue y los enlaces, que van en `bandaAcento`,
 * `Footer.tsx`).
 */
const PARES_PROPIOS_DE_SABRINA = [
  ...(["bandaTitulo", "bandaTexto", "bandaAcento"] as const).flatMap((texto) => (["bandaInicio", "bandaFin"] as const).map((fondo) => [texto, fondo] as const)),
  ...(["pieTitulo", "pieTexto", "pieTextoTenue", "bandaAcento"] as const).map((texto) => [texto, "pieFondo"] as const),
] as const;

/** `textoTenue` sobre `fondoTenidoIntenso` en Botella con los valores de la dirección A de la v5: el par más justo de la matriz. */
const MARGEN_DE_BOTELLA = 4.65;

function diferenciaDeTono(uno: number, otro: number): number {
  const diferencia = Math.abs(uno - otro) % 360;
  return diferencia > 180 ? 360 - diferencia : diferencia;
}

function esDeLaFamiliaProhibida(hex: string): boolean {
  const color = oklchDe(hex);
  if (color.l < VECINO.claridadMinima || color.c < VECINO.cromaDeUnGris) return false;
  return FONDOS_PROHIBIDOS.some((prohibido) => {
    const referencia = oklchDe(prohibido);
    return diferenciaDeTono(color.h, referencia.h) <= VECINO.tono && Math.abs(color.c - referencia.c) <= VECINO.croma;
  });
}

function esDeLaFamiliaDelBronce(hex: string): boolean {
  const color = oklchDe(hex);
  if (color.c < VECINO_DE_ACENTO.cromaMinima) return false;
  return ACENTOS_PROHIBIDOS.some((prohibido) => diferenciaDeTono(color.h, oklchDe(prohibido).h) <= VECINO_DE_ACENTO.tono);
}

describe("paletas", () => {
  it("el molde de marca personal ofrece exactamente lapacho, banado, laguna y noche, y las cuatro tienen valores", () => {
    expect(MOLDES.marcaPersonal.paletas).toEqual(["lapacho", "banado", "laguna", "noche"]);
    for (const clave of MOLDES.marcaPersonal.paletas) expect(PALETAS[clave], `${clave} no tiene valores`).toBeDefined();
  });

  it("el molde de perfumes ofrece exactamente azahar, iris y oud, y las tres tienen valores", () => {
    expect(MOLDES.perfumes.paletas).toEqual(["azahar", "iris", "oud"]);
    for (const clave of MOLDES.perfumes.paletas) expect(PALETAS[clave], `${clave} no tiene valores`).toBeDefined();
  });

  it("el molde de comercios ofrece las cuatro de marca personal, y las cuatro tienen valores", () => {
    expect(MOLDES.comercios.paletas).toEqual(["lapacho", "banado", "laguna", "noche"]);
    for (const clave of MOLDES.comercios.paletas) expect(PALETAS[clave], `${clave} no tiene valores`).toBeDefined();
  });

  it("el contraste pasa AA en cada paleta de un molde genérico (y en las de decants): todo texto sobre todo fondo", () => {
    // WCAG 2.1 AA: 4,5:1 para texto de tamaño normal y 3:1 para el grande. El texto sobre el acento va aparte: el botón del
    // formulario de contacto va sobre el acento; `BotonDeAccion` y la bandera, sobre `acentoTexto`.
    expect(PALETAS_DEL_CATALOGO).toEqual(expect.arrayContaining([...PALETAS_DE_LOS_GENERICOS, ...MOLDES.decants.paletas]));
    expect(PALETAS_DE_LOS_GENERICOS).toEqual(expect.arrayContaining(["lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud"]));
    const insuficientes: string[] = [];
    function exigir(clave: ClavePaleta, texto: TokenDePaleta, fondo: TokenDePaleta, minimo: number): void {
      const paleta: Readonly<Partial<Record<TokenDePaleta, string>>> = PALETAS[clave]!;
      const razon = contraste(paleta[texto]!, paleta[fondo]!);
      if (razon < minimo) insuficientes.push(`${clave}: ${texto} sobre ${fondo} da ${razon.toFixed(2)}:1 (pide ${minimo}:1)`);
    }
    for (const clave of PALETAS_DEL_CATALOGO) {
      for (const texto of TEXTOS) for (const fondo of FONDOS_CON_TEXTO) exigir(clave, texto, fondo, 4.5);
      exigir(clave, "textoSobreAcento", "acento", 4.5);
      exigir(clave, "textoSobreAcento", "acentoTexto", 4.5);
      for (const { texto, fondos } of PARES_DE_TEXTO_GRANDE) for (const fondo of fondos) exigir(clave, texto, fondo, 3);
      // WCAG 1.4.11: el borde de un campo del formulario se distingue de su fondo (P4 de la revisión final).
      exigir(clave, "campoBorde", "campoFondo", 3);
    }
    expect(insuficientes).toEqual([]);
  });

  it("cada molde ofrece al menos una paleta oscura", () => {
    // La medida: Noche, Oud y las de decants y de Axs son oscuras; Lapacho, Azahar, la Rosa de Sabrina, la Botella y el Día, no.
    for (const oscura of ["noche", "oud", "decantsNoche", "axsNoche"] as const) expect(esOscura(oscura), oscura).toBe(true);
    for (const clara of ["lapacho", "azahar", "sabrinaRosa", "sabrinaAlternativa", "decantsBotella", "axsDia"] as const) expect(esOscura(clara), clara).toBe(false);

    // Recorre todo molde del catálogo, genérico o a medida: uno que se sume después entra sin tocar el test (D86).
    expect(CLAVES_DE_LOS_MOLDES).toEqual(expect.arrayContaining(["sabrina", "marcaPersonal", "perfumes", "decants", "axs", "comercios"]));
    const sinOscura = CLAVES_DE_LOS_MOLDES.filter((molde) => !MOLDES[molde].paletas.some(esOscura));
    expect(sinOscura).toEqual([]);
  });

  it("la paleta oscura de Sabrina pasa la matriz de contraste completa", () => {
    // D83, con lo que pintan sus exclusivas: todo texto sobre todo fondo, la banda de los pilares y el pie. Todos piden 4,5:1;
    // los números de «Cómo trabajo» también (el acento entra como texto normal). Sus paletas claras no entran (D83, D95).
    expect(OSCURAS_DE_SABRINA).not.toEqual([]);
    const insuficientes: string[] = [];
    for (const clave of OSCURAS_DE_SABRINA) {
      const paleta: Readonly<Partial<Record<TokenDePaleta, string>>> = PALETAS[clave]!;
      const exigir = (texto: TokenDePaleta, fondo: TokenDePaleta) => {
        const razon = contraste(paleta[texto]!, paleta[fondo]!);
        if (razon < 4.5) insuficientes.push(`${clave}: ${texto} sobre ${fondo} da ${razon.toFixed(2)}:1`);
      };
      expect(Object.keys(paleta).sort(), clave).toEqual([...TOKENS_DE_PALETA].sort());
      for (const texto of TEXTOS_DE_SABRINA) for (const fondo of FONDOS_DE_SABRINA) exigir(texto, fondo);
      exigir("textoSobreAcento", "acento");
      exigir("textoSobreAcento", "acentoTexto");
      for (const [texto, fondo] of PARES_PROPIOS_DE_SABRINA) exigir(texto, fondo);
    }
    expect(insuficientes).toEqual([]);
  });

  it("en la paleta oscura de Sabrina toda sombra sale del tinte de las sombras, ninguna del acento", () => {
    // Sobre lo oscuro, una sombra del acento (los botones llenos, el botón de WhatsApp) se lee como luz: el resplandor que
    // prohíbe `docs/anti-ia-principios.md`, sección 3. Toda sombra es del tinte: el tono del fondo, oscurecido, nunca negro puro.
    expect(OSCURAS_DE_SABRINA).not.toEqual([]);
    /** El color de una sombra, en hexadecimal: `0 6px 8px rgba(9,4,3,.28)` da `#090403`. */
    const colorDeUnaSombra = (sombra: string) =>
      `#${/rgba\((\d+),\s*(\d+),\s*(\d+),/.exec(sombra)!.slice(1, 4).map((canal) => Number(canal).toString(16).padStart(2, "0").toUpperCase()).join("")}`;
    const malas: string[] = [];
    for (const clave of OSCURAS_DE_SABRINA) {
      const paleta: Readonly<Partial<Record<TokenDePaleta, string>>> = PALETAS[clave]!;
      const tinte = colorDeUnaSombra(paleta.sombraCard!);
      if (tinte === "#000000") malas.push(`${clave}: el tinte de las sombras es negro puro`);
      if (luminancia(tinte) >= luminancia(paleta.fondo!)) malas.push(`${clave}: el tinte de las sombras no es más oscuro que el fondo`);
      for (const token of TOKENS_DE_PALETA.filter((nombre) => nombre.startsWith("sombra"))) {
        if (colorDeUnaSombra(paleta[token]!) !== tinte) malas.push(`${clave}: ${token} no sale del tinte de las sombras`);
      }
    }
    expect(malas).toEqual([]);
  });

  it("ninguna paleta clara usa un fondo de la familia prohibida", () => {
    // La medida reconoce la familia: los tres de referencia y un crema y una arena vecinos caen; el blanco, un gris sin tinte
    // y un verde o un rosa casi blancos, no.
    for (const prohibido of [...FONDOS_PROHIBIDOS, "#F7F2E8", "#F2EBDD"]) expect(esDeLaFamiliaProhibida(prohibido), prohibido).toBe(true);
    for (const permitido of ["#FFFFFF", "#F4F4F4", "#F5F7F2", "#FBF6F8"]) expect(esDeLaFamiliaProhibida(permitido), permitido).toBe(false);

    const claras = PALETAS_DE_LOS_GENERICOS.filter((clave) => oklchDe(PALETAS[clave]!.fondo).l > 0.5);
    expect(claras).toEqual(expect.arrayContaining(["lapacho", "banado", "laguna", "azahar", "iris"]));
    expect(claras).not.toContain("noche");
    expect(claras).not.toContain("oud");
    const enLaFamilia = claras.flatMap((clave) =>
      FONDOS_DE_UNA_PALETA.filter((fondo) => esDeLaFamiliaProhibida(PALETAS[clave]![fondo])).map((fondo) => `${clave}.${fondo}: ${PALETAS[clave]![fondo]}`),
    );
    expect(enLaFamilia).toEqual([]);
  });

  it("ningún acento es dorado sobre un fondo crema: ninguna paleta usa un acento de la familia del bronce, la arcilla o el ocre", () => {
    // La medida reconoce la familia: los tres de referencia, un oro, un cobre, un caramelo y un terracota caen; el rosa de
    // Lapacho y de Oud, los verdes, el azul de Laguna y el violeta de Iris, no. El rosa empolvado de Oud es el caso a mirar: un
    // perfume de oud se suele vestir de dorado.
    // El rojo puro (`#FF0000`, 29°) también cae, a propósito: un rojo ladrillo es una arcilla (D70).
    for (const prohibido of [...ACENTOS_PROHIBIDOS, "#D4AF37", "#8C5A3C", "#C08552", "#C0503A", "#FF0000"]) expect(esDeLaFamiliaDelBronce(prohibido), prohibido).toBe(true);
    for (const permitido of ["#B0306A", "#D9B8C4", "#E9A3B8", "#3E5B2E", "#2F6B4F", "#1E5F74", "#5B4A8B", "#8A817C"]) {
      expect(esDeLaFamiliaDelBronce(permitido), permitido).toBe(false);
    }

    // Todas las paletas del catálogo, las oscuras también: un dorado sobre negro es el mismo cliché que uno sobre crema.
    expect(PALETAS_DEL_CATALOGO).toEqual(expect.arrayContaining(["oud", "noche", "azahar", "iris"]));
    const enLaFamilia = PALETAS_DEL_CATALOGO.flatMap((clave) =>
      ACENTOS_DE_UNA_PALETA.filter((acento) => esDeLaFamiliaDelBronce(PALETAS[clave]![acento])).map((acento) => `${clave}.${acento}: ${PALETAS[clave]![acento]}`),
    );
    expect(enLaFamilia).toEqual([]);
  });

  it("en las paletas del catálogo la sombra de los botones sale del tinte de las sombras, no del acento", () => {
    // `--sombra-acento` la ponen los botones llenos, el enlace destacado, el botón del formulario y el botón flotante. Del acento,
    // un acento claro sobre un fondo oscuro (Oud, Noche) o uno violeta (Iris) dejaba un halo de luz debajo de cada uno: el «glow»
    // de `docs/anti-ia-principios.md`, sección 3. Sale del mismo tinte que las otras sombras (el tono del fondo, oscurecido), nunca
    // negro puro (D70). Las de Sabrina no entran: su armado no cambia.
    const deUnaSombra = (sombra: string) => /rgba\((\d+),\s*(\d+),\s*(\d+),/.exec(sombra)!.slice(1, 4).map(Number);
    const rgbDe = (hex: string) => [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16));
    const hexDe = ([r, g, b]: number[]) => `#${[r, g, b].map((canal) => canal!.toString(16).padStart(2, "0").toUpperCase()).join("")}`;
    expect(PALETAS_DEL_CATALOGO).toEqual(expect.arrayContaining(["oud", "iris", "noche", "decantsBotella", "decantsNoche"]));
    const malas: string[] = [];
    for (const clave of PALETAS_DEL_CATALOGO) {
      const paleta = PALETAS[clave]!;
      const color = deUnaSombra(paleta.sombraAcento);
      const tinte = deUnaSombra(paleta.sombraCard);
      if (color.join() !== tinte.join()) malas.push(`${clave}: la sombra de los botones no es del tinte de las sombras`);
      for (const acento of ["acento", "acentoTexto"] as const) {
        if (color.join() === rgbDe(paleta[acento]).join()) malas.push(`${clave}: la sombra de los botones es ${acento}`);
      }
      if (color.every((canal) => canal === 0)) malas.push(`${clave}: la sombra de los botones es negro puro`);
      if (oklchDe(hexDe(color)).l >= 0.4) malas.push(`${clave}: la sombra de los botones no es oscura (${hexDe(color)})`);
    }
    expect(malas).toEqual([]);
  });

  it("TOKENS_DEL_CATALOGO es la lista de DP10 y cada uno está en TOKENS_DE_PALETA", () => {
    expect([...TOKENS_DEL_CATALOGO]).toEqual(LOS_TOKENS_DE_DP10);
    // En el mismo orden que la lista entera: las variables de una paleta salen siempre en ese orden.
    expect(TOKENS_DE_PALETA.filter((token) => (TOKENS_DEL_CATALOGO as readonly string[]).includes(token))).toEqual(LOS_TOKENS_DE_DP10);
  });

  it("cada paleta tiene los tokens que le tocan: las de Sabrina, los 76; las demás, solo los del catálogo", () => {
    expect(PALETAS_DEFINIDAS.length).toBeGreaterThan(0);
    expect(Object.keys(PALETAS).every((clave) => (CLAVES_DE_PALETA as readonly string[]).includes(clave))).toBe(true);
    for (const [clave, paleta] of PALETAS_DEFINIDAS) {
      const esperados = esDeSabrina(clave) ? TOKENS_DE_PALETA : TOKENS_DEL_CATALOGO;
      expect(Object.keys(paleta).sort(), clave).toEqual([...esperados].sort());
    }
  });

  it("las paletas de Sabrina son las de PALETAS, con los 76 tokens", () => {
    expect(PALETAS_DE_SABRINA).toEqual({ sabrinaRosa: PALETA_SABRINA_ROSA, sabrinaAlternativa: PALETA_SABRINA_ALTERNATIVA, sabrinaCacao: PALETA_SABRINA_CACAO });
    for (const [clave, paleta] of Object.entries(PALETAS_DE_SABRINA)) {
      expect(PALETAS[clave as ClavePaleta], clave).toBe(paleta);
      expect(Object.keys(paleta).sort(), clave).toEqual([...TOKENS_DE_PALETA].sort());
    }
  });

  it("cada paleta de cada molde tiene los tokens del catálogo", () => {
    for (const molde of CLAVES_DE_LOS_MOLDES) {
      for (const clave of MOLDES[molde].paletas) {
        const paleta = PALETAS[clave];
        expect(paleta, `${molde}: ${clave} no tiene valores`).toBeDefined();
        expect(
          TOKENS_DEL_CATALOGO.filter((token) => !Object.hasOwn(paleta!, token)),
          `${molde}: ${clave}`,
        ).toEqual([]);
      }
    }
  });

  it("los valores son colores válidos", () => {
    for (const [clave, paleta] of PALETAS_DEFINIDAS) {
      const valores: Readonly<Partial<Record<TokenDePaleta, string>>> = paleta;
      for (const token of Object.keys(valores) as TokenDePaleta[]) {
        const valor = valores[token]!;
        const valido = token.startsWith("sombra") ? esSombraValida(valor) : esColorValido(valor);
        expect(valido, `${clave}.${token}: ${valor}`).toBe(true);
      }
    }
  });

  it("una paleta oscura pide color-scheme dark (la luminancia de su fondo es menor que 0,05); una clara no pide nada", () => {
    // P8 de la revisión final: sin eso, en Noche, Oud, la Noche de Casa Benítez y Cacao, las barras de scroll y los controles del
    // navegador seguían claros.
    for (const [clave, paleta] of PALETAS_DEFINIDAS) expect(esquemaDeColorDe(paleta), clave).toBe(esOscura(clave) ? "dark" : null);
    for (const oscura of ["noche", "oud", "sabrinaCacao", "decantsNoche"] as const) expect(esquemaDeColorDe(PALETAS[oscura]!), oscura).toBe("dark");

    expect(estiloDeLaRaiz(PALETAS.noche!)).toEqual({ ...variablesDePaleta(PALETAS.noche!), colorScheme: "dark" });
    // Una clara, como la Rosa que publica Sabrina, da exactamente sus variables: su página no cambia.
    expect(estiloDeLaRaiz(PALETA_SABRINA_ROSA)).toEqual(variablesDePaleta(PALETA_SABRINA_ROSA));
    expect(estiloDeLaRaiz(PALETAS.lapacho!)).toEqual(variablesDePaleta(PALETAS.lapacho!));
  });

  it("variablesDePaleta pasa los nombres a variables CSS", () => {
    const paleta = PALETA_SABRINA_ROSA;
    const variables = variablesDePaleta(paleta);
    expect(variables["--texto-secundario"]).toBe(paleta.textoSecundario);
    expect(variables["--fondo"]).toBe(paleta.fondo);
    expect(variables["--sombra-card"]).toBe(paleta.sombraCard);
    expect(Object.keys(variables)).toHaveLength(TOKENS_DE_PALETA.length);
    for (const nombre of Object.keys(variables)) expect(nombre).toMatch(/^--[a-z]+(-[a-z]+)*$/);
  });

  it("variablesDePaleta de una paleta de Sabrina no cambia", () => {
    // La salida de antes de los tokens del catálogo: las 76 variables, en el orden de TOKENS_DE_PALETA, con su valor
    // tal cual. El `style` de la raíz del sitio de Sabrina sale carácter por carácter igual.
    for (const paleta of [PALETA_SABRINA_ROSA, PALETA_SABRINA_ALTERNATIVA]) {
      const deAntes = TOKENS_DE_PALETA.map((token) => [variableDe(token), paleta[token]]);
      expect(JSON.stringify(Object.entries(variablesDePaleta(paleta)))).toBe(JSON.stringify(deAntes));
    }
  });

  it("variablesDePaleta de una paleta del catálogo escribe solo sus tokens, en el mismo orden", () => {
    const delCatalogo = Object.fromEntries(TOKENS_DEL_CATALOGO.map((token) => [token, PALETA_SABRINA_ROSA[token]])) as PaletaDelCatalogo;

    expect(Object.entries(variablesDePaleta(delCatalogo))).toEqual(TOKENS_DEL_CATALOGO.map((token) => [variableDe(token), PALETA_SABRINA_ROSA[token]]));
  });

  it("el contraste del texto chico pasa AA en cada paleta", () => {
    // WCAG 2.1 AA para texto de tamaño normal: 4,5:1. `acentoTexto` (enlaces y copetes) y `textoSecundario` (los
    // párrafos) se leen en tamaño chico sobre el fondo de la página y sobre las tarjetas.
    const insuficientes: string[] = [];
    for (const molde of CLAVES_DE_LOS_MOLDES) {
      for (const clave of MOLDES[molde].paletas) {
        const paleta = PALETAS[clave];
        expect(paleta, `${molde}: ${clave} no tiene valores`).toBeDefined();
        for (const texto of ["acentoTexto", "textoSecundario"] as const) {
          for (const fondo of ["fondo", "superficie"] as const) {
            const razon = contraste(paleta![texto], paleta![fondo]);
            if (razon < 4.5) insuficientes.push(`${clave}: ${texto} sobre ${fondo} da ${razon.toFixed(2)}:1`);
          }
        }
      }
    }

    expect(insuficientes).toEqual([]);
  });

  it("las dos de Casa Benítez siguen en la base sin valores, y ningún molde las lista (D4 del rediseño de los sitios)", () => {
    for (const clave of ["casaBenitezPiedra", "casaBenitezNoche"] as const) {
      expect(CLAVES_DE_PALETA, clave).toContain(clave);
      expect(Object.hasOwn(PALETAS, clave), clave).toBe(false);
      expect(CLAVES_DE_LOS_MOLDES.filter((molde) => (MOLDES[molde].paletas as readonly string[]).includes(clave)), clave).toEqual([]);
    }
  });

  it("las dos de decants tienen valores, con los tokens del catálogo y ninguno de más", () => {
    expect(MOLDES.decants.paletas).toEqual(["decantsBotella", "decantsNoche"]);
    for (const clave of MOLDES.decants.paletas) {
      const paleta = PALETAS[clave];
      expect(paleta, `${clave} no tiene valores`).toBeDefined();
      expect(Object.keys(paleta!).sort(), clave).toEqual([...TOKENS_DEL_CATALOGO].sort());
    }
  });

  it("la matriz de contraste pasa en decantsBotella y decantsNoche, el más justo con el margen medido (D83)", () => {
    // `textoTenue` sobre `fondoTenidoIntenso` es el par más justo de Botella (con los valores de la dirección A de la v5, ver
    // `MARGEN_DE_BOTELLA`) y sobre `acentoSuave` el de Noche, 4,96:1 (sección 12 del diseño del sitio de decants). Los pares son los
    // de la matriz entera, y también los del texto grande y el borde de un campo.
    const botella = PALETAS.decantsBotella!;
    const noche = PALETAS.decantsNoche!;
    const insuficientes: string[] = [];
    for (const [clave, paleta] of [["decantsBotella", botella], ["decantsNoche", noche]] as const) {
      for (const texto of TEXTOS) {
        for (const fondo of FONDOS_CON_TEXTO) {
          const razon = contraste(paleta[texto], paleta[fondo]);
          if (razon < 4.5) insuficientes.push(`${clave}: ${texto} sobre ${fondo} da ${razon.toFixed(2)}:1`);
        }
      }
      for (const acento of ["acento", "acentoTexto"] as const) {
        const razon = contraste(paleta.textoSobreAcento, paleta[acento]);
        if (razon < 4.5) insuficientes.push(`${clave}: textoSobreAcento sobre ${acento} da ${razon.toFixed(2)}:1`);
      }
      for (const fondo of ["fondo", "fondoAlterno", "superficie"] as const) {
        const razon = contraste(paleta.acento, paleta[fondo]);
        if (razon < 3) insuficientes.push(`${clave}: acento sobre ${fondo} da ${razon.toFixed(2)}:1`);
      }
      const borde = contraste(paleta.campoBorde, paleta.campoFondo);
      if (borde < 3) insuficientes.push(`${clave}: campoBorde sobre campoFondo da ${borde.toFixed(2)}:1`);
    }
    expect(insuficientes).toEqual([]);
    expect(contraste(botella.textoTenue, botella.fondoTenidoIntenso)).toBeCloseTo(MARGEN_DE_BOTELLA, 1);
    expect(contraste(noche.textoTenue, noche.acentoSuave)).toBeCloseTo(4.96, 1);
  });

  it("decantsBotella no usa un fondo de la familia prohibida, y su fondo es un verde y no un hueso", () => {
    const paleta = PALETAS.decantsBotella!;
    const enLaFamilia = FONDOS_DE_UNA_PALETA.filter((fondo) => esDeLaFamiliaProhibida(paleta[fondo])).map((fondo) => `${fondo}: ${paleta[fondo]}`);
    expect(enLaFamilia).toEqual([]);
    // Claridad 0,985, croma 0,005 y tono 165° (dirección A de la v5): el tinte es verde, lejos de los 82° a 85° de los cremas.
    const fondo = oklchDe(paleta.fondo);
    expect(fondo.l).toBeCloseTo(0.985, 2);
    expect(fondo.c).toBeCloseTo(0.005, 3);
    expect(diferenciaDeTono(fondo.h, 83)).toBeGreaterThan(60);
  });

  it("decantsNoche es oscura: la luminancia de su fondo es menor que 0,05 (D86), y no es el negro con dorado", () => {
    const paleta = PALETAS.decantsNoche!;
    expect(luminancia(paleta.fondo)).toBeLessThan(LUMINANCIA_DE_UN_FONDO_OSCURO);
    // El fondo es verde, no negro: el canal verde pasa al rojo y al azul.
    const [r, g, b] = [1, 3, 5].map((inicio) => parseInt(paleta.fondo.slice(inicio, inicio + 2), 16)) as [number, number, number];
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
    expect(esDeLaFamiliaDelBronce(paleta.acento)).toBe(false);
  });

  it("el ámbar del líquido de las fotos no es un token de ninguna de las dos paletas de decants", () => {
    // El ámbar vive solo en el líquido de las fotos y del video: ni `#A8581A` ni `#E8B07A` entran a la paleta (sección 12.1).
    const AMBARES = ["#A8581A", "#E8B07A"];
    for (const clave of MOLDES.decants.paletas) {
      const valores = Object.values(PALETAS[clave]!).map((valor) => valor.toUpperCase());
      for (const ambar of AMBARES) expect(valores, `${clave}: ${ambar}`).not.toContain(ambar);
    }
  });

  it("el verde botella es el único acento de decantsBotella: el acento y su texto son el mismo color, y la sombra sale del tinte", () => {
    const paleta = PALETAS.decantsBotella!;
    expect(paleta.acento).toBe("#1E3B34");
    expect(paleta.acentoTexto).toBe(paleta.acento);
    expect(paleta.textoSobreAcento).toBe(paleta.fondo);
  });

  it("hexDeOklch da los valores de referencia: el blanco, el negro, el rojo sRGB y la ida y vuelta con oklchDe", () => {
    expect(hexDeOklch({ l: 1, c: 0, h: 0 })).toBe("#FFFFFF");
    expect(hexDeOklch({ l: 0, c: 0, h: 0 })).toBe("#000000");
    // El rojo sRGB en OKLCH, publicado en CSS Color 4: oklch(62.8% 0.2577 29.23).
    expect(hexDeOklch({ l: 0.628, c: 0.2577, h: 29.23 })).toBe("#FF0000");
    for (const hex of ["#1E3B34", "#F7FBF9", "#A8CDBE", "#7E8E87"]) expect(hexDeOklch(oklchDe(hex)), hex).toBe(hex);
  });

  it("el cálculo de contraste da los valores de referencia de WCAG", () => {
    expect(contraste("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    // El gris de referencia que da justo 4,5:1 sobre blanco.
    expect(contraste("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
  });
});

/**
 * Los valores de la maqueta aprobada (`direccion-a-v5.html`, sus variables CSS), tal como están escritos allá, en OKLCH: de acá salen
 * los hexadecimales que se comparan con la paleta, y los contrastes se calculan sobre ellos. Si la paleta se aparta de la maqueta,
 * un test de este bloque falla.
 */
const MAQUETA = {
  fondo: { l: 0.985, c: 0.005, h: 165 },
  pozo: { l: 0.958, c: 0.009, h: 165 },
  texto: { l: 0.22, c: 0.02, h: 170 },
  secundario: { l: 0.4, c: 0.022, h: 170 },
  tenue: { l: 0.49, c: 0.02, h: 170 },
  borde: { l: 0.86, c: 0.012, h: 168 },
  bordeTenue: { l: 0.92, c: 0.01, h: 168 },
  tinteDeSombra: { l: 0.33, c: 0.04, h: 176 },
  estudio: { l: 0.225, c: 0.036, h: 172 },
  estudioLuz: { l: 0.3, c: 0.048, h: 170 },
  textoSobreEstudio: { l: 0.985, c: 0.005, h: 165 },
  textoSobreEstudioSecundario: { l: 0.86, c: 0.022, h: 168 },
  textoSobreEstudioTenue: { l: 0.78, c: 0.026, h: 168 },
} as const satisfies Record<string, Oklch>;

/** El acento de la maqueta, escrito en hexadecimal allá (`--acento:#1e3b34`). */
const ACENTO_DE_LA_MAQUETA = "#1E3B34";

/** El alfa de `--linea-clara` en la maqueta: `oklch(0.86 0.022 168 / .22)`. */
const ALFA_DE_LA_LINEA_CLARA = 0.22;

/** Un `rgba(r, g, b, a)` de la paleta, en sus cuatro números. */
function canalesDeRgba(valor: string): [number, number, number, number] {
  const coincidencia = /^rgba\((\d+), (\d+), (\d+), (0?\.\d+)\)$/.exec(valor);
  expect(coincidencia, valor).not.toBeNull();
  return coincidencia!.slice(1).map(Number) as [number, number, number, number];
}

describe("las paletas de decants con la banda de estudio (D7 del rediseño de los sitios)", () => {
  const botella = PALETAS.decantsBotella!;

  it("la paleta Botella tiene los valores de la dirección A de la maqueta, pasados a hexadecimal", () => {
    expect(botella.fondo).toBe(hexDeOklch(MAQUETA.fondo));
    expect(botella.fondoAlterno).toBe(hexDeOklch(MAQUETA.pozo));
    expect(botella.texto).toBe(hexDeOklch(MAQUETA.texto));
    expect(botella.textoDeTarjeta).toBe(botella.texto);
    expect(botella.textoSecundario).toBe(hexDeOklch(MAQUETA.secundario));
    expect(botella.textoTenue).toBe(hexDeOklch(MAQUETA.tenue));
    expect(botella.borde).toBe(hexDeOklch(MAQUETA.borde));
    expect(botella.bordeTenue).toBe(hexDeOklch(MAQUETA.bordeTenue));
    expect(BASE_DECANTS_BOTELLA.tinteDeSombra).toBe(hexDeOklch(MAQUETA.tinteDeSombra));
    expect(botella.acento).toBe(ACENTO_DE_LA_MAQUETA);
    expect(botella.acentoTexto).toBe(ACENTO_DE_LA_MAQUETA);
    // Lo que va sobre el acento es el fondo de la página, como en la maqueta (`--sobre-acento`).
    expect(botella.textoSobreAcento).toBe(botella.fondo);
  });

  it("los colores de la maqueta están dentro de la gama sRGB: el hexadecimal no recorta ninguno", () => {
    for (const [nombre, color] of Object.entries(MAQUETA)) {
      for (const canal of rgbLinealDeOklch(color)) {
        expect(canal, nombre).toBeGreaterThanOrEqual(-0.0005);
        expect(canal, nombre).toBeLessThanOrEqual(1.0005);
      }
    }
  });

  it("la paleta Botella mide los contrastes de la maqueta", () => {
    // Texto 16,44 y secundario 8,69 sobre el fondo, tenue al menos 5,5 sobre el pozo de las fotos, acento 11,63 (tolerancia 0,05).
    expect(contraste(hexDeOklch(MAQUETA.texto), hexDeOklch(MAQUETA.fondo))).toBeCloseTo(16.44, 1);
    expect(contraste(botella.texto, botella.fondo)).toBeCloseTo(16.44, 1);
    expect(contraste(botella.textoSecundario, botella.fondo)).toBeCloseTo(8.69, 1);
    expect(contraste(botella.textoTenue, botella.fondoAlterno)).toBeGreaterThanOrEqual(5.5);
    expect(contraste(botella.acento, botella.fondo)).toBeCloseTo(11.63, 1);
  });

  it("en Botella, todo texto de la página llega a 4,5:1 sobre el fondo y sobre el pozo, y el acento grande a 3:1", () => {
    const insuficientes: string[] = [];
    for (const texto of ["texto", "textoSecundario", "textoTenue", "acentoTexto"] as const) {
      for (const fondo of ["fondo", "fondoAlterno"] as const) {
        const razon = contraste(botella[texto], botella[fondo]);
        if (razon < 4.5) insuficientes.push(`${texto} sobre ${fondo} da ${razon.toFixed(2)}:1`);
      }
    }
    for (const fondo of ["fondo", "fondoAlterno"] as const) {
      const razon = contraste(botella.acento, botella[fondo]);
      if (razon < 3) insuficientes.push(`acento sobre ${fondo} da ${razon.toFixed(2)}:1`);
    }
    expect(insuficientes).toEqual([]);
  });

  it("decantsNoche no cambia con la banda de estudio", () => {
    const noche = PALETAS.decantsNoche!;
    expect({ fondo: noche.fondo, fondoAlterno: noche.fondoAlterno, acento: noche.acento, texto: noche.texto, textoTenue: noche.textoTenue }).toEqual({
      fondo: "#14231F",
      fondoAlterno: "#1A2B26",
      acento: "#A8CDBE",
      texto: "#ECF2EF",
      textoTenue: "#9FB0A9",
    });
  });

  it("TOKENS_DEL_ESTUDIO son los seis de DP10, y cada paleta con estudio los trae todos, con valores válidos", () => {
    expect([...TOKENS_DEL_ESTUDIO]).toEqual(["estudio", "estudioLuz", "textoSobreEstudio", "textoSobreEstudioSecundario", "textoSobreEstudioTenue", "bordeSobreEstudio"]);
    expect(Object.keys(PALETAS_DE_ESTUDIO).sort()).toEqual(["decantsBotella", "decantsNoche"]);
    for (const [clave, estudio] of Object.entries(PALETAS_DE_ESTUDIO)) {
      expect(Object.keys(estudio).sort(), clave).toEqual([...TOKENS_DEL_ESTUDIO].sort());
      for (const [token, valor] of Object.entries(estudio)) expect(esColorValido(valor), `${clave}.${token}: ${valor}`).toBe(true);
    }
  });

  it("el estudio es el mismo en las dos paletas de decants, porque viene horneado en el video", () => {
    expect(PALETAS_DE_ESTUDIO.decantsNoche).toEqual(PALETAS_DE_ESTUDIO.decantsBotella);
  });

  it("el estudio tiene los valores de la maqueta, pasados a hexadecimal", () => {
    const estudio = PALETAS_DE_ESTUDIO.decantsBotella!;
    expect(estudio.estudio).toBe(hexDeOklch(MAQUETA.estudio));
    expect(estudio.estudioLuz).toBe(hexDeOklch(MAQUETA.estudioLuz));
    expect(estudio.textoSobreEstudio).toBe(hexDeOklch(MAQUETA.textoSobreEstudio));
    expect(estudio.textoSobreEstudioSecundario).toBe(hexDeOklch(MAQUETA.textoSobreEstudioSecundario));
    expect(estudio.textoSobreEstudioTenue).toBe(hexDeOklch(MAQUETA.textoSobreEstudioTenue));
    // La línea es el mismo claro de la maqueta, con su alfa (`--linea-clara`).
    const [r, g, b, alfa] = canalesDeRgba(estudio.bordeSobreEstudio);
    expect(`#${[r, g, b].map((canal) => canal.toString(16).padStart(2, "0")).join("").toUpperCase()}`).toBe(hexDeOklch(MAQUETA.textoSobreEstudioSecundario));
    expect(alfa).toBeCloseTo(ALFA_DE_LA_LINEA_CLARA, 2);
  });

  it("el estudio mide 16,22, 11,17 y 8,55 para los tres textos y al menos 6,7 sobre la luz", () => {
    const estudio = PALETAS_DE_ESTUDIO.decantsBotella!;
    expect(contraste(estudio.textoSobreEstudio, estudio.estudio)).toBeCloseTo(16.22, 1);
    expect(contraste(estudio.textoSobreEstudioSecundario, estudio.estudio)).toBeCloseTo(11.17, 1);
    expect(contraste(estudio.textoSobreEstudioTenue, estudio.estudio)).toBeCloseTo(8.55, 1);
    expect(contraste(estudio.textoSobreEstudioTenue, estudio.estudioLuz)).toBeGreaterThanOrEqual(6.7);
  });

  it("sobre la banda de estudio, todo texto llega a 4,5:1 sobre el estudio y sobre su luz, y el texto grande a 3:1", () => {
    const insuficientes: string[] = [];
    for (const [clave, estudio] of Object.entries(PALETAS_DE_ESTUDIO)) {
      for (const texto of ["textoSobreEstudio", "textoSobreEstudioSecundario", "textoSobreEstudioTenue"] as const) {
        for (const fondo of ["estudio", "estudioLuz"] as const) {
          const razon = contraste(estudio[texto], estudio[fondo]);
          if (razon < 4.5) insuficientes.push(`${clave}: ${texto} sobre ${fondo} da ${razon.toFixed(2)}:1 (pide 4,5:1; 3:1 si es grande)`);
        }
      }
    }
    expect(insuficientes).toEqual([]);
  });

  it("el texto de lo que va lleno sobre el estudio es `estudio` sobre `textoSobreEstudio`, en las dos paletas: nunca el acento", () => {
    // La maqueta pone `color: var(--acento)` sobre `--claro` (`direccion-a-v5.html:61`, `:89`, `:405`): en Botella da 11,63:1 porque
    // `textoSobreEstudio` es el fondo de la página y el acento es el verde botella, pero en Noche el acento es claro.
    const estudio = PALETAS_DE_ESTUDIO.decantsBotella!;
    for (const clave of MOLDES.decants.paletas) {
      const razon = contraste(PALETAS_DE_ESTUDIO[clave]!.estudio, PALETAS_DE_ESTUDIO[clave]!.textoSobreEstudio);
      expect(razon, `${clave}: estudio sobre textoSobreEstudio`).toBeGreaterThanOrEqual(4.5);
    }
    // Botella: el acento también llega, por coincidencia de la maqueta.
    expect(contraste(botella.acentoTexto, estudio.textoSobreEstudio)).toBeGreaterThanOrEqual(4.5);
    // Noche: el acento sobre ese claro no llega (1,66:1), y por eso no es el color del texto.
    const noche = PALETAS.decantsNoche!;
    expect(contraste(noche.acentoTexto, estudio.textoSobreEstudio)).toBeLessThan(3);
  });

  it("variablesDelEstudio escribe las seis variables CSS, en el orden de los tokens", () => {
    const estudio = PALETAS_DE_ESTUDIO.decantsBotella!;
    expect(Object.entries(variablesDelEstudio(estudio))).toEqual([
      ["--estudio", estudio.estudio],
      ["--estudio-luz", estudio.estudioLuz],
      ["--texto-sobre-estudio", estudio.textoSobreEstudio],
      ["--texto-sobre-estudio-secundario", estudio.textoSobreEstudioSecundario],
      ["--texto-sobre-estudio-tenue", estudio.textoSobreEstudioTenue],
      ["--borde-sobre-estudio", estudio.bordeSobreEstudio],
    ]);
  });

  it("estiloDeLaRaiz con la clave de una paleta con estudio suma las seis variables, sin quitar ninguna de la paleta", () => {
    const estudio = PALETAS_DE_ESTUDIO.decantsBotella!;
    expect(estiloDeLaRaiz(botella, "decantsBotella")).toEqual({ ...variablesDePaleta(botella), ...variablesDelEstudio(estudio) });
    // La oscura sigue pidiendo `color-scheme: dark`, y además trae el estudio.
    const noche = PALETAS.decantsNoche!;
    expect(estiloDeLaRaiz(noche, "decantsNoche")).toEqual({ ...variablesDePaleta(noche), colorScheme: "dark", ...variablesDelEstudio(estudio) });
  });

  it("estiloDeLaRaiz sin clave devuelve lo de siempre, aunque la paleta sea de decants", () => {
    expect(estiloDeLaRaiz(botella)).toEqual(variablesDePaleta(botella));
    expect(Object.keys(estiloDeLaRaiz(botella)).filter((variable) => variable.includes("estudio"))).toEqual([]);
  });

  it("las paletas sin estudio no ponen variables de estudio: el estilo de la raíz de Sabrina, Rocío y Acosta es el de antes, clave por clave", () => {
    // Sabrina (`MOLDES.sabrina`), Rocío (marca personal) y Acosta (perfumes), con y sin la clave que ahora acepta `estiloDeLaRaiz`.
    const claves = [...MOLDES.sabrina.paletas, ...MOLDES.marcaPersonal.paletas, ...MOLDES.perfumes.paletas];
    expect(claves.length).toBeGreaterThanOrEqual(10);
    for (const clave of claves) {
      const paleta = PALETAS[clave]!;
      expect(Object.hasOwn(PALETAS_DE_ESTUDIO, clave), clave).toBe(false);
      // Lo de antes: las variables de la paleta y, si es oscura, `color-scheme: dark`.
      const deAntes = esquemaDeColorDe(paleta) === null ? variablesDePaleta(paleta) : { ...variablesDePaleta(paleta), colorScheme: "dark" };
      expect(estiloDeLaRaiz(paleta), clave).toEqual(deAntes);
      expect(estiloDeLaRaiz(paleta, clave), clave).toEqual(deAntes);
      expect(Object.keys(estiloDeLaRaiz(paleta, clave)).filter((variable) => variable.includes("estudio")), clave).toEqual([]);
    }
  });

  it("toda paleta de un molde que ofrece giros tiene estudio", () => {
    const conGiros = CLAVES_DE_LOS_MOLDES.filter((molde) => {
      const tipos: Readonly<Record<string, readonly string[] | undefined>> = MOLDES[molde].tipos;
      return tipos.portada?.includes("giro") === true || tipos.pasarelaDeProductos?.includes("giros") === true;
    });
    expect(conGiros).toContain("decants");
    const sinEstudio = conGiros.flatMap((molde) => MOLDES[molde].paletas.filter((clave) => !Object.hasOwn(PALETAS_DE_ESTUDIO, clave)).map((clave) => `${molde}: ${clave}`));
    expect(sinEstudio).toEqual([]);
  });
});

describe("las paletas del sitio de Axs (DP4 del sitio de Axs)", () => {
  /**
   * Los 24 valores de `BASE_DE_AXS` de `sites/axs/lib/paleta.ts`, la paleta del alta, copiados como dato esperado: este paquete no puede
   * importar el sitio. La paleta pasa al paquete sin cambiar uno (D56); el test del sitio prueba después que es la misma.
   */
  const DIA_DEL_ALTA = {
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
  } as const;

  it("axsDia tiene los mismos valores que BASE_DE_AXS del alta, uno por uno", () => {
    expect(Object.keys(DIA_DEL_ALTA)).toHaveLength(24);
    for (const [token, valor] of Object.entries(DIA_DEL_ALTA)) {
      expect(BASE_AXS_DIA[token as keyof typeof BASE_AXS_DIA], token).toBe(valor);
    }
    expect(Object.keys(BASE_AXS_DIA).sort()).toEqual(Object.keys(DIA_DEL_ALTA).sort());
  });

  it("las dos tienen valores, son las que ofrece el molde, y traen los tokens del catálogo y ninguno de más", () => {
    expect(MOLDES.axs.paletas).toEqual(["axsDia", "axsNoche"]);
    expect(PALETAS.axsDia).toBe(PALETA_AXS_DIA);
    expect(PALETAS.axsNoche).toBe(PALETA_AXS_NOCHE);
    for (const clave of MOLDES.axs.paletas) {
      expect(Object.keys(PALETAS[clave]!).sort(), clave).toEqual([...TOKENS_DEL_CATALOGO].sort());
    }
  });

  it("axsNoche conserva los valores de partida de la sección 5 del diseño, y es oscura (D86)", () => {
    const partida = {
      fondo: "#111318",
      superficie: "#1A1D24",
      texto: "#ECEEF2",
      acento: "#8FA6FF",
      textoSobreAcento: "#111318",
      acentoTexto: "#8FA6FF",
    } as const;
    for (const [token, valor] of Object.entries(partida)) expect(BASE_AXS_NOCHE[token as keyof typeof BASE_AXS_NOCHE], token).toBe(valor);
    expect(esquemaDeColorDe(PALETA_AXS_NOCHE)).toBe("dark");
    expect(esquemaDeColorDe(PALETA_AXS_DIA)).toBeNull();
  });
});
