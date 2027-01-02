#!/usr/bin/env node
/**
 * Arma el manifiesto del material de lujo del sitio de decants a partir de la carpeta del material (diseño del sitio de decants,
 * sección 18; copiado de `sites/perfumerias/casa-benitez/pruebas/lujo/armarManifiesto.mjs`, D18 y D36, con el cuadro de inicio
 * opcional de cada diapositiva, y el material de giro de DP6 del rediseño de los sitios):
 *
 *   node pruebas/lujo/armarManifiesto.mjs <carpeta> [--sitio <carpeta del sitio>]
 *
 * Comprueba nombres, cantidad de cuadros, tamaños y presupuestos (`material.mjs`). Si todo cumple, escribe `lib/lujo/manifiesto.ts`
 * (cada clave con sus rutas relativas a `/lujo/`, cada una con los primeros caracteres de su suma como versión; `inicio` solo en las
 * diapositivas que traen su cuadro de inicio; `tipo: "giro"` en las subcarpetas con los ocho archivos de un giro) y
 * `lib/lujo/material.sha256` (la suma de cada archivo, que verifica `traer.mjs`). Si algo no cumple, sale con 1, lista las faltas y
 * no escribe nada. `--sitio` es para los tests: por omisión, la carpeta del sitio que tiene este script.
 *
 * El test `tests/manifiesto.test.ts` comprueba después que cada clave del manifiesto esté en la lista del molde de su tipo (la portada o
 * la pasarela de productos).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { revisarCarpeta, sumasComoTexto } from "./material.mjs";

const SITIO_POR_OMISION = fileURLToPath(new URL("../..", import.meta.url));

/** El manifiesto como módulo de TypeScript, ordenado por clave. */
export function manifiestoComoModulo(manifiesto) {
  return [
    "// Lo escribe `pruebas/lujo/armarManifiesto.mjs` a partir de la carpeta del material: no se edita a mano (diseño, sección 12).",
    'import type { ManifiestoDeLujo } from "@axs/secciones/lujo";',
    "",
    `export const MANIFIESTO: ManifiestoDeLujo = ${JSON.stringify(manifiesto, null, 2)};`,
    "",
  ].join("\n");
}

export function armarManifiesto(carpeta, sitio = SITIO_POR_OMISION) {
  // Con `pnpm --filter`, el script corre en la carpeta del sitio: una ruta relativa se lee desde donde se escribió el comando.
  const { faltas, manifiesto, sumas } = revisarCarpeta(resolve(process.env["INIT_CWD"] ?? process.cwd(), carpeta));
  if (faltas.length > 0) return { faltas };
  const destino = join(sitio, "lib", "lujo");
  mkdirSync(destino, { recursive: true });
  writeFileSync(join(destino, "manifiesto.ts"), manifiestoComoModulo(manifiesto));
  writeFileSync(join(destino, "material.sha256"), sumasComoTexto(sumas));
  return { faltas, claves: Object.keys(manifiesto), archivos: sumas.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({ options: { sitio: { type: "string" } }, allowPositionals: true });
  const [carpeta] = positionals;
  if (carpeta === undefined) {
    console.error("Falta la carpeta del material: node pruebas/lujo/armarManifiesto.mjs <carpeta>");
    process.exit(2);
  }
  const resultado = armarManifiesto(carpeta, values.sitio ?? SITIO_POR_OMISION);
  if (resultado.faltas.length > 0) {
    console.error(`El material no cumple (${resultado.faltas.length}):`);
    for (const falta of resultado.faltas) console.error(`- ${falta}`);
    process.exit(1);
  }
  console.log(`Manifiesto escrito: ${resultado.claves.join(", ")} (${resultado.archivos} archivos).`);
}
