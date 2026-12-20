import { CLAVES_DE_MOLDE, CLAVES_DE_PALETA, MOLDES, type ClavePaleta } from "@axs/cms-client";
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
import { contraste } from "./soporte/contraste";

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

describe("paletas", () => {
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
