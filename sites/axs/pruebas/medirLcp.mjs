#!/usr/bin/env node
/**
 * El LCP y el CLS de las páginas de la vidriera en un celular lento (sección 17 del diseño, tarea 15):
 *
 *   PLAYWRIGHT_CORE=<carpeta de playwright-core> node medirLcp.mjs [--url http://localhost:3106] [--cargas 5] [ruta...]
 *
 * Sin rutas mide `/`, `/planes` y `/rubros/perfumerias`. Cada carga es un contexto nuevo de Playwright (sin caché ni cookies) de 390 por
 * 844 CSS px, `deviceScaleFactor` 1, con la red de un celular lento por CDP (1,6 Mbps de bajada, 750 kbps de subida y 150 ms de latencia,
 * la «Slow 4G» de Lighthouse) y la CPU cuatro veces más lenta. Un `PerformanceObserver` anotado antes de que cargue la página guarda el
 * último `largest-contentful-paint` y las `layout-shift` sin una entrada reciente de la persona; el CLS es la ventana de sesión más alta
 * (cortes de un segundo, ventanas de cinco), como lo cuenta Chrome. Se leen después de `load`, sin pedidos de red por medio segundo y un
 * segundo más. De cada ruta da la mediana de `--cargas` cargas (cinco por omisión) y, para mirar, lo que bajó la página en esa espera (la
 * suma de `transferSize` de la navegación y de cada recurso: lo que pasó por la red, comprimido; lo diferido que no se pidió no cuenta).
 *
 * Presupuestos (sección 17): LCP de 2,5 s o menos en `/`, `/planes` y la página de un rubro (`/rubros/...`); CLS de 0,1 o menos en todas.
 * Sale con 0 si todas las rutas medidas pasan y con 1 si alguna no, diciendo cuál y por cuánto. Una ruta que no responde 200 también
 * falla.
 *
 * `playwright-core` no es una dependencia del proyecto (D24): `PLAYWRIGHT_CORE` es la carpeta de una copia de la versión fijada abajo,
 * con su Chromium instalado (`npx -y -p playwright-core@1.59.1 playwright-core install chromium`), como `capturas/ejemplos.mjs`.
 *
 * Se mide contra el servidor de producción (`node .next/standalone/sites/axs/server.js`, D109), nunca contra `next dev`.
 */
import { createRequire } from "node:module";
import { parseArgs } from "node:util";

export const VERSION_DE_PLAYWRIGHT = "1.59.1";
const ANCHO = 390;
const ALTO = 844;
/** 1,6 Mbps y 750 kbps en bytes por segundo, y 150 ms: la red lenta de la sección 17. */
const RED = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };
const CPU_MAS_LENTA = 4;
const PRESUPUESTO_DE_LCP_MS = 2500;
const PRESUPUESTO_DE_CLS = 0.1;
const RUTAS_POR_OMISION = ["/", "/planes", "/rubros/perfumerias"];

/** Las rutas con presupuesto de LCP: el inicio, los planes y la página de un rubro. Todas tienen el de CLS. */
function tienePresupuestoDeLcp(ruta) {
  return ruta === "/" || ruta === "/planes" || ruta.startsWith("/rubros/");
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { url: { type: "string", default: "http://localhost:3106" }, cargas: { type: "string", default: "5" } },
});
const cargas = Number(values.cargas);
if (!Number.isInteger(cargas) || cargas < 1) {
  console.error(`--cargas tiene que ser un entero de 1 o más, no «${values.cargas}».`);
  process.exit(2);
}
const rutas = positionals.length === 0 ? RUTAS_POR_OMISION : positionals;

function cargarPlaywright() {
  const carpeta = process.env["PLAYWRIGHT_CORE"];
  if (!carpeta) {
    console.error(
      `Falta PLAYWRIGHT_CORE: la carpeta de playwright-core ${VERSION_DE_PLAYWRIGHT} (no es una dependencia del proyecto). ` +
        `Por ejemplo, la que deja npx en su caché al correr: npx -y -p playwright-core@${VERSION_DE_PLAYWRIGHT} playwright-core install chromium`,
    );
    process.exit(2);
  }
  const requerir = createRequire(import.meta.url);
  const version = requerir(`${carpeta}/package.json`).version;
  if (version !== VERSION_DE_PLAYWRIGHT) {
    console.error(`PLAYWRIGHT_CORE es la versión ${version}; se esperaba ${VERSION_DE_PLAYWRIGHT}.`);
    process.exit(2);
  }
  return requerir(carpeta);
}

