#!/usr/bin/env node
/**
 * Sirve la página de prueba de la pasarela con Vite (el de vitest: no es una dependencia nueva).
 *
 *   node packages/secciones/pruebas/lujo/servir.mjs [--puerto 3102] [--construida]
 *
 * Con `--construida` arma la página con `vite build` (en una carpeta temporal) y la sirve armada: hace falta para probar con la
 * red limitada a «Slow 3G», donde el servidor de desarrollo, con un pedido por módulo, no llega a cargarla.
 *
 * `/lujo/` sale de esta carpeta (el material de prueba está en `prueba/`) y `/muestrario/` de las fotos del sitio de muestra de la
 * aplicación genérica, las que nombran los productos de los fixtures.
 */
import { createReadStream, existsSync, mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const AQUI = fileURLToPath(new URL(".", import.meta.url));
const PAQUETE = join(AQUI, "..", "..");
const MUESTRARIO = join(PAQUETE, "..", "..", "sites", "genericos", "public", "muestrario");
const TIPOS = { ".mp4": "video/mp4", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };

const { values } = parseArgs({ options: { puerto: { type: "string", default: "3102" }, construida: { type: "boolean", default: false } } });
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

const material = {
  name: "material-de-prueba",
  configureServer(servidor) {
    servidor.middlewares.use(carpeta("/lujo/", AQUI));
    servidor.middlewares.use(carpeta("/muestrario/", MUESTRARIO));
  },
  configurePreviewServer(servidor) {
    servidor.middlewares.use(carpeta("/lujo/", AQUI));
    servidor.middlewares.use(carpeta("/muestrario/", MUESTRARIO));
  },
};
const configuracion = {
  root: AQUI,
  configFile: false,
  publicDir: false,
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "@phosphor-icons/web": join(PAQUETE, "..", "..", "sites", "genericos", "node_modules", "@phosphor-icons", "web", "src") } },
  plugins: [material],
};
const puerto = { port: Number(values.puerto), strictPort: true, host: "127.0.0.1" };

if (values.construida) {
  const salida = mkdtempSync(join(tmpdir(), "pasarela-"));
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
