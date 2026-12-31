#!/usr/bin/env node
/**
 * Saca las capturas de los ejemplos de la vidriera de Axs (sección 14 del diseño, D63, D64) y las deja con los nombres que busca la carga
 * del sitio de Axs (`CAPTURAS_DEL_SITIO_DE_AXS`, `apps/cms/src/seed/capturasDelSitioDeAxs.ts`; un test compara los dos):
 *
 *   PLAYWRIGHT_CORE=<carpeta de playwright-core> node ejemplos.mjs [--salida <carpeta>] [--genericos http://localhost:3102]
 *     [--decants http://localhost:3105] [--sabrina <dirección del sitio de Sabrina>] [--fuente <bricolage.woff2>]
 *
 * - `<molde>-<paleta>-1440.jpg` y `-390.jpg`: la primera pantalla de cada muestra de los rubros, desde el muestrario de la aplicación
 *   genérica (que corre con `MUESTRARIO=1`; el host sin slug): la portada de Rocío Villalba en sus cuatro paletas, el catálogo de
 *   Tienda Costanera en sus cuatro y el de Perfumería Acosta en sus tres.
 * - `portada-abanico.png`: las cinco tiras de celular abiertas en abanico (Rocío en Lapacho, Laguna y Noche; Acosta en Azahar y Oud), cada
 *   una con su rótulo debajo: el nombre del sitio, la paleta y sus dos colores, que se leen de la página capturada (`--acento` y
 *   `--fondo`, m22). `portada-celular.png`: la tira de Rocío en Lapacho sola y derecha. Las dos en PNG con fondo transparente, compuestas
 *   con `page.setContent` y capturadas al doble de densidad (son una imagen que la portada achica, no una pantalla).
 * - `decants-catalogo.jpg`: el catálogo de decants a 1440.
 * - `sabrina-1440.jpg` y `sabrina-390.jpg`: la primera pantalla de Sabrina a 1440 (la imagen de `/a-medida`, D108) y a 390 (su ejemplo),
 *   solo si se pasa `--sabrina` (es una clienta real: su sitio, no un muestrario).
 *
 * Las pantallas se sacan como `capturar.mjs` de Sabrina: un contexto por ancho con el viewport exacto, `deviceScaleFactor` 1 y menos
 * movimiento, y se detiene si `innerWidth` no es el ancho pedido. JPEG de calidad 82. `--fuente` es la letra de los rótulos del abanico
 * (la de la vidriera, Bricolage Grotesque, en woff2); sin ella, la del sistema.
 *
 * `playwright-core` no es una dependencia del proyecto (D24): `PLAYWRIGHT_CORE` es la carpeta de una copia de la versión fijada abajo,
 * con su Chromium instalado (`npx -y -p playwright-core@1.59.1 playwright-core install chromium`).
 *
 * Las aplicaciones van con `next start`: en `next dev` el indicador de Next sale en la captura.
 *
 * La salida por omisión, `salida/`, está fuera de git. Lo que se muestra a Fabricio sale con las fotos reales de los sitios de muestra,
 * nunca con los degradés de prueba (D58, D59).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const VERSION_DE_PLAYWRIGHT = "1.59.1";

/** La calidad de los JPEG (sección 14). */
export const CALIDAD = 82;

export const COMPU = { ancho: 1440, alto: 900 };
export const CELULAR = { ancho: 390, alto: 844 };

/** La página del muestrario de la aplicación genérica (`sites/genericos/lib/muestrario.ts`). */
export const RUTA_DEL_MUESTRARIO = "/muestrario";

const SALIDA_POR_OMISION = join(dirname(fileURLToPath(import.meta.url)), "salida");

/**
 * Las muestras de cada rubro: el molde, la sección que se muestra y todas las paletas del molde, en su orden (la primera es la que se ve
 * al entrar). Rocío muestra su portada; Costanera y Acosta, su catálogo, que es lo que define el rubro (D63).
 */
