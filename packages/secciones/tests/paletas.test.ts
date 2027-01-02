import { CLAVES_DE_MOLDE, CLAVES_DE_MOLDE_GENERICO, CLAVES_DE_PALETA, MOLDES, type ClavePaleta } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import {
  PALETAS,
  PALETAS_DE_SABRINA,
  PALETA_SABRINA_ALTERNATIVA,
  PALETA_SABRINA_CACAO,
  PALETA_SABRINA_ROSA,
  TOKENS_DEL_CATALOGO,
  TOKENS_DE_PALETA,
  esquemaDeColorDe,
  estiloDeLaRaiz,
  variablesDePaleta,
  type PaletaDelCatalogo,
  type TokenDePaleta,
} from "../src/paletas";
import { contraste, luminancia, oklchDe } from "./soporte/contraste";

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
 * Las paletas armadas con la base del catálogo (`armarPaletaDelCatalogo`): las de los moldes genéricos y las de Casa Benítez.
 * Las de Sabrina no entran: se arman con los 76 tokens (`armarPaleta`) y su Rosa da 2,58:1 en los botones (D95 del
 * proyecto 3), un seguimiento aparte.
 */
const PALETAS_DEL_CATALOGO = CLAVES_DE_PALETA.filter((clave) => Object.hasOwn(PALETAS, clave) && !Object.hasOwn(PALETAS_DE_SABRINA, clave));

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

  it("el contraste pasa AA en cada paleta de un molde genérico (y en las de Casa Benítez y de decants): todo texto sobre todo fondo", () => {
    // WCAG 2.1 AA: 4,5:1 para texto de tamaño normal y 3:1 para el grande. El texto sobre el acento va aparte: el botón del
    // formulario de contacto va sobre el acento; `BotonDeAccion` y la bandera, sobre `acentoTexto`.
    expect(PALETAS_DEL_CATALOGO).toEqual(expect.arrayContaining([...PALETAS_DE_LOS_GENERICOS, ...MOLDES.casaBenitez.paletas, ...MOLDES.decants.paletas]));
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
    // La medida: Noche, Oud, la Noche de Casa Benítez y la de decants son oscuras; Lapacho, Azahar, la Rosa de Sabrina y la Botella, no.
    for (const oscura of ["noche", "oud", "casaBenitezNoche", "decantsNoche"] as const) expect(esOscura(oscura), oscura).toBe(true);
    for (const clara of ["lapacho", "azahar", "sabrinaRosa", "sabrinaAlternativa", "decantsBotella"] as const) expect(esOscura(clara), clara).toBe(false);

    // Recorre todo molde del catálogo, genérico o a medida: uno que se sume después entra sin tocar el test (D86).
    expect(CLAVES_DE_MOLDE).toEqual(expect.arrayContaining(["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants"]));
    const sinOscura = CLAVES_DE_MOLDE.filter((molde) => !MOLDES[molde].paletas.some(esOscura));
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
    expect(PALETAS_DEL_CATALOGO).toEqual(expect.arrayContaining(["oud", "iris", "noche", "casaBenitezNoche", "decantsBotella", "decantsNoche"]));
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
    for (const molde of CLAVES_DE_MOLDE) {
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
    for (const oscura of ["noche", "oud", "casaBenitezNoche", "sabrinaCacao", "decantsNoche"] as const) expect(esquemaDeColorDe(PALETAS[oscura]!), oscura).toBe("dark");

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
    for (const molde of CLAVES_DE_MOLDE) {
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

  it("cada paleta del molde casaBenitez tiene valores", () => {
    // Nacen con el molde que las lista, con valores de partida medidos (D45 y H8 del molde de perfumerías): ningún molde lista
    // una paleta sin valores. La tarea 13 los cierra con capturas.
    expect(MOLDES.casaBenitez.paletas).toEqual(["casaBenitezPiedra", "casaBenitezNoche"]);
    for (const clave of MOLDES.casaBenitez.paletas) {
      const paleta = PALETAS[clave];
      expect(paleta, `${clave} no tiene valores`).toBeDefined();
      expect(Object.keys(paleta!).sort(), clave).toEqual([...TOKENS_DEL_CATALOGO].sort());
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
    // La sección 12 del diseño del sitio de decants: `textoTenue` sobre `fondoTenidoIntenso` da 4,95:1 en Botella y sobre `acentoSuave`
    // 4,96:1 en Noche. Los pares son los de la matriz entera, y también los del texto grande y el borde de un campo.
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
    expect(contraste(botella.textoTenue, botella.fondoTenidoIntenso)).toBeCloseTo(4.95, 1);
    expect(contraste(noche.textoTenue, noche.acentoSuave)).toBeCloseTo(4.96, 1);
  });

  it("decantsBotella no usa un fondo de la familia prohibida, y su fondo es un verde y no un hueso", () => {
    const paleta = PALETAS.decantsBotella!;
    const enLaFamilia = FONDOS_DE_UNA_PALETA.filter((fondo) => esDeLaFamiliaProhibida(paleta[fondo])).map((fondo) => `${fondo}: ${paleta[fondo]}`);
    expect(enLaFamilia).toEqual([]);
    // Claridad 0,970, croma 0,004 y tono 157° (sección 12.1): el tinte es verde, lejos de los 82° a 85° de los cremas.
    const fondo = oklchDe(paleta.fondo);
    expect(fondo.l).toBeCloseTo(0.97, 2);
    expect(fondo.c).toBeCloseTo(0.004, 3);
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

  it("las de Casa Benítez, ya cerradas, pasan AA en los pares de D29 y del diseño, el más justo con el margen medido", () => {
    // Los pares de D29 del molde de perfumerías y los de la sección 5 del diseño: el texto chico sobre el fondo, la superficie y el
    // fondo alterno, el texto sobre todos ellos, y el texto sobre el acento y sobre `acentoTexto` (los botones llenos). El más justo
    // es `textoTenue` sobre `fondoAlterno`: 5,40:1 en Piedra (la tarea 13 la cerró con un fondo de piedra más hondo, D67) y 6,61:1
    // en Noche (sin cambios desde D45).
    const PARES = [
      ["acentoTexto", "fondo"], ["acentoTexto", "superficie"], ["acentoTexto", "fondoAlterno"],
      ["textoSecundario", "fondo"], ["textoSecundario", "superficie"], ["textoSecundario", "fondoAlterno"],
      ["textoTenue", "fondo"], ["textoTenue", "superficie"], ["textoTenue", "fondoAlterno"],
      ["texto", "fondo"], ["texto", "superficie"], ["texto", "fondoAlterno"],
      ["textoSobreAcento", "acento"], ["textoSobreAcento", "acentoTexto"],
    ] as const;
    const insuficientes: string[] = [];
    for (const clave of ["casaBenitezPiedra", "casaBenitezNoche"] as const) {
      const paleta = PALETAS[clave]!;
      for (const [texto, fondo] of PARES) {
        const razon = contraste(paleta[texto], paleta[fondo]);
        if (razon < 4.5) insuficientes.push(`${clave}: ${texto} sobre ${fondo} da ${razon.toFixed(2)}:1`);
      }
    }
    expect(insuficientes).toEqual([]);
    expect(contraste(PALETAS.casaBenitezPiedra!.textoTenue, PALETAS.casaBenitezPiedra!.fondoAlterno)).toBeCloseTo(5.4, 1);
    expect(contraste(PALETAS.casaBenitezNoche!.textoTenue, PALETAS.casaBenitezNoche!.fondoAlterno)).toBeCloseTo(6.61, 1);
  });

  it("el cálculo de contraste da los valores de referencia de WCAG", () => {
    expect(contraste("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    // El gris de referencia que da justo 4,5:1 sobre blanco.
    expect(contraste("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
  });
});
