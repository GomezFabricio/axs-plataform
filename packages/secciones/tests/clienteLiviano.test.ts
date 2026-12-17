import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Lo que un componente de cliente importa viaja al navegador (la misma regla que vigila el sitio, ahora para los
 * componentes que viven en el paquete). Un archivo `"use client"` del paquete, y nada de lo que él importa, puede
 * arrastrar la entrada principal de `@axs/cms-client` (Zod y el cliente HTTP), `zod`, ni la parte pesada del
 * propio paquete (su entrada principal, el renderizador y las paletas): usa `@axs/cms-client/claves`, los
 * archivos livianos (`acciones`, `archivos`, `basicos`) y los tipos con `import type`, que se borran al compilar.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const MODULOS_PESADOS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);
/** Archivos y carpetas del paquete que un componente de cliente no puede traer. */
const LOCALES_PESADOS = ["src/index.ts", "src/renderizador/", "src/paletas/", "src/catalogo/registro.ts"];

function archivosDe(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosDe(ruta);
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

/** El archivo del paquete al que apunta un import relativo, o `undefined` si no es del paquete. */
function resolverLocal(desde: string, modulo: string): string | undefined {
  if (!modulo.startsWith(".")) return undefined;
  const base = resolve(dirname(join(RAIZ, desde)), modulo);
  for (const extension of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    if (existsSync(base + extension)) return relative(RAIZ, base + extension);
  }
  return undefined;
}

/** Cada archivo que llega al navegador desde uno de cliente, con el archivo de cliente que lo trae. */
function alcanzadosPorElCliente(): Map<string, string> {
  const alcanzados = new Map<string, string>();
  const pendientes: Array<[string, string]> = [];
  for (const archivo of archivosDe("src")) {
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

describe("lo que llega al navegador desde el paquete", () => {
  const alcanzados = alcanzadosPorElCliente();

  it("hay componentes de cliente que mirar", () => {
    const origenes = new Set(alcanzados.values());
    expect(origenes).toContain("src/basicos/Reveal.tsx");
    expect(origenes).toContain("src/catalogo/contacto/Formulario.tsx");
    expect(origenes).toContain("src/catalogo/faq/Acordeon.tsx");
    // Lo liviano que usan los de cliente tiene que estar dentro de lo que se mira.
    expect(alcanzados.has("src/enlaces.ts")).toBe(true);
    expect(alcanzados.has("src/basicos/Icono.tsx")).toBe(true);
  });

  it("ningún archivo que llega al cliente importa una entrada pesada como valor", () => {
    const pesadas = [...alcanzados].flatMap(([archivo, origen]) => {
      const fuente = leer(archivo);
      return importacionesDeValor(fuente).flatMap((modulo) => {
        const local = resolverLocal(archivo, modulo);
        const esPesado = MODULOS_PESADOS.has(modulo) || (local !== undefined && LOCALES_PESADOS.some((pesado) => local === pesado || (pesado.endsWith("/") && local.startsWith(pesado))));
        return esPesado ? [`${archivo} (desde ${origen}) importa «${modulo}»`] : [];
      });
    });

    expect(pesadas).toEqual([]);
  });

  it("el detector ve un import de valor y deja pasar los de tipo", () => {
    const fuente = (codigo: string) => ts.createSourceFile("a.tsx", codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

    expect(importacionesDeValor(fuente('import { anclaDe, type Seccion } from "@axs/cms-client";'))).toEqual(["@axs/cms-client"]);
    expect(importacionesDeValor(fuente('import type { Seccion } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { type Seccion, type Ajustes } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { anclaDe } from "@axs/cms-client/claves";'))).toEqual(["@axs/cms-client/claves"]);
    expect(importacionesDeValor(fuente('export * from "./otro";'))).toEqual(["./otro"]);
  });
});