export const MUESTRAS = [
  {
    molde: "marcaPersonal",
    tipo: "portada",
    variante: "retratoAlCostado",
    paletas: [{ clave: "lapacho" }, { clave: "banado" }, { clave: "laguna" }, { clave: "noche" }],
  },
  {
    molde: "comercios",
    tipo: "catalogo",
    variante: "grilla",
    paletas: [{ clave: "lapacho" }, { clave: "banado" }, { clave: "laguna" }, { clave: "noche" }],
  },
  {
    molde: "perfumes",
    tipo: "catalogo",
    variante: "grilla",
    paletas: [{ clave: "azahar" }, { clave: "iris" }, { clave: "oud" }],
  },
];

const ROCIO = { molde: "marcaPersonal", sitio: "Rocío Villalba", variante: "retratoAlCostado" };
const ACOSTA = { molde: "perfumes", sitio: "Perfumería Acosta", variante: "fotoCompleta" };

/**
 * Las cinco tiras del abanico, en el orden en que se dibujan (la última queda arriba), con su giro en grados: la de Rocío en Lapacho va en
 * el medio y derecha, y las otras se abren alrededor de ella. Cada una es la portada a 390 del sitio de muestra en esa paleta.
 */
export const ABANICO = [
  { ...ROCIO, paleta: "laguna", etiqueta: "Laguna", giro: -26 },
  { ...ACOSTA, paleta: "oud", etiqueta: "Oud", giro: -13 },
  { ...ROCIO, paleta: "noche", etiqueta: "Noche", giro: 26 },
  { ...ACOSTA, paleta: "azahar", etiqueta: "Azahar", giro: 13 },
  { ...ROCIO, paleta: "lapacho", etiqueta: "Lapacho", giro: 0 },
];

/** La tira del celular: Rocío en Lapacho, derecha (D36, D63). */
export const TIRA_DEL_CELULAR = { ...ROCIO, paleta: "lapacho", etiqueta: "Lapacho", giro: 0 };

/** La de decants, a 1440: bajando hasta su ancla, el catálogo. Su portada ya no va: la imagen de `/a-medida` es la de Sabrina (D108). */
export const CAPTURAS_DE_DECANTS = [{ nombre: "decants-catalogo.jpg", ...COMPU, ancla: "catalogo" }];

/** Las de Sabrina: su portada a 1440, la imagen principal de `/a-medida` (D108), y su sitio a 390, su ejemplo. */
export const CAPTURAS_DE_SABRINA = [
  { nombre: "sabrina-1440.jpg", ...COMPU },
  { nombre: "sabrina-390.jpg", ...CELULAR },
];
const ABANICO_PNG = "portada-abanico.png";
const CELULAR_PNG = "portada-celular.png";

/** El origen de una dirección `http(s)://` sin camino ni consulta, o un error que dice cuál está mal. */
function origenDe(escrita, nombre) {
  let direccion;
  try {
    direccion = new URL(escrita);
  } catch {
    throw new Error(`--${nombre} no es una dirección: ${escrita}`);
  }
  if ((direccion.protocol !== "http:" && direccion.protocol !== "https:") || direccion.pathname !== "/" || direccion.search !== "" || direccion.hash !== "") {
    throw new Error(`--${nombre} tiene que ser http(s):// y el host, sin camino: ${escrita}`);
  }
  return direccion.origin;
}

/** Los argumentos del script, con sus valores por omisión. Una opción que no existe, o una dirección que no vale, lanza. */
export function leerArgumentos(argv) {
  const { values } = parseArgs({
    args: argv,
    strict: true,
    options: {
      salida: { type: "string" },
      genericos: { type: "string", default: "http://localhost:3102" },
      decants: { type: "string", default: "http://localhost:3105" },
      sabrina: { type: "string" },
      fuente: { type: "string" },
    },
  });
  return {
    salida: values.salida === undefined ? SALIDA_POR_OMISION : resolve(process.cwd(), values.salida),
    genericos: origenDe(values.genericos, "genericos"),
    decants: origenDe(values.decants, "decants"),
    sabrina: values.sabrina === undefined ? null : origenDe(values.sabrina, "sabrina"),
    fuente: values.fuente === undefined ? null : resolve(process.cwd(), values.fuente),
  };
}

