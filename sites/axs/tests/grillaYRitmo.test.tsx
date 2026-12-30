import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { anclaDe, type TipoDeSeccion } from "@axs/cms-client/claves";
import { archivosDe } from "@axs/secciones/guardias";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { PieDeAxs } from "@/components/PieDeAxs";
import { AxsAMedidaResumen } from "@/components/vidriera/AxsAMedidaResumen";
import {
  AIRE_DE_SECCION,
  COLUMNA_ANCHA,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  CONTENEDOR,
  DEBAJO_DE_LA_INTRO,
  GRILLA,
  INTRO_DE_SECCION,
} from "@/components/vidriera/clases";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, RAIZ_DEL_SITIO, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe } from "./soporte/vidriera";

/**
 * La grilla y el ritmo de la vidriera (el pase de diseño, D96 a D102, por la crítica de Fabricio: «hay cosas que no se ven simetricas,
 * cuadros mas pequenos, otros mas grandes en la misma fila»): una grilla de 12 columnas para todas las filas, la columna angosta de la
 * derecha siempre en la misma línea, un solo aire de sección que se junta entre dos secciones del mismo fondo, y una sola distancia entre
 * la introducción de una sección y lo que muestra.
 */

const PUBLICADO = conFotos(contenidoDeLaVidriera());

async function dibujarElInicio(): Promise<Document> {
  cmsDeMentira({
    contenido: { estado: 200, cuerpo: PUBLICADO },
    precios: { estado: 200, cuerpo: PRECIOS },
    opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA },
  });
  const modulo = (await import("@/app/(vidriera)/page")) as { default: () => Promise<ReactElement | null> };
  const arbol = await modulo.default();
  if (arbol === null) throw new Error("El inicio no dibujó nada.");
  return documentoDe(arbol);
}

function seccion(documento: Document, tipo: TipoDeSeccion): HTMLElement {
  const encontrada = documento.getElementById(anclaDe(tipo));
  if (encontrada === null) throw new Error(`No está la sección ${tipo}`);
  return encontrada;
}

