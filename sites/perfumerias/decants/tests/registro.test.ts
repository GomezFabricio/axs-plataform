import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOLDES, TIPOS_DE_CATALOGO, TIPOS_DE_DECANTS, anclaDe, esVarianteDe, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeDecants, seccionesDeMuestraDeDecants, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { TOKENS_QUE_PONE_EL_SITIO, type ComponenteDeSeccion } from "@axs/secciones";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
import { paletaDe } from "@/lib/metadatos";
import { REGISTRO_DE_DECANTS } from "@/lib/registro";

// Copiado de `sites/perfumerias/casa-benitez/tests/registro.test.ts` (D18, D36), con el molde de decants: sus tres exclusivas (que
// llegan con la tarea 15) y sin lujo (llega con la 17).

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const MOLDE = MOLDES.decants;
type Variantes = Record<string, ComponenteDeSeccion<Seccion> | undefined>;
const REGISTRO = REGISTRO_DE_DECANTS as Record<string, Variantes | undefined>;

/** Las exclusivas que todavía no tienen componente: la tarea 15 las suma y este test deja de aceptarlas ausentes. */
const PENDIENTES_DE_LA_TAREA_15: readonly string[] = TIPOS_DE_DECANTS;

/** Las variables que pone el sitio y no la paleta: las de `TOKENS_QUE_PONE_EL_SITIO` y toda variable que declara `globals.css`. */
const DEL_SITIO = new Set([
  ...TOKENS_QUE_PONE_EL_SITIO,
  ...[...readFileSync(join(RAIZ, "app", "globals.css"), "utf8").matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((coincidencia) => coincidencia[1]!),
]);

/** Una sección de ejemplo por tipo: la del sitio de prueba y, para los tipos que no trae, la de la muestra de perfumes. */
const DE_REFERENCIA: Record<string, Seccion> = {
  ...(seccionesDeMuestraDePerfumes as unknown as Record<string, Seccion>),
  ...(seccionesDeMuestraDeDecants as unknown as Record<string, Seccion>),
  ...Object.fromEntries(contenidoDeDecants.secciones.map((seccion) => [seccion.tipo, seccion])),
};

describe("registro del sitio de decants", () => {
  it("cada tipo y variante del molde decants tiene componente, salvo las tres exclusivas que llegan con la tarea 15", () => {
    const sinComponente = Object.entries(MOLDE.tipos).flatMap(([tipo, variantes]) =>
      (variantes ?? []).filter((variante) => typeof REGISTRO[tipo]?.[variante] !== "function").map((variante) => ({ tipo, variante })),
    );

    expect(Object.keys(MOLDE.tipos).length).toBe(9);
    expect(sinComponente.filter(({ tipo }) => !PENDIENTES_DE_LA_TAREA_15.includes(tipo))).toEqual([]);
    // Todas las pendientes son exclusivas: ninguna otra falta, y la 15 cierra esta lista.
    expect([...new Set(sinComponente.map(({ tipo }) => tipo))].sort()).toEqual([...PENDIENTES_DE_LA_TAREA_15].sort());
  });

  it("el registro tiene solo secciones de catálogo y, si acaso, las exclusivas de decants: ninguna de otro sitio ni de lujo todavía", () => {
    const ajenas = Object.keys(REGISTRO).filter((tipo) => !(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo) && !PENDIENTES_DE_LA_TAREA_15.includes(tipo));

    expect(ajenas).toEqual([]);
  });

  it("las anclas de las tres exclusivas son las del molde: el `id` de cada bloque en la página tiene que coincidir con ellas (tarea 15)", () => {
    expect(TIPOS_DE_DECANTS.map((tipo) => anclaDe(tipo))).toEqual(["queEs", "comoPedir", "combos"]);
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

describe("cada sección del molde decants se arma con cada paleta de su molde", () => {
  // Toda paleta del molde se ve bien en todas sus secciones: con cada variante que el molde ofrece y que ya tiene componente, piden
  // solo variables que la paleta define o que pone el sitio.
  for (const clavePaleta of MOLDE.paletas) {
    it(`con la paleta ${clavePaleta}`, () => {
      const paleta = paletaDe({ paleta: clavePaleta });
      const definidas = new Set([...Object.keys(variablesDePaleta(paleta)), ...DEL_SITIO]);
      const ajustes = { ...contenidoDeDecants.ajustes, paleta: clavePaleta };

      const sinValor: string[] = [];
      let dibujadas = 0;
      for (const [tipo, variantes] of Object.entries(MOLDE.tipos)) {
        const deReferencia = DE_REFERENCIA[tipo];
        expect(deReferencia, tipo).toBeDefined();
        for (const variante of variantes ?? []) {
          const componente = REGISTRO[tipo]?.[variante];
          if (componente === undefined) {
            expect(PENDIENTES_DE_LA_TAREA_15, `${tipo}.${variante}`).toContain(tipo);
            continue;
          }
          dibujadas += 1;
          const html = renderToStaticMarkup(createElement(componente, { seccion: { ...deReferencia!, variante } as Seccion, ajustes }));
          expect(html, `${tipo}.${variante}`).toContain(`id="${anclaDe(tipo as TipoDeSeccion)}"`);
          const propias = new Set([...html.matchAll(/(--[a-z0-9-]+):/g)].map((coincidencia) => coincidencia[1]!));
          for (const [, variable] of html.matchAll(/var\((--[a-z0-9-]+)/g)) if (!definidas.has(variable!) && !propias.has(variable!)) sinValor.push(`${tipo}.${variante}: ${variable}`);
        }
      }

      expect(dibujadas).toBeGreaterThan(10);
      expect(sinValor).toEqual([]);
    });
  }
});
