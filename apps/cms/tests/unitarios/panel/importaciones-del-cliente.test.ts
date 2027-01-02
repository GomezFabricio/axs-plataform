import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Ningún componente de cliente del panel (`"use client"`) arrastra código de servidor al paquete del
 * navegador (H2 del preflight): ni `payload` (sí `payload/shared`, que es para el navegador), ni
 * `permisos/persona.ts`, ni `permisos/actorDeSistema.ts` (ni otra ruta de `payload`). Tampoco Zod, que
 * es de los contratos del servidor y pesa en el navegador (la regla del cliente liviano, D84): un
 * componente que necesita el catálogo importa las rutas livianas (`@axs/cms-client/claves`,
 * `@axs/cms-client/moldes`, `@axs/secciones/paletas`), no la entrada completa. Se siguen las
 * importaciones de valor de cada archivo de cliente, archivo por archivo, también dentro de los paquetes
 * del workspace (`@axs/*`, por los `exports` de su `package.json`); las de solo tipos (`import type`) no
 * llegan al navegador y no cuentan.
 */

const RAIZ = path.resolve(import.meta.dirname, "../../../src");
const PANEL = path.join(RAIZ, "panel");
const PAQUETES_DEL_WORKSPACE = path.resolve(RAIZ, "../../../packages");
const PROHIBIDOS = [path.join(RAIZ, "permisos/persona.ts"), path.join(RAIZ, "permisos/actorDeSistema.ts")];

/**
 * `payload` y cualquier ruta suya, salvo `payload/shared` (la que Payload publica para el navegador), y
 * `zod` con cualquier ruta suya.
 */
function esPaqueteProhibido(especificador: string): boolean {
  if (especificador === "zod" || especificador.startsWith("zod/")) return true;
  return especificador === "payload" || (especificador.startsWith("payload/") && especificador !== "payload/shared");
}

/** `@axs/<paquete>/<ruta>` al archivo que nombra el `exports` de ese paquete; `null` si no es del workspace. */
function archivoDelWorkspace(especificador: string): string | null {
  const partes = /^@axs\/([^/]+)(\/.*)?$/.exec(especificador);
  if (partes === null) return null;
  const carpeta = path.join(PAQUETES_DEL_WORKSPACE, partes[1]!);
  const { exports } = JSON.parse(readFileSync(path.join(carpeta, "package.json"), "utf8")) as { exports: Record<string, string> };
  const destino = exports[`.${partes[2] ?? ""}`];
  if (destino === undefined) throw new Error(`${especificador} no está en los exports de su paquete`);
  return path.join(carpeta, destino);
}

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = path.join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(nombre) ? [ruta] : [];
  });
}

/** El archivo abre con la directiva `"use client"` (los comentarios de antes no cuentan: son trivia). */
function esDeCliente(texto: string): boolean {
  const fuente = ts.createSourceFile("archivo.tsx", texto, ts.ScriptTarget.Latest, false);
  const primera = fuente.statements[0];
  return (
    primera !== undefined &&
    ts.isExpressionStatement(primera) &&
    ts.isStringLiteral(primera.expression) &&
    primera.expression.text === "use client"
  );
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
  const base = destino.startsWith("@/")
    ? path.join(RAIZ, destino.slice(2))
    : destino.startsWith(".")
      ? path.resolve(path.dirname(desde), destino)
      : archivoDelWorkspace(destino);
  if (base === null) return null;
  for (const candidato of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
    if (existsSync(candidato) && statSync(candidato).isFile()) return candidato;
  }
  throw new Error(`No se encontró ${destino} desde ${desde}`);
}

/** Todo lo que alcanza un archivo por importaciones de valor: archivos propios y del workspace, y paquetes de afuera. */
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

const DE_CLIENTE = archivos(PANEL).filter((ruta) => esDeCliente(readFileSync(ruta, "utf8")));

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
        "campos/ElegirPaleta.tsx",
        "campos/ElegirIcono.tsx",
      ]),
    );
  });

  it.each(DE_CLIENTE.map((ruta) => [path.relative(PANEL, ruta), ruta]))(
    "%s no llega a payload, persona.ts, actorDeSistema.ts ni Zod",
    (_nombre, ruta) => {
      const { archivos: alcanzados, paquetes } = alcance(ruta);

      expect(PROHIBIDOS.filter((prohibido) => alcanzados.has(prohibido)).map((prohibido) => path.relative(RAIZ, prohibido))).toEqual([]);
      expect([...paquetes].filter(esPaqueteProhibido)).toEqual([]);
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

describe("el control dentro de los paquetes del workspace", () => {
  it("ve Zod detrás de la entrada completa de @axs/cms-client y no detrás de sus rutas livianas", () => {
    const llega = (especificador: string): boolean => [...alcance(archivoDelWorkspace(especificador)!).paquetes].some(esPaqueteProhibido);

    expect(llega("@axs/cms-client")).toBe(true);
    expect(llega("@axs/cms-client/claves")).toBe(false);
    expect(llega("@axs/cms-client/moldes")).toBe(false);
    expect(llega("@axs/secciones/paletas")).toBe(false);
  });
});

describe("cómo reconoce el control lo que mira", () => {
  it("reconoce la directiva de cliente aunque el archivo empiece con comentarios", () => {
    expect(esDeCliente('"use client";\nexport const a = 1;')).toBe(true);
    expect(esDeCliente('// Un comentario.\n/* Otro. */\n"use client";\nexport const a = 1;')).toBe(true);
  });

  it("un archivo sin la directiva, o con el texto en otro lugar, no es de cliente", () => {
    expect(esDeCliente('import x from "y";\n"use client";')).toBe(false);
    expect(esDeCliente('export const texto = "use client";')).toBe(false);
  });

  it("prohíbe payload y cualquier ruta de payload salvo payload/shared", () => {
    expect(esPaqueteProhibido("payload")).toBe(true);
    expect(esPaqueteProhibido("payload/node")).toBe(true);
    expect(esPaqueteProhibido("payload/i18n/es")).toBe(true);
    expect(esPaqueteProhibido("payload/shared")).toBe(false);
    expect(esPaqueteProhibido("@payloadcms/ui")).toBe(false);
    expect(esPaqueteProhibido("payloadish")).toBe(false);
    expect(esPaqueteProhibido("zod")).toBe(true);
    expect(esPaqueteProhibido("zod/mini")).toBe(true);
  });
});
