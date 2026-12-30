#!/usr/bin/env node
/**
 * La simetría de las filas de la vidriera, medida en el navegador (D120, por la crítica de Fabricio: «hay cosas que no se ven simetricas,
 * cuadros mas pequenos, otros mas grandes en la misma fila», y en `/a-medida`: «se ve asimetrico»):
 *
 *   PLAYWRIGHT_CORE=<carpeta de playwright-core> node simetriaDeLasFilas.mjs [--url http://localhost:3106] [--anchos 1440,1600,390] [--detalle] [ruta...]
 *
 * Sin rutas mide las páginas de la vidriera: el inicio, `/planes`, `/a-medida`, los dos rubros, `/contacto` y los dos documentos legales.
 * En cada ancho (1440, 1600 y 390 CSS px por omisión) recorre la página entera (así entran los `Reveal`) y mide cada grilla de dos columnas
 * o más: sus hijos que se ven, agrupados en filas (los que comparten parte de su alto). En cada fila:
 *
 * - **Ningún hueco más ancho que el de la grilla del sitio** (`--hueco`, en `app/globals.css`) entre dos vecinos, en las grillas de 12
 *   columnas (`GRILLA` y `COLUMNAS_DE_LA_GRILLA`, `components/vidriera/clases.ts`) y sus subgrillas: un hueco más ancho es una columna vacía
 *   entre dos cosas de la misma fila. Se mide el lugar de cada hijo en la grilla, no lo que lleva adentro: un botón alineado al borde de su
 *   columna no es un hueco. Las grillas chicas de adentro (un ícono y su texto, el nombre de un extra y su precio a la derecha) no son filas
 *   de la página y solo se miden por lo de abajo.
 * - **Las imágenes y las cajas de la misma fila, con los mismos bordes de arriba y de abajo.** Un hijo cuenta como imagen si una foto o un
 *   video ocupan al menos el 40 % de su lugar (se comparan los bordes de la foto, no los de la leyenda); como caja, si él o lo que lleva
 *   adentro tiene un fondo propio que lo cubre casi entero. Un texto al lado de una imagen no se compara: el texto no tiene que medir lo que
 *   la imagen.
 *
 * - **Dos fotos de la misma fila, separadas por el hueco de la grilla**, también en una grilla de adentro (D121): dos capturas lado a lado que
 *   no son columnas de la grilla de 12 (los dos ejemplos del a medida del inicio iban a 20 px) se separan por `--hueco`, como las demás.
 * - **Los filetes sobre las líneas de la grilla** (D121): todo lo de `main` con un filete arriba y sin bordes a los costados (una lista de
 *   extras, las preguntas, la fila del precio; un botón o un campo con su borde no es un filete, y lo de adentro de una caja con fondo y
 *   esquinas redondeadas, como la de un plan, se alinea con la caja) empieza al principio de una columna de la grilla de 12 y termina al final de otra; un ancho máximo fijo (980 o 860
 *   px) lo dejaba entre dos columnas.
 * - **Lo que se repite, en el mismo lugar** (`ALINEADOS`, D121): los dos botones al alta de `/a-medida` (el del precio y el del llamado del
 *   final, con el lujo a la vista) empiezan y terminan en la misma x.
 *
 * Sale con 0 si ninguna fila falla y con 1 si alguna sí, diciendo la página, el ancho, la grilla y cuánto. Una ruta que no responde 200
 * también falla. `--detalle` imprime cada fila medida (la x, el ancho y el hueco de cada hijo), para los informes.
 *
 * `playwright-core` no es una dependencia del proyecto (D24): `PLAYWRIGHT_CORE` es la carpeta de una copia de la versión fijada abajo,
 * con su Chromium instalado (`npx -y -p playwright-core@1.59.1 playwright-core install chromium`), como `medirLcp.mjs`. Se mide contra el
 * servidor de producción, como `medirLcp.mjs`.
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const VERSION_DE_PLAYWRIGHT = "1.59.1";
export const RUTAS_POR_OMISION = ["/", "/planes", "/a-medida", "/rubros/marca-personal", "/rubros/perfumerias", "/contacto", "/legales/privacidad", "/legales/arrepentimiento"];
export const ANCHOS_POR_OMISION = [1440, 1600, 390];
/** Lo que se tolera por el redondeo de los píxeles: medio píxel por borde y un poco más. */
export const TOLERANCIA = 2;
/** La parte del lugar de un hijo que una foto o un video tienen que ocupar para que el hijo cuente como imagen. */
export const PARTE_DE_LA_IMAGEN = 0.4;

