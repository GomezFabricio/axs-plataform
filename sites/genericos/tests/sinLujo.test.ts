import { readFileSync, realpathSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Seccion, SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { anclaDe, TIPOS_DE_LUJO } from "@axs/cms-client/claves";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { alcanzadosDesde, archivosDe, fuenteDe, resolutorLocal } from "@axs/secciones/guardias";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaginaGenerica } from "@/components/PaginaGenerica";
import { REGISTRO_GENERICO } from "@/lib/registro";

/**
 * El lujo nunca llega a un molde genérico (CLAUDE.md y las reglas anti-IA, sección 5; D46 del molde de perfumerías): el video por
 * tramos, el canvas y la secuencia de cuadros son de las secciones de lujo del plan a medida. El paquete las saca por su propia
 * entrada, `@axs/secciones/lujo`, y esta aplicación no puede importarla, ni siquiera por otra entrada que la arrastre. Si un dato
 * corrupto trae una sección de lujo en el contenido de un sitio genérico, la página la deja afuera y dibuja el resto.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const ENTRADA_DE_LUJO = "@axs/secciones/lujo";
const CARPETAS = ["app", "components", "lib", "pruebas"];
const EXTENSIONES = [".ts", ".tsx", ".mts", ".mjs", ".js"];

/** Todos los archivos de la aplicación: sus carpetas y los de la raíz (`proxy.ts`, `next.config.ts`), sin los tests. */
function archivosDeLaAplicacion(): string[] {
  const deLaRaiz = ["proxy.ts", "next.config.ts", "eslint.config.mjs", "postcss.config.mjs"].map((archivo) => join(RAIZ, archivo));
  return [...CARPETAS.flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), EXTENSIONES)), ...deLaRaiz];
}

/** Cada módulo que nombra un archivo: `import` y `export ... from` (de valor o de tipo), `import()` y `require()`. */
function modulosQueNombra(codigo: string): string[] {
  const modulos: string[] = [];
  const recorrer = (nodo: ts.Node): void => {
    if ((ts.isImportDeclaration(nodo) || ts.isExportDeclaration(nodo)) && nodo.moduleSpecifier !== undefined && ts.isStringLiteral(nodo.moduleSpecifier)) {
      modulos.push(nodo.moduleSpecifier.text);
    }
    if (ts.isCallExpression(nodo)) {
      const [primero] = nodo.arguments;
      const esImportacion = nodo.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(nodo.expression) && nodo.expression.text === "require");
      if (esImportacion && primero !== undefined && ts.isStringLiteralLike(primero)) modulos.push(primero.text);
    }
    ts.forEachChild(nodo, recorrer);
  };
  recorrer(fuenteDe(codigo));
  return modulos;
}

/** Si un módulo es la entrada de lujo o un archivo de la carpeta del lujo del paquete. */
function esDeLujo(modulo: string): boolean {
  return modulo === ENTRADA_DE_LUJO || modulo.startsWith(`${ENTRADA_DE_LUJO}/`) || /secciones\/src\/lujo(\/|$)/.test(modulo);
}

