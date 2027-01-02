import { MOLDES, type Ajustes, type Boton } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Bandera, BotonDeAccion, hayBandera } from "../src/basicos";
import { PALETAS, type TokenDelCatalogo } from "../src/paletas";
import { contraste } from "./soporte/contraste";

/**
 * La bandera de descuento y el botón de una acción (tarea 18, diseño sección 5 y DP7). Los dos se leen en cada paleta
 * de cada molde: el texto sobre su fondo pasa AA (4,5:1), medido sobre las variables que el HTML pide de verdad.
 */

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;

function bandera(accion: NonNullable<Ajustes["bandera"]>["accion"]): string {
  return renderToStaticMarkup(<Bandera bandera={{ texto: "Hasta el viernes 19, el pack de fotos sale con 15% menos.", accion }} ajustes={AJUSTES} />);
}

function boton(datos: Boton, variante: "principal" | "secundario"): string {
  return renderToStaticMarkup(<BotonDeAccion boton={datos} ajustes={AJUSTES} variante={variante} />);
}

/** El nombre del token de paleta de una variable CSS (`--texto-sobre-acento` -> `textoSobreAcento`). */
function tokenDe(variable: string): TokenDelCatalogo {
  return variable.slice(2).replace(/-([a-z])/g, (_, letra: string) => letra.toUpperCase()) as TokenDelCatalogo;
}

/** El token del fondo y el del texto del primer elemento con `data-<marca>`. */
function coloresDe(html: string, marca: string): { fondo: TokenDelCatalogo; texto: TokenDelCatalogo } {
  const estilo = new RegExp(`data-${marca}=""[^>]*? style="([^"]*)"`).exec(html)?.[1];
  const fondo = /background:var\((--[a-z-]+)\)/.exec(estilo ?? "")?.[1];
  const texto = /(?:^|;)color:var\((--[a-z-]+)\)/.exec(estilo ?? "")?.[1];
  if (!fondo || !texto) throw new Error(`No encontré el fondo y el texto de data-${marca} en ${html}`);
  return { fondo: tokenDe(fondo), texto: tokenDe(texto) };
}

/** Las paletas que ofrece algún molde, con su clave. */
const PALETAS_DE_LOS_MOLDES = [...new Set(Object.values(MOLDES).flatMap((molde) => molde.paletas))].map((clave) => {
  const paleta = PALETAS[clave];
  if (!paleta) throw new Error(`${clave} no tiene valores`);
  return [clave, paleta] as const;
});

describe("el botón de una acción, descrito por otro elemento", () => {
  const BOTON: Boton = { texto: "Consultar", accion: { tipo: "whatsapp", mensaje: "Hola" } };

  it("con `descritoPor` el enlace apunta a ese elemento con `aria-describedby`", () => {
    const html = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="secundario" descritoPor="combo-uno" />);
    expect(html).toContain('aria-describedby="combo-uno"');
  });

  it("sin `descritoPor` el enlace no lleva el atributo: el HTML de siempre", () => {
    expect(boton(BOTON, "principal")).not.toContain("aria-describedby");
    expect(boton(BOTON, "secundario")).not.toContain("aria-describedby");
  });
});

describe("el tamaño del botón de una acción", () => {
  const BOTON: Boton = { texto: "WhatsApp", accion: { tipo: "whatsapp", mensaje: "Hola" } };
  const NORMAL = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="principal" />);

  it("por omisión es el de siempre: pedir `normal` no cambia nada", () => {
    expect(renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="principal" tamano="normal" />)).toBe(NORMAL);
    expect(NORMAL).not.toMatch(/min-height|font-size:1\.375rem/);
    expect(NORMAL).toContain("font-size:19px");
  });

  it("`grande` agranda el botón y su ícono (los de la sección de enlaces con foto); no cambia su color ni su forma", () => {
    const grande = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="principal" tamano="grande" />);

    expect(grande).toMatch(/style="[^"]*min-height:56px/);
    expect(grande).toMatch(/style="[^"]*font-size:1\.375rem/);
    expect(grande).toMatch(/style="[^"]*padding-inline:1\.6em/);
    expect(grande).toContain("font-size:1.25em");
    expect(grande).toContain("background:var(--acento-texto)");
    expect(grande).toContain("border-radius:var(--radio-pill, 999px)");
  });

  it("un `estilo` del lugar sigue ganando sobre el tamaño", () => {
    const html = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="principal" tamano="grande" estilo={{ minHeight: 60 }} />);
    expect(html).toMatch(/style="[^"]*min-height:60px/);
    expect(html).not.toContain("min-height:56px");
  });
});