/** La dirección del muestrario para una sección de un molde en una paleta, con el contenido de muestra (sección 14, D57). */
export function direccionDelMuestrario(genericos, { molde, tipo, variante, paleta }) {
  const consulta = new URLSearchParams({ molde, tipo, variante, paleta, contenido: "muestra" });
  return new URL(`${RUTA_DEL_MUESTRARIO}?${consulta}`, genericos).href;
}

function nombreDeLaMuestra(molde, paleta, { ancho }) {
  return `${molde}-${paleta}-${ancho}.jpg`;
}

/** Los archivos que escribe una corrida con estos argumentos. Sin `--sabrina`, sin las de Sabrina. */
export function nombresDeSalida(argumentos) {
  return [
    ABANICO_PNG,
    CELULAR_PNG,
    ...MUESTRAS.flatMap(({ molde, paletas }) => paletas.flatMap(({ clave }) => [nombreDeLaMuestra(molde, clave, COMPU), nombreDeLaMuestra(molde, clave, CELULAR)])),
    ...CAPTURAS_DE_DECANTS.map(({ nombre }) => nombre),
    ...(argumentos.sabrina === null ? [] : CAPTURAS_DE_SABRINA.map(({ nombre }) => nombre)),
  ];
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Con el navegador
// ---------------------------------------------------------------------------------------------------------------------------------

function cargarPlaywright() {
  const carpeta = process.env["PLAYWRIGHT_CORE"];
  if (!carpeta) {
    throw new Error(
      `Falta PLAYWRIGHT_CORE: la carpeta de playwright-core ${VERSION_DE_PLAYWRIGHT} (no es una dependencia del proyecto). ` +
        `Por ejemplo, la que deja npx en su caché al correr: npx -y -p playwright-core@${VERSION_DE_PLAYWRIGHT} playwright-core install chromium`,
    );
  }
  return createRequire(import.meta.url)(carpeta);
}

/**
 * La primera pantalla de una dirección a un ancho exacto, con menos movimiento: la imagen y los dos colores de la paleta de la página
 * (`--acento` y `--fondo` de la raíz). Con `ancla`, baja hasta esa sección antes. Lanza si la página no responde 200 o si el ancho o la
 * densidad no son los pedidos.
 */
async function primeraPantalla(navegador, direccion, { ancho, alto }, { ancla = null, tipo = "jpeg" } = {}) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  try {
    const pagina = await contexto.newPage();
    const respuesta = await pagina.goto(direccion, { waitUntil: "load" });
    if (respuesta === null || respuesta.status() !== 200) {
      throw new Error(`${direccion} respondió ${respuesta?.status() ?? "nada"} (¿la aplicación genérica corre con MUESTRARIO=1?).`);
    }
    const medidas = await pagina.evaluate(() => ({ ancho: window.innerWidth, dpr: window.devicePixelRatio }));
    if (medidas.ancho !== ancho || medidas.dpr !== 1) {
      throw new Error(`${direccion}: innerWidth ${medidas.ancho} y devicePixelRatio ${medidas.dpr}; se esperaba ${ancho} y 1. No se captura.`);
    }
    const colores = await pagina.evaluate(async (id) => {
      if (id !== null) {
        const seccion = document.getElementById(id);
        if (seccion === null) throw new Error(`La página no tiene la sección #${id}.`);
        seccion.scrollIntoView({ block: "start" });
      }
      await document.fonts.ready;
      const visibles = [...document.images].filter((imagen) => {
        const caja = imagen.getBoundingClientRect();
        return caja.bottom > 0 && caja.top < window.innerHeight;
      });
      await Promise.all(visibles.map((imagen) => (imagen.complete ? imagen.decode().catch(() => {}) : new Promise((listo) => imagen.addEventListener("load", listo, { once: true })))));
      await new Promise((listo) => setTimeout(listo, 300));
      const estilo = getComputedStyle(document.documentElement);
      return { acento: estilo.getPropertyValue("--acento").trim(), fondo: estilo.getPropertyValue("--fondo").trim() };
    }, ancla);
    const imagen = await pagina.screenshot(tipo === "jpeg" ? { type: "jpeg", quality: CALIDAD } : { type: "png" });
    return { imagen, colores };
  } finally {
    await contexto.close();
  }
}

