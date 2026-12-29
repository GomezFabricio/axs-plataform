import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOLDE_SABRINA, TIPOS_DE_CATALOGO, TIPOS_DE_SABRINA, VARIANTES, anclaDe, esVarianteDe, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeSabrina, seccionesDeMuestra } from "@axs/cms-client/fixtures";
import { TOKENS_QUE_PONE_EL_SITIO, type ComponenteDeSeccion } from "@axs/secciones";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
import { paletaDe } from "@/lib/metadatos";
import { REGISTRO_DE_SABRINA } from "@/lib/registro";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

/**
 * Las variantes que suma el rediseño de los sitios (DP1 del rediseño) y que el molde de Sabrina no ofrece: Sabrina no cambia. Su
 * registro no las dibuja y el molde no las lista; las ofrece el de decants (tarea 5). Cada una sale de acá cuando el molde la pida.
 */
const DEL_REDISENO: Partial<Record<TipoDeSeccion, readonly string[]>> = { enlaces: ["conFoto"] };

/** Las variantes del catálogo de un tipo, sin las nuevas del rediseño: las que el molde de Sabrina ofrece y su registro dibuja. */
function variantesDeHoy(tipo: TipoDeSeccion): string[] {
  return VARIANTES[tipo].filter((variante) => !(DEL_REDISENO[tipo] ?? []).includes(variante));
}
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

  it("el molde de Sabrina ofrece galería, contenidos, cifras y enlaces, y cada variante tiene componente en su registro", () => {
    for (const tipo of ["galeria", "contenidos", "cifras", "enlaces"] as const) {
      expect(Object.keys(MOLDE_SABRINA.tipos), tipo).toContain(tipo);
      expect(MOLDE_SABRINA.tipos[tipo], tipo).toEqual(variantesDeHoy(tipo));
      for (const variante of variantesDeHoy(tipo)) {
        const componente = (REGISTRO_DE_SABRINA as Record<string, Record<string, unknown> | undefined>)[tipo]?.[variante];
        expect(typeof componente, `${tipo}.${variante}`).toBe("function");
      }
    }
  });

  it("el registro no trae ningún componente de una exclusiva de otro molde", () => {
    // El registro combina el de catálogo, que trae secciones que el molde de Sabrina no ofrece (la portada genérica
    // nunca va a estar en él, diseño, sección 12): el registro puede tener más que el molde. Lo que no puede traer es la
    // exclusiva de otro sitio. Toda clave es de catálogo o una exclusiva de Sabrina, y nada más.
    const ajenas = Object.keys(REGISTRO_DE_SABRINA).filter(
      (tipo) => !(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo) && !(TIPOS_DE_SABRINA as readonly string[]).includes(tipo),
    );

    expect(ajenas).toEqual([]);
    expect(Object.keys(REGISTRO_DE_SABRINA)).toEqual(expect.arrayContaining([...TIPOS_DE_SABRINA]));
  });

  it("toda variante del registro existe en las claves", () => {
    const desconocidas = Object.entries(REGISTRO_DE_SABRINA).flatMap(([tipo, variantes]) =>
      Object.keys(variantes ?? {})
        .filter((variante) => !esVarianteDe(tipo as TipoDeSeccion, variante))
        .map((variante) => `${tipo}.${variante}`),
    );

    expect(desconocidas).toEqual([]);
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
        // Sus exclusivas y las siete de siempre salen de su contenido; las que suma después (galería, contenidos, cifras y
        // enlaces) no están en él: salen de la muestra del catálogo.
        const deReferencia =
          contenidoDeSabrina.secciones.find((seccion) => seccion.tipo === tipo) ?? (seccionesDeMuestra as Record<string, Seccion>)[tipo];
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
