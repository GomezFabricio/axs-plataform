// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { ClaveEstilo, SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { contenidoDeAcosta } from "@axs/cms-client/fixtures";
import { MotionGlobalConfig } from "framer-motion";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo, LIMITE_DEL_MOVIMIENTO_SOLO, type ManifiestoDeLujo } from "../../src/lujo";
import { FUNDIDO_AL_DETENERSE } from "../../src/lujo/pasarela/medidas";
import { instalarDispositivo } from "../soporte/dispositivo";
import { archivosDe } from "../soporte/guardias";
import { DIAPOSITIVAS_DE_PRUEBA, MANIFIESTO_DE_PRUEBA, MANIFIESTO_DE_PRUEBA_CON_INICIO, MATERIAL_DE_PRUEBA, seccionDePasarela } from "../soporte/pasarela";

/**
 * La pasarela de productos (diseño del molde de perfumerías, sección 8.1): video por tramos con su versión estática. Lo del
 * servidor es siempre la estática (no sabe la conexión ni si el video va a poder correr); al hidratar, con movimiento, material
 * y la sección en pantalla, pasa al video. happy-dom no reproduce video: los tests disparan los eventos que el navegador
 * dispararía (`canplay`, `ended`) y miran lo que la sección hace con ellos.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Los fundidos terminan de una vez: lo que se prueba es qué se ve, no la animación, y una animación cortada al desmontar deja un
// rechazo suelto en happy-dom.
MotionGlobalConfig.skipAnimations = true;

// En happy-dom, `URL` es la del DOM y no arma direcciones `file:`: la raíz sale de la ruta del archivo.
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const AJUSTES = contenidoDeAcosta.ajustes;
const NOMBRES = DIAPOSITIVAS_DE_PRUEBA.map(({ producto }) => producto.nombre);

/** Un `IntersectionObserver` que el test maneja: `verse(true)` dice que la sección entró en pantalla. */
const observadores: Array<{ aviso: (entradas: Array<{ target: Element; isIntersecting: boolean }>) => void; objetivos: Element[] }> = [];
class ObservadorDePrueba {
  private readonly registro: (typeof observadores)[number];
  constructor(aviso: (typeof observadores)[number]["aviso"]) {
    this.registro = { aviso, objetivos: [] };
    observadores.push(this.registro);
  }
  observe(objetivo: Element) {
    this.registro.objetivos.push(objetivo);
  }
  unobserve() {}
  disconnect() {
    this.registro.objetivos = [];
  }
  takeRecords() {
    return [];
  }
}

async function verse(seVe: boolean): Promise<void> {
  await act(async () => {
    for (const { aviso, objetivos } of observadores) aviso(objetivos.map((target) => ({ target, isIntersecting: seVe })));
  });
}

// Una sola vez: `useSeMueve` guarda la lista del dispositivo que recibe la primera vez.
const dispositivo = instalarDispositivo();
const raices: Root[] = [];

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", ObservadorDePrueba);
  dispositivo.fijar(false);
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  for (const enlace of document.head.querySelectorAll('link[rel="preload"]')) enlace.remove();
  observadores.length = 0;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function elementoDe(seccion: SeccionDePasarelaDeProductos, manifiesto: ManifiestoDeLujo, estilo: ClaveEstilo) {
  const registro = crearRegistroDeLujo(manifiesto);
  return (
    <ProveedorDeMovimiento estilo={estilo}>
      <Renderizador secciones={[seccion]} ajustes={AJUSTES} registro={registro} />
    </ProveedorDeMovimiento>
  );
}

