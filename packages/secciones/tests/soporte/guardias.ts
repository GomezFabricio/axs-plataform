/**
 * Los analizadores de las guardias de código que comparten el paquete y todo sitio que lo use: ningún texto visible
 * escrito, ningún color escrito y nada pesado en lo que llega al navegador. Viven acá, una sola vez, y los tests de
 * cada sitio los importan de `@axs/secciones/guardias` (no se publica nada: el paquete es privado y esta ruta solo
 * la usan tests). Un sitio nuevo escribe su `describe` con estas funciones y no copia ningún detector.
 *
 * Todas leen el código con el analizador de TypeScript (no con expresiones regulares, salvo el color) para no dar
 * falsos positivos con `=>` o con tipos genéricos.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import ts from "typescript";

/** Cada archivo (ruta completa) de una carpeta y sus subcarpetas con una de esas extensiones. */
export function archivosDe(carpeta: string, extensiones: readonly string[]): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosDe(ruta, extensiones);
    return extensiones.some((extension) => entrada.name.endsWith(extension)) ? [ruta] : [];
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Colores escritos
// ---------------------------------------------------------------------------------------------------------------

/**
 * Un color escrito: `#` con 3, 4, 6 u 8 dígitos hexadecimales; una función de color (`rgb(`, `rgba(`, `hsl(`, `hsla(`,
 * `oklch(`, `oklab(`, `lab(`, `lch(`, `hwb(`, `color(`); o los nombres `white` y `black` donde solo pueden ser un color:
 * - como valor entero de una cadena (`"white"`) o de una declaración de CSS (`color: white;`);
 * - dentro de un `color-mix(`, un degradé (`linear-gradient(`, `radial-gradient(`, `conic-gradient(` y sus `repeating-`) o
 *   un `drop-shadow(`, que aceptan un nivel de paréntesis adentro, el de un `var(--x)`;
 * - en un borde o una sombra: después de un largo o de un estilo de borde (`1px black`, `solid white`), o antes de un largo
 *   (`black 0 1px`).
 * Un `color-mix(` de variables no es un color escrito: mezcla dos de la paleta. `whiteSpace`, `text-white` y una frase con
 * «white» tampoco.
 */
