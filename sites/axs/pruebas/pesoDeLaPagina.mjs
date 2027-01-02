#!/usr/bin/env node
/**
 * Cuánto JavaScript carga cada página de un build de la vidriera (el «First Load JS» que la salida de Turbopack ya no imprime), si algún
 * archivo trae el código de Zod y si trae Framer Motion. Adaptado de `sites/influencers/sabrina/pruebas/capturas/pesoDeLaPagina.mjs`
 * (que mide solo la portada) a cada ruta (sección 17 del diseño, tarea 15):
 *
 *   node pesoDeLaPagina.mjs <carpeta del sitio con su .next> [ruta...] [--archivos] [--hasta <KB comprimidos>]
 *
 * Sin rutas mide `/`. Por cada ruta lee su HTML armado al construir (`.next/server/app/index.html` para `/`, `<ruta>.html` para las
 * demás), suma el tamaño y el tamaño comprimido (gzip) de los archivos de `/_next/static/` que la página pide con `<script src>` (los
 * mismos que contaba el de Sabrina, así las cifras se comparan) y cuenta en ellos:
 * - las cadenas de error de Zod (`ZodError`, `invalid_type`): un componente de cliente que importa la entrada principal de
 *   `@axs/cms-client` las hace subir (D84);
 * - las de Framer Motion (`framerAppearId`, `data-framer-appear-id`, que el paquete escribe para las animaciones de entrada): el `Reveal`
 *   del paquete lo trae (D41, D49, D56).
 *
 * `--archivos` lista cada archivo con su peso comprimido y si trae Framer Motion o Zod. `--hasta` sale con 1 si alguna ruta pasa de esos
 * KB comprimidos o trae Zod, diciendo cuál y por cuánto; sin `--hasta`, sale con 0 si pudo medir.
 *
 * `medirLaRuta` es la misma medición para los tests: `tests/pesoDelInicio.test.ts` la usa para cuidar el presupuesto del inicio (D117 a,
 * D123), así el número del test y el de este script no pueden discrepar.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";

const ZOD = /ZodError|invalid_type/g;
const FRAMER_MOTION = /framerAppearId|data-framer-appear-id/g;

/** El HTML armado al construir de una ruta. Lanza si no está: sin build, o una página que no se arma al construir. */
function htmlDe(carpeta, ruta) {
  const nombre = ruta === "/" ? "index" : ruta.replace(/^\/+|\/+$/g, "");
  const archivo = join(carpeta, ".next", "server", "app", `${nombre}.html`);
  if (!existsSync(archivo)) throw new Error(`${ruta}: no hay ${archivo}. ¿Se construyó el sitio? ¿La página se arma al construir?`);
  return readFileSync(archivo, "utf8");
}

/**
 * Lo que pesa el JavaScript de una ruta de un build: los archivos de `/_next/static/` que su HTML pide con `<script src>`, con su peso y su
 * peso comprimido (gzip) en bytes, las apariciones de Zod y si alguno trae Framer Motion.
 */
export function medirLaRuta(carpeta, ruta) {
  const html = htmlDe(carpeta, ruta);
  const pedidos = [...new Set([...html.matchAll(/<script[^>]*\ssrc="(\/_next\/static\/[^"]+)"/g)].map((coincidencia) => coincidencia[1]))].filter(
    (direccion) => !direccion.endsWith("nomodule"),
  );
  const archivos = pedidos.map((direccion) => {
    const contenido = readFileSync(join(carpeta, ".next", direccion.replace("/_next/", "")));
    const texto = contenido.toString("utf8");
    return {
      direccion,
      bruto: contenido.length,
      comprimido: gzipSync(contenido).length,
      zod: (texto.match(ZOD) ?? []).length,
      framerMotion: (texto.match(FRAMER_MOTION) ?? []).length > 0,
    };
  });
  const suma = (campo) => archivos.reduce((total, archivo) => total + archivo[campo], 0);
  return { ruta, archivos, bruto: suma("bruto"), comprimido: suma("comprimido"), zod: suma("zod"), framerMotion: archivos.some((archivo) => archivo.framerMotion) };
}

const kb = (bytes) => (bytes / 1024).toFixed(1);

function principal() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { archivos: { type: "boolean", default: false }, hasta: { type: "string" } } });
  const [carpeta, ...rutas] = positionals;
  if (!carpeta) {
    console.error("Falta la carpeta del sitio (la que tiene .next).");
    process.exit(2);
  }
  const hasta = values.hasta === undefined ? null : Number(values.hasta);
  if (hasta !== null && !(hasta > 0)) {
    console.error(`--hasta tiene que ser un número de KB mayor que cero, no «${values.hasta}».`);
    process.exit(2);
  }
  const fallas = [];
  for (const ruta of rutas.length === 0 ? ["/"] : rutas) {
    let medida;
    try {
      medida = medirLaRuta(carpeta, ruta);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(2);
    }
    console.log(
      `${ruta}: ${medida.archivos.length} archivos de JavaScript; ${kb(medida.bruto)} KB, ${kb(medida.comprimido)} KB comprimidos; ` +
        `apariciones de ZodError e invalid_type: ${medida.zod}; Framer Motion: ${medida.framerMotion ? "sí" : "no"}`,
    );
    if (values.archivos) {
      for (const archivo of medida.archivos) {
        const marcas = [archivo.framerMotion ? "Framer Motion" : "", archivo.zod > 0 ? "Zod" : ""].filter(Boolean).join(", ");
        console.log(`  ${archivo.direccion}  ${kb(archivo.comprimido)} KB comprimidos${marcas ? `  (${marcas})` : ""}`);
      }
    }
    if (hasta !== null && medida.comprimido / 1024 > hasta) fallas.push(`${ruta} pasa el presupuesto por ${kb(medida.comprimido - hasta * 1024)} KB comprimidos (${kb(medida.comprimido)} de ${hasta}).`);
    if (hasta !== null && medida.zod > 0) fallas.push(`${ruta} trae Zod (${medida.zod} apariciones).`);
  }
  if (fallas.length > 0) {
    for (const falla of fallas) console.error(falla);
    process.exit(1);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) principal();