/** Si un elemento lleva todas las clases de una constante de `clases.ts`. */
function lleva(elemento: Element | null | undefined, clases: string): boolean {
  if (!elemento) return false;
  const propias = new Set(elemento.className.split(/\s+/));
  return clases.split(/\s+/).every((clase) => propias.has(clase));
}

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", ORIGEN_DEL_CMS);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("la grilla de la vidriera", () => {
  it("el hueco entre columnas es una variable del sitio, la misma en todas las filas", () => {
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "globals.css"), "utf8");

    expect(hoja).toMatch(/:root\s*\{[^}]*--hueco:\s*clamp\(/);
    expect(GRILLA.split(/\s+/)).toEqual(expect.arrayContaining(["grid", "grid-cols-12", "gap-x-[var(--hueco)]"]));
  });

  it("la columna angosta de la derecha arranca en la misma línea en los rubros, el panel y el cierre", async () => {
    const documento = await dibujarElInicio();
    const [primerRubro, segundoRubro] = [...seccion(documento, "axsRubros").querySelectorAll("article")];
    const panel = seccion(documento, "axsPanel");
    const cierre = seccion(documento, "axsCierre");

    // Un rubro: el muestrario a la izquierda y el texto en la angosta; el otro, al revés, en el espejo.
    expect(lleva(primerRubro, GRILLA)).toBe(true);
    expect(lleva(primerRubro!.children[0], COLUMNA_ANCHA)).toBe(true);
    expect(lleva(primerRubro!.children[1], COLUMNA_ANGOSTA)).toBe(true);
    expect(lleva(segundoRubro, GRILLA)).toBe(true);
    expect(lleva(segundoRubro!.children[0], COLUMNA_ANCHA_A_LA_DERECHA)).toBe(true);
    expect(lleva(segundoRubro!.children[1], COLUMNA_ANGOSTA_A_LA_IZQUIERDA)).toBe(true);
    // El panel: las capturas chicas en la angosta.
    const chicas = panel.querySelectorAll("figure")[1]!.parentElement!;
    expect(lleva(chicas, COLUMNA_ANGOSTA)).toBe(true);
    expect(lleva(chicas.parentElement, GRILLA)).toBe(true);
    // El cierre: los botones en la angosta, no sueltos a mitad de la página.
    const botones = cierre.querySelector("[data-boton-al-alta]")!.parentElement!;
    expect(lleva(botones, COLUMNA_ANGOSTA)).toBe(true);
    expect(lleva(botones.parentElement, GRILLA)).toBe(true);
  });

  it("el a medida pone su texto en la angosta de la izquierda y los ejemplos en la ancha de la derecha", async () => {
    const aMedida = seccion(await dibujarElInicio(), "axsAMedida");
    let columna: Element | null = aMedida.querySelector("h2");
    while (columna !== null && !lleva(columna, COLUMNA_ANGOSTA_A_LA_IZQUIERDA)) columna = columna.parentElement;
    const fila = columna?.parentElement;

    expect(lleva(fila, GRILLA)).toBe(true);
    expect(lleva(fila?.children[0], COLUMNA_ANGOSTA_A_LA_IZQUIERDA)).toBe(true);
    expect(lleva(fila?.children[1], COLUMNA_ANCHA_A_LA_DERECHA)).toBe(true);
  });

  it("los dos ejemplos del a medida van sobre las columnas de la grilla, el grande en 6 y el chico en 2, separados por el hueco del sitio (D121)", async () => {
    const aMedida = seccion(await dibujarElInicio(), "axsAMedida");
    const [grande, chico] = [...aMedida.querySelectorAll("figure")];
    const ejemplos = grande?.parentElement;

    // Antes, una grilla propia de 5 y 2 fracciones con 20 px entre las dos, la mitad del hueco de las demás filas.
    expect(lleva(ejemplos, `${COLUMNA_ANCHA_A_LA_DERECHA} grid-cols-subgrid`)).toBe(true);
    expect(lleva(ejemplos, "gap-x-5")).toBe(false);
    expect(lleva(grande, "col-span-6")).toBe(true);
    expect(lleva(chico, "col-span-2")).toBe(true);
    expect(chico?.parentElement).toBe(ejemplos);
  });

  it("un ejemplo solo ocupa las 8 columnas de los ejemplos: no deja las 2 del chico vacías (D121)", () => {
    const seccionDelInicio = PUBLICADO.secciones.find((una) => una.tipo === "axsAMedida")!;
    if (seccionDelInicio.tipo !== "axsAMedida") throw new Error("El contenido de prueba no trae axsAMedida");
    const documento = documentoDe(<AxsAMedidaResumen seccion={{ ...seccionDelInicio, ejemplos: seccionDelInicio.ejemplos.slice(0, 1) }} ajustes={PUBLICADO.ajustes} />);
    const figuras = [...documento.querySelectorAll("figure")];

    expect(figuras).toHaveLength(1);
    expect(lleva(figuras[0], "col-span-full")).toBe(true);
  });

  it("ninguna sección arma su propia fila de columnas en fracciones (7 y 4, 4 y 7, 7 y 5): todas van sobre la grilla", () => {
    const propias = archivosDe(join(RAIZ_DEL_SITIO, "components", "vidriera"), [".tsx"]).flatMap((archivo) =>
      readFileSync(archivo, "utf8")
        .split("\n")
        .filter((linea) => /grid-cols-\[minmax\(0,(?:7|4)fr\)_minmax\(0,(?:7|5|4)fr\)\]/.test(linea))
        .map((linea) => `${relative(RAIZ_DEL_SITIO, archivo)}: ${linea.trim()}`),
    );

    expect(propias).toEqual([]);
  });
});

describe("el ritmo de las secciones", () => {
  it("cada sección del inicio declara su fondo: los rubros el alterno, el cierre la superficie y las demás el de la página", async () => {
    const documento = await dibujarElInicio();
    const fondos = [...documento.querySelectorAll("body > section")].map((una) => [una.id, una.getAttribute("data-fondo")]);

    expect(fondos).toEqual([
      [anclaDe("axsPortada"), "base"],
      [anclaDe("proposito"), "base"],
      [anclaDe("comoTrabajo"), "base"],
      [anclaDe("axsRubros"), "alterno"],
      [anclaDe("axsPanel"), "base"],
      [anclaDe("axsPlanes"), "base"],
      [anclaDe("axsAMedida"), "base"],
      [anclaDe("axsCierre"), "superficie"],
    ]);
  });

  it("dos secciones seguidas sobre el fondo de la página se juntan en un solo aire: la de abajo no suma el suyo arriba", () => {
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "(vidriera)", "vidriera.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");

    expect(hoja).toContain('[data-fondo="base"] + [data-fondo="base"] { padding-top: 0; }');
  });

  it("las secciones con fondo propio llevan el aire de sección completo", async () => {
    const documento = await dibujarElInicio();

    for (const tipo of ["axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "axsCierre"] as const) {
      expect(lleva(seccion(documento, tipo), AIRE_DE_SECCION), tipo).toBe(true);
    }
  });

  it("entre la introducción y lo que muestra hay la misma distancia en los rubros, el panel y los planes", async () => {
    const documento = await dibujarElInicio();

    for (const tipo of ["axsRubros", "axsPanel", "axsPlanes"] as const) {
      const intro = [...seccion(documento, tipo).querySelectorAll("p")].find((parrafo) => parrafo.className === INTRO_DE_SECCION);
      expect(intro, tipo).not.toBeNull();
      // Lo que sigue a la introducción en el contenedor: lo que está después de ella o, si va con el título en un bloque (los planes, con
      // su enlace al costado), lo que sigue al bloque.
      let bloque: Element = intro!;
      while (bloque.parentElement !== null && !lleva(bloque.parentElement, CONTENEDOR)) bloque = bloque.parentElement;
      const siguiente = bloque.nextElementSibling;
      expect(lleva(siguiente, DEBAJO_DE_LA_INTRO), tipo).toBe(true);
    }
  });
});

