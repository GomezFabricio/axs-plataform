#!/usr/bin/env node
/**
 * Captura la página entera del sitio a 1440 y a 390 CSS px reales (paso 0 de D82) con movimiento reducido.
 *
 *   PLAYWRIGHT_CORE=<carpeta de playwright-core> node capturar.mjs --salida <carpeta> [--url http://localhost:3102/] [--movimiento]
 *
 * Con `--movimiento` no se emula el pedido de menos movimiento (el navegador queda como lo tiene cualquier persona):
 * sirve para comprobar que el estilo de animación `sin-animacion` se ve igual que el pedido de menos movimiento.
 *
 * Por qué no la herramienta de navegador del asistente: renderiza al 90 % (`innerWidth` 1600 con la ventana en 1440)
 * y no hay forma de corregirlo desde la sesión. Acá cada ancho es un contexto de Playwright con el viewport exacto,
 * `deviceScaleFactor` 1 y `prefers-reduced-motion: reduce`; el script se detiene si `innerWidth` no vale exactamente
 * el ancho pedido o el `devicePixelRatio` no es 1.
 *
 * `playwright-core` no es una dependencia del proyecto. `PLAYWRIGHT_CORE` es la carpeta de una copia instalada de la
 * versión fijada abajo (la caché de `npx -y -p playwright-core@1.59.1` la trae; también sirve cualquier
 * `node_modules/playwright-core` de esa versión) y tiene que tener su Chromium instalado (`playwright-core install chromium`).
 *
 * Escribe `<salida>/1440.png`, `<salida>/390.png` y `<salida>/marcador.txt`. El marcador dice qué build se capturó:
 * cuántas secciones con `id` tiene la página, sus `id` y una huella de los archivos de JavaScript que carga (sus nombres
 * llevan el hash del contenido, así que cambia con cada build). Dos capturas con el mismo marcador salen del mismo build.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

export const VERSION_DE_PLAYWRIGHT = "1.59.1";
const ANCHOS = [
  [1440, 900],
  [390, 844],
];

const { values } = parseArgs({ options: { salida: { type: "string" }, url: { type: "string", default: "http://localhost:3102/" }, movimiento: { type: "boolean", default: false } } });
if (!values.salida) {
  console.error("Falta --salida <carpeta>.");
  process.exit(2);
}

function cargarPlaywright() {
  const carpeta = process.env["PLAYWRIGHT_CORE"];
  if (!carpeta) {
    console.error(
      `Falta PLAYWRIGHT_CORE: la carpeta de playwright-core ${VERSION_DE_PLAYWRIGHT} (no es una dependencia del proyecto). ` +
        `Por ejemplo, la que deja npx en su caché al correr: npx -y -p playwright-core@${VERSION_DE_PLAYWRIGHT} playwright-core install chromium`,
    );
    process.exit(2);
  }
  return createRequire(import.meta.url)(carpeta);
}

const { chromium } = cargarPlaywright();
mkdirSync(values.salida, { recursive: true });
const marcadores = [];
const navegador = await chromium.launch();
try {
  for (const [ancho, alto] of ANCHOS) {
    const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, reducedMotion: values.movimiento ? "no-preference" : "reduce" });
    const pagina = await contexto.newPage();
    await pagina.goto(values.url, { waitUntil: "load" });
    const medidas = await pagina.evaluate(() => ({ ancho: window.innerWidth, dpr: window.devicePixelRatio }));
    if (medidas.ancho !== ancho || medidas.dpr !== 1) {
      throw new Error(`Paso 0 (D82): innerWidth ${medidas.ancho} y devicePixelRatio ${medidas.dpr}; se esperaba ${ancho} y 1. No se captura.`);
    }
    const datosDePagina = await pagina.evaluate(() => ({
      ids: [...document.querySelectorAll("section[id]")].map((seccion) => seccion.id),
      scripts: [...document.querySelectorAll("script[src]")].map((script) => script.getAttribute("src")).sort(),
    }));
    // Bajar la página de a un alto de ventana con pausas, volver arriba y esperar fuentes e imágenes.
    await pagina.evaluate(async () => {
      const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
      for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
        window.scrollTo(0, y);
        await pausa(150);
      }
      window.scrollTo(0, 0);
      await document.fonts.ready;
      await Promise.all([...document.images].map((imagen) => imagen.decode().catch(() => {})));
      await pausa(300);
    });
    await pagina.screenshot({ path: join(values.salida, `${ancho}.png`), fullPage: true });
    const huella = createHash("sha256").update(datosDePagina.scripts.join("\n")).digest("hex").slice(0, 12);
    const linea = `${ancho}: innerWidth ${medidas.ancho}, dpr ${medidas.dpr}; ${datosDePagina.ids.length} secciones con id (${datosDePagina.ids.join(",")}); huella de scripts ${huella}`;
    console.log(`${values.salida} ${linea}`);
    marcadores.push(linea);
    await contexto.close();
  }
} finally {
  await navegador.close();
}
writeFileSync(join(values.salida, "marcador.txt"), `${marcadores.join("\n")}\n`);
