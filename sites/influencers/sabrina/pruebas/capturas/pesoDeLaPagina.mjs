#!/usr/bin/env node
/**
 * Cuánto JavaScript carga la portada de un build de Next (el «First Load JS» que la salida de Turbopack ya no
 * imprime) y si algún archivo trae el código de Zod:
 *
 *   node pesoDeLaPagina.mjs <carpeta del sitio con su .next>
 *
 * Lee `.next/server/app/index.html`, suma el tamaño y el tamaño comprimido (gzip) de los archivos de
 * `/_next/static/` que la página pide con `<script src>`, y cuenta las apariciones de las cadenas de error que
 * Zod trae en su código (`ZodError`, `invalid_type`). Un componente de cliente que importe la entrada principal de
 * `@axs/cms-client` hace subir las dos cosas (D84).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const [carpeta] = process.argv.slice(2);
if (!carpeta) {
  console.error("Falta la carpeta del sitio (la que tiene .next).");
  process.exit(2);
}
const html = readFileSync(join(carpeta, ".next/server/app/index.html"), "utf8");
const archivos = [...new Set([...html.matchAll(/<script[^>]*\ssrc="(\/_next\/static\/[^"]+)"/g)].map((coincidencia) => coincidencia[1]))].filter((ruta) => !ruta.endsWith("nomodule"));
let bruto = 0;
let comprimido = 0;
let conZod = 0;
for (const ruta of archivos) {
  const contenido = readFileSync(join(carpeta, ".next", ruta.replace("/_next/", "")));
  bruto += contenido.length;
  comprimido += gzipSync(contenido).length;
  const texto = contenido.toString("utf8");
  conZod += (texto.match(/ZodError|invalid_type/g) ?? []).length;
}
console.log(
  `${archivos.length} archivos de JavaScript; ${(bruto / 1024).toFixed(1)} KB, ${(comprimido / 1024).toFixed(1)} KB comprimidos; apariciones de ZodError e invalid_type: ${conZod}`,
);