/** Lo que corre en la página antes que ella: guarda el LCP y las ventanas de sesión de los corrimientos. */
function observar() {
  const medidas = { lcp: null, elemento: null, cls: 0 };
  let ventana = { suma: 0, inicio: 0, ultima: 0 };
  new PerformanceObserver((lista) => {
    const ultima = lista.getEntries().at(-1);
    if (!ultima) return;
    medidas.lcp = ultima.startTime;
    const elemento = ultima.element;
    medidas.elemento = elemento ? `${elemento.tagName.toLowerCase()}${elemento.id ? `#${elemento.id}` : ""}${elemento.currentSrc ? ` ${elemento.currentSrc}` : ""}` : null;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((lista) => {
    for (const corrimiento of lista.getEntries()) {
      if (corrimiento.hadRecentInput) continue;
      const sigue = ventana.suma > 0 && corrimiento.startTime - ventana.ultima < 1000 && corrimiento.startTime - ventana.inicio < 5000;
      ventana = sigue ? { suma: ventana.suma + corrimiento.value, inicio: ventana.inicio, ultima: corrimiento.startTime } : { suma: corrimiento.value, inicio: corrimiento.startTime, ultima: corrimiento.startTime };
      medidas.cls = Math.max(medidas.cls, ventana.suma);
    }
  }).observe({ type: "layout-shift", buffered: true });
  window.__medidasDeLaVidriera = medidas;
}

function mediana(numeros) {
  const ordenados = [...numeros].sort((a, b) => a - b);
  const medio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 1 ? ordenados[medio] : (ordenados[medio - 1] + ordenados[medio]) / 2;
}

async function unaCarga(navegador, direccion) {
  const contexto = await navegador.newContext({ viewport: { width: ANCHO, height: ALTO }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  try {
    const pagina = await contexto.newPage();
    const cdp = await contexto.newCDPSession(pagina);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", RED);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_MAS_LENTA });
    await pagina.addInitScript(observar);
    const respuesta = await pagina.goto(direccion, { waitUntil: "load", timeout: 120_000 });
    if (respuesta?.status() !== 200) throw new Error(`${direccion} respondió ${respuesta?.status() ?? "nada"}.`);
    await pagina.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => {});
    await pagina.waitForTimeout(1000);
    const medidas = await pagina.evaluate(() => ({
      ...window.__medidasDeLaVidriera,
      bytes: [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")].reduce((suma, entrada) => suma + entrada.transferSize, 0),
    }));
    if (medidas.lcp === null) throw new Error(`${direccion}: el navegador no informó ningún LCP.`);
    return medidas;
  } finally {
    await contexto.close();
  }
}

const { chromium } = cargarPlaywright();
const navegador = await chromium.launch();
const fallas = [];
try {
  for (const ruta of rutas) {
    const direccion = new URL(ruta, values.url).href;
    const medidas = [];
    for (let vez = 0; vez < cargas; vez += 1) {
      try {
        medidas.push(await unaCarga(navegador, direccion));
      } catch (error) {
        fallas.push(`${ruta}: ${error instanceof Error ? error.message : String(error)}`);
        break;
      }
    }
    if (medidas.length < cargas) continue;
    const lcp = mediana(medidas.map((medida) => medida.lcp));
    const cls = mediana(medidas.map((medida) => medida.cls));
    const elementos = [...new Set(medidas.map((medida) => medida.elemento))].join(" | ");
    const bytes = mediana(medidas.map((medida) => medida.bytes));
    console.log(
      `${ruta}: LCP ${(lcp / 1000).toFixed(2)} s (cargas: ${medidas.map((medida) => (medida.lcp / 1000).toFixed(2)).join(", ")}), ` +
        `CLS ${cls.toFixed(3)} (cargas: ${medidas.map((medida) => medida.cls.toFixed(3)).join(", ")}); bajó ${(bytes / 1024).toFixed(0)} KB; elemento del LCP: ${elementos}`,
    );
    if (tienePresupuestoDeLcp(ruta) && lcp > PRESUPUESTO_DE_LCP_MS) fallas.push(`${ruta}: el LCP pasa el presupuesto por ${((lcp - PRESUPUESTO_DE_LCP_MS) / 1000).toFixed(2)} s (${(lcp / 1000).toFixed(2)} s de ${(PRESUPUESTO_DE_LCP_MS / 1000).toFixed(2)} s).`);
    if (cls > PRESUPUESTO_DE_CLS) fallas.push(`${ruta}: el CLS pasa el presupuesto por ${(cls - PRESUPUESTO_DE_CLS).toFixed(3)} (${cls.toFixed(3)} de ${PRESUPUESTO_DE_CLS}).`);
  }
} finally {
  await navegador.close();
}
if (fallas.length > 0) {
  for (const falla of fallas) console.error(falla);
  process.exit(1);
}
console.log("Todas las rutas medidas pasan sus presupuestos.");