/** La letra de los rótulos, si se pasó: incrustada en la página del abanico, que no carga nada de afuera. */
function reglaDeLaFuente(fuente) {
  if (fuente === null) return "";
  const datos = readFileSync(fuente).toString("base64");
  return `@font-face { font-family: "Rotulo"; src: url(data:font/woff2;base64,${datos}) format("woff2"); font-weight: 200 800; }`;
}

/** Las tiras de celular con su rótulo debajo (como en la maqueta aprobada), giradas alrededor de un pivote común debajo de ellas. */
function paginaDeTiras(tiras, { fuente, ancho }) {
  const figuras = tiras
    .map(
      ({ captura, colores, sitio, etiqueta, giro }) => `
    <figure class="tira" style="transform: rotate(${giro}deg)">
      <img src="data:image/jpeg;base64,${captura.toString("base64")}" alt="">
      <div class="rotulo">
        <div class="muestra"><i style="background:${colores.acento}"></i><i style="background:${colores.fondo}"></i></div>
        <div><b>${sitio}</b><span>${etiqueta}</span></div>
      </div>
    </figure>`,
    )
    .join("");
  return `<!DOCTYPE html>
<html lang="es-AR"><head><meta charset="utf-8"><style>
  ${reglaDeLaFuente(fuente)}
  html, body { margin: 0; background: transparent; }
  body { font-family: "Rotulo", system-ui, sans-serif; }
  .lienzo { position: relative; width: ${ancho + 680}px; height: ${Math.round(ancho * 3.1)}px; }
  .tira {
    position: absolute; margin: 0; left: 340px; top: 40px; width: ${ancho}px;
    border-radius: 10px; overflow: hidden; background: #fff;
    transform-origin: 50% 128%;
    box-shadow: 0 2px 4px rgba(27, 39, 66, 0.10), 0 14px 28px -12px rgba(27, 39, 66, 0.28);
  }
  .tira img { display: block; width: ${ancho}px; height: ${Math.round(ancho * 1.965)}px; object-fit: cover; object-position: top; }
  .rotulo { display: flex; align-items: center; gap: 9px; padding: 11px 12px 12px; border-top: 1px solid #E2E6EC; }
  .rotulo .muestra { display: flex; }
  .rotulo .muestra i { width: 14px; height: 14px; border-radius: 3px; display: block; margin-right: -3px; box-shadow: 0 0 0 1.5px #fff; }
  .rotulo b { display: block; font-size: 12.5px; font-weight: 650; color: #151A22; letter-spacing: -0.005em; }
  .rotulo span { display: block; font-size: 11.5px; color: #555D6B; margin-top: 1px; }
</style></head><body><div class="lienzo" id="lienzo">${figuras}</div></body></html>`;
}

