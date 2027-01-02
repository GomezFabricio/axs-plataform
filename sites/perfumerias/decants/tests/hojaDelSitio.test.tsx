// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Ajustes, Seccion } from "@axs/cms-client";
import { contenidoDeDecants, seccionesDeMuestraDeDecants, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { Renderizador } from "@axs/secciones";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_DECANTS_EXCLUSIVAS } from "@/components/exclusivas";
import { REGISTRO_DE_DECANTS } from "@/lib/registro";

/**
 * La hoja del sitio y las secciones propias (tarea 16). Primero, la fuente de cartel (sección 13 del diseño): DM Serif Display va en títulos de 28 px o más y en el nombre de la ficha; el nombre de la
 * tarjeta, los precios, las notas y los rótulos van en Hanken Grotesk. Lo que dibujan las tres secciones propias se mide acá; lo que
 * dibuja el paquete (la tarjeta del catálogo y las preguntas frecuentes) lo corrige la hoja del sitio, y se mide en el navegador. Después,
 * lo que la hoja le agrega al paquete sin tocarlo: el foco de las preguntas y del botón flotante, y el filete de las fotos de la ficha.
 * Son pruebas de texto sobre la hoja (el DOM de mentira no calcula estilos); el resultado se mira en las capturas.
 */

const AJUSTES: Ajustes = contenidoDeDecants.ajustes;

const hoja = (): string => readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

/** Los selectores de la regla de la hoja que pasa `--fuente-titulos` a la fuente del texto. */
function selectoresQuePasanAHanken(): string[] {
  const regla = /([^{}]+)\{[^}]*--fuente-titulos:\s*var\(--fuente-texto\)/.exec(hoja());
  expect(regla, "la regla que pasa --fuente-titulos a --fuente-texto").not.toBeNull();
  return regla![1]!.replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((selector) => selector.trim()).filter(Boolean);
}

/** La regla de la hoja cuyo selector empieza con `inicio`: su cuerpo y si un elemento cae bajo alguno de sus selectores. */
function reglaDe(inicio: string): { cuerpo: string; coincide: (el: Element) => boolean } {
  const sinComentarios = hoja().replace(/\/\*[\s\S]*?\*\//g, "");
  const regla = [...sinComentarios.matchAll(/([^{}]+)\{([^}]*)\}/g)].find((r) => r[1]!.trim().startsWith(inicio));
  expect(regla, `la regla que empieza con ${inicio}`).toBeDefined();
  // Las comas de adentro de un atributo (`[style*="clamp(25px,3vw,44px)"]`) no separan selectores.
  const selectores = regla![1]!.split(/,(?![^\[]*\])/).map((selector) => selector.trim());
  return { cuerpo: regla![2]!, coincide: (el) => selectores.some((selector) => el.matches(selector)) };
}

/** Dibuja una sección del paquete con el registro del sitio y la deja en `document.body`. */
function dibujarCompartida(seccion: Seccion): HTMLElement {
  document.body.innerHTML = renderToStaticMarkup(<Renderizador secciones={[seccion]} ajustes={AJUSTES} registro={REGISTRO_DE_DECANTS} />);
  return document.body;
}
const MINIMO = 28;

