import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOLDES, TIPOS_DE_CATALOGO, TIPOS_DE_LUJO, anclaDe, esVarianteDe, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { TOKENS_QUE_PONE_EL_SITIO, type ComponenteDeSeccion } from "@axs/secciones";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
import { paletaDe } from "@/lib/metadatos";
import { REGISTRO_DE_CASA_BENITEZ } from "@/lib/registro";

// Copiado de `sites/influencers/sabrina/tests/registro.test.ts` (D36), con el molde de la demo: sin exclusivas y con el lujo.

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const MOLDE = MOLDES.casaBenitez;
type Variantes = Record<string, ComponenteDeSeccion<Seccion> | undefined>;
const REGISTRO = REGISTRO_DE_CASA_BENITEZ as Record<string, Variantes | undefined>;

/** Las variables que pone el sitio y no la paleta: las de `TOKENS_QUE_PONE_EL_SITIO` y toda variable que declara `globals.css`. */
const DEL_SITIO = new Set([
  ...TOKENS_QUE_PONE_EL_SITIO,
  ...[...readFileSync(join(RAIZ, "app", "globals.css"), "utf8").matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((coincidencia) => coincidencia[1]!),
]);

describe("registro de Casa Benítez", () => {
  it("cada tipo y variante del molde casaBenitez tiene componente", () => {
    const sinComponente = Object.entries(MOLDE.tipos).flatMap(([tipo, variantes]) =>
      (variantes ?? []).filter((variante) => typeof REGISTRO[tipo]?.[variante] !== "function").map((variante) => `${tipo}.${variante}`),
    );

    expect(Object.keys(MOLDE.tipos).length).toBe(11);
    expect(sinComponente).toEqual([]);
  });

  it("el registro tiene las dos secciones de lujo y, fuera de ellas, solo las de catálogo: ninguna exclusiva de otro sitio", () => {
    const ajenas = Object.keys(REGISTRO).filter((tipo) => !(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo) && !(TIPOS_DE_LUJO as readonly string[]).includes(tipo));

    expect(ajenas).toEqual([]);
    expect(Object.keys(REGISTRO)).toEqual(expect.arrayContaining([...TIPOS_DE_LUJO]));
  });

  it("toda variante del registro existe en las claves", () => {
    const desconocidas = Object.entries(REGISTRO).flatMap(([tipo, variantes]) =>
      Object.keys(variantes ?? {})
        .filter((variante) => !esVarianteDe(tipo as TipoDeSeccion, variante))
        .map((variante) => `${tipo}.${variante}`),
    );

    expect(desconocidas).toEqual([]);
  });
});

describe("cada sección del molde casaBenitez se arma con cada paleta de su molde", () => {
  // Toda paleta del molde se ve bien en todas sus secciones: con cada variante que el molde ofrece, piden solo variables que la
  // paleta define o que pone el sitio.
  for (const clavePaleta of MOLDE.paletas) {
    it(`con la paleta ${clavePaleta}`, () => {
      const paleta = paletaDe({ paleta: clavePaleta });
      const definidas = new Set([...Object.keys(variablesDePaleta(paleta)), ...DEL_SITIO]);
      const ajustes = { ...contenidoDeCasaBenitez.ajustes, paleta: clavePaleta };

      const sinValor: string[] = [];
      for (const [tipo, variantes] of Object.entries(MOLDE.tipos)) {
        const deReferencia = contenidoDeCasaBenitez.secciones.find((seccion) => seccion.tipo === tipo);
        expect(deReferencia, tipo).toBeDefined();
        for (const variante of variantes ?? []) {
          const componente = REGISTRO[tipo]?.[variante];
          expect(componente, `${tipo}.${variante}`).toBeDefined();
          const html = renderToStaticMarkup(createElement(componente!, { seccion: { ...deReferencia!, variante } as Seccion, ajustes }));
          expect(html, `${tipo}.${variante}`).toContain(`id="${anclaDe(tipo as TipoDeSeccion)}"`);
          // Las que la sección misma declara en su hoja (el alto del lienzo del producto estrella) también tienen valor.
          const propias = new Set([...html.matchAll(/(--[a-z0-9-]+):/g)].map((coincidencia) => coincidencia[1]!));
          for (const [, variable] of html.matchAll(/var\((--[a-z0-9-]+)/g)) if (!definidas.has(variable!) && !propias.has(variable!)) sinValor.push(`${tipo}.${variante}: ${variable}`);
        }
      }

      expect(sinValor).toEqual([]);
    });
  }
});
