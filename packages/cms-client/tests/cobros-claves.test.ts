import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, expectTypeOf, it } from "vitest";
import * as barril from "../src/index";
import * as claves from "../src/catalogo/claves";
import type { ClaveDePlan } from "../src/cobros/claves";
import type { PlanDelMolde } from "../src/catalogo/moldes";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

/**
 * Cada módulo que `archivo` trae como valor (un `import type` se borra al compilar), con lo que importa de fuera del paquete.
 * Sigue las rutas relativas; lo que no es relativo (`zod`, `node:fs`) se junta aparte.
 */
function alcanzadosDesde(archivo: string): { archivos: Set<string>; deFuera: Set<string> } {
  const archivos = new Set<string>();
  const deFuera = new Set<string>();
  const pendientes = [archivo];
  while (pendientes.length > 0) {
    const actual = pendientes.pop()!;
    if (archivos.has(actual)) continue;
    archivos.add(actual);
    const fuente = ts.createSourceFile(actual, readFileSync(actual, "utf8"), ts.ScriptTarget.Latest, true);
    for (const sentencia of fuente.statements) {
      const modulo = ts.isImportDeclaration(sentencia)
        ? sentencia.importClause?.isTypeOnly
          ? undefined
          : sentencia.moduleSpecifier
        : ts.isExportDeclaration(sentencia) && !sentencia.isTypeOnly
          ? sentencia.moduleSpecifier
          : undefined;
      if (modulo === undefined || !ts.isStringLiteral(modulo)) continue;
      if (!modulo.text.startsWith(".")) {
        deFuera.add(modulo.text);
        continue;
      }
      const base = resolve(dirname(actual), modulo.text);
      const destino = [`${base}.ts`, join(base, "index.ts")].find((candidato) => existsSync(candidato));
      if (destino === undefined) throw new Error(`No se resuelve ${modulo.text} desde ${actual}`);
      pendientes.push(destino);
    }
  }
  return { archivos, deFuera };
}

describe("las claves de los cobros", () => {
  it("son las del diseño, en el orden del diseño", () => {
    expect(claves.CLAVES_DE_PLAN).toEqual(["generico", "aMedida"]);
    expect(claves.CLAVES_DE_EXTRA).toEqual(["seccionAdicional", "seccionNueva", "cargaDeContenido", "dominio", "productoDeLujo"]);
    expect(claves.PERIODICIDADES).toEqual(["mensual", "anual"]);
    expect(claves.RUTA_DEL_ARREPENTIMIENTO).toBe("/legales/arrepentimiento");
  });

  it("salen por la entrada liviana y por la principal, las mismas", () => {
    for (const nombre of ["CLAVES_DE_PLAN", "CLAVES_DE_EXTRA", "PERIODICIDADES", "RUTA_DEL_ARREPENTIMIENTO"] as const) {
      expect(claves[nombre]).toBeDefined();
      expect(barril[nombre]).toBe(claves[nombre]);
    }
  });

  it("el plan de un molde es la lista de claves de plan: una sola", () => {
    // Lo comprueba `tsc` sobre los tests: si `PlanDelMolde` volviera a escribirse aparte, dejaría de ser la misma unión.
    expectTypeOf<PlanDelMolde>().toEqualTypeOf<(typeof claves.CLAVES_DE_PLAN)[number]>();
    expectTypeOf<PlanDelMolde>().toEqualTypeOf<ClaveDePlan>();
  });

  it("`@axs/cms-client/claves` no importa zod", () => {
    const { exports } = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")) as { exports: Record<string, string> };
    const { archivos, deFuera } = alcanzadosDesde(join(RAIZ, exports["./claves"]!));
    // La guardia mira el archivo de las claves de los cobros: si no entrara, no probaría nada.
    expect([...archivos].some((archivo) => archivo.endsWith("cobros/claves.ts"))).toBe(true);
    expect([...deFuera]).toEqual([]);
  });
});
