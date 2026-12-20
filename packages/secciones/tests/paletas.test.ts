import { CLAVES_DE_MOLDE, CLAVES_DE_MOLDE_GENERICO, CLAVES_DE_PALETA, MOLDES, type ClavePaleta } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import {
  PALETAS,
  PALETAS_DE_SABRINA,
  PALETA_SABRINA_ALTERNATIVA,
  PALETA_SABRINA_ROSA,
  TOKENS_DEL_CATALOGO,
  TOKENS_DE_PALETA,
  variablesDePaleta,
  type PaletaDelCatalogo,
  type TokenDePaleta,
} from "../src/paletas";
import { contraste, oklchDe } from "./soporte/contraste";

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

/** Los fondos de una paleta: lo que pinta una página o una sección entera. */
const FONDOS_DE_UNA_PALETA = ["fondo", "fondoAlterno", "superficie", "fondoTenido", "fondoTenidoIntenso", "fondoProposito"] as const;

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

describe("paletas", () => {
  it("el molde de marca personal ofrece exactamente lapacho, banado, laguna y noche, y las cuatro tienen valores", () => {
    expect(MOLDES.marcaPersonal.paletas).toEqual(["lapacho", "banado", "laguna", "noche"]);
    for (const clave of MOLDES.marcaPersonal.paletas) expect(PALETAS[clave], `${clave} no tiene valores`).toBeDefined();
  });

  it("el contraste pasa AA en cada paleta de un molde genérico (y en las de Casa Benítez): todo texto sobre todo fondo", () => {
    // WCAG 2.1 AA: 4,5:1 para texto de tamaño normal y 3:1 para el grande. El texto sobre el acento va aparte: el botón del
    // formulario de contacto va sobre el acento; `BotonDeAccion` y la bandera, sobre `acentoTexto`.
    expect(PALETAS_DEL_CATALOGO).toEqual(expect.arrayContaining([...PALETAS_DE_LOS_GENERICOS, ...MOLDES.casaBenitez.paletas]));
    expect(PALETAS_DE_LOS_GENERICOS).toEqual(expect.arrayContaining(["lapacho", "banado", "laguna", "noche"]));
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
    }
    expect(insuficientes).toEqual([]);
  });

  it("ninguna paleta clara usa un fondo de la familia prohibida", () => {
    // La medida reconoce la familia: los tres de referencia y un crema y una arena vecinos caen; el blanco, un gris sin tinte
    // y un verde o un rosa casi blancos, no.
    for (const prohibido of [...FONDOS_PROHIBIDOS, "#F7F2E8", "#F2EBDD"]) expect(esDeLaFamiliaProhibida(prohibido), prohibido).toBe(true);
    for (const permitido of ["#FFFFFF", "#F4F4F4", "#F5F7F2", "#FBF6F8"]) expect(esDeLaFamiliaProhibida(permitido), permitido).toBe(false);

    const claras = PALETAS_DE_LOS_GENERICOS.filter((clave) => oklchDe(PALETAS[clave]!.fondo).l > 0.5);
    expect(claras).toEqual(expect.arrayContaining(["lapacho", "banado", "laguna"]));
    expect(claras).not.toContain("noche");
    const enLaFamilia = claras.flatMap((clave) =>
      FONDOS_DE_UNA_PALETA.filter((fondo) => esDeLaFamiliaProhibida(PALETAS[clave]![fondo])).map((fondo) => `${clave}.${fondo}: ${PALETAS[clave]![fondo]}`),
    );
    expect(enLaFamilia).toEqual([]);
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
    expect(PALETAS_DE_SABRINA).toEqual({ sabrinaRosa: PALETA_SABRINA_ROSA, sabrinaAlternativa: PALETA_SABRINA_ALTERNATIVA });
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