/**
 * Lo que se repite en una página y tiene que ir en el mismo lugar (D121): cada par, con los selectores de las dos cosas. Si la página no
 * tiene las dos (el llamado del a medida se dibuja solo con el lujo a la vista), el par no se mide.
 */
export const ALINEADOS = [
  { nombre: "los dos botones al alta del a medida", selectores: ["[data-precio-del-encargo] a[href]", "[data-llamado-del-encargo] a[href]"] },
];

/**
 * Agrupa los hijos de una grilla en filas: dos hijos van en la misma fila si comparten parte de su alto (más que la tolerancia). Un hijo alto
 * que comparte alto con dos de otra columna junta los tres. Cada fila sale ordenada de izquierda a derecha.
 */
export function filasDe(hijos) {
  const comparten = (a, b) => Math.min(a.arriba + a.alto, b.arriba + b.alto) - Math.max(a.arriba, b.arriba) > TOLERANCIA;
  const filas = [];
  for (const hijo of hijos) {
    const juntas = filas.filter((fila) => fila.some((otro) => comparten(otro.caja, hijo.caja)));
    const nueva = [hijo, ...juntas.flat()];
    for (const junta of juntas) filas.splice(filas.indexOf(junta), 1);
    filas.push(nueva);
  }
  return filas.map((fila) => [...fila].sort((a, b) => a.caja.izquierda - b.caja.izquierda));
}

/** Los huecos entre cada hijo de una fila y el siguiente (los que se pisan, en columnas distintas de una subgrilla, dan negativo). */
export function huecosDe(fila) {
  return fila.slice(1).map((hijo, indice) => hijo.caja.izquierda - (fila[indice].caja.izquierda + fila[indice].caja.ancho));
}

const redondo = (numero) => Math.round(numero);

/**
 * Lo que falla en las grillas medidas de una página: `{ hueco, grillas: [{ nombre, deLaPagina, hijos: [{ nombre, caja, visual }] }] }`, donde
 * `deLaPagina` dice si es la grilla de 12 columnas (o una subgrilla), `caja` es el lugar del hijo y `visual`, el de su foto o su caja (o `null`
 * si es texto). Devuelve una lista de textos, vacía si todo está bien.
 */
export function revisarFilas({ hueco, grillas }) {
  const fallas = [];
  for (const grilla of grillas) {
    for (const fila of filasDe(grilla.hijos)) {
      if (fila.length < 2) continue;
      huecosDe(fila).forEach((espacio, indice) => {
        const [antes, despues] = [fila[indice], fila[indice + 1]];
        if (grilla.deLaPagina && espacio > hueco + TOLERANCIA) {
          fallas.push(`${grilla.nombre}: entre ${antes.nombre} y ${despues.nombre} hay ${redondo(espacio)} px, más que el hueco de la grilla (${redondo(hueco)} px)`);
        }
        // Dos fotos lado a lado en una grilla de adentro (las que se pisan, como el celular sobre el escritorio, no cuentan).
        const dosFotos = antes.tipo === "imagen" && despues.tipo === "imagen";
        if (!grilla.deLaPagina && dosFotos && espacio >= 0 && Math.abs(espacio - hueco) > TOLERANCIA) {
          fallas.push(`${grilla.nombre}: entre las fotos ${antes.nombre} y ${despues.nombre} hay ${redondo(espacio)} px, no el hueco de la grilla (${redondo(hueco)} px)`);
        }
      });
      const visuales = fila.filter((hijo) => hijo.visual !== null);
      if (visuales.length < 2) continue;
      const arriba = visuales.map((hijo) => hijo.visual.arriba);
      const abajo = visuales.map((hijo) => hijo.visual.arriba + hijo.visual.alto);
      const nombres = visuales.map((hijo) => hijo.nombre).join(", ");
      if (Math.max(...arriba) - Math.min(...arriba) > TOLERANCIA) {
        fallas.push(`${grilla.nombre}: ${nombres} no empiezan a la misma altura (${arriba.map(redondo).join(", ")})`);
      }
      if (Math.max(...abajo) - Math.min(...abajo) > TOLERANCIA) {
        fallas.push(`${grilla.nombre}: ${nombres} no terminan a la misma altura (${abajo.map(redondo).join(", ")})`);
      }
    }
  }
  return fallas;
}

/** Si `x` cae sobre una de las líneas (con la tolerancia del redondeo). */
const sobreUnaLinea = (x, lineas) => lineas.some((linea) => Math.abs(linea - x) <= TOLERANCIA);