/**
 * Las columnas que ocupa una lista de clases de Tailwind en la grilla de 12, en el ancho de la computadora (sin las de `max-[...]:`): la
 * primera y la última. Sin `col-start-*`, arranca en la 1 (como las columnas de `clases.ts`, que van primeras en su fila).
 */
function columnasDe(clases: string): { desde: number; hasta: number } {
  const propias = clases.split(/\s+/).filter((clase) => !clase.includes(":"));
  const inicio = propias.map((clase) => /^col-start-(\d+)$/.exec(clase)?.[1]).find((numero) => numero !== undefined);
  const ancho = propias.map((clase) => /^col-span-(\d+)$/.exec(clase)?.[1]).find((numero) => numero !== undefined);
  if (ancho === undefined) throw new Error(`Sin col-span en «${clases}»`);
  const desde = inicio === undefined ? 1 : Number(inicio);
  return { desde, hasta: desde + Number(ancho) - 1 };
}

describe("ninguna fila deja una columna vacía entre dos cosas (D120, por «se ve asimetrico» en /a-medida)", () => {
  it("la ancha y la angosta se reparten las 12 columnas, pegadas por el hueco: de la 1 a la 8 y de la 9 a la 12", () => {
    const ancha = columnasDe(COLUMNA_ANCHA);
    const angosta = columnasDe(COLUMNA_ANGOSTA);

    expect(ancha).toEqual({ desde: 1, hasta: 8 });
    expect(angosta).toEqual({ desde: 9, hasta: 12 });
    expect(angosta.desde).toBe(ancha.hasta + 1);
  });

  it("en el espejo, también: la angosta de la 1 a la 4 y la ancha de la 5 a la 12", () => {
    const angosta = columnasDe(COLUMNA_ANGOSTA_A_LA_IZQUIERDA);
    const ancha = columnasDe(COLUMNA_ANCHA_A_LA_DERECHA);

    expect(angosta).toEqual({ desde: 1, hasta: 4 });
    expect(ancha).toEqual({ desde: 5, hasta: 12 });
    expect(ancha.desde).toBe(angosta.hasta + 1);
  });

  it("ningún componente del sitio arma a mano la fila vieja de 7 y 4 (con la 8 de aire) ni la de 4 y 7 (con la 5)", () => {
    const archivos = [...archivosDe(join(RAIZ_DEL_SITIO, "components"), [".tsx"]), ...archivosDe(join(RAIZ_DEL_SITIO, "app"), [".tsx"])];
    const viejas = archivos.flatMap((archivo) =>
      readFileSync(archivo, "utf8")
        .split("\n")
        .filter((linea) => /(?<![:\w-])col-span-7\b|(?<![:\w-])col-start-6\b/.test(linea))
        .map((linea) => `${relative(RAIZ_DEL_SITIO, archivo)}: ${linea.trim()}`),
    );

    expect(viejas).toEqual([]);
  });

  it("el pie: la marca en la ancha y las dos listas en la angosta; sin el hueco (el marco del alta), los legales arrancan en la 9", () => {
    const columnas = (pie: Element) => [...pie.querySelector(".grid-cols-12")!.children].filter((hijo) => /col-span-/.test(hijo.className) && !hijo.hasAttribute("data-nota")).map((hijo) => columnasDe(hijo.className));
    const conHueco = documentoDe(<PieDeAxs><ul /></PieDeAxs>).querySelector("footer")!;
    const sinHueco = documentoDe(<PieDeAxs />).querySelector("footer")!;

    expect(columnas(conHueco)).toEqual([
      { desde: 1, hasta: 8 },
      { desde: 9, hasta: 10 },
      { desde: 11, hasta: 12 },
    ]);
    expect(columnas(sinHueco)).toEqual([
      { desde: 1, hasta: 8 },
      { desde: 9, hasta: 10 },
    ]);
  });
});
