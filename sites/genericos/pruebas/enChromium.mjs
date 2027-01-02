#!/usr/bin/env node
/**
 * Lo que solo se ve con un navegador de verdad (revisión final de los moldes, P1, P2 y P3, y la tabla de horarios): medidas de
 * cajas en Chromium, con el viewport exacto y movimiento reducido, sobre el muestrario de la aplicación armada.
 *
 *   PLAYWRIGHT_CORE=<carpeta de playwright-core> node pruebas/enChromium.mjs [--url http://localhost:3102]
 *
 * La aplicación tiene que estar armada y corriendo con el muestrario (`MUESTRARIO=1` al armarla y al levantarla, y
 * `DOMINIO_DE_SITIOS=localhost`). Cada comprobación escribe una línea `ok` o `FALLA` con lo que midió; si alguna falla, sale con 1.
 * `playwright-core` no es una dependencia del proyecto: es la misma copia que usa `sites/influencers/sabrina/pruebas/capturas/capturar.mjs`.
 */
import { createRequire } from "node:module";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { url: { type: "string", default: "http://localhost:3102" } } });
const carpeta = process.env["PLAYWRIGHT_CORE"];
if (!carpeta) {
  console.error("Falta PLAYWRIGHT_CORE: la carpeta de playwright-core 1.59.1 (la misma de capturar.mjs).");
  process.exit(2);
}
const { chromium } = createRequire(import.meta.url)(carpeta);

/** La dirección del muestrario con estos parámetros. */
const muestrario = (parametros) => `${values.url}/muestrario?${new URLSearchParams(parametros)}`;

const navegador = await chromium.launch();
let fallas = 0;

/** Abre una página del muestrario al ancho pedido y le pasa `medir`, que corre en la página y devuelve `{ ok, detalle }`. */
async function comprobar(nombre, { ancho, alto = 900, parametros, preparar }, medir) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const pagina = await contexto.newPage();
  await pagina.goto(muestrario(parametros), { waitUntil: "load" });
  await pagina.evaluate(() => document.fonts.ready);
  const dpr = await pagina.evaluate(() => [window.innerWidth, window.devicePixelRatio]);
  if (dpr[0] !== ancho || dpr[1] !== 1) throw new Error(`${nombre}: innerWidth ${dpr[0]} y devicePixelRatio ${dpr[1]}; se esperaba ${ancho} y 1.`);
  if (preparar) await pagina.evaluate(preparar);
  const { ok, detalle } = await pagina.evaluate(medir);
  console.log(`${ok ? "ok   " : "FALLA"} ${nombre} (${ancho} px): ${detalle}`);
  if (!ok) fallas++;
  await contexto.close();
}

/** P1: con 2 piezas, cada portada de la cuadrícula tiene alto y es 4:5. */
function portadasConAlto() {
  const portadas = [...document.querySelectorAll("[data-grilla] [data-portada]")].map((portada) => portada.getBoundingClientRect());
  const malas = portadas.filter((caja) => caja.height < 100 || Math.abs(caja.height / caja.width - 1.25) > 0.02);
  return { ok: portadas.length === 2 && malas.length === 0, detalle: portadas.map((caja) => `${Math.round(caja.width)}×${Math.round(caja.height)}`).join(", ") };
}

/** P2: con 8 piezas, ninguna celda de la cuadrícula es angosta y ningún título pasa de 3 líneas. */
function celdasQueEntran() {
  const celdas = [...document.querySelectorAll("[data-grilla] > li")].map((celda) => celda.getBoundingClientRect().width);
  const titulos = [...document.querySelectorAll("[data-grilla] [data-titulo]")].map((titulo) => {
    const alto = titulo.getBoundingClientRect().height;
    return Math.round(alto / parseFloat(getComputedStyle(titulo).lineHeight));
  });
  const angosta = Math.min(...celdas);
  const lineas = Math.max(...titulos);
  return { ok: celdas.length === 8 && angosta >= 200 && lineas <= 3, detalle: `celda más angosta ${Math.round(angosta)} px, título más largo ${lineas} líneas` };
}

