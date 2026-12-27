// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Ajustes, Seccion } from "@axs/cms-client";
import { contenidoDeDecants, seccionesDeMuestraDeDecants } from "@axs/cms-client/fixtures";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_DECANTS_EXCLUSIVAS } from "@/components/exclusivas";

/**
 * La hoja del sitio y las secciones propias (tarea 16). Primero, la fuente de cartel (sección 13 del diseño): DM Serif Display va en títulos de 28 px o más y en el nombre de la ficha; el nombre de la
 * tarjeta, los precios, las notas y los rótulos van en Hanken Grotesk. Lo que dibujan las tres secciones propias se mide acá; lo que
 * dibuja el paquete (la tarjeta del catálogo y las preguntas frecuentes) lo corrige la hoja del sitio, y se mide en el navegador. Después,
 * lo que la hoja le agrega al paquete sin tocarlo: el foco de las preguntas y del botón flotante, y el filete de las fotos de la ficha.
 * Son pruebas de texto sobre la hoja (el DOM de mentira no calcula estilos); el resultado se mira en las capturas.
 */

const AJUSTES: Ajustes = contenidoDeDecants.ajustes;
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
    const hoja = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

    expect(hoja).toMatch(/\[data-producto\][^{]*\{[^}]*--fuente-titulos:\s*var\(--fuente-texto\)/);
    expect(hoja).toMatch(/#faq button[^{]*\{[^}]*--fuente-titulos:\s*var\(--fuente-texto\)/);
  });

});

describe("lo que la hoja del sitio le pone al paquete", () => {
  it("las preguntas frecuentes y el botón flotante tienen el anillo de foco del sitio, no el del navegador", () => {
    const hoja = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

    expect(hoja).toMatch(/#faq button:focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--acento-texto\)/);
    expect(hoja).toMatch(/\.axs-boton-flotante:focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--acento-texto\)/);
  });

  it("las fotos de la ficha tienen un filete que no depende del tono de la foto", () => {
    const hoja = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

    expect(hoja).toMatch(/\.catalogo-ficha-foto,\s*\[data-foto-de-prueba\]\s*\{[^}]*outline:\s*1px solid var\(--borde-tenue\)/);
  });
});