/** El tamaño más chico que puede tomar un `font-size`: el número, o el primero de un `clamp(mínimo, ideal, máximo)`. */
function minimoDe(tamano: string): number {
  const clamp = /^clamp\(\s*([\d.]+)px/.exec(tamano);
  if (clamp) return Number(clamp[1]);
  const fijo = /^([\d.]+)px$/.exec(tamano);
  if (fijo) return Number(fijo[1]);
  throw new Error(`No sé leer el tamaño «${tamano}»`);
}

function dibujar(seccion: Seccion): HTMLElement {
  const componente = (REGISTRO_DE_DECANTS_EXCLUSIVAS as Record<string, Record<string, unknown>>)[seccion.tipo]![seccion.variante] as (props: { seccion: Seccion; ajustes: Ajustes }) => React.ReactNode;
  document.body.innerHTML = renderToStaticMarkup(createElement(componente, { seccion, ajustes: AJUSTES }));
  return document.body;
}

describe("el serif de cartel", () => {
  const SECCIONES: [string, Seccion][] = [
    ["Qué es un decant (foto y explicación)", seccionesDeMuestraDeDecants.decantsQueEs],
    ["Qué es un decant (definición)", { ...seccionesDeMuestraDeDecants.decantsQueEs, variante: "definicion", imagen: null }],
    ["Cómo pedir", seccionesDeMuestraDeDecants.decantsComoPedir],
    ["Combos", seccionesDeMuestraDeDecants.decantsCombos],
  ];

  it.each(SECCIONES)("en %s, todo texto en la fuente de títulos mide 28 px o más", (_nombre, seccion) => {
    const raiz = dibujar(seccion);
    // El estilo en línea se lee del atributo: el DOM de mentira no entiende `clamp()` y lo descarta de `style.fontSize`.
    const enSerif = [...raiz.querySelectorAll<HTMLElement>("[style]")].filter((el) => /font-family:\s*var\(--fuente-titulos\)/.test(el.getAttribute("style")!) && (el.textContent ?? "").trim() !== "");

    expect(enSerif.length).toBeGreaterThan(0);
    for (const el of enSerif) expect(minimoDe(/font-size:\s*([^;]+)/.exec(el.getAttribute("style")!)?.[1]?.trim() ?? ""), `${el.tagName} «${(el.textContent ?? "").slice(0, 30)}»`).toBeGreaterThanOrEqual(MINIMO);
  });

  it("la hoja del sitio pasa a Hanken el nombre de la tarjeta y las preguntas frecuentes, que el paquete escribe en serif", () => {
    const selectores = selectoresQuePasanAHanken();

    expect(selectores).toContain("[data-producto]:not([data-destacada])");
    expect(selectores).toContain("#faq button");
    expect(selectores).toContain("#faq dt");
  });

  it("el nombre de la tarjeta del catálogo, el de una promoción chica y cada pregunta de las dos variantes pasan a Hanken", () => {
    const alcanza = (el: Element | null): boolean => el !== null && selectoresQuePasanAHanken().some((selector) => el.closest(selector) !== null);

    for (const variante of ["grilla", "lista"]) {
      const raiz = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.catalogo, variante } as Seccion);
      const nombres = [...raiz.querySelectorAll("[data-nombre]")];
      expect(nombres.length, `catálogo ${variante}`).toBeGreaterThan(0);
      for (const nombre of nombres) expect(alcanza(nombre), `catálogo ${variante}`).toBe(true);
    }

    const precios = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.promociones, variante: "precios" } as Seccion);
    for (const nombre of precios.querySelectorAll("[data-nombre]")) expect(alcanza(nombre), "promociones precios").toBe(true);

    const vitrina = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.promociones, variante: "vitrina" } as Seccion);
    const chicos = [...vitrina.querySelectorAll("[data-resto] [data-nombre]")];
    expect(chicos.length).toBeGreaterThan(0);
    for (const nombre of chicos) expect(alcanza(nombre), "promociones vitrina, las chicas").toBe(true);

    for (const variante of ["acordeon", "abierta"]) {
      const faq = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.faq, variante } as Seccion);
      const preguntas = [...faq.querySelectorAll(variante === "abierta" ? "dt" : "button")];
      expect(preguntas.length, `preguntas ${variante}`).toBeGreaterThan(0);
      for (const pregunta of preguntas) expect(alcanza(pregunta), `preguntas ${variante}`).toBe(true);
      // El título de la sección no es una pregunta: conserva el serif.
      expect(alcanza(faq.querySelector("h2")), `título de ${variante}`).toBe(false);
    }
  });

  it("el producto grande de las promociones «vitrina» es un título de 28 px o más: conserva el serif", () => {
    const vitrina = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.promociones, variante: "vitrina" } as Seccion);
    const grande = vitrina.querySelector("[data-destacada] [data-nombre]");

    expect(grande).not.toBeNull();
    expect(selectoresQuePasanAHanken().some((selector) => grande!.closest(selector) !== null)).toBe(false);
    expect(minimoDe(/font-size:\s*([^;]+)/.exec(grande!.getAttribute("style")!)?.[1]?.trim() ?? "")).toBeGreaterThanOrEqual(MINIMO);
  });

  it("el título de cada casa de la lista y la cita destacada de las opiniones tienen un piso de 28 px", () => {
    const lista = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.catalogo, variante: "lista" } as Seccion);
    expect(lista.querySelectorAll(".catalogo-lista-casa > .catalogo-lista-titulo").length).toBeGreaterThan(0);
    expect(hoja()).toMatch(/\.catalogo-lista-casa > \.catalogo-lista-titulo\s*\{[^}]*font-size:\s*clamp\(28px,/);

    const regla = reglaDe("blockquote > p");
    expect(regla.cuerpo).toMatch(/font-size:\s*clamp\(28px,\s*3vw,\s*38px\)\s*!important/);
    const opiniones = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.testimonios, variante: "destacadoYLista" } as Seccion);
    const cita = opiniones.querySelector("blockquote > p")!;
    expect(regla.coincide(cita)).toBe(true);
    cita.setAttribute("style", cita.getAttribute("style")!.replace(/,/g, ", "));
    expect(regla.coincide(cita)).toBe(true);
  });

  it("el título de la portada de más de 40 caracteres, que el paquete dibuja desde 25 px, tiene un piso de 28 px; los cortos no se tocan", () => {
    const regla = reglaDe("#portada h1");
    expect(regla.cuerpo).toMatch(/font-size:\s*clamp\(28px,\s*3vw,\s*44px\)\s*!important/);

    const portada = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "portada")!;
    const titulo = (texto: string) => dibujarCompartida({ ...portada, titulo: texto } as Seccion).querySelector("h1")!;

    const largo = titulo("Olé el perfume en tu piel antes de elegir el frasco, hoy");
    expect(largo.textContent!.length).toBeGreaterThan(40);
    expect(regla.coincide(largo)).toBe(true);
    // Con menos movimiento un componente de cliente vuelve a escribir el atributo con espacios: el selector también lo reconoce.
    largo.setAttribute("style", largo.getAttribute("style")!.replace(/,/g, ", "));
    expect(regla.coincide(largo)).toBe(true);
    for (const corto of ["Probá antes de elegir", "Olé el perfume en tu piel antes de pagar"]) {
      expect(regla.coincide(titulo(corto)), corto).toBe(false);
    }
    // El sitio de muestra tiene un título largo: es el caso que importa.
    expect(portada.titulo.length).toBeGreaterThan(40);
    expect(regla.coincide(titulo(portada.titulo))).toBe(true);
  });
});

describe("lo que la hoja del sitio le pone al paquete", () => {
  it("las preguntas frecuentes y el botón flotante tienen el anillo de foco del sitio, no el del navegador", () => {
    expect(hoja()).toMatch(/#faq button:focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--acento-texto\)/);
    expect(hoja()).toMatch(/\.axs-boton-flotante:focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--acento-texto\)/);
  });

  it("las fotos de la ficha tienen un filete que no depende del tono de la foto", () => {
    expect(hoja()).toMatch(/\.catalogo-ficha-foto,\s*\[data-foto-de-prueba\]\s*\{[^}]*outline:\s*1px solid var\(--borde-tenue\)/);
  });
});
