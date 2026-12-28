// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { Ajustes, Seccion } from "@axs/cms-client";
import { contenidoDeDecants, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { Renderizador } from "@axs/secciones";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_DECANTS } from "@/lib/registro";

/**
 * La hoja del sitio (`app/globals.css`) con lo de la maqueta v5 del rediseño: los tokens del sitio (los radios, la escala, el alto de
 * la cabecera), las cifras de etiqueta (`[data-cifra]`, DP11), lo que va sobre la banda de estudio (el foco claro y el botón flotante
 * invertido, D7) y lo que la hoja le pone al paquete sin tocarlo (las preguntas y el nombre de la tarjeta en la fuente del texto, como
 * la v5; el foco de las preguntas y del botón flotante; el filete de las fotos de la ficha). Son pruebas de texto sobre la hoja (el DOM
 * de mentira no calcula estilos); el resultado se mira en las capturas.
 */

const AJUSTES: Ajustes = contenidoDeDecants.ajustes;

const hoja = (): string => readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

/** Los selectores de la regla de la hoja que pasa `--fuente-titulos` a la fuente del texto. */
function selectoresQuePasanAlTexto(): string[] {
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

/** Las declaraciones de `:root` (fuera de toda media query) y las de `:root` dentro de la media query del celular. */
function raiz(): { siempre: string; celular: string } {
  const sinComentarios = hoja().replace(/\/\*[\s\S]*?\*\//g, "");
  const celular = /@media \(max-width: 899px\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(sinComentarios)?.[1] ?? "";
  const siempre = /^:root\s*\{([^}]*)\}/m.exec(sinComentarios)?.[1] ?? "";
  return { siempre, celular };
}

describe("los tokens del sitio", () => {
  it("el alto de la cabecera es el de la maqueta: 76 px y, en el celular, 64 px", () => {
    expect(raiz().siempre).toMatch(/--alto-minimo-de-cabecera:\s*76px;/);
    expect(raiz().celular).toMatch(/--alto-minimo-de-cabecera:\s*64px;/);
  });

  it("el alto que usan las secciones parte del de la hoja; si la cabecera mide más, lo escribe en <html> `MarcaSobreElEstudio`", () => {
    expect(raiz().siempre).toMatch(/--alto-de-cabecera:\s*var\(--alto-minimo-de-cabecera\);/);
    // El celular cambia solo el mínimo: el alto lo sigue.
    expect(raiz().celular).not.toContain("--alto-de-cabecera:");
  });

  it("los radios de la maqueta: 4, 12 y 6 px", () => {
    expect(raiz().siempre).toMatch(/--radio-sm:\s*4px;/);
    expect(raiz().siempre).toMatch(/--radio-lg:\s*12px;/);
    expect(raiz().siempre).toMatch(/--radio-pill:\s*6px;/);
  });

  it("la escala de la maqueta, de la letra chica a la del título de la portada", () => {
    for (const token of ["--tamano-xs", "--tamano-sm", "--tamano-base", "--tamano-lg", "--tamano-xl", "--tamano-2xl", "--tamano-portada", "--tamano-lujo"]) {
      expect(raiz().siempre, token).toMatch(new RegExp(`${token}:\\s*[^;]+;`));
    }
    expect(reglaDe("body").cuerpo).toMatch(/font-size:\s*var\(--tamano-base\)/);
  });

  it("un salto a una sección deja libre el alto de la cabecera, que va pegada arriba", () => {
    expect(reglaDe(":where(section[id])").cuerpo).toMatch(/scroll-margin-top:\s*var\(--alto-de-cabecera\)/);
  });
});

describe("las cifras de etiqueta (DP11)", () => {
  it("toda cifra que el paquete marca con data-cifra va angosta, gruesa y tabular, en la fuente del texto", () => {
    const { cuerpo } = reglaDe("[data-cifra]");

    expect(cuerpo).toMatch(/font-family:\s*var\(--fuente-texto\)/);
    expect(cuerpo).toMatch(/font-stretch:\s*66%/);
    expect(cuerpo).toMatch(/font-weight:\s*760/);
    expect(cuerpo).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("los números de botella van más angostos todavía, como en la etiqueta de la maqueta", () => {
    const { cuerpo, coincide } = reglaDe("[data-cifra][data-numero]");
    const numero = document.createElement("span");
    numero.setAttribute("data-cifra", "");
    numero.setAttribute("data-numero", "");

    expect(coincide(numero)).toBe(true);
    expect(cuerpo).toMatch(/font-stretch:\s*62%/);
    expect(cuerpo).toMatch(/font-weight:\s*800/);
  });

  it("las palabras de un precio («desde», «hasta», «a consultar») vuelven al ancho del texto: solo la cifra se angosta", () => {
    const { cuerpo, coincide } = reglaDe("[data-cifra] [data-precio-desde]");
    document.body.innerHTML = `<span data-cifra=""><span data-precio-desde="">desde</span><span data-precio-hasta="">hasta</span><span data-precio-a-consultar="">A consultar</span><span data-precio-monto="">$ 9.500</span></span>`;

    for (const palabra of ["[data-precio-desde]", "[data-precio-hasta]", "[data-precio-a-consultar]"]) expect(coincide(document.querySelector(palabra)!), palabra).toBe(true);
    expect(coincide(document.querySelector("[data-precio-monto]")!)).toBe(false);
    expect(cuerpo).toMatch(/font-stretch:\s*100%/);
  });

  it("en la página, el precio de la vitrina está marcado como cifra", () => {
    const vitrina = dibujarCompartida(contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "catalogo")!);

    expect(vitrina.querySelectorAll("[data-cifra] [data-precio-monto]").length).toBeGreaterThan(0);
  });
});

describe("sobre la banda de estudio (D7)", () => {
  it("el foco es claro dentro de una sección del estudio, con más peso que el anillo de los botones del paquete", () => {
    const sinComentarios = hoja().replace(/\/\*[\s\S]*?\*\//g, "");
    const regla = /(\[data-estudio\] :is\([^)]*\):focus-visible)\s*\{([^}]*)\}/.exec(sinComentarios);

    expect(regla, "la regla del foco en el estudio").not.toBeNull();
    // `:is(a, button, …)` suma un elemento al peso: (0,2,1) le gana a `.axs-boton-de-accion:focus-visible` (0,2,0) en cualquier orden.
    expect(regla![1]).toMatch(/:is\(a,\s*button/);
    expect(regla![2]).toMatch(/outline-color:\s*var\(--texto-sobre-estudio\)/);
  });

  it("el botón flotante se invierte sobre el estudio: claro, con el texto en --estudio y nunca en --acento (M3)", () => {
    const { cuerpo } = reglaDe("html[data-sobre-estudio] .axs-boton-flotante");

    expect(cuerpo).toMatch(/--acento-texto:\s*var\(--texto-sobre-estudio\)/);
    expect(cuerpo).toMatch(/--texto-sobre-acento:\s*var\(--estudio\)/);
    expect(cuerpo).not.toMatch(/var\(--acento\)/);
  });
});

describe("la fuente del texto donde el paquete escribe la de los títulos", () => {
  it("la hoja pasa a la fuente del texto el nombre de la tarjeta y las preguntas frecuentes, como la v5", () => {
    const selectores = selectoresQuePasanAlTexto();

    expect(selectores).toContain("[data-producto]:not([data-destacada])");
    expect(selectores).toContain("#faq button");
    expect(selectores).toContain("#faq dt");
  });

  it("el nombre de la tarjeta del catálogo, el de una promoción chica y cada pregunta de las dos variantes pasan a la fuente del texto", () => {
    const alcanza = (el: Element | null): boolean => el !== null && selectoresQuePasanAlTexto().some((selector) => el.closest(selector) !== null);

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

  it("el producto grande de las promociones «vitrina» es un título: conserva la fuente de los títulos", () => {
    const vitrina = dibujarCompartida({ ...seccionesDeMuestraDePerfumes.promociones, variante: "vitrina" } as Seccion);
    const grande = vitrina.querySelector("[data-destacada] [data-nombre]");

    expect(grande).not.toBeNull();
    expect(selectoresQuePasanAlTexto().some((selector) => grande!.closest(selector) !== null)).toBe(false);
  });

  it("sin las correcciones de DM Serif Display, que tenía un solo peso: ni font-synthesis ni pisos de 28 px", () => {
    const sinComentarios = hoja().replace(/\/\*[\s\S]*?\*\//g, "");

    expect(sinComentarios).not.toContain("font-synthesis");
    expect(sinComentarios).not.toMatch(/clamp\(28px/);
    expect(sinComentarios).not.toContain("#portada h1");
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
