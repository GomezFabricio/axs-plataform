import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOLDES, TIPOS_DE_CATALOGO, TIPOS_DE_DECANTS, TIPOS_DE_LUJO, anclaDe, esVarianteDe, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeDecants, seccionesDeMuestraDeDecants, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { TOKENS_QUE_PONE_EL_SITIO, type ComponenteDeSeccion } from "@axs/secciones";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
import { paletaDe } from "@/lib/metadatos";
import { REGISTRO_DE_DECANTS } from "@/lib/registro";
import { estrellaDeDecants, pasarelaDeDecants } from "./soporte/lujo";

// Copiado de `sites/perfumerias/casa-benitez/tests/registro.test.ts` (D18, D36), con el molde de decants: sus tres exclusivas y el
// registro del lujo con el manifiesto del sitio (tarea 17), que el molde ofrece desde D4 del rediseño de los sitios.

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const MOLDE = MOLDES.decants;
type Variantes = Record<string, ComponenteDeSeccion<Seccion> | undefined>;
const REGISTRO = REGISTRO_DE_DECANTS as Record<string, Variantes | undefined>;

/** Las variables que pone el sitio y no la paleta: las de `TOKENS_QUE_PONE_EL_SITIO` y toda variable que declara `globals.css`. */
const DEL_SITIO = new Set([
  ...TOKENS_QUE_PONE_EL_SITIO,
  ...[...readFileSync(join(RAIZ, "app", "globals.css"), "utf8").matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((coincidencia) => coincidencia[1]!),
]);

/**
 * Las variantes del molde que todavía no tienen componente en el sitio (D13 del rediseño): la vitrina y los enlaces con foto llegan con
 * las tareas 10 y 12, y cada una sale de esta lista al llegar. La portada con giro llegó con la 8 y los giros de la pasarela con la 9.
 */
const AUN_SIN_COMPONENTE: Readonly<Record<string, readonly string[]>> = {
  catalogo: ["vitrina"],
  enlaces: ["conFoto"],
};

/** Las variantes de un tipo del molde que el registro del sitio tiene que dibujar hoy. */
function conComponente(tipo: string, variantes: readonly string[] | undefined): string[] {
  return (variantes ?? []).filter((variante) => !(AUN_SIN_COMPONENTE[tipo] ?? []).includes(variante));
}

/** Una sección de ejemplo por tipo: la del sitio de prueba y, para los tipos que no trae, la de la muestra de perfumes y las de lujo. */
const DE_REFERENCIA: Record<string, Seccion> = {
  ...(seccionesDeMuestraDePerfumes as unknown as Record<string, Seccion>),
  ...(seccionesDeMuestraDeDecants as unknown as Record<string, Seccion>),
  pasarelaDeProductos: pasarelaDeDecants(),
  productoEstrella: estrellaDeDecants(),
  ...Object.fromEntries(contenidoDeDecants.secciones.map((seccion) => [seccion.tipo, seccion])),
};

describe("registro del sitio de decants", () => {
  it("todo tipo y variante del molde decants tiene componente", () => {
    const sinComponente = Object.entries(MOLDE.tipos).flatMap(([tipo, variantes]) =>
      conComponente(tipo, variantes).filter((variante) => typeof REGISTRO[tipo]?.[variante] !== "function").map((variante) => `${tipo}.${variante}`),
    );

    expect(Object.keys(MOLDE.tipos).length).toBe(11);
    expect(sinComponente).toEqual([]);
  });

  it("el registro tiene las secciones de catálogo, las tres exclusivas de decants y las dos de lujo: ninguna de otro sitio", () => {
    const propias = [...TIPOS_DE_CATALOGO, ...TIPOS_DE_DECANTS, ...TIPOS_DE_LUJO] as readonly string[];
    const ajenas = Object.keys(REGISTRO).filter((tipo) => !propias.includes(tipo));

    expect(ajenas).toEqual([]);
    expect(TIPOS_DE_DECANTS.filter((tipo) => REGISTRO[tipo] === undefined)).toEqual([]);
    expect(TIPOS_DE_LUJO.filter((tipo) => REGISTRO[tipo] === undefined)).toEqual([]);
  });

  it("el molde decants ofrece las dos de lujo con su material, y el registro las dibuja con el manifiesto del sitio (D4 del rediseño)", () => {
    expect(Object.keys(MOLDE.tipos)).toEqual(expect.arrayContaining([...TIPOS_DE_LUJO]));
    for (const tipo of TIPOS_DE_LUJO) expect(MOLDE.material?.[tipo]?.length, tipo).toBeGreaterThan(0);
  });

  it("las anclas de las tres exclusivas son las del molde: el `id` de cada bloque en la página coincide con ellas", () => {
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
  // Toda paleta del molde se ve bien en todas sus secciones: con cada variante que el molde ofrece, piden solo variables que la paleta
  // define o que pone el sitio. Las de la paleta son las que el sitio pone en `<html>` (`estiloDeLaRaiz` con la clave, como el layout):
  // con ellas, las de la banda de estudio que piden la portada con giro y la pasarela de giros (D7).
  for (const clavePaleta of MOLDE.paletas) {
    it(`con la paleta ${clavePaleta}`, () => {
      const paleta = paletaDe({ paleta: clavePaleta });
      const definidas = new Set([...Object.keys(estiloDeLaRaiz(paleta, clavePaleta)).filter((clave) => clave.startsWith("--")), ...DEL_SITIO]);
      const ajustes = { ...contenidoDeDecants.ajustes, paleta: clavePaleta };

      const sinValor: string[] = [];
      let dibujadas = 0;
      for (const [tipo, variantes] of Object.entries(MOLDE.tipos)) {
        const deReferencia = DE_REFERENCIA[tipo];
        expect(deReferencia, tipo).toBeDefined();
        for (const variante of conComponente(tipo, variantes)) {
          const componente = REGISTRO[tipo]?.[variante];
          expect(componente, `${tipo}.${variante}`).toBeTypeOf("function");
          dibujadas += 1;
          const html = renderToStaticMarkup(createElement(componente!, { seccion: { ...deReferencia!, variante } as Seccion, ajustes }));
          expect(html, `${tipo}.${variante}`).toContain(`id="${anclaDe(tipo as TipoDeSeccion)}"`);
          const propias = new Set([...html.matchAll(/(--[a-z0-9-]+):/g)].map((coincidencia) => coincidencia[1]!));
          for (const [, variable] of html.matchAll(/var\((--[a-z0-9-]+)/g)) if (!definidas.has(variable!) && !propias.has(variable!)) sinValor.push(`${tipo}.${variante}: ${variable}`);
        }
      }

      expect(dibujadas).toBe(Object.entries(MOLDE.tipos).flatMap(([tipo, variantes]) => conComponente(tipo, variantes)).length);
      expect(sinValor).toEqual([]);
    });
  }
});