async function hidratar({
  seccion = seccionDePasarela(),
  manifiesto = MANIFIESTO_DE_PRUEBA,
  estilo = "suave",
}: { seccion?: SeccionDePasarelaDeProductos; manifiesto?: ManifiestoDeLujo; estilo?: ClaveEstilo } = {}): Promise<HTMLElement> {
  const elemento = elementoDe(seccion, manifiesto, estilo);
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

const seccionDe = (contenedor: HTMLElement) => contenedor.querySelector<HTMLElement>("[data-pasarela]")!;
const escenarioDe = (contenedor: HTMLElement) => contenedor.querySelector<HTMLElement>("[data-escenario]")!;
const nombreVisible = (contenedor: HTMLElement) => contenedor.querySelector("[data-informacion] [data-nombre]")!.textContent;
const control = (contenedor: HTMLElement, cual: "anterior" | "siguiente") =>
  contenedor.querySelector<HTMLButtonElement>(`[data-control="${cual}"]`)!;
const video = (contenedor: HTMLElement, diapositiva: number, tramo: "entrada" | "giro" | "salida") =>
  contenedor.querySelector<HTMLVideoElement>(`video[data-diapositiva="${diapositiva}"][data-tramo="${tramo}"]`);

async function disparar(objetivo: EventTarget, evento: string): Promise<void> {
  await act(async () => {
    objetivo.dispatchEvent(new Event(evento));
  });
}

async function tocar(boton: HTMLElement): Promise<void> {
  await act(async () => boton.click());
}

async function tecla(objetivo: HTMLElement, key: string): Promise<void> {
  await act(async () => {
    objetivo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}

/** Hidrata con material y movimiento, entra en pantalla, el primer video puede correr y termina su entrada: queda girando. */
async function girando(): Promise<HTMLElement> {
  const contenedor = await hidratar();
  await verse(true);
  await disparar(video(contenedor, 0, "entrada")!, "canplay");
  await disparar(video(contenedor, 0, "entrada")!, "ended");
  expect(seccionDe(contenedor).dataset["tramo"]).toBe("girando");
  return contenedor;
}

/**
 * Las direcciones de las imágenes que el escenario dibuja ahora, de abajo hacia arriba (la última es la que se ve): el póster de la
 * diapositiva que se ve y, encima, su cuadro de inicio mientras entra.
 */
const imagenesDelEscenario = (contenedor: HTMLElement) => [...escenarioDe(contenedor).querySelectorAll("img")].map((imagen) => imagen.getAttribute("src"));
/** La que se ve: la de más arriba. */
const imagenVisible = (contenedor: HTMLElement) => imagenesDelEscenario(contenedor).at(-1);

const POSTER = "/lujo/prueba/poster-720.webp";
const inicioDe = (clave: string) => `/lujo/${clave}/inicio-720.webp`;
const CLAVES = DIAPOSITIVAS_DE_PRUEBA.map(({ material }) => material);

describe("el cuadro de inicio de la pasarela", () => {
  it("con cuadro de inicio, la pasarela lo muestra antes de arrancar y no salta al póster", async () => {
    const contenedor = await hidratar({ manifiesto: MANIFIESTO_DE_PRUEBA_CON_INICIO });
    // Lo que el servidor dibuja es la estática: el póster.
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);

    await verse(true);
    // Pasó al video y todavía no arrancó: el cuadro que se ve es el primero de la entrada, no el póster.
    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");
    // El póster queda debajo, como lo que ya estaba en pantalla mientras el cuadro de inicio llega; lo que se ve es el cuadro de inicio.
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER, inicioDe(CLAVES[0]!)]);
    expect(imagenVisible(contenedor)).toBe(inicioDe(CLAVES[0]!));
    expect(escenarioDe(contenedor).querySelector("img[data-inicio]")!.getAttribute("srcset")).toBe(`${inicioDe(CLAVES[0]!)} 720w, /lujo/${CLAVES[0]}/inicio-1440.webp 1440w`);

    // Al poder correr la entrada y mientras corre, sigue siendo el cuadro de inicio lo que se ve.
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    expect(imagenVisible(contenedor)).toBe(inicioDe(CLAVES[0]!));

    // Pasada la entrada, solo el póster, que es lo que queda debajo del giro.
    await disparar(video(contenedor, 0, "entrada")!, "ended");
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);
  });

  it("cada diapositiva que entra muestra su propio cuadro de inicio, y la salida del que se va sigue sobre su póster", async () => {
    const contenedor = await hidratar({ manifiesto: MANIFIESTO_DE_PRUEBA_CON_INICIO });
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    await disparar(video(contenedor, 0, "entrada")!, "ended");

    await tocar(control(contenedor, "siguiente"));
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("saliendo");
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);

    await disparar(video(contenedor, 0, "salida")!, "ended");
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("entrando");
    expect(nombreVisible(contenedor)).toBe(NOMBRES[1]);
    expect(imagenVisible(contenedor)).toBe(inicioDe(CLAVES[1]!));
  });

  it("sin él, todo como hoy: el póster en la entrada y en todo lo demás, y nada de cuadros de inicio en la página", async () => {
    const contenedor = await hidratar();
    await verse(true);

    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);
    await disparar(video(contenedor, 0, "entrada")!, "ended");
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);
    expect(contenedor.innerHTML).not.toContain("inicio");
  });

  it("lo que arranca solo sigue en 5 segundos o menos con el cuadro de inicio, y queda el póster, no el cuadro de inicio", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar({ manifiesto: MANIFIESTO_DE_PRUEBA_CON_INICIO });
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    expect(imagenVisible(contenedor)).toBe(inicioDe(CLAVES[0]!));

    await act(async () => vi.advanceTimersByTime(LIMITE_DEL_MOVIMIENTO_SOLO - FUNDIDO_AL_DETENERSE - 1));
    expect([...contenedor.querySelectorAll("video")].some((elemento) => !elemento.paused)).toBe(true);
    await act(async () => vi.advanceTimersByTime(FUNDIDO_AL_DETENERSE + 1));

    // Corte en plena entrada: ningún video corre ni se ve, y lo que queda es el póster (la prueba), no el primer cuadro de la entrada.
    expect([...contenedor.querySelectorAll("video")].filter((elemento) => !elemento.paused)).toEqual([]);
    expect([...contenedor.querySelectorAll("video")].filter((elemento) => elemento.style.opacity !== "0")).toEqual([]);
    expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);
    expect(control(contenedor, "siguiente").hasAttribute("aria-disabled")).toBe(false);
  });

  it("la versión estática muestra los pósters, también si el material trae cuadro de inicio", async () => {
    const delServidor = renderToStaticMarkup(elementoDe(seccionDePasarela(), MANIFIESTO_DE_PRUEBA_CON_INICIO, "suave"));
    expect(delServidor).toContain('data-modo="estatica"');
    expect(delServidor).toContain("poster-720.webp");
    expect(delServidor).not.toContain("inicio");

    // Con ahorro de datos, con una conexión lenta y con menos movimiento, que el navegador también deja en la estática.
    for (const [antes, estilo] of [
      [() => vi.stubGlobal("navigator", { ...navigator, connection: { saveData: true } }), "suave"],
      [() => vi.stubGlobal("navigator", { ...navigator, connection: { effectiveType: "3g" } }), "suave"],
      [() => undefined, "sin-animacion"],
    ] as const) {
      antes();
      const contenedor = await hidratar({ manifiesto: MANIFIESTO_DE_PRUEBA_CON_INICIO, estilo });
      await verse(true);
      expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
      expect(imagenesDelEscenario(contenedor)).toEqual([POSTER]);
      for (const raiz of raices.splice(0)) act(() => raiz.unmount());
      vi.unstubAllGlobals();
      vi.stubGlobal("IntersectionObserver", ObservadorDePrueba);
      observadores.length = 0;
    }
  });

  it("mientras gira uno, se precarga el cuadro de inicio del que viene, junto a su póster", async () => {
    // Rutas que ningún otro test pidió: React recuerda lo que ya precargó en el documento y no lo vuelve a pedir.
    const manifiesto = Object.fromEntries(
      CLAVES.map((clave) => [
        clave,
        {
          ...MATERIAL_DE_PRUEBA,
          poster: { grande: `precarga/${clave}/poster-1440.webp`, chico: `precarga/${clave}/poster-720.webp` },
          inicio: { grande: `precarga/${clave}/inicio-1440.webp`, chico: `precarga/${clave}/inicio-720.webp` },
        },
      ]),
    );
    const precargadas = () => [...document.head.querySelectorAll('link[rel="preload"][as="image"]')].map((enlace) => enlace.getAttribute("imagesrcset") ?? "");
    const contenedor = await hidratar({ manifiesto });
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    // Mientras entra, nada del que viene.
    expect(precargadas().filter((conjunto) => conjunto.includes(`precarga/${CLAVES[1]}/`))).toEqual([]);
    await disparar(video(contenedor, 0, "entrada")!, "ended");

    expect(precargadas().some((conjunto) => conjunto.includes(`precarga/${CLAVES[1]}/inicio-720.webp 720w`))).toBe(true);
    expect(precargadas().some((conjunto) => conjunto.includes(`precarga/${CLAVES[1]}/poster-720.webp 720w`))).toBe(true);
  });
});