/**
 * Lo que falla de los filetes: `{ lineas: { inicios, finales }, filetes: [{ nombre, caja }] }`, donde `inicios` y `finales` son las x donde
 * empieza y termina cada columna de la grilla de 12. Cada filete empieza donde empieza una columna y termina donde termina otra. Sin
 * líneas (una página sin la grilla de 12) no se mide nada.
 */
export function revisarFiletes({ lineas, filetes }) {
  if (lineas === null) return [];
  return filetes.flatMap(({ nombre, caja }) => {
    const izquierda = caja.izquierda;
    const derecha = caja.izquierda + caja.ancho;
    const bien = sobreUnaLinea(izquierda, lineas.inicios) && sobreUnaLinea(derecha, lineas.finales);
    return bien ? [] : [`${nombre}: el filete va de x ${redondo(izquierda)} a ${redondo(derecha)}, fuera de las líneas de la grilla`];
  });
}

/** Lo que falla de los pares de `ALINEADOS`: `[{ nombre, cajas: [caja, caja] }]`; los dos con la misma x a la izquierda y a la derecha. */
export function revisarAlineados(pares) {
  return pares.flatMap(({ nombre, cajas: [una, otra] }) => {
    const bordes = (caja) => [caja.izquierda, caja.izquierda + caja.ancho];
    const [a, b] = [bordes(una), bordes(otra)];
    const iguales = Math.abs(a[0] - b[0]) <= TOLERANCIA && Math.abs(a[1] - b[1]) <= TOLERANCIA;
    return iguales ? [] : [`${nombre}: uno va de x ${redondo(a[0])} a ${redondo(a[1])} y el otro de x ${redondo(b[0])} a ${redondo(b[1])}`];
  });
}

/** Todo lo que falla en las medidas de una página: las filas, los filetes y lo que se repite. */
export function revisarMedidas(medidas) {
  return [...revisarFilas(medidas), ...revisarFiletes(medidas), ...revisarAlineados(medidas.alineados)];
}

/** Las filas medidas, para leerlas: la x, el ancho y el alto de cada hijo, y el hueco hasta el siguiente; y cada filete y cada par. */
export function detalleDe({ hueco, grillas, filetes = [], alineados = [] }) {
  const lineas = [
    ...filetes.map(({ nombre, caja }) => `filete ${nombre}: de x ${redondo(caja.izquierda)} a ${redondo(caja.izquierda + caja.ancho)}`),
    ...alineados.map(({ nombre, cajas }) => `par ${nombre}: ${cajas.map((caja) => `de x ${redondo(caja.izquierda)} a ${redondo(caja.izquierda + caja.ancho)}`).join(" y ")}`),
  ];
  for (const grilla of grillas) {
    for (const fila of filasDe(grilla.hijos)) {
      if (fila.length < 2) continue;
      const huecos = huecosDe(fila);
      const partes = fila.map((hijo, indice) => {
        const visual = hijo.visual === null ? "" : ` (${hijo.tipo} y ${redondo(hijo.visual.arriba)} a ${redondo(hijo.visual.arriba + hijo.visual.alto)})`;
        const siguiente = indice < huecos.length ? ` | hueco ${redondo(huecos[indice])} |` : "";
        return `${hijo.nombre} x ${redondo(hijo.caja.izquierda)} ancho ${redondo(hijo.caja.ancho)} alto ${redondo(hijo.caja.alto)}${visual}${siguiente}`;
      });
      lineas.push(`${grilla.nombre} [${grilla.deLaPagina ? `grilla de 12, hueco ${redondo(hueco)}` : "grilla de adentro"}]: ${partes.join(" ")}`);
    }
  }
  return lineas;
}

/**
 * Lo que corre en la página: mide el hueco del sitio, cada grilla de dos columnas o más con sus hijos, las líneas de la grilla de 12, los
 * filetes de `main` y los pares de `alineados`. Se serializa: no usa nada de afuera.
 */
