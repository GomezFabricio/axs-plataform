import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOLDE_SABRINA, anclaDe, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { TOKENS_QUE_PONE_EL_SITIO, type ComponenteDeSeccion } from "@axs/secciones";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
import { paletaDe } from "@/lib/metadatos";
import { REGISTRO_DE_SABRINA } from "@/lib/registro";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
/**
 * Las variables que pone el sitio y no la paleta: las de `TOKENS_QUE_PONE_EL_SITIO` y toda variable que `globals.css`
 * declara, en cualquier regla y no solo en `:root` (la expresión toma cada línea `--nombre:` de la hoja).
 */
const DEL_SITIO = new Set([
  ...TOKENS_QUE_PONE_EL_SITIO,
  ...[...readFileSync(join(RAIZ, "app", "globals.css"), "utf8").matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((coincidencia) => coincidencia[1]!),
]);

describe("registro de Sabrina", () => {
  it("cada tipo y variante del molde de Sabrina tiene componente", () => {
    const sinComponente: string[] = [];
    for (const [tipo, variantes] of Object.entries(MOLDE_SABRINA.tipos)) {
      for (const variante of variantes) {
        const componente = (REGISTRO_DE_SABRINA as Record<string, Record<string, unknown> | undefined>)[tipo]?.[variante];
        if (typeof componente !== "function") sinComponente.push(`${tipo}.${variante}`);
      }
    }

    expect(sinComponente).toEqual([]);
  });

  it("el registro no dibuja nada que el molde no ofrezca", () => {
    const deMas: string[] = [];
    for (const [tipo, variantes] of Object.entries(REGISTRO_DE_SABRINA)) {
      for (const variante of Object.keys(variantes ?? {})) {
        const ofrecidas = (MOLDE_SABRINA.tipos as Record<string, readonly string[] | undefined>)[tipo];
        if (!ofrecidas?.includes(variante)) deMas.push(`${tipo}.${variante}`);
      }
    }

    expect(deMas).toEqual([]);
  });
});

describe("cada sección del molde de Sabrina se arma con cada paleta de su molde", () => {
  // Toda paleta del molde se ve bien en todas sus secciones (diseño, sección 7): las exclusivas y las de catálogo, con
  // cada variante que el molde ofrece, piden solo variables que la paleta define o que pone el sitio.
  for (const clavePaleta of MOLDE_SABRINA.paletas) {
    it(`con la paleta ${clavePaleta}`, () => {
      // La que dibuja el sitio, con sus 76 tokens: una clave del molde que no fuera de Sabrina lanzaría acá, no pasaría
      // en silencio con los tokens del catálogo.
      const paleta = paletaDe({ paleta: clavePaleta });
      const definidas = new Set([...Object.keys(variablesDePaleta(paleta)), ...DEL_SITIO]);

      const sinValor: string[] = [];
      for (const [tipo, variantes] of Object.entries(MOLDE_SABRINA.tipos)) {
        const deReferencia = contenidoDeSabrina.secciones.find((seccion) => seccion.tipo === tipo);
        expect(deReferencia, tipo).toBeDefined();
        for (const variante of variantes) {
          const componente = (REGISTRO_DE_SABRINA as Record<string, Record<string, ComponenteDeSeccion<Seccion> | undefined> | undefined>)[tipo]?.[variante];
          expect(componente, `${tipo}.${variante}`).toBeDefined();
          const html = renderToStaticMarkup(createElement(componente!, { seccion: { ...deReferencia!, variante } as Seccion, ajustes: contenidoDeSabrina.ajustes }));
          expect(html, `${tipo}.${variante}`).toContain(`id="${anclaDe(tipo as TipoDeSeccion)}"`);
          for (const [, variable] of html.matchAll(/var\((--[a-z0-9-]+)/g)) if (!definidas.has(variable!)) sinValor.push(`${tipo}.${variante}: ${variable}`);
        }
      }

      expect(sinValor).toEqual([]);
    });
  }
});