/** Una pasarela armada como la manda el CMS, con dos productos del sitio de muestra. */
function pasarela(): SeccionDePasarelaDeProductos {
  const [primero, segundo] = seccionesDeMuestraDePerfumes.catalogo.productos;
  return {
    id: "pasarela-corrupta",
    tipo: "pasarelaDeProductos",
    variante: "escenario",
    titulo: "Cinco de la vitrina",
    nota: null,
    bajada: null,
    diapositivas: [
      { producto: primero!, material: "ambar-zarqa" },
      { producto: segundo!, material: "midad-noir" },
    ],
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?",
    textos: { consultar: "Consultar", anterior: "Ver el anterior", siguiente: "Ver el siguiente", pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro", verLaFicha: "Ver la ficha", indice: "Perfumes" },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("la aplicación genérica no importa el lujo", () => {
  const archivos = archivosDeLaAplicacion();

  it("hay archivos que mirar", () => {
    const relativos = archivos.map((archivo) => relative(RAIZ, archivo));
    expect(relativos).toContain("lib/registro.ts");
    expect(relativos).toContain("components/PaginaGenerica.tsx");
    expect(relativos).toContain("proxy.ts");
  });

  it("ningún archivo de la aplicación importa la entrada ./lujo del paquete", () => {
    const hallados = archivos.flatMap((archivo) =>
      modulosQueNombra(readFileSync(archivo, "utf8"))
        .filter(esDeLujo)
        .map((modulo) => `${relative(RAIZ, archivo)} importa «${modulo}»`),
    );

    expect(hallados).toEqual([]);
  });

  it("el detector ve un import de tipo, una reexportación, un import() y un require()", () => {
    expect(modulosQueNombra('import type { X } from "@axs/secciones/lujo";').filter(esDeLujo)).toHaveLength(1);
    expect(modulosQueNombra('export { crearRegistroDeLujo } from "@axs/secciones/lujo";').filter(esDeLujo)).toHaveLength(1);
    expect(modulosQueNombra('const m = await import("@axs/secciones/lujo");').filter(esDeLujo)).toHaveLength(1);
    expect(modulosQueNombra('const m = require("../../packages/secciones/src/lujo/registro");').filter(esDeLujo)).toHaveLength(1);
    expect(modulosQueNombra('import { Renderizador } from "@axs/secciones";').filter(esDeLujo)).toEqual([]);
  });

  it("lo que la aplicación importa del paquete no arrastra el lujo por otra entrada", () => {
    // El paquete no expone su `package.json`: se lo busca por la carpeta que pnpm enlaza.
    const paquete = realpathSync(join(RAIZ, "node_modules", "@axs", "secciones"));
    const { exports } = JSON.parse(readFileSync(join(paquete, "package.json"), "utf8")) as { exports: Record<string, string> };
    const entradas = new Set(
      archivos.flatMap((archivo) => modulosQueNombra(readFileSync(archivo, "utf8"))).filter((modulo) => modulo === "@axs/secciones" || modulo.startsWith("@axs/secciones/")),
    );
    const semillas = [...entradas].map((modulo) => {
      const archivo = exports[modulo === "@axs/secciones" ? "." : `./${modulo.slice("@axs/secciones/".length)}`];
      if (archivo === undefined) throw new Error(`«${modulo}» no es una entrada del paquete`);
      return archivo.replace(/^\.\//, "");
    });

    const alcanzados = [...alcanzadosDesde(paquete, semillas, resolutorLocal(paquete)).keys()];

    expect(semillas).toContain("src/index.ts");
    expect(alcanzados.filter((archivo) => archivo.startsWith("src/lujo/"))).toEqual([]);
  });

  it("REGISTRO_GENERICO no tiene ningún tipo de lujo", () => {
    const deLujo = Object.keys(REGISTRO_GENERICO).filter((tipo) => (TIPOS_DE_LUJO as readonly string[]).includes(tipo));

    expect(Object.keys(REGISTRO_GENERICO).length).toBeGreaterThan(5);
    expect(deLujo).toEqual([]);
  });

  it("un tipo de lujo en el contenido no se dibuja: la página deja la sección afuera y dibuja el resto", () => {
    const corrupta = pasarela();
    const secciones: Seccion[] = [...contenidoDeAcosta.secciones.slice(0, 1), corrupta, ...contenidoDeAcosta.secciones.slice(1)];
    const dibujar = () => renderToStaticMarkup(createElement(PaginaGenerica, { sitio: { ...contenidoDeAcosta, secciones } }));

    expect(dibujar).not.toThrow();
    const html = dibujar();
    expect(html).not.toContain(`id="${anclaDe(corrupta.tipo)}"`);
    expect(html).not.toContain(corrupta.textos.siguiente);
    expect(html).not.toContain("<video");
    for (const seccion of contenidoDeAcosta.secciones) expect(html, seccion.tipo).toContain(`id="${anclaDe(seccion.tipo)}"`);
  });

  it("la sección salteada queda en el registro del servidor con su tipo, sin datos del cliente", () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    const corrupta = pasarela();
    renderToStaticMarkup(createElement(PaginaGenerica, { sitio: { ...contenidoDeAcosta, secciones: [...contenidoDeAcosta.secciones, corrupta] } }));

    expect(errores).toHaveBeenCalledTimes(1);
    const mensaje = errores.mock.calls[0]!.map(String).join(" ");
    expect(mensaje).toContain("pasarelaDeProductos");
    const { ajustes } = contenidoDeAcosta;
    for (const dato of [ajustes.nombre, ajustes.datosDeContacto.whatsapp, ajustes.datosDeContacto.ubicacion, corrupta.id, corrupta.titulo!]) {
      expect(mensaje).not.toContain(dato);
    }
  });

  it("sin secciones de lujo no escribe nada en el registro", () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    renderToStaticMarkup(createElement(PaginaGenerica, { sitio: contenidoDeAcosta }));

    expect(errores).not.toHaveBeenCalled();
  });
});