export function medirLasGrillas({ parteDeLaImagen, alineados }) {
  const sonda = document.createElement("div");
  sonda.style.cssText = "position:absolute;visibility:hidden;height:0;width:var(--hueco)";
  document.body.append(sonda);
  const hueco = sonda.getBoundingClientRect().width;
  sonda.remove();
  const cajaDe = (elemento) => {
    const { left, top, width, height } = elemento.getBoundingClientRect();
    return { izquierda: left + scrollX, arriba: top + scrollY, ancho: width, alto: height };
  };
  const area = (caja) => caja.ancho * caja.alto;
  const seVe = (elemento) => {
    const estilo = getComputedStyle(elemento);
    const { width, height } = elemento.getBoundingClientRect();
    return width > 0 && height > 0 && estilo.visibility !== "hidden" && estilo.position !== "absolute" && estilo.position !== "fixed";
  };
  const seVeElMedio = (elemento) => {
    const { width, height } = elemento.getBoundingClientRect();
    return width > 0 && height > 0 && getComputedStyle(elemento).visibility !== "hidden";
  };
  const nombreDe = (elemento) => {
    const datos = [...elemento.attributes].filter(({ name }) => name.startsWith("data-") && !name.startsWith("data-next")).map(({ name }) => `[${name}]`);
    const id = elemento.id ? `#${elemento.id}` : "";
    const seccion = elemento.closest("section[id], footer, header");
    const donde = seccion === null || seccion === elemento ? "" : `${seccion.id ? `#${seccion.id}` : seccion.tagName.toLowerCase()} `;
    return `${donde}${elemento.tagName.toLowerCase()}${id}${datos.join("")}`;
  };
  const conFondo = (elemento) => {
    const color = getComputedStyle(elemento).backgroundColor;
    return color !== "" && color !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(color);
  };
  /** El lugar de la foto o la caja de un hijo, o `null` si es texto. */
  const visualDe = (hijo, caja) => {
    // Una foto recortada va con `position: absolute` en su marco: para los medios no cuenta la posición, solo que se vean.
    const medios = [hijo, ...hijo.querySelectorAll("img, video")].filter((uno) => uno.matches("img, video") && seVeElMedio(uno)).map(cajaDe);
    const mayor = medios.sort((a, b) => area(b) - area(a))[0];
    if (mayor !== undefined && area(mayor) >= parteDeLaImagen * area(caja)) return { tipo: "imagen", caja: mayor };
    const candidatas = [hijo, ...hijo.children, ...[...hijo.children].flatMap((uno) => [...uno.children])].filter((uno) => conFondo(uno));
    const fondo = candidatas.map(cajaDe).find((una) => area(una) >= 0.8 * area(caja));
    return fondo === undefined ? null : { tipo: "caja", caja: fondo };
  };
  const hijosDe = (grilla) =>
    [...grilla.children].flatMap((hijo) => (getComputedStyle(hijo).display === "contents" ? [...hijo.children] : [hijo])).filter(seVe);
  const grillas = [];
  for (const elemento of document.querySelectorAll("body *")) {
    const estilo = getComputedStyle(elemento);
    if (estilo.display !== "grid" && estilo.display !== "inline-grid") continue;
    if (!seVe(elemento)) continue;
    const columnas = estilo.gridTemplateColumns;
    const pistas = columnas.split(/\s+/).filter((pista) => /px$/.test(pista)).length;
    const subgrilla = columnas.startsWith("subgrid");
    if (!subgrilla && pistas < 2) continue;
    const hijos = hijosDe(elemento).map((hijo) => {
      const caja = cajaDe(hijo);
      const visual = visualDe(hijo, caja);
      return { nombre: nombreDe(hijo), caja, tipo: visual?.tipo ?? null, visual: visual?.caja ?? null };
    });
    if (hijos.length > 1) grillas.push({ nombre: nombreDe(elemento), deLaPagina: subgrilla || pistas === 12, hijos });
  }
  // Las líneas de la grilla de 12: las de la más ancha que no es una subgrilla (todas caen sobre las mismas).
  const deDoce = [...document.querySelectorAll("main *")].filter((elemento) => {
    const estilo = getComputedStyle(elemento);
    return estilo.display === "grid" && !estilo.gridTemplateColumns.startsWith("subgrid") && estilo.gridTemplateColumns.split(/\s+/).length === 12 && seVe(elemento);
  });
  const ancha = deDoce.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
  let lineas = null;
  if (ancha !== undefined) {
    const estilo = getComputedStyle(ancha);
    const pistas = estilo.gridTemplateColumns.split(/\s+/).map(parseFloat);
    const espacio = parseFloat(estilo.columnGap) || 0;
    let x = ancha.getBoundingClientRect().left + scrollX + parseFloat(estilo.paddingLeft) + parseFloat(estilo.borderLeftWidth);
    const inicios = [];
    const finales = [];
    for (const pista of pistas) {
      inicios.push(x);
      finales.push(x + pista);
      x += pista + espacio;
    }
    lineas = { inicios, finales };
  }
  // Una caja: fondo propio y esquinas redondeadas (la de un plan). Lo de adentro se alinea con su relleno, no con la grilla.
  const dentroDeUnaCaja = (elemento) => {
    for (let padre = elemento.parentElement; padre !== null && padre.tagName !== "MAIN"; padre = padre.parentElement) {
      if (conFondo(padre) && parseFloat(getComputedStyle(padre).borderTopLeftRadius) > 0) return true;
    }
    return false;
  };
  // Los filetes: lo de `main` con una línea arriba que se ve, sin bordes a los costados (un botón o un campo con su borde no es un filete).
  const filetes = [...document.querySelectorAll("main *")]
    .filter((elemento) => {
      const estilo = getComputedStyle(elemento);
      const arriba = parseFloat(estilo.borderTopWidth) > 0 && estilo.borderTopStyle !== "none";
      const costados = parseFloat(estilo.borderLeftWidth) > 0 || parseFloat(estilo.borderRightWidth) > 0;
      return arriba && !costados && seVe(elemento) && !dentroDeUnaCaja(elemento);
    })
    .map((elemento) => ({ nombre: nombreDe(elemento), caja: cajaDe(elemento) }));
  // Los pares que van en el mismo lugar: el primero que se ve de cada selector.
  const primero = (selector) => [...document.querySelectorAll(selector)].find((elemento) => seVeElMedio(elemento));
  const pares = alineados.flatMap(({ nombre, selectores }) => {
    const elementos = selectores.map(primero);
    return elementos.every((elemento) => elemento !== undefined) ? [{ nombre, cajas: elementos.map(cajaDe) }] : [];
  });
  return { hueco, grillas, lineas, filetes, alineados: pares };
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
  const requerir = createRequire(import.meta.url);
  const version = requerir(`${carpeta}/package.json`).version;
  if (version !== VERSION_DE_PLAYWRIGHT) {
    console.error(`PLAYWRIGHT_CORE es la versión ${version}; se esperaba ${VERSION_DE_PLAYWRIGHT}.`);
    process.exit(2);
  }
  return requerir(carpeta);
}

