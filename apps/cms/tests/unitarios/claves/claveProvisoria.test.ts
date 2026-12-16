import { describe, expect, it } from "vitest";
import {
  PALABRAS_DE_CLAVE,
  coincideConLaHuella,
  generarClaveProvisoria,
  huellaDeClave,
  plazoDeLaProvisoria,
} from "@/claves/claveProvisoria";
import { MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA } from "@/globals/Parametros";

/**
 * La contraseña provisoria (diseño del panel por espacios, sección 6): legible, de tres partes, con
 * una huella que permite compararla sin guardarla, y un plazo que sale del parámetro de horas.
 */

/** Un azar que devuelve esos valores en orden, uno por llamada, dentro del máximo que se le pide. */
function azarFijo(valores: readonly number[]): (maximo: number) => number {
  let indice = 0;
  return (maximo) => {
    const valor = valores[indice % valores.length] ?? 0;
    indice += 1;
    return valor % maximo;
  };
}

const FORMA = /^[a-z]+-\d{4}-[a-z]+$/;

describe("la contraseña provisoria", () => {
  it("tiene tres partes: palabra, cuatro cifras y palabra", () => {
    for (let vuelta = 0; vuelta < 200; vuelta += 1) {
      const clave = generarClaveProvisoria();
      expect(clave).toMatch(FORMA);
      const [primera, , ultima] = clave.split("-");
      expect(PALABRAS_DE_CLAVE).toContain(primera);
      expect(PALABRAS_DE_CLAVE).toContain(ultima);
    }
  });

  it("con el mismo azar da la misma clave, y con otro azar otra", () => {
    const una = generarClaveProvisoria(azarFijo([3, 4827, 41]));
    expect(generarClaveProvisoria(azarFijo([3, 4827, 41]))).toBe(una);
    expect(generarClaveProvisoria(azarFijo([5, 4827, 41]))).not.toBe(una);
    expect(generarClaveProvisoria(azarFijo([3, 4828, 41]))).not.toBe(una);
    expect(generarClaveProvisoria(azarFijo([3, 4827, 42]))).not.toBe(una);
  });

  it("las cifras llevan ceros a la izquierda", () => {
    const clave = generarClaveProvisoria(azarFijo([0, 7, 1]));
    expect(clave).toContain("-0007-");
    expect(clave).toMatch(FORMA);
  });

  it("la lista tiene al menos 256 palabras distintas, sin tildes, sin ñ y de 3 a 7 letras", () => {
    expect(new Set(PALABRAS_DE_CLAVE).size).toBe(PALABRAS_DE_CLAVE.length);
    expect(PALABRAS_DE_CLAVE.length).toBeGreaterThanOrEqual(256);
    for (const palabra of PALABRAS_DE_CLAVE) expect(palabra).toMatch(/^[a-z]{3,7}$/);
  });

  it("la huella depende de la clave y del secreto", () => {
    const huella = huellaDeClave("jazmin-4827-rio", "secreto-uno");
    expect(huella).toMatch(/^[0-9a-f]{64}$/);
    expect(huellaDeClave("jazmin-4827-rio", "secreto-uno")).toBe(huella);
    expect(huellaDeClave("jazmin-4828-rio", "secreto-uno")).not.toBe(huella);
    expect(huellaDeClave("jazmin-4827-rio", "secreto-dos")).not.toBe(huella);
  });

  it("una clave coincide con la huella de esa clave y con ninguna otra", () => {
    const huella = huellaDeClave("jazmin-4827-rio", "secreto-uno");
    expect(coincideConLaHuella("jazmin-4827-rio", huella, "secreto-uno")).toBe(true);
    expect(coincideConLaHuella("jazmin-4828-rio", huella, "secreto-uno")).toBe(false);
    expect(coincideConLaHuella("jazmin-4827-rio", huella, "secreto-dos")).toBe(false);
  });

  it("sin huella guardada, o con una de otro largo, no coincide", () => {
    const huella = huellaDeClave("jazmin-4827-rio", "secreto-uno");
    for (const guardada of [null, undefined, "", huella.slice(1), `${huella}0`]) {
      expect(coincideConLaHuella("jazmin-4827-rio", guardada, "secreto-uno")).toBe(false);
    }
  });
});

describe("el plazo de la provisoria", () => {
  const ahora = new Date("2026-12-15T12:00:00.000Z");
  const UNA_HORA = 60 * 60 * 1000;

  it("vence a las horas del parámetro", () => {
    const { horas, vence } = plazoDeLaProvisoria(24, ahora);
    expect(horas).toBe(24);
    expect(vence.getTime()).toBe(ahora.getTime() + 24 * UNA_HORA);
  });

  it("con horas absurdas vence en el máximo, con una fecha válida", () => {
    for (const absurdas of [12_000_000, Number.MAX_SAFE_INTEGER, Number.POSITIVE_INFINITY]) {
      const { horas, vence } = plazoDeLaProvisoria(absurdas, ahora);
      expect(horas).toBe(MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA);
      expect(vence.getTime()).toBe(ahora.getTime() + MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA * UNA_HORA);
      expect(vence.toISOString()).toBe(new Date(vence.getTime()).toISOString());
    }
  });

  it("el máximo es una semana", () => {
    expect(MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA).toBe(168);
    expect(plazoDeLaProvisoria(168, ahora).horas).toBe(168);
    expect(plazoDeLaProvisoria(169, ahora).horas).toBe(168);
  });

  it("con horas que no sirven vence en una hora", () => {
    for (const invalidas of [0, -5, Number.NaN, Number.NEGATIVE_INFINITY]) {
      const { horas, vence } = plazoDeLaProvisoria(invalidas, ahora);
      expect(horas).toBe(1);
      expect(vence.getTime()).toBe(ahora.getTime() + UNA_HORA);
    }
  });

  it("con algo que no es un número (ausente, nulo, texto) vence en una hora, con una fecha válida", () => {
    for (const noEsNumero of [undefined, null, "24"]) {
      const { horas, vence } = plazoDeLaProvisoria(noEsNumero as unknown as number, ahora);
      expect(horas).toBe(1);
      expect(vence.getTime()).toBe(ahora.getTime() + UNA_HORA);
    }
  });
});
