import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Lo que un componente de cliente importa viaja al navegador. Las entradas principales de `@axs/cms-client`
 * (que arrastra Zod y el cliente HTTP) y de `@axs/secciones` (el renderizador y las paletas) no pueden
 * llegar a un archivo `"use client"` ni a nada que él importe: los componentes de cliente usan las rutas
 * livianas (`@axs/cms-client/claves`, `@axs/secciones/acciones`) y los tipos con `import type`, que se borran.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const ENTRADAS_PESADAS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);

function archivosTsx(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosTsx(ruta);
    return /\.tsx?$/.test(entrada.name) ? [ruta] : [];
  });
}

function leer(archivo: string): ts.SourceFile {
  return ts.createSourceFile(archivo, readFileSync(join(RAIZ, archivo), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

/** Los módulos que el archivo importa como valor: un `import type` y los nombres con `type` se borran al compilar. */
function importacionesDeValor(fuente: ts.SourceFile): string[] {
  const modulos: string[] = [];
  for (const sentencia of fuente.statements) {
    if (!ts.isImportDeclaration(sentencia) || !ts.isStringLiteral(sentencia.moduleSpecifier)) continue;
    const clausula = sentencia.importClause;
    if (clausula?.isTypeOnly) continue;
    const nombres = clausula?.namedBindings;
    const soloTipos =
      clausula !== undefined &&
      clausula.name === undefined &&
      nombres !== undefined &&
      ts.isNamedImports(nombres) &&
      nombres.elements.every((elemento) => elemento.isTypeOnly);
    if (!soloTipos) modulos.push(sentencia.moduleSpecifier.text);
  }
  // Un `export ... from` también arrastra el módulo.
  for (const sentencia of fuente.statements) {
    if (ts.isExportDeclaration(sentencia) && !sentencia.isTypeOnly && sentencia.moduleSpecifier && ts.isStringLiteral(sentencia.moduleSpecifier)) {
      modulos.push(sentencia.moduleSpecifier.text);
    }
  }
  return modulos;
}

function esDeCliente(fuente: ts.SourceFile): boolean {
  const primera = fuente.statements[0];
  return primera !== undefined && ts.isExpressionStatement(primera) && ts.isStringLiteral(primera.expression) && primera.expression.text === "use client";
}

/** El archivo del sitio al que apunta un import local (`./Icono`, `@/lib/enlaces`), o `undefined` si no es del sitio. */
function resolverLocal(desde: string, modulo: string): string | undefined {
  const base = modulo.startsWith("@/") ? join(RAIZ, modulo.slice(2)) : modulo.startsWith(".") ? resolve(dirname(join(RAIZ, desde)), modulo) : undefined;
  if (base === undefined) return undefined;
  for (const extension of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    if (existsSync(base + extension)) return (base + extension).slice(RAIZ.length).replace(/^\//, "");
  }
  return undefined;
}

/** Cada archivo que llega al navegador desde uno de cliente, con el archivo de cliente que lo trae. */
function alcanzadosPorElCliente(): Map<string, string> {
  const alcanzados = new Map<string, string>();
  const pendientes: Array<[string, string]> = [];
  for (const archivo of ["components", "lib", "app"].flatMap(archivosTsx)) {
    if (esDeCliente(leer(archivo))) pendientes.push([archivo, archivo]);
  }
  while (pendientes.length > 0) {
    const [archivo, origen] = pendientes.pop()!;
    if (alcanzados.has(archivo)) continue;
    alcanzados.set(archivo, origen);
    for (const modulo of importacionesDeValor(leer(archivo))) {
      const local = resolverLocal(archivo, modulo);
      if (local !== undefined) pendientes.push([local, origen]);
    }
  }
  return alcanzados;
}

describe("lo que llega al navegador", () => {
  const alcanzados = alcanzadosPorElCliente();

  it("hay componentes de cliente que mirar", () => {
    expect([...alcanzados.values()]).toContain("components/Hero.tsx");
    expect(alcanzados.has("lib/enlaces.ts")).toBe(true);
  });

  it("ningún archivo que llega al cliente importa las entradas pesadas como valor", () => {
    const pesadas = [...alcanzados].flatMap(([archivo, origen]) =>
      importacionesDeValor(leer(archivo))
        .filter((modulo) => ENTRADAS_PESADAS.has(modulo))
        .map((modulo) => `${archivo} (desde ${origen}) importa «${modulo}»`),
    );

    expect(pesadas).toEqual([]);
  });

  it("el detector ve un import de valor y deja pasar los de tipo", () => {
    const fuente = (codigo: string) => ts.createSourceFile("a.tsx", codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

    expect(importacionesDeValor(fuente('import { anclaDe, type Seccion } from "@axs/cms-client";'))).toEqual(["@axs/cms-client"]);
    expect(importacionesDeValor(fuente('import type { Seccion } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { type Seccion, type Ajustes } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { anclaDe } from "@axs/cms-client/claves";'))).toEqual(["@axs/cms-client/claves"]);
  });
});
