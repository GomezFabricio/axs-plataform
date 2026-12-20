#!/usr/bin/env node
/**
 * Trae el material de lujo de Casa Benítez desde la carpeta compartida de Axs (diseño del molde de perfumerías, sección 12):
 *
 *   pnpm --filter @axs/casa-benitez lujo:traer <carpeta> [--sitio <carpeta del sitio>]
 *
 * Verifica cada archivo de `lib/lujo/material.sha256` contra su suma y, solo si todos coinciden, los copia a `public/lujo/`
 * (fuera de git). Si uno falta o tiene otra suma, sale con 1, los lista y no copia nada: el sitio nunca sirve un material que no es
 * el del manifiesto. Sin sumas (el manifiesto todavía vacío, hasta la tarea 14) no hay nada que traer. `--sitio` es para los tests.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { leerSumas, sumaDe } from "./material.mjs";

const SITIO_POR_OMISION = fileURLToPath(new URL("../..", import.meta.url));

export function traer(carpeta, sitio = SITIO_POR_OMISION) {
  // Con `pnpm --filter`, el script corre en la carpeta del sitio: una ruta relativa se lee desde donde se escribió el comando.
  const origen = resolve(process.env["INIT_CWD"] ?? process.cwd(), carpeta);
  const { sumas, malas } = leerSumas(readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8"));
  const faltas = malas.map((linea) => `material.sha256: una línea no tiene la forma «<suma>  <ruta>»: ${linea}`);
  for (const { suma, ruta } of sumas) {
    const archivo = join(origen, ruta);
    if (!existsSync(archivo)) faltas.push(`${ruta}: falta en ${origen}`);
    else if (sumaDe(readFileSync(archivo)) !== suma) faltas.push(`${ruta}: tiene otra suma que la del manifiesto`);
  }
  if (faltas.length > 0) return { faltas, copiados: 0 };
  const destino = join(sitio, "public", "lujo");
  for (const { ruta } of sumas) {
    mkdirSync(dirname(join(destino, ruta)), { recursive: true });
    copyFileSync(join(origen, ruta), join(destino, ruta));
  }
  return { faltas, copiados: sumas.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({ options: { sitio: { type: "string" } }, allowPositionals: true });
  const [carpeta] = positionals;
  if (carpeta === undefined) {
    console.error("Falta la carpeta del material: pnpm --filter @axs/casa-benitez lujo:traer <carpeta>");
    process.exit(2);
  }
  const { faltas, copiados } = traer(carpeta, values.sitio ?? SITIO_POR_OMISION);
  if (faltas.length > 0) {
    console.error(`No se copió nada (${faltas.length}):`);
    for (const falta of faltas) console.error(`- ${falta}`);
    process.exit(1);
  }
  console.log(copiados === 0 ? "El manifiesto no tiene material: no hay nada que traer." : `Material copiado a public/lujo/: ${copiados} archivos.`);
}
