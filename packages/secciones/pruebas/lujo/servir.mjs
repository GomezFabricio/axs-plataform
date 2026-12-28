#!/usr/bin/env node
/**
 * Sirve la página de prueba de las secciones de lujo con Vite (el de vitest: no es una dependencia nueva).
 *
 *   node packages/secciones/pruebas/lujo/servir.mjs [--puerto 3102] [--construida] [--material <carpeta>]
 *
 * Con `--construida` arma la página con `vite build` (en una carpeta temporal) y la sirve armada: hace falta para probar con la
 * red limitada a «Slow 3G», donde el servidor de desarrollo, con un pedido por módulo, no llega a cargarla.
 *
 * `/lujo/` sale de esta carpeta (el material de prueba está en `prueba/`) y `/muestrario/` de las fotos del sitio de muestra de la
 * aplicación genérica, las que nombran los productos de los fixtures. Con `--material`, `/lujo/material/` sale de esa carpeta (una
 * subcarpeta por clave con los nombres de DP6 del rediseño, fuera de git): la portada con giro la usa con
 * `?seccion=portada&giro=material`. La secuencia de prueba del producto estrella (`/lujo/prueba/secuencia/`) no está en disco: cada
 * cuadro se genera al pedirlo (`cuadroDePrueba`).
 */
