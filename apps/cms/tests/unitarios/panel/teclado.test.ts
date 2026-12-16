import { describe, expect, it } from "vitest";
import { esAtajoDelBuscador, esMac, moverIndice, posicionDelMenu } from "@/panel/teclado";

/**
 * Lo que deciden el teclado y la posición del menú lateral sin navegador: el atajo del buscador (⌘K en
 * Mac, Ctrl+K fuera de Mac), cómo se mueve la opción activa con las flechas y dónde abre un menú.
 */

const SIN_MODIFICADORES = { metaKey: false, ctrlKey: false, altKey: false, shiftKey: false };

describe("esMac", () => {
  it("reconoce Mac, iPhone y iPad", () => {
    expect(esMac("MacIntel")).toBe(true);
    expect(esMac("macOS")).toBe(true);
    expect(esMac("iPhone")).toBe(true);
    expect(esMac("iPad")).toBe(true);
  });

  it("Windows, Linux o nada no son Mac", () => {
    expect(esMac("Win32")).toBe(false);
    expect(esMac("Linux x86_64")).toBe(false);
    expect(esMac("")).toBe(false);
  });
});

describe("esAtajoDelBuscador", () => {
  it("en Mac es ⌘K", () => {
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k", metaKey: true }, true)).toBe(true);
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "K", metaKey: true }, true)).toBe(true);
  });

  it("en Mac, Ctrl+K no lo abre: es un atajo de edición del sistema", () => {
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k", ctrlKey: true }, true)).toBe(false);
  });

  it("fuera de Mac es Ctrl+K, y la tecla de Windows no lo abre", () => {
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k", ctrlKey: true }, false)).toBe(true);
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k", metaKey: true }, false)).toBe(false);
  });

  it("otra tecla, la K sola o con Alt o Mayúscula, no es el atajo", () => {
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "j", ctrlKey: true }, false)).toBe(false);
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k" }, false)).toBe(false);
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k", ctrlKey: true, altKey: true }, false)).toBe(false);
    expect(esAtajoDelBuscador({ ...SIN_MODIFICADORES, key: "k", ctrlKey: true, shiftKey: true }, false)).toBe(false);
  });
});

describe("moverIndice", () => {
  it("la flecha abajo va a la siguiente y da la vuelta al final", () => {
    expect(moverIndice(0, 3, "ArrowDown")).toBe(1);
    expect(moverIndice(2, 3, "ArrowDown")).toBe(0);
  });

  it("la flecha arriba va a la anterior y da la vuelta al principio", () => {
    expect(moverIndice(1, 3, "ArrowUp")).toBe(0);
    expect(moverIndice(0, 3, "ArrowUp")).toBe(2);
  });

  it("Inicio y Fin van a la primera y a la última", () => {
    expect(moverIndice(1, 3, "Home")).toBe(0);
    expect(moverIndice(1, 3, "End")).toBe(2);
  });

  it("otra tecla no mueve, y sin opciones no hay adónde ir", () => {
    expect(moverIndice(1, 3, "Enter")).toBeNull();
    expect(moverIndice(0, 0, "ArrowDown")).toBeNull();
  });
});

describe("posicionDelMenu", () => {
  const VENTANA = { ancho: 1280, alto: 800 };
  const MENU = { ancho: 240, alto: 200 };

  it("abre debajo del botón, alineado a su izquierda, si entra", () => {
    const disparador = { top: 10, bottom: 50, left: 10 };
    expect(posicionDelMenu(disparador, VENTANA, MENU)).toEqual({ top: 56, left: 10 });
  });

  it("abre arriba del botón si abajo no entra (la cuenta, al pie del menú)", () => {
    const disparador = { top: 740, bottom: 790, left: 10 };
    expect(posicionDelMenu(disparador, VENTANA, MENU)).toEqual({ bottom: 66, left: 10 });
  });

  it("no se sale por la derecha: en un celular, el de la cuenta queda dentro de la pantalla", () => {
    const disparador = { top: 10, bottom: 50, left: 340 };
    expect(posicionDelMenu(disparador, { ancho: 390, alto: 844 }, MENU)).toEqual({ top: 56, left: 142 });
  });
});
