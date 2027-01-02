import { describe, expect, it } from "vitest";
import { iconoDeLaNota, ICONOS_DE_LAS_NOTAS } from "../src/catalogo/vitrina/iconosDeLasNotas";
import { notasDeLaCapa } from "../src/catalogo/vitrina/piramide";

/**
 * La pirámide olfativa de la ficha de la vitrina (tarea 11 del rediseño de los sitios). Las notas de cada capa se guardan como un texto
 * separado por comas (DP3: los campos `notas.salida`, `notas.corazon` y `notas.fondo` de hoy), y el cliente las escribe a mano: la
 * ficha las muestra una por una aunque estén escritas con otra forma (foco 1 del plan). Cada nota lleva un ícono de Phosphor solo si
 * uno la nombra (DP4, la tabla de la v3 de `direcciones.md`).
 */

describe("las notas de una capa", () => {
  it("parte por comas, quita los espacios de los lados y las vacías", () => {
    expect(notasDeLaCapa("Manzana,, canela ,")).toEqual(["Manzana", "canela"]);
  });

  it("saca las repetidas sin mirar mayúsculas ni tildes, y se queda con la primera escritura", () => {
    expect(notasDeLaCapa("manzana, Manzana")).toEqual(["manzana"]);
    expect(notasDeLaCapa("Limón, limon, LIMÓN ,Bergamota")).toEqual(["Limón", "Bergamota"]);
  });

  it("sin texto no hay notas", () => {
    expect(notasDeLaCapa(null)).toEqual([]);
    expect(notasDeLaCapa("")).toEqual([]);
    expect(notasDeLaCapa(" , ,")).toEqual([]);
  });

  it("una nota sola, sin comas, es una nota", () => {
    expect(notasDeLaCapa("  Vainilla bourbon ")).toEqual(["Vainilla bourbon"]);
  });
});

describe("el ícono de una nota", () => {
  it("iconoDeLaNota da orange-slice para Bergamota y Limón italiano, flower para Azahar, nada para Ciruela", () => {
    expect(iconoDeLaNota("Bergamota")).toBe("orange-slice");
    expect(iconoDeLaNota("Limón italiano")).toBe("orange-slice");
    expect(iconoDeLaNota("Azahar")).toBe("flower");
    expect(iconoDeLaNota("Ciruela")).toBeNull();
  });

  it("busca la nota entera y, si no está, su primera palabra, sin mirar mayúsculas ni tildes", () => {
    // Entera: «Notas verdes» es una hoja aunque «notas» sola no nombre nada.
    expect(iconoDeLaNota("Notas verdes")).toBe("leaf");
    expect(iconoDeLaNota("notas amaderadas")).toBe("tree");
    expect(iconoDeLaNota("Sal marina")).toBe("waves");
    expect(iconoDeLaNota("Acorde gourmand")).toBe("cookie");
    expect(iconoDeLaNota("Notas")).toBeNull();
    // La primera palabra: «Madera de deriva», «Lirio de los valles», «LIMON».
    expect(iconoDeLaNota("Madera de deriva")).toBe("tree");
    expect(iconoDeLaNota("Lirio de los valles")).toBe("flower");
    expect(iconoDeLaNota("LIMON")).toBe("orange-slice");
    expect(iconoDeLaNota("  café ")).toBe("coffee");
    // Una especia o una fruta con una palabra que sí nombra algo, pero no primera: sin ícono.
    expect(iconoDeLaNota("Pimienta rosa")).toBeNull();
    expect(iconoDeLaNota("Vainilla bourbon")).toBeNull();
  });

  it("las notas de la maqueta v5 llevan el ícono que les puso la maqueta", () => {
    const deLaMaqueta: Record<string, string | null> = {
      "Abeto balsámico": "tree-evergreen",
      Cedro: "tree-evergreen",
      Enebro: "tree-evergreen",
      Vetiver: "plant",
      Musgo: "plant",
      Caramelo: "cookie",
      Tabaco: "leaf",
      Salvia: "leaf",
      Menta: "leaf",
      Oud: "tree",
      Abedul: "tree",
      Yuzu: "orange-slice",
      Mandarina: "orange-slice",
      Naranja: "orange-slice",
      Jazmín: "flower",
      Rosa: "flower",
      Iris: "flower",
      Geranio: "flower",
      Caléndula: "flower",
      "Lavanda silvestre": "flower",
      Ámbar: null,
      Almizcle: null,
      "Haba tonka": null,
      Pachulí: null,
      Davana: null,
    };

    for (const [nota, icono] of Object.entries(deLaMaqueta)) expect(iconoDeLaNota(nota), nota).toBe(icono);
  });

  it("los íconos son los nueve de DP4, todos de Phosphor", () => {
    expect([...ICONOS_DE_LAS_NOTAS].sort()).toEqual(["coffee", "cookie", "flower", "leaf", "orange-slice", "plant", "tree", "tree-evergreen", "waves"]);
  });

  it("una nota vacía no tiene ícono", () => {
    expect(iconoDeLaNota("")).toBeNull();
    expect(iconoDeLaNota("   ")).toBeNull();
  });
});
