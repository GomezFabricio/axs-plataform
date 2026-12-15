import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Ningún componente de cliente del panel (`"use client"`) arrastra código de servidor al paquete del
 * navegador (H2 del preflight): ni `payload` (sí `payload/shared`, que es para el navegador), ni
 * `permisos/persona.ts`, ni `permisos/actorDeSistema.ts`. Se siguen las importaciones de valor de cada
 * archivo de cliente, archivo por archivo; las de solo tipos (`import type`) no llegan al navegador y no
 * cuentan.
 */

const RAIZ = path.resolve(import.meta.dirname, "../../../src");
const PANEL = path.join(RAIZ, "panel");
const PROHIBIDOS = [path.join(RAIZ, "permisos/persona.ts"), path.join(RAIZ, "permisos/actorDeSistema.ts")];
const PAQUETES_PROHIBIDOS = new Set(["payload"]);

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = path.join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(nombre) ? [ruta] : [];
  });
}

function esDeCliente(ruta: string): boolean {
  return /^\s*["']use client["']/.test(readFileSync(ruta, "utf8"));
}

/** Las importaciones de un archivo que llegan al código: sin las de solo tipos. */
function importacionesDeValor(ruta: string): string[] {
  const fuente = ts.createSourceFile(ruta, readFileSync(ruta, "utf8"), ts.ScriptTarget.Latest, true);
  const destinos: string[] = [];
  for (const sentencia of fuente.statements) {
    if (ts.isImportDeclaration(sentencia)) {
      const clausula = sentencia.importClause;
      if (clausula?.isTypeOnly) continue;
      const nombres = clausula?.namedBindings;
      const soloTiposConNombre =
        clausula !== undefined &&
        clausula.name === undefined &&
        nombres !== undefined &&
        ts.isNamedImports(nombres) &&
        nombres.elements.length > 0 &&
        nombres.elements.every((elemento) => elemento.isTypeOnly);
      if (!soloTiposConNombre) destinos.push((sentencia.moduleSpecifier as ts.StringLiteral).text);
    } else if (ts.isExportDeclaration(sentencia) && sentencia.moduleSpecifier && !sentencia.isTypeOnly) {
      destinos.push((sentencia.moduleSpecifier as ts.StringLiteral).text);
    }
  }
  return destinos;
}

function resolver(desde: string, destino: string): string | null {
  const base = destino.startsWith("@/") ? path.join(RAIZ, destino.slice(2)) : destino.startsWith(".") ? path.resolve(path.dirname(desde), destino) : null;
  if (base === null) return null;
  for (const candidato of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
    if (existsSync(candidato) && statSync(candidato).isFile()) return candidato;
  }
  throw new Error(`No se encontró ${destino} desde ${desde}`);
}

/** Todo lo que alcanza un archivo por importaciones de valor: archivos propios y paquetes. */
function alcance(inicio: string): { archivos: Set<string>; paquetes: Set<string> } {
  const vistos = new Set<string>();
  const paquetes = new Set<string>();
  const pendientes = [inicio];
  while (pendientes.length > 0) {
    const actual = pendientes.pop()!;
    if (vistos.has(actual)) continue;
    vistos.add(actual);
    for (const destino of importacionesDeValor(actual)) {
      const archivo = resolver(actual, destino);
      if (archivo === null) paquetes.add(destino);
      else pendientes.push(archivo);
    }
  }
  return { archivos: vistos, paquetes };
}

const DE_CLIENTE = archivos(PANEL).filter(esDeCliente);

describe("los componentes de cliente del panel", () => {
  it("incluyen los del menú lateral (si no, el control no los miraría)", () => {
    const nombres = DE_CLIENTE.map((ruta) => path.relative(PANEL, ruta));
    expect(nombres).toEqual(
      expect.arrayContaining([
        "componentes/MenuCliente.tsx",
        "componentes/SelectorDeEspacio.tsx",
        "componentes/Buscador.tsx",
        "componentes/CuentaDelMenu.tsx",
        "componentes/Desplegable.tsx",
        "vistas/FilaDeClienta.tsx",
      ]),
    );
  });

  it.each(DE_CLIENTE.map((ruta) => [path.relative(PANEL, ruta), ruta]))(
    "%s no llega a payload, persona.ts ni actorDeSistema.ts",
    (_nombre, ruta) => {
      const { archivos: alcanzados, paquetes } = alcance(ruta);

      expect(PROHIBIDOS.filter((prohibido) => alcanzados.has(prohibido)).map((prohibido) => path.relative(RAIZ, prohibido))).toEqual([]);
      expect([...paquetes].filter((paquete) => PAQUETES_PROHIBIDOS.has(paquete))).toEqual([]);
    },
  );
});

describe("el control de importaciones", () => {
  it("ve la cadena hasta payload desde el módulo de servidor del espacio", () => {
    const { archivos: alcanzados, paquetes } = alcance(path.join(PANEL, "espacio.ts"));

    expect(alcanzados.has(path.join(RAIZ, "permisos/persona.ts"))).toBe(true);
    expect(paquetes.has("payload")).toBe(true);
  });
});