import { createReadStream, existsSync, mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const AQUI = fileURLToPath(new URL(".", import.meta.url));
const PAQUETE = join(AQUI, "..", "..");
const MUESTRARIO = join(PAQUETE, "..", "..", "sites", "genericos", "public", "muestrario");
const TIPOS = { ".mp4": "video/mp4", ".webm": "video/webm", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };

const { values } = parseArgs({
  options: { puerto: { type: "string", default: "3102" }, construida: { type: "boolean", default: false }, material: { type: "string" } },
});
// Vite viene con vitest: se lo busca desde ahí.
const requerir = createRequire(createRequire(join(PAQUETE, "package.json")).resolve("vitest/package.json"));
const { build, createServer, preview } = await import(requerir.resolve("vite"));

/** Sirve una carpeta bajo un prefijo, con `Range` (Safari no reproduce un video sin él). */
function carpeta(prefijo, raiz) {
  return (pedido, respuesta, siguiente) => {
    if (!pedido.url?.startsWith(prefijo)) return siguiente();
    const ruta = normalize(join(raiz, decodeURIComponent(pedido.url.slice(prefijo.length).split("?")[0])));
    if (!ruta.startsWith(raiz) || !existsSync(ruta) || !statSync(ruta).isFile()) return siguiente();
    const { size } = statSync(ruta);
    const tipo = TIPOS[extname(ruta)] ?? "application/octet-stream";
    const rango = /bytes=(\d*)-(\d*)/.exec(pedido.headers.range ?? "");
    if (rango) {
      const inicio = rango[1] ? Number(rango[1]) : 0;
      const fin = rango[2] ? Number(rango[2]) : size - 1;
      respuesta.writeHead(206, { "Content-Type": tipo, "Content-Range": `bytes ${inicio}-${fin}/${size}`, "Accept-Ranges": "bytes", "Content-Length": fin - inicio + 1 });
      return createReadStream(ruta, { start: inicio, end: fin }).pipe(respuesta);
    }
    respuesta.writeHead(200, { "Content-Type": tipo, "Accept-Ranges": "bytes", "Content-Length": size });
    createReadStream(ruta).pipe(respuesta);
  };
}

/**
 * Cuántos cuadros tiene la secuencia de prueba en cada tamaño: los mismos que `tests/soporte/estrella.ts`. La larga (`larga-*`, para
 * `?cuadros=120`) tiene 120 en los dos tamaños, como la real, y sirve para ver la ventana del tope de memoria (D66).
 */
const CUADROS = { grande: { cantidad: 24, lado: 1080 }, chico: { cantidad: 18, lado: 720 }, "larga-grande": { cantidad: 120, lado: 1080 }, "larga-chico": { cantidad: 120, lado: 720 } };

/**
 * Un cuadro de la secuencia de prueba, en SVG: un fondo de un color que cambia de a poco de un cuadro al otro y un frasco de
 * rectángulos que gira (se angosta y se ensancha), así en el navegador se ve si el lienzo salta o recorta mal. El póster es el
 * primer cuadro grande, en 1440 y en 720.
 */
function cuadroDePrueba(nombre) {
  const poster = /^poster-(1440|720)\.svg$/.exec(nombre);
  const cuadro = /^((?:larga-)?(?:grande|chico))-(\d{2,3})\.svg$/.exec(nombre);
  if (!poster && !cuadro) return null;
  const lado = poster ? Number(poster[1]) : CUADROS[cuadro[1]].lado;
  const avance = poster ? 0 : Number(cuadro[2]) / (CUADROS[cuadro[1]].cantidad - 1);
  if (avance > 1) return null;
  const tono = 150 - avance * 120;
  const ancho = 0.16 + 0.12 * Math.abs(Math.cos(avance * Math.PI * 2));
  const x = (0.5 - ancho / 2) * lado;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">
<rect width="${lado}" height="${lado}" fill="hsl(${tono} 14% ${22 + avance * 10}%)"/>
<rect x="${x}" y="${lado * 0.34}" width="${ancho * lado}" height="${lado * 0.4}" rx="${lado * 0.02}" fill="hsl(${tono} 30% 70% / 0.85)"/>
<rect x="${lado * 0.46}" y="${lado * 0.27}" width="${lado * 0.08}" height="${lado * 0.07}" fill="hsl(40 30% 60%)"/>
</svg>`;
}

/** Sirve los cuadros de la secuencia de prueba. */
function secuenciaDePrueba(pedido, respuesta, siguiente) {
  const prefijo = "/lujo/prueba/secuencia/";
  if (!pedido.url?.startsWith(prefijo)) return siguiente();
  const svg = cuadroDePrueba(pedido.url.slice(prefijo.length).split("?")[0]);
  if (svg === null) return siguiente();
  respuesta.writeHead(200, { "Content-Type": "image/svg+xml", "Content-Length": Buffer.byteLength(svg), "Cache-Control": "max-age=3600" });
  respuesta.end(svg);
}

const material = {
  name: "material-de-prueba",
  configureServer(servidor) {
    servidor.middlewares.use(secuenciaDePrueba);
    if (values.material) servidor.middlewares.use(carpeta("/lujo/material/", resolve(values.material)));
    servidor.middlewares.use(carpeta("/lujo/", AQUI));
    servidor.middlewares.use(carpeta("/muestrario/", MUESTRARIO));
  },
  configurePreviewServer(servidor) {
    servidor.middlewares.use(secuenciaDePrueba);
    if (values.material) servidor.middlewares.use(carpeta("/lujo/material/", resolve(values.material)));
    servidor.middlewares.use(carpeta("/lujo/", AQUI));
    servidor.middlewares.use(carpeta("/muestrario/", MUESTRARIO));
  },
};
const configuracion = {
  root: AQUI,
  configFile: false,
  publicDir: false,
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@phosphor-icons/web": join(PAQUETE, "..", "..", "sites", "genericos", "node_modules", "@phosphor-icons", "web", "src"),
      // Lenis, el de la aplicación genérica (la misma versión exacta que el resto de los sitios), para `?lenis=si`.
      lenis: join(PAQUETE, "..", "..", "sites", "genericos", "node_modules", "lenis"),
    },
  },
  plugins: [material],
};
const puerto = { port: Number(values.puerto), strictPort: true, host: "127.0.0.1" };

if (values.construida) {
  const salida = mkdtempSync(join(tmpdir(), "lujo-"));
  // `"use client"` no significa nada fuera de Next: el aviso de cada archivo que lo lleva no se muestra.
  const sinDirectivas = (aviso, seguir) => (aviso.code === "MODULE_LEVEL_DIRECTIVE" ? undefined : seguir(aviso));
  await build({ ...configuracion, logLevel: "warn", build: { outDir: salida, emptyOutDir: true, rollupOptions: { onwarn: sinDirectivas } } });
  const servidor = await preview({ ...configuracion, build: { outDir: salida }, preview: puerto });
  servidor.printUrls();
  console.log(`Armada en ${salida} (borrala al terminar).`);
} else {
  const servidor = await createServer({ ...configuracion, server: puerto });
  await servidor.listen();
  servidor.printUrls();
}
