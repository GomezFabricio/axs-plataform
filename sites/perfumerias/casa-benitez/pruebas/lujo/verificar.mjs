#!/usr/bin/env node
/**
 * Corre antes de cada build del sitio: es el primer paso del script `build` (`node pruebas/lujo/verificar.mjs && next build`), así que
 * también lo corre el `Dockerfile`. Va dentro de `build` y no en un `prebuild` para no depender de que pnpm corra los scripts `pre` y
 * `post` (hoy lo hace, pero es el ajuste `enable-pre-post-scripts` y alguien puede apagarlo). Comprueba que `public/lujo/` tenga cada
 * archivo de `lib/lujo/material.sha256` con su misma suma (D68).
 *
 *   node pruebas/lujo/verificar.mjs [--sitio <carpeta del sitio>]
 *
 * El manifiesto le pone a cada dirección la versión de su contenido (`?v=`) y el navegador la guarda un año (`immutable`). Si se
 * construye después de `armarManifiesto.mjs` y antes de `traer.mjs`, el sitio serviría los bytes viejos con la dirección nueva, y esa
 * dirección quedaría envenenada en cada navegador aunque después se traiga el material. Si algo falta o tiene otra suma, sale con 1 y
 * el build no sigue. Sin material en el manifiesto (hasta la tarea 14) no hay nada que comprobar. `--sitio` es para los tests.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { compararConLasSumas, leerSumas } from "./material.mjs";

const SITIO_POR_OMISION = fileURLToPath(new URL("../..", import.meta.url));

export function verificar(sitio = SITIO_POR_OMISION) {
  const { sumas, malas } = leerSumas(readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8"));
  const faltas = malas.map((linea) => `material.sha256: una línea no tiene la forma «<suma>  <ruta>»: ${linea}`);
  const publico = join(sitio, "public", "lujo");
  if (sumas.length > 0 && !existsSync(publico)) faltas.push("public/lujo/: no existe");
  else faltas.push(...compararConLasSumas(publico, sumas, "public/lujo/"));
  return { faltas, archivos: sumas.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { sitio: { type: "string" } } });
  const { faltas, archivos } = verificar(values.sitio ?? SITIO_POR_OMISION);
  if (faltas.length > 0) {
    console.error(`El material de public/lujo/ no es el del manifiesto (${faltas.length}); el build no sigue:`);
    for (const falta of faltas) console.error(`- ${falta}`);
    console.error("Traelo con: pnpm --filter @axs/casa-benitez lujo:traer <carpeta del material>");
    process.exit(1);
  }
  console.log(archivos === 0 ? "El manifiesto no tiene material: no hay nada que verificar." : `El material de public/lujo/ es el del manifiesto: ${archivos} archivos.`);
}