/** P3: el nombre más largo (30) y el botón más largo (20): el nombre entra entero y la cabecera no pasa de 80 px ni se sale. */
function ponerLosTopes() {
  const nombre = document.querySelector("[data-cabecera-generica] > span");
  const boton = document.querySelector("[data-cabecera-generica] > [data-boton-de-accion]");
  nombre.textContent = "Estudio de Fotografía Lucía M.";
  // El tamaño que `tamanoDelNombre` le da a un nombre de más de 18 caracteres.
  nombre.style.fontSize = "clamp(16px,2.2vw,26px)";
  boton.lastChild.textContent = "Pedí tu presupuesto.";
}
function cabeceraEntera() {
  const cabecera = document.querySelector("[data-cabecera-generica]");
  const nombre = cabecera.querySelector(":scope > span");
  const boton = cabecera.querySelector(":scope > [data-boton-de-accion]");
  const alto = cabecera.getBoundingClientRect().height;
  const interlineado = parseFloat(getComputedStyle(nombre).lineHeight);
  const lineas = Math.round(nombre.getBoundingClientRect().height / interlineado);
  // Cuántas líneas necesita el nombre sin el tope de líneas, al mismo ancho: si son más de las que se ven, se cortó. (`scrollHeight`
  // no sirve: los rasgos de la Bodoni pasan del interlineado de 1,1 sin que falte texto.)
  const ancho = nombre.getBoundingClientRect().width;
  const copia = nombre.cloneNode(true);
  Object.assign(copia.style, { display: "block", webkitLineClamp: "none", overflow: "visible", position: "absolute", width: `${ancho}px`, visibility: "hidden" });
  cabecera.append(copia);
  const necesarias = Math.round(copia.getBoundingClientRect().height / interlineado);
  copia.remove();
  const cortado = necesarias > lineas;
  const sale = document.documentElement.scrollWidth > window.innerWidth;
  const cajaDelBoton = boton.getBoundingClientRect();
  return {
    ok: !cortado && alto <= 80 && !sale && cajaDelBoton.bottom <= cabecera.getBoundingClientRect().bottom + 0.5,
    detalle: `nombre en ${lineas} líneas de ${necesarias}${cortado ? ", cortado" : ""}; cabecera de ${Math.round(alto)} px; botón ${Math.round(cajaDelBoton.width)}×${Math.round(cajaDelBoton.height)}${sale ? "; se sale de costado" : ""}`,
  };
}

/** La tabla de horarios con el máximo: nada se sale de costado. */
function nadaSeSale() {
  const tabla = document.querySelector("[data-horarios]").getBoundingClientRect();
  const sale = document.documentElement.scrollWidth > window.innerWidth || tabla.right > window.innerWidth;
  return { ok: !sale, detalle: `ancho de la página ${document.documentElement.scrollWidth} px, la tabla termina en ${Math.round(tabla.right)} px` };
}

try {
  const cuadricula = { tipo: "contenidos", variante: "cuadricula" };
  for (const ancho of [1440, 768, 390]) await comprobar("P1, cuadrícula con 2 piezas", { ancho, parametros: { ...cuadricula, contenido: "minimo" } }, portadasConAlto);
  for (const ancho of [768, 1000]) await comprobar("P2, cuadrícula con 8 piezas", { ancho, parametros: { ...cuadricula, contenido: "maximo" } }, celdasQueEntran);
  for (const molde of ["marcaPersonal", "perfumes"]) {
    const parametros = { molde, tipo: "faq", variante: "acordeon" };
    for (const ancho of [390, 360]) await comprobar(`P3, cabecera de ${molde} con los dos topes`, { ancho, parametros, preparar: ponerLosTopes }, cabeceraEntera);
  }
  for (const variante of ["datos", "fotoYDatos"]) {
    await comprobar(`horarios en ${variante} con el máximo`, { ancho: 390, parametros: { molde: "perfumes", tipo: "local", variante, contenido: "maximo" } }, nadaSeSale);
  }
} finally {
  await navegador.close();
}
if (fallas > 0) {
  console.error(`${fallas} comprobaciones fallaron.`);
  process.exit(1);
}