/** Compone las tiras y captura solo lo que ocupan (más el aire de su sombra), al doble de densidad y con el fondo transparente. */
async function componer(navegador, tiras, opciones) {
  const contexto = await navegador.newContext({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  try {
    const pagina = await contexto.newPage();
    await pagina.setContent(paginaDeTiras(tiras, opciones), { waitUntil: "load" });
    const caja = await pagina.evaluate(async () => {
      await document.fonts.ready;
      const cajas = [...document.querySelectorAll(".tira")].map((tira) => tira.getBoundingClientRect());
      const aire = 28;
      const izquierda = Math.max(0, Math.min(...cajas.map((una) => una.left)) - aire);
      const arriba = Math.max(0, Math.min(...cajas.map((una) => una.top)) - aire);
      return {
        x: Math.floor(izquierda),
        y: Math.floor(arriba),
        width: Math.ceil(Math.max(...cajas.map((una) => una.right)) + aire - izquierda),
        height: Math.ceil(Math.max(...cajas.map((una) => una.bottom)) + aire - arriba),
      };
    });
    return await pagina.screenshot({ type: "png", omitBackground: true, clip: caja });
  } finally {
    await contexto.close();
  }
}

function escribir(salida, nombre, datos) {
  writeFileSync(join(salida, nombre), datos);
  console.log(`${join(salida, nombre)}`);
}

async function main() {
  const argumentos = leerArgumentos(process.argv.slice(2));
  const { chromium } = cargarPlaywright();
  mkdirSync(argumentos.salida, { recursive: true });
  const navegador = await chromium.launch();
  try {
    // Las muestras de los rubros, y de paso las portadas de Rocío a 390, que son tiras del abanico.
    const tiras = new Map();
    for (const { molde, tipo, variante, paletas } of MUESTRAS) {
      for (const { clave } of paletas) {
        for (const tamano of [COMPU, CELULAR]) {
          const { imagen, colores } = await primeraPantalla(navegador, direccionDelMuestrario(argumentos.genericos, { molde, tipo, variante, paleta: clave }), tamano);
          escribir(argumentos.salida, nombreDeLaMuestra(molde, clave, tamano), imagen);
          if (tamano === CELULAR && tipo === "portada") tiras.set(`${molde}-${clave}`, { captura: imagen, colores });
        }
      }
    }
    // Las tiras que faltan (las portadas de Acosta: su muestra es el catálogo).
    for (const tira of [...ABANICO, TIRA_DEL_CELULAR]) {
      const clave = `${tira.molde}-${tira.paleta}`;
      if (!tiras.has(clave)) {
        const direccion = direccionDelMuestrario(argumentos.genericos, { molde: tira.molde, tipo: "portada", variante: tira.variante, paleta: tira.paleta });
        const { imagen, colores } = await primeraPantalla(navegador, direccion, CELULAR);
        tiras.set(clave, { captura: imagen, colores });
      }
    }
    for (const { colores } of tiras.values()) {
      if (!colores.acento || !colores.fondo) throw new Error("Una página del muestrario no tiene --acento o --fondo en la raíz: el rótulo no tendría sus colores.");
    }
    const conSuCaptura = (tira) => ({ ...tira, ...tiras.get(`${tira.molde}-${tira.paleta}`) });
    escribir(argumentos.salida, ABANICO_PNG, await componer(navegador, ABANICO.map(conSuCaptura), { fuente: argumentos.fuente, ancho: 230 }));
    escribir(argumentos.salida, CELULAR_PNG, await componer(navegador, [conSuCaptura(TIRA_DEL_CELULAR)], { fuente: argumentos.fuente, ancho: 260 }));

    for (const { nombre, ancho, alto, ancla } of CAPTURAS_DE_DECANTS) {
      const { imagen } = await primeraPantalla(navegador, `${argumentos.decants}/`, { ancho, alto }, { ancla });
      escribir(argumentos.salida, nombre, imagen);
    }
    if (argumentos.sabrina !== null) {
      for (const { nombre, ...pantalla } of CAPTURAS_DE_SABRINA) {
        const { imagen } = await primeraPantalla(navegador, `${argumentos.sabrina}/`, pantalla);
        escribir(argumentos.salida, nombre, imagen);
      }
    }
  } finally {
    await navegador.close();
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