describe("la bandera", () => {
  it("la bandera muestra su texto y su acción", () => {
    const whatsapp = bandera({ tipo: "whatsapp", mensaje: "Hola, vi la promo" });
    expect(whatsapp).toContain("Hasta el viernes 19, el pack de fotos sale con 15% menos.");
    expect(whatsapp).toContain('href="https://wa.me/5493704000000?text=Hola%2C%20vi%20la%20promo" target="_blank" rel="noopener"');
    expect(whatsapp).toContain("ph-whatsapp-logo");

    const seccion = bandera({ tipo: "seccion", destino: "sabrinaPack" });
    expect(seccion).toContain('href="#pack"');
    expect(seccion).not.toContain("target=");
    expect(seccion).toContain("ph-arrow-right");

    expect(bandera({ tipo: "enlace", url: "https://www.instagram.com/sabrinabaezj/" })).toContain('href="https://www.instagram.com/sabrinabaezj/" target="_blank"');
  });

  it("el contorno del foco queda dentro de la franja: el enlace la ocupa entera, y uno por fuera no se vería", () => {
    const html = bandera({ tipo: "whatsapp", mensaje: null });
    const regla = /\.axs-bandera-enlace:focus-visible \{([^}]*)\}/.exec(html)?.[1] ?? "";
    const ancho = Number(/outline: (\d+)px solid/.exec(regla)?.[1]);
    const corrimiento = Number(/outline-offset: (-?\d+)px/.exec(regla)?.[1]);

    expect(ancho).toBeGreaterThan(0);
    // Hacia adentro, y más que su ancho: el anillo entero queda sobre el fondo de la franja.
    expect(corrimiento).toBeLessThanOrEqual(-ancho);
  });

  it("hay bandera solo si el contrato la trae: nula o ausente no cuenta", () => {
    expect(hayBandera({ bandera: { texto: "Promo", accion: null } })).toBe(true);
    expect(hayBandera({ bandera: null })).toBe(false);
    expect(hayBandera({ bandera: undefined } as unknown as Pick<Ajustes, "bandera">)).toBe(false);
  });

  it("una bandera sin acción no es un enlace", () => {
    const html = bandera(null);

    expect(html).toContain("Hasta el viernes 19, el pack de fotos sale con 15% menos.");
    expect(html).not.toContain("<a");
    expect(html).not.toContain("href=");
    expect(html).not.toContain("ph-");
  });

  it("el texto de la bandera pasa AA sobre su fondo en cada paleta de cada molde, con acción y sin ella", () => {
    for (const html of [bandera(null), bandera({ tipo: "whatsapp", mensaje: null })]) {
      const { fondo, texto } = coloresDe(html, "bandera");
      for (const [clave, paleta] of PALETAS_DE_LOS_MOLDES) {
        expect(contraste(paleta[texto], paleta[fondo]), `${clave}: ${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("el botón de una acción", () => {
  const QUIERO: Boton = { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: "Hola Sabrina, quiero el pack" } };

  it("dibuja su texto y lleva a su acción, en las dos variantes", () => {
    for (const variante of ["principal", "secundario"] as const) {
      const html = boton(QUIERO, variante);
      expect(html).toContain("Quiero el pack");
      expect(html).toContain('href="https://wa.me/5493704000000?text=Hola%20Sabrina%2C%20quiero%20el%20pack" target="_blank" rel="noopener"');
    }
    expect(boton({ texto: "Ver los pilares", accion: { tipo: "seccion", destino: "sabrinaPilares" } }, "principal")).toMatch(/<a href="#pilares"/);
  });

  it("el principal va lleno y el secundario con borde", () => {
    const principal = boton(QUIERO, "principal");
    const secundario = boton(QUIERO, "secundario");

    expect(principal).not.toContain("border:");
    expect(secundario).toContain("border:1px solid var(--boton-secundario-borde)");
    expect(coloresDe(principal, "boton-de-accion").fondo).not.toEqual(coloresDe(secundario, "boton-de-accion").fondo);
  });

  it("el principal pasa AA sobre su fondo en cada paleta de cada molde", () => {
    const { fondo, texto } = coloresDe(boton(QUIERO, "principal"), "boton-de-accion");
    for (const [clave, paleta] of PALETAS_DE_LOS_MOLDES) {
      expect(contraste(paleta[texto], paleta[fondo]), `${clave}: ${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("el secundario pasa AA sobre los fondos de la página en cada paleta (su fondo es un velo de la superficie)", () => {
    const { texto } = coloresDe(boton(QUIERO, "secundario"), "boton-de-accion");
    for (const [clave, paleta] of PALETAS_DE_LOS_MOLDES) {
      for (const fondo of ["fondo", "fondoAlterno", "superficie"] as const) {
        expect(contraste(paleta[texto], paleta[fondo]), `${clave}: ${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