/** Baja la página de a una pantalla, así cada `Reveal` entra y queda en su lugar, y vuelve arriba. */
async function recorrer(pagina) {
  const alto = await pagina.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < alto; y += 500) {
    await pagina.evaluate((hasta) => window.scrollTo(0, hasta), y);
    await pagina.waitForTimeout(80);
  }
  await pagina.evaluate(() => window.scrollTo(0, 0));
  await pagina.waitForTimeout(700);
}

async function principal() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      url: { type: "string", default: "http://localhost:3106" },
      anchos: { type: "string", default: ANCHOS_POR_OMISION.join(",") },
      detalle: { type: "boolean", default: false },
    },
  });
  const anchos = values.anchos.split(",").map(Number);
  if (anchos.some((ancho) => !Number.isInteger(ancho) || ancho < 320)) {
    console.error(`--anchos tiene que ser una lista de enteros de 320 o más, no «${values.anchos}».`);
    process.exit(2);
  }
  const rutas = positionals.length === 0 ? RUTAS_POR_OMISION : positionals;
  const { chromium } = cargarPlaywright();
  const navegador = await chromium.launch();
  const fallas = [];
  try {
    for (const ruta of rutas) {
      for (const ancho of anchos) {
        // Sin movimiento: las entradas no corren nada de lugar mientras se mide.
        const contexto = await navegador.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
        try {
          const pagina = await contexto.newPage();
          const respuesta = await pagina.goto(new URL(ruta, values.url).href, { waitUntil: "load", timeout: 120_000 });
          if (respuesta?.status() !== 200) {
            fallas.push(`${ruta} a ${ancho}: respondió ${respuesta?.status() ?? "nada"}.`);
            continue;
          }
          await recorrer(pagina);
          const medidas = await pagina.evaluate(medirLasGrillas, { parteDeLaImagen: PARTE_DE_LA_IMAGEN, alineados: ALINEADOS });
          if (values.detalle) for (const linea of detalleDe(medidas)) console.log(`${ruta} a ${ancho}: ${linea}`);
          const propias = revisarMedidas(medidas);
          fallas.push(...propias.map((falla) => `${ruta} a ${ancho}: ${falla}`));
          const cuantos = `${medidas.grillas.length} grillas, ${medidas.filetes.length} filetes, ${medidas.alineados.length} pares`;
          console.log(`${ruta} a ${ancho}: ${cuantos}, ${propias.length === 0 ? "todo parejo" : `${propias.length} fallan`}`);
        } finally {
          await contexto.close();
        }
      }
    }
  } finally {
    await navegador.close();
  }
  if (fallas.length > 0) {
    console.error(`\n${fallas.length} fallan:\n${fallas.map((falla) => `- ${falla}`).join("\n")}`);
    process.exit(1);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