describe("la nota de la pasarela", () => {
  const NOTA = "Video real, acelerado.";

  it("la nota va debajo del video, nunca dentro", async () => {
    for (const manifiesto of [{}, MANIFIESTO_DE_PRUEBA]) {
      const plantilla = document.createElement("div");
      plantilla.innerHTML = renderToStaticMarkup(elementoDe(seccionDePasarela({ nota: NOTA }), manifiesto, "suave"));
      const escenario = escenarioDe(plantilla);
      const nota = plantilla.querySelector<HTMLElement>("[data-nota]")!;

      expect(nota.textContent).toBe(NOTA);
      expect(escenario.contains(nota)).toBe(false);
      expect(escenario.textContent!.trim()).toBe("");
      // Después del escenario en el documento, y antes de la información del producto.
      expect(escenario.compareDocumentPosition(nota) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(nota.compareDocumentPosition(plantilla.querySelector("[data-informacion]")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(seccionDe(plantilla).contains(nota)).toBe(true);
    }

    // Con el video corriendo sigue afuera del escenario, que no suma ningún texto.
    const contenedor = await hidratar({ seccion: seccionDePasarela({ nota: NOTA }) });
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");
    expect(escenarioDe(contenedor).contains(contenedor.querySelector("[data-nota]"))).toBe(false);
    expect(escenarioDe(contenedor).textContent!.trim()).toBe("");
    expect(contenedor.querySelector("[data-nota]")!.textContent).toBe(NOTA);
  });

  it("sin nota (nula, vacía o de solo espacios) la pasarela no dibuja nada de más", () => {
    const sinNada = renderToStaticMarkup(elementoDe(seccionDePasarela({ nota: null }), MANIFIESTO_DE_PRUEBA, "suave"));
    const vacia = renderToStaticMarkup(elementoDe(seccionDePasarela({ nota: "" }), MANIFIESTO_DE_PRUEBA, "suave"));
    // Una respuesta guardada de antes de que el CMS recortara la nota todavía puede traer espacios: el componente no dibuja un `<p>` vacío.
    const deEspacios = renderToStaticMarkup(elementoDe(seccionDePasarela({ nota: "  \u00a0 " }), MANIFIESTO_DE_PRUEBA, "suave"));

    expect(sinNada).not.toContain("data-nota");
    expect(sinNada).not.toMatch(/<section[^>]*data-con-nota/);
    expect(vacia).toBe(sinNada);
    expect(deEspacios).toBe(sinNada);
  });

  it("la nota no cambia el resto de la página: sacada, queda el HTML de la pasarela sin nota", () => {
    const con = renderToStaticMarkup(elementoDe(seccionDePasarela({ nota: NOTA }), MANIFIESTO_DE_PRUEBA, "suave"));
    const sin = renderToStaticMarkup(elementoDe(seccionDePasarela({ nota: null }), MANIFIESTO_DE_PRUEBA, "suave"));
    const quitada = con.replace(/<p class="pasarela-nota" data-nota="">[^<]*<\/p>/, "").replace(' data-con-nota=""', "");

    expect(quitada).toBe(sin);
  });
});

describe("la pasarela de productos", () => {
  it("una diapositiva sin género ni familia no dibuja la línea de la familia", async () => {
    const diapositivas = DIAPOSITIVAS_DE_PRUEBA.map((diapositiva, i) =>
      i === 0 ? { ...diapositiva, producto: { ...diapositiva.producto, genero: null, familia: null } } : diapositiva,
    );
    const contenedor = await hidratar({ seccion: seccionDePasarela({ diapositivas }) });
    const informacion = contenedor.querySelector("[data-informacion]")!;

    expect(informacion.textContent).toContain(NOMBRES[0]);
    expect(informacion.querySelector(".pasarela-familia")).toBeNull();
    expect(informacion.textContent).not.toMatch(/(^|\s),(\s|$)/);
  });

  it("con menos de dos diapositivas no se dibuja", () => {
    const seccion = seccionDePasarela({ diapositivas: DIAPOSITIVAS_DE_PRUEBA.slice(0, 1) });

    for (const html of [renderToStaticMarkup(elementoDe(seccion, MANIFIESTO_DE_PRUEBA, "suave")), renderToStaticMarkup(elementoDe(seccionDePasarela({ diapositivas: [] }), {}, "suave"))]) {
      // Solo queda el contenedor del proveedor de movimiento, vacío.
      expect(html).not.toContain("<section");
      expect(html).toMatch(/^<div data-movimiento="suave"[^>]*><\/div>$/);
    }
  });

  it("la pasarela sin material dibuja la versión estática con las fotos del CMS", async () => {
    const primera = DIAPOSITIVAS_DE_PRUEBA[0]!.producto;
    const html = renderToStaticMarkup(elementoDe(seccionDePasarela(), {}, "suave"));

    expect(html).toContain('data-modo="estatica"');
    expect(html).toContain(`<img src="${primera.imagen!.url}" alt="${primera.imagen!.textoAlternativo}"`);
    expect(html.replace(/\s/g, "")).toContain("object-fit:cover");
    expect(html).not.toContain("<video");

    // Hidratada, con movimiento y en pantalla, sigue estática: no hay material que correr.
    const contenedor = await hidratar({ manifiesto: {} });
    await verse(true);

    expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
    expect(contenedor.querySelector("video")).toBeNull();
    expect(nombreVisible(contenedor)).toBe(NOMBRES[0]);
  });

  it("si falta el material de una sola diapositiva, toda la pasarela queda estática y esa diapositiva usa la foto del CMS", async () => {
    const { "ambar-zarqa": _sinMaterial, ...resto } = MANIFIESTO_DE_PRUEBA;
    const html = renderToStaticMarkup(elementoDe(seccionDePasarela(), resto, "suave"));
    expect(html).toContain(`src="${DIAPOSITIVAS_DE_PRUEBA[0]!.producto.imagen!.url}"`);

    const contenedor = await hidratar({ manifiesto: resto });
    await verse(true);
    expect(contenedor.querySelector("video")).toBeNull();

    // La segunda sí tiene póster.
    await tocar(control(contenedor, "siguiente"));
    expect(escenarioDe(contenedor).querySelector("img")!.getAttribute("src")).toBe("/lujo/prueba/poster-720.webp");
  });

  it("la leyenda ilustrativa va solo con la diapositiva cuyo escenario dibuja la foto del CMS, y cambia con ella", async () => {
    const { "ambar-zarqa": _sinMaterial, ...resto } = MANIFIESTO_DE_PRUEBA;
    // Las dos primeras marcadas: la primera no tiene material (foto del CMS), la segunda sí (póster).
    const diapositivas = DIAPOSITIVAS_DE_PRUEBA.map((diapositiva, posicion) => ({ ...diapositiva, producto: { ...diapositiva.producto, imagenIlustrativa: posicion < 2 } }));
    const contenedor = await hidratar({ seccion: seccionDePasarela({ diapositivas }), manifiesto: resto });
    await verse(true);
    const leyendas = () => [...contenedor.querySelectorAll("[data-leyenda-ilustrativa]")].map((leyenda) => leyenda.textContent);

    expect(leyendas()).toEqual([AJUSTES.textosDeFotos.ilustrativa]);
    expect(escenarioDe(contenedor).querySelector("[data-leyenda-ilustrativa]")).toBeNull();

    await tocar(control(contenedor, "siguiente"));
    expect(escenarioDe(contenedor).querySelector("img")!.getAttribute("src")).toBe("/lujo/prueba/poster-720.webp");
    expect(leyendas()).toEqual([]);
  });

  it("lo del servidor, con material, es la versión estática con el póster: se ve sin JavaScript", () => {
    const html = renderToStaticMarkup(elementoDe(seccionDePasarela(), MANIFIESTO_DE_PRUEBA, "suave"));

    expect(html).toContain('data-modo="estatica"');
    expect(html).toContain('srcSet="/lujo/prueba/poster-720.webp 720w, /lujo/prueba/poster-1440.webp 1440w"');
    expect(html).not.toContain("<video");
    // La información del primer producto, entera y visible: nada arranca con opacidad 0.
    expect(html).toContain(NOMBRES[0]);
    expect(html).not.toMatch(/opacity:\s*0[;"]/);
  });

  it("con movimiento, material y la sección en pantalla, pasa al video: la entrada del primero y después el giro, una sola vez", async () => {
    const contenedor = await hidratar();
    expect(contenedor.querySelector("video")).toBeNull();

    await verse(true);
    const entrada = video(contenedor, 0, "entrada")!;
    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");
    expect(entrada.muted).toBe(true);
    expect(entrada.hasAttribute("playsinline")).toBe(true);
    expect(entrada.hasAttribute("controls")).toBe(false);
    expect(entrada.getAttribute("src")).toBe("/lujo/prueba/entrada-720.mp4");
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("entrando");

    await disparar(entrada, "canplay");
    await disparar(entrada, "ended");

    expect(seccionDe(contenedor).dataset["tramo"]).toBe("girando");
    expect(video(contenedor, 0, "giro")!.loop).toBe(false);
  });

  it("siguiente no hace nada mientras corre una transición", async () => {
    const contenedor = await girando();

    await tocar(control(contenedor, "siguiente"));
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("saliendo");
    expect(control(contenedor, "siguiente").getAttribute("aria-disabled")).toBe("true");

    // Dos toques más durante la salida, uno con el teclado: no saltean ningún producto.
    await tocar(control(contenedor, "siguiente"));
    await tecla(seccionDe(contenedor), "ArrowRight");
    await disparar(video(contenedor, 0, "salida")!, "ended");

    expect(seccionDe(contenedor).dataset["indice"]).toBe("1");
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("entrando");
    expect(nombreVisible(contenedor)).toBe(NOMBRES[1]);

    // Tampoco durante la entrada del siguiente.
    await tocar(control(contenedor, "siguiente"));
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("entrando");
    await disparar(video(contenedor, 1, "entrada")!, "ended");
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("girando");
    expect(control(contenedor, "siguiente").hasAttribute("aria-disabled")).toBe(false);
  });

  it("anterior corre la salida del actual y la entrada del de antes; desde el primero vuelve al último", async () => {
    const contenedor = await girando();

    await tocar(control(contenedor, "anterior"));
    await disparar(video(contenedor, 0, "salida")!, "ended");

    expect(seccionDe(contenedor).dataset["indice"]).toBe(String(NOMBRES.length - 1));
    expect(nombreVisible(contenedor)).toBe(NOMBRES.at(-1));
    expect(video(contenedor, NOMBRES.length - 1, "entrada")).not.toBeNull();
  });

  it("mientras entra, la salida pide solo los metadatos; mientras gira, se precarga la entrada del siguiente y nada más", async () => {
    const entrando = await hidratar();
    await verse(true);
    expect(video(entrando, 0, "salida")!.getAttribute("preload")).toBe("metadata");
    expect(video(entrando, 1, "entrada")).toBeNull();
    for (const raiz of raices.splice(0)) act(() => raiz.unmount());

    const contenedor = await girando();

    expect(video(contenedor, 1, "entrada")!.getAttribute("preload")).toBe("auto");
    expect(video(contenedor, 0, "salida")!.getAttribute("preload")).toBe("auto");
    expect(video(contenedor, 2, "entrada")).toBeNull();
    // Nunca más de dos productos bajados antes de tocar «siguiente» (diseño, sección 12).
    const productos = new Set([...contenedor.querySelectorAll("video[preload=auto]")].map((elemento) => elemento.getAttribute("data-diapositiva")));
    expect(productos.size).toBeLessThanOrEqual(2);
  });

  it("el texto nunca va dentro del contenedor del video", async () => {
    for (const manifiesto of [{}, MANIFIESTO_DE_PRUEBA]) {
      const html = renderToStaticMarkup(elementoDe(seccionDePasarela(), manifiesto, "suave"));
      const plantilla = document.createElement("div");
      plantilla.innerHTML = html;
      const escenario = escenarioDe(plantilla);

      expect(escenario.textContent!.trim()).toBe("");
      expect(escenario.querySelector("h2, h3, p, a, button, span")).toBeNull();
      expect(plantilla.querySelector("[data-informacion]")!.textContent).toContain(NOMBRES[0]);
      expect(escenario.contains(plantilla.querySelector("[data-informacion]"))).toBe(false);
    }

    const contenedor = await girando();
    const escenario = escenarioDe(contenedor);
    expect(escenario.querySelectorAll("video").length).toBeGreaterThan(0);
    expect(escenario.textContent!.trim()).toBe("");
    expect(escenario.querySelector("h2, h3, p, a, button, span")).toBeNull();
  });

  it("los controles tienen el aria-label de sus textos y responden a las flechas", async () => {
    const seccion = seccionDePasarela();
    const contenedor = await hidratar({ seccion, manifiesto: {} });
    await verse(true);

    expect(control(contenedor, "anterior").getAttribute("aria-label")).toBe(seccion.textos.anterior);
    expect(control(contenedor, "siguiente").getAttribute("aria-label")).toBe(seccion.textos.siguiente);
    expect(control(contenedor, "siguiente").querySelector("i")!.className).toContain("ph-arrow-right");
    expect(control(contenedor, "anterior").querySelector("i")!.className).toContain("ph-arrow-left");

    await tocar(control(contenedor, "siguiente"));
    expect(nombreVisible(contenedor)).toBe(NOMBRES[1]);

    control(contenedor, "siguiente").focus();
    await tecla(control(contenedor, "siguiente"), "ArrowRight");
    expect(nombreVisible(contenedor)).toBe(NOMBRES[2]);

    await tecla(seccionDe(contenedor), "ArrowLeft");
    await tecla(seccionDe(contenedor), "ArrowLeft");
    await tecla(seccionDe(contenedor), "ArrowLeft");
    expect(nombreVisible(contenedor)).toBe(NOMBRES.at(-1));

    // Otra tecla no hace nada.
    await tecla(seccionDe(contenedor), "Enter");
    expect(nombreVisible(contenedor)).toBe(NOMBRES.at(-1));
  });

  it("con video, las flechas del teclado hacen lo mismo que «siguiente»", async () => {
    const contenedor = await girando();

    await tecla(seccionDe(contenedor), "ArrowRight");

    expect(seccionDe(contenedor).dataset["tramo"]).toBe("saliendo");
  });

  it("el botón de consulta es el principal, con el mensaje del producto y su primera presentación", async () => {
    const contenedor = await hidratar({ manifiesto: {} });
    const [primera, segunda] = DIAPOSITIVAS_DE_PRUEBA;
    const boton = () => contenedor.querySelector<HTMLAnchorElement>("[data-informacion] a[data-boton-de-accion]")!;
    const esperado = (nombre: string, presentacion: string) => encodeURIComponent(`Hola, ¿tienen ${nombre} en ${presentacion}?`);

    expect(boton().textContent).toBe("Consultar");
    expect(boton().getAttribute("style")).toContain("var(--acento-texto)");
    expect(boton().getAttribute("href")).toContain(esperado(primera!.producto.nombre, primera!.producto.presentaciones[0]!.etiqueta));

    await tocar(control(contenedor, "siguiente"));
    expect(boton().getAttribute("href")).toContain(esperado(segunda!.producto.nombre, segunda!.producto.presentaciones[0]!.etiqueta));
  });

  it("si el primer video no puede reproducirse en 4 segundos, queda la versión estática", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar();
    await verse(true);
    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");

    await act(async () => vi.advanceTimersByTime(3999));
    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");
    await act(async () => vi.advanceTimersByTime(1));

    expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
    expect(contenedor.querySelector("video")).toBeNull();
    // Y no vuelve a intentarlo: salir y volver a la pantalla la deja estática.
    await verse(false);
    await verse(true);
    expect(contenedor.querySelector("video")).toBeNull();
  });

  it("si el primer video puede correr antes de los 4 segundos, sigue el video", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar();
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");

    await act(async () => vi.advanceTimersByTime(10_000));

    expect(escenarioDe(contenedor).dataset["modo"]).toBe("video");
  });

  it("lo que arranca solo se detiene a los 5 segundos: nada queda moviéndose y se ve el póster", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar();
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    await disparar(video(contenedor, 0, "entrada")!, "ended");
    const giro = video(contenedor, 0, "giro")!;
    expect(giro.paused).toBe(false);

    // Corre hasta que empieza el fundido al póster, que termina justo en el límite.
    await act(async () => vi.advanceTimersByTime(LIMITE_DEL_MOVIMIENTO_SOLO - FUNDIDO_AL_DETENERSE - 1));
    expect(giro.paused).toBe(false);
    expect(giro.style.opacity).toBe("1");
    await act(async () => vi.advanceTimersByTime(FUNDIDO_AL_DETENERSE + 1));

    // Ningún video corre ni se ve: queda el póster, que está debajo.
    expect([...contenedor.querySelectorAll("video")].filter((elemento) => !elemento.paused)).toEqual([]);
    expect([...contenedor.querySelectorAll("video")].filter((elemento) => elemento.style.opacity !== "0")).toEqual([]);
    expect(escenarioDe(contenedor).querySelector("img")!.getAttribute("src")).toBe("/lujo/prueba/poster-720.webp");
    // Y nada vuelve a arrancar solo: ni con el tiempo ni al salir y volver a la pantalla.
    const reproducir = vi.spyOn(HTMLMediaElement.prototype, "play");
    await act(async () => vi.advanceTimersByTime(60_000));
    await verse(false);
    await verse(true);
    expect(reproducir).not.toHaveBeenCalled();
    // Los controles siguen andando.
    expect(control(contenedor, "siguiente").hasAttribute("aria-disabled")).toBe(false);
  });

  it("si la entrada tarda, el límite cuenta igual desde que el primer video pudo correr: corta en medio de la entrada", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar();
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");

    await act(async () => vi.advanceTimersByTime(LIMITE_DEL_MOVIMIENTO_SOLO));

    expect([...contenedor.querySelectorAll("video")].filter((elemento) => !elemento.paused)).toEqual([]);
  });

  it("si el corte de los 5 segundos cae en plena entrada, los controles no quedan bloqueados y «siguiente» pasa al siguiente", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar();
    await verse(true);
    await disparar(video(contenedor, 0, "entrada")!, "canplay");
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("entrando");

    // La entrada no termina antes del corte: un video pausado no dispara `ended`.
    await act(async () => vi.advanceTimersByTime(LIMITE_DEL_MOVIMIENTO_SOLO));

    expect([...contenedor.querySelectorAll("video")].filter((elemento) => !elemento.paused)).toEqual([]);
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("girando");
    expect(control(contenedor, "siguiente").hasAttribute("aria-disabled")).toBe(false);
    expect(control(contenedor, "anterior").hasAttribute("aria-disabled")).toBe(false);

    await tocar(control(contenedor, "siguiente"));
    const salida = video(contenedor, 0, "salida")!;
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("saliendo");
    expect(salida.paused).toBe(false);
    await disparar(salida, "ended");

    expect(seccionDe(contenedor).dataset["indice"]).toBe("1");
    expect(nombreVisible(contenedor)).toBe(NOMBRES[1]);
  });

  it("el límite cuenta solo con la sección en pantalla: el tiempo afuera no lo gasta", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const contenedor = await hidratar();
    await verse(true);
    const entrada = video(contenedor, 0, "entrada")!;
    await disparar(entrada, "canplay");

    await act(async () => vi.advanceTimersByTime(2000));
    await verse(false);
    await act(async () => vi.advanceTimersByTime(60_000));
    // Afuera se pausó, pero no se quedó quieta: al volver sigue.
    expect(entrada.style.opacity).toBe("1");
    const reproducir = vi.spyOn(HTMLMediaElement.prototype, "play");
    await verse(true);
    expect(reproducir.mock.contexts).toContain(entrada);

    // Le quedan los 3 segundos que no gastó en pantalla.
    await act(async () => vi.advanceTimersByTime(LIMITE_DEL_MOVIMIENTO_SOLO - FUNDIDO_AL_DETENERSE - 2000 - 1));
    expect(entrada.paused).toBe(false);
    expect(entrada.style.opacity).toBe("1");
    await act(async () => vi.advanceTimersByTime(FUNDIDO_AL_DETENERSE + 1));
    expect([...contenedor.querySelectorAll("video")].filter((elemento) => !elemento.paused)).toEqual([]);
    expect(control(contenedor, "siguiente").hasAttribute("aria-disabled")).toBe(false);
  });

  it("un «siguiente» vuelve a reproducir, y lo que pidió la persona corre entero, sin el límite", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await girando();
    await act(async () => vi.advanceTimersByTime(LIMITE_DEL_MOVIMIENTO_SOLO));
    expect(video(contenedor, 0, "giro")!.paused).toBe(true);

    const pausar = vi.spyOn(HTMLMediaElement.prototype, "pause");
    await tocar(control(contenedor, "siguiente"));
    const salida = video(contenedor, 0, "salida")!;
    expect(salida.paused).toBe(false);
    expect(salida.style.opacity).toBe("1");

    // La salida, la entrada y el giro del siguiente corren enteros aunque pasen los 5 segundos.
    await act(async () => vi.advanceTimersByTime(10_000));
    expect(salida.paused).toBe(false);
    // Ni una pausa en el medio: nada la cortó, aunque algo la haya vuelto a arrancar enseguida.
    expect(pausar.mock.contexts).not.toContain(salida);
    await disparar(salida, "ended");
    await disparar(video(contenedor, 1, "entrada")!, "ended");
    const giro = video(contenedor, 1, "giro")!;
    pausar.mockClear();
    await act(async () => vi.advanceTimersByTime(10_000));
    expect(giro.paused).toBe(false);
    expect(giro.style.opacity).toBe("1");
    expect(pausar.mock.contexts).not.toContain(giro);

    // Al terminar el giro, la pasarela queda quieta en el póster: el giro no va en bucle.
    await disparar(giro, "ended");
    expect(giro.style.opacity).toBe("0");
    expect(seccionDe(contenedor).dataset["tramo"]).toBe("girando");
    expect(control(contenedor, "siguiente").hasAttribute("aria-disabled")).toBe(false);
  });

  it("los pósters y las fotos de la versión estática cargan cuando se acercan, no de entrada", async () => {
    for (const manifiesto of [MANIFIESTO_DE_PRUEBA, {}]) {
      const plantilla = document.createElement("div");
      plantilla.innerHTML = renderToStaticMarkup(elementoDe(seccionDePasarela(), manifiesto, "suave"));

      expect(escenarioDe(plantilla).querySelector("img")!.getAttribute("loading")).toBe("lazy");
    }

    const contenedor = await girando();
    expect(escenarioDe(contenedor).querySelector("img")!.getAttribute("loading")).toBe("lazy");
  });

  it("la versión estática pide la foto del siguiente solo con la sección en pantalla", async () => {
    // Una foto que ningún otro test pidió: React recuerda lo que ya precargó en el documento y no lo vuelve a pedir.
    const siguiente = "/muestrario/solo-para-este-test.png";
    const diapositivas = structuredClone(DIAPOSITIVAS_DE_PRUEBA);
    diapositivas[1]!.producto.imagen = { url: siguiente, textoAlternativo: "Frasco de prueba" };
    const precargadas = () => [...document.head.querySelectorAll('link[rel="preload"]')].map((enlace) => enlace.getAttribute("href"));
    await hidratar({ seccion: seccionDePasarela({ diapositivas }), manifiesto: {} });

    expect(precargadas()).not.toContain(siguiente);
    await verse(true);
    expect(precargadas()).toContain(siguiente);
  });

  it("un video que no carga deja la versión estática", async () => {
    const contenedor = await hidratar();
    await verse(true);

    await disparar(video(contenedor, 0, "entrada")!, "error");

    expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
  });

  it("fuera de pantalla, el video se pausa, y al volver sigue", async () => {
    const pausar = vi.spyOn(HTMLMediaElement.prototype, "pause");
    const reproducir = vi.spyOn(HTMLMediaElement.prototype, "play");
    const contenedor = await girando();
    const giro = video(contenedor, 0, "giro")!;
    pausar.mockClear();
    reproducir.mockClear();

    await verse(false);
    expect(pausar.mock.contexts).toContain(giro);

    await verse(true);
    expect(reproducir.mock.contexts).toContain(giro);
  });

  it.each([
    ["con menos movimiento del dispositivo", "suave", true],
    ["con el estilo sin animación", "sin-animacion", false],
  ] as const)("%s, queda la versión estática aunque haya material", async (_caso, estilo, pideMenos) => {
    dispositivo.fijar(pideMenos);
    const contenedor = await hidratar({ estilo });
    await verse(true);

    expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
    expect(contenedor.querySelector("video")).toBeNull();
    await tocar(control(contenedor, "siguiente"));
    expect(nombreVisible(contenedor)).toBe(NOMBRES[1]);
  });

  it("con ahorro de datos, queda la versión estática", async () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" }, configurable: true });
    try {
      const contenedor = await hidratar();
      await verse(true);

      expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
    } finally {
      delete (navigator as { connection?: unknown }).connection;
    }
  });

  it("con una conexión 3g, queda la versión estática", async () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: false, effectiveType: "3g" }, configurable: true });
    try {
      const contenedor = await hidratar();
      await verse(true);

      expect(escenarioDe(contenedor).dataset["modo"]).toBe("estatica");
    } finally {
      delete (navigator as { connection?: unknown }).connection;
    }
  });

  it("hidrata sin diferencias con lo del servidor", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    await hidratar();
    await hidratar({ manifiesto: {} });

    expect(errores).not.toHaveBeenCalled();
  });

  it("el componente no escucha el evento de scroll", async () => {
    const escuchados: Array<{ destino: EventTarget; tipo: string }> = [];
    const original = EventTarget.prototype.addEventListener;
    vi.spyOn(EventTarget.prototype, "addEventListener").mockImplementation(function (this: EventTarget, tipo, ...resto) {
      escuchados.push({ destino: this, tipo });
      return original.call(this, tipo, ...resto);
    });
    const contenedor = await girando();
    await tocar(control(contenedor, "siguiente"));
    await verse(false);

    // React escucha todos los eventos (también `scroll`) en la raíz donde monta, para repartirlos: eso no es del componente.
    expect(escuchados.filter(({ destino, tipo }) => tipo === "scroll" && destino !== contenedor)).toEqual([]);

    // Ni en el código: la pasarela y lo común del lujo (el producto estrella, de la tarea 12, lee el avance con `useScroll`).
    const archivos = archivosDe(join(RAIZ, "src", "lujo"), [".ts", ".tsx"])
      .map((archivo) => relative(RAIZ, archivo))
      .filter((archivo) => !archivo.slice("src/lujo/".length).includes("/") || archivo.startsWith("src/lujo/pasarela/"));
    expect(archivos).toContain("src/lujo/pasarela/Escenario.tsx");
    const conScroll = archivos.filter((archivo) => /["'`]scroll["'`]|onScroll|useScroll/.test(readFileSync(join(RAIZ, archivo), "utf8")));
    expect(conScroll).toEqual([]);
  });
});