export const COLOR_ESCRITO = new RegExp(
  [
    /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/.source,
    /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/.source,
    /(["'`])(?:white|black)\1/.source,
    /:[ \t]*(?:white|black)[ \t]*(?=[;!}])/.source,
    /\b(?:color-mix|(?:repeating-)?(?:linear|radial|conic)-gradient|drop-shadow)\((?:[^()]|\([^()]*\))*?\b(?:white|black)\b/.source,
    /(?:\d(?:px|rem|em|%)?|\b(?:solid|dashed|dotted|double|groove|ridge|inset|outset))[ \t]+(?:white|black)\b/.source,
    /\b(?:white|black)[ \t]+-?\d/.source,
  ].join("|"),
  "g",
);

/**
 * Los colores escritos de un código, cada uno como «<línea> <color>». Se busca en el código entero, no línea por línea, así
 * un `color-mix(` partido en varias líneas también se ve; la línea es la de donde empieza, y el color sale en una sola línea.
 */
export function coloresEscritosEn(codigo: string): string[] {
  return [...codigo.matchAll(COLOR_ESCRITO)].map((coincidencia) => {
    const linea = codigo.slice(0, coincidencia.index).split("\n").length;
    return `${linea} ${coincidencia[0].replace(/\s+/g, " ")}`;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Textos visibles escritos
// ---------------------------------------------------------------------------------------------------------------

const ATRIBUTOS_VISIBLES = new Set(["placeholder", "title", "alt"]);
const TIENE_LETRAS = /\p{L}/u;

/**
 * Los textos visibles escritos en un código TSX, sin espacios sobrantes: texto suelto entre etiquetas, una cadena
 * escrita dentro de las llaves de un hijo, y los atributos `placeholder`, `title` y `alt` con texto. Las etiquetas
 * de accesibilidad (`aria-label`) quedan permitidas (D36). Un texto sin letras (un punto, una coma) no cuenta.
 */
export function textosDe(codigo: string): string[] {
  const fuente = fuenteDe(codigo);
  const textos: string[] = [];

  function visitar(nodo: ts.Node): void {
    if (ts.isJsxText(nodo)) {
      const texto = nodo.getText(fuente).replace(/\s+/g, " ").trim();
      if (TIENE_LETRAS.test(texto)) textos.push(texto);
    } else if (ts.isJsxExpression(nodo) && (ts.isJsxElement(nodo.parent) || ts.isJsxFragment(nodo.parent))) {
      // `{"Hola"}` como hijo: un texto escrito con otra forma.
      const dentro = nodo.expression;
      if (dentro && (ts.isStringLiteral(dentro) || ts.isNoSubstitutionTemplateLiteral(dentro)) && TIENE_LETRAS.test(dentro.text)) {
        textos.push(dentro.text.trim());
      }
    } else if (ts.isJsxAttribute(nodo) && ATRIBUTOS_VISIBLES.has(nodo.name.getText(fuente))) {
      const valor = nodo.initializer;
      if (valor && ts.isStringLiteral(valor) && TIENE_LETRAS.test(valor.text)) textos.push(valor.text.trim());
    }
    ts.forEachChild(nodo, visitar);
  }
  visitar(fuente);
  return textos;
}

// ---------------------------------------------------------------------------------------------------------------
// Lo que llega al navegador
// ---------------------------------------------------------------------------------------------------------------

/** Lee un código como TSX. */
export function fuenteDe(codigo: string): ts.SourceFile {
  return ts.createSourceFile("archivo.tsx", codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

/** Lee un archivo (ruta completa). */
export function leer(archivo: string): ts.SourceFile {
  return fuenteDe(readFileSync(archivo, "utf8"));
}

/** Los módulos que el archivo importa como valor: un `import type` y los nombres con `type` se borran al compilar. */
export function importacionesDeValor(fuente: ts.SourceFile): string[] {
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

/** ¿El archivo empieza con `"use client"`? */
export function esDeCliente(fuente: ts.SourceFile): boolean {
  const primera = fuente.statements[0];
  return primera !== undefined && ts.isExpressionStatement(primera) && ts.isStringLiteral(primera.expression) && primera.expression.text === "use client";
}

/**
 * Cómo se resuelve un import local de un archivo (relativo a `raiz`): devuelve el archivo al que apunta, relativo a
 * `raiz`, o `undefined` si no es de ese código. `alias` suma el `@/` de un sitio (`@/lib/x` es `<raiz>/lib/x`).
 */
export function resolutorLocal(raiz: string, { alias = false }: { alias?: boolean } = {}) {
  return (desde: string, modulo: string): string | undefined => {
    const base = alias && modulo.startsWith("@/") ? join(raiz, modulo.slice(2)) : modulo.startsWith(".") ? resolve(dirname(join(raiz, desde)), modulo) : undefined;
    if (base === undefined) return undefined;
    for (const extension of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
      if (existsSync(base + extension)) return (base + extension).slice(raiz.length).replace(/^\//, "");
    }
    return undefined;
  };
}

/**
 * Cada archivo que llega al navegador, con el archivo semilla que lo trae. Las semillas son los archivos `"use client"`
 * y, si hace falta, las entradas livianas que los sitios importan desde fuera (`acciones`, `basicos`): sin
 * sembrarlas, nada las miraría. Sigue los imports de valor que `resolver` sabe resolver.
 */
export function alcanzadosDesde(raiz: string, semillas: readonly string[], resolver: (desde: string, modulo: string) => string | undefined): Map<string, string> {
  const alcanzados = new Map<string, string>();
  const pendientes: Array<[string, string]> = semillas.map((semilla) => [semilla, semilla]);
  while (pendientes.length > 0) {
    const [archivo, origen] = pendientes.pop()!;
    if (alcanzados.has(archivo)) continue;
    alcanzados.set(archivo, origen);
    for (const modulo of importacionesDeValor(leer(join(raiz, archivo)))) {
      const local = resolver(archivo, modulo);
      if (local !== undefined) pendientes.push([local, origen]);
    }
  }
  return alcanzados;
}

/** Los archivos de `carpetas` (relativas a `raiz`) que son de cliente, relativos a `raiz`. */
export function archivosDeCliente(raiz: string, carpetas: readonly string[]): string[] {
  return carpetas
    .flatMap((carpeta) => archivosDe(join(raiz, carpeta), [".ts", ".tsx"]))
    .map((ruta) => ruta.slice(raiz.length).replace(/^\//, ""))
    .filter((archivo) => esDeCliente(leer(join(raiz, archivo))));
}
