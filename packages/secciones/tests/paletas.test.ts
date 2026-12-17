import { CLAVES_DE_MOLDE, CLAVES_DE_PALETA, MOLDES, type ClavePaleta } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { PALETAS, PALETA_SABRINA_ROSA, TOKENS_DE_PALETA, variablesDePaleta, type Paleta } from "../src/paletas";

const PALETAS_DEFINIDAS = CLAVES_DE_PALETA.flatMap((clave): [ClavePaleta, Paleta][] => {
  const paleta = PALETAS[clave];
  return paleta ? [[clave, paleta]] : [];
});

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

/** La luminancia relativa de un color hexadecimal de 6 dígitos (WCAG 2.1). */
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** La razón de contraste entre dos colores hexadecimales opacos (WCAG 2.1), de 1 a 21. */
function contraste(uno: string, otro: string): number {
  const [claro, oscuro] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
  return (claro! + 0.05) / (oscuro! + 0.05);
}

describe("paletas", () => {
  it("cada paleta tiene todos los tokens", () => {
    expect(PALETAS_DEFINIDAS.length).toBeGreaterThan(0);
    expect(Object.keys(PALETAS).every((clave) => (CLAVES_DE_PALETA as readonly string[]).includes(clave))).toBe(true);
    for (const [clave, paleta] of PALETAS_DEFINIDAS) {
      expect(Object.keys(paleta).sort(), clave).toEqual([...TOKENS_DE_PALETA].sort());
    }
  });

  it("los valores son colores válidos", () => {
    for (const [clave, paleta] of PALETAS_DEFINIDAS) {
      for (const token of TOKENS_DE_PALETA) {
        const valor = paleta[token];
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

  it("el cálculo de contraste da los valores de referencia de WCAG", () => {
    expect(contraste("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    // El gris de referencia que da justo 4,5:1 sobre blanco.
    expect(contraste("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
  });

  it("cada paleta de cada molde tiene valores", () => {
    for (const molde of CLAVES_DE_MOLDE) {
      for (const clave of MOLDES[molde].paletas) {
        expect(PALETAS[clave], `${molde}: ${clave}`).toBeDefined();
      }
    }
  });
});
