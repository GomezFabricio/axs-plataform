// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { ClaveEstilo, SeccionDeProductoEstrella } from "@axs/cms-client";
import { contenidoDeAcosta } from "@axs/cms-client/fixtures";
import { MotionGlobalConfig, type MotionValue } from "framer-motion";
import { act, type RefObject } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo, ESPERA_DEL_PRIMER_VIDEO, materialDePasarela, materialDeSecuencia, type ManifiestoDeLujo, type MaterialDeSecuencia } from "../../src/lujo";
import { cuadroParaAvance, primeraPasada, TOPE_DE_CUADROS_DECODIFICADOS } from "../../src/lujo/estrella/cargarCuadros";
import { MARGEN_DEL_ARRANQUE } from "../../src/lujo/estrella/Secuencia";
import { instalarDispositivo } from "../soporte/dispositivo";
import { archivosDe } from "../soporte/guardias";
import { CUADROS_CHICOS, CUADROS_GRANDES, MANIFIESTO_DE_LA_ESTRELLA, PRODUCTO_ESTRELLA, SECUENCIA_DE_PRUEBA, seccionDeEstrella } from "../soporte/estrella";
import { DIAPOSITIVAS_DE_PRUEBA, MANIFIESTO_DE_PRUEBA, MATERIAL_DE_PRUEBA, seccionDePasarela } from "../soporte/pasarela";

/**
 * El producto estrella (diseño del molde de perfumerías, sección 8.2): una secuencia de cuadros que avanza con el scroll, con su
 * versión estática. happy-dom no carga imágenes ni dibuja en un lienzo: los tests deciden cuándo llega cada cuadro (una `Image` de
 * mentira), miran qué se dibuja (un contexto de mentira) y mueven el avance del scroll con el valor que devuelve `useScroll` (un
 * `useScroll` de mentira que guarda con qué se lo llamó).
 */

const scroll = vi.hoisted(() => ({ llamadas: [] as Array<{ target?: RefObject<HTMLElement | null>; offset?: unknown }>, avance: null as MotionValue<number> | null }));
vi.mock("framer-motion", async (original) => {
  const real = await original<typeof import("framer-motion")>();
  return {
    ...real,
    useScroll: (opciones: (typeof scroll.llamadas)[number]) => {
      scroll.llamadas.push(opciones);
      scroll.avance ??= real.motionValue(0);
      return { scrollYProgress: scroll.avance };
    },
  };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
MotionGlobalConfig.skipAnimations = true;

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const AJUSTES = contenidoDeAcosta.ajustes;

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

/** Los cuadros que se pidieron, en orden: el test termina de bajar cada uno cuando quiere. */
let pedidas: Array<{ imagen: ImagenDePrueba; src: string; terminar: () => void; fallar: () => void }> = [];
class ImagenDePrueba {
  src = "";
  decoding = "auto";
  decodificada = false;
  readonly naturalWidth = 1080;
  readonly naturalHeight = 1080;
  readonly width = 1080;
  readonly height = 1080;
  decode(): Promise<void> {
    return new Promise((terminar, rechazar) => {
      pedidas.push({
        imagen: this,
        src: this.src,
        terminar: () => {
          this.decodificada = true;
          terminar();
        },
        fallar: () => rechazar(new Error("no llegó")),
      });
    });
  }
}

/** Los cuadros decodificados que la sección no soltó (lo que ocupa memoria), por su número. */
const decodificados = () =>
  pedidas.filter(({ imagen }) => imagen.decodificada && imagen.src !== "").map(({ imagen }) => Number(/-(\d+)\.svg$/.exec(imagen.src)![1]));

async function llegan(...indices: number[]): Promise<void> {
  await act(async () => {
    for (const indice of indices) {
      const pedida = [...pedidas].reverse().find(({ src }) => src === `/lujo/${SECUENCIA_DE_PRUEBA.cuadros.chico[indice]}` || src === `/lujo/${SECUENCIA_DE_PRUEBA.cuadros.grande[indice]}`);
      if (pedida === undefined) throw new Error(`El cuadro ${indice} no se pidió`);
      pedida.terminar();
    }
  });
}

/** Llegan todos los cuadros pedidos, y los que se piden después, hasta que no queda ninguno. */
async function lleganTodos(): Promise<void> {
  for (let vuelta = 0; vuelta < 200; vuelta++) {
    const antes = pedidas.length;
    await act(async () => {
      for (const pedida of pedidas) pedida.terminar();
    });
    if (pedidas.length === antes) return;
  }
}

/** Lo que se dibujó en el lienzo, en orden: la ruta de cada cuadro. */
let dibujados: string[] = [];
/** Los cuadros de animación pedidos que todavía no corrieron. */
let animaciones = new Map<number, FrameRequestCallback>();
let proximaAnimacion = 1;
async function pintar(): Promise<void> {
  await act(async () => {
    const pendientes = [...animaciones.values()];
    animaciones = new Map();
    for (const animacion of pendientes) animacion(0);
  });
}

/** Dónde queda la parte de arriba de la sección: por omisión, abajo de la pantalla (la persona todavía no llegó). */
let arribaDeLaSeccion = 5000;
let anchoDeLaPantalla = 390;
let punteroFino = false;

/** Un `ResizeObserver` que el test maneja: `redimensionar` avisa el tamaño nuevo de la caja. */
const observadoresDeTamano: Array<(entradas: Array<{ contentRect: { width: number; height: number } }>) => void> = [];
class ObservadorDeTamanoDePrueba {
  constructor(private readonly aviso: (typeof observadoresDeTamano)[number]) {}
  observe() {
    observadoresDeTamano.push(this.aviso);
  }
  unobserve() {}
  disconnect() {
    observadoresDeTamano.splice(observadoresDeTamano.indexOf(this.aviso), 1);
  }
}
async function redimensionar(width: number, height: number): Promise<void> {
  await act(async () => {
    for (const aviso of observadoresDeTamano) aviso([{ contentRect: { width, height } }]);
  });
}

const dispositivo = instalarDispositivo();
const matchMediaDelDispositivo = window.matchMedia;
const raices: Root[] = [];

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", ObservadorDePrueba);
  vi.stubGlobal("Image", ImagenDePrueba);
  vi.stubGlobal("ResizeObserver", ObservadorDeTamanoDePrueba);
  vi.stubGlobal("requestAnimationFrame", (animacion: FrameRequestCallback) => {
    animaciones.set(proximaAnimacion, animacion);
    return proximaAnimacion++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => void animaciones.delete(id));
  // El ancho de la pantalla y el puntero los dicen sus consultas; la de menos movimiento sigue siendo la del dispositivo de mentira.
  const lista = (matches: boolean, media: string) => ({ matches, media, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
  window.matchMedia = ((consulta: string) => {
    if (consulta.includes("pointer: fine")) return lista(anchoDeLaPantalla >= 1024 || punteroFino, consulta);
    if (consulta.includes("min-width")) return lista(anchoDeLaPantalla >= 768, consulta);
    return matchMediaDelDispositivo(consulta);
  }) as typeof window.matchMedia;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ top: arribaDeLaSeccion, left: 0, right: 800, bottom: arribaDeLaSeccion + 600, width: 800, height: 600, x: 0, y: arribaDeLaSeccion, toJSON() {} }) as DOMRect,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return { canvas: this, imageSmoothingQuality: "low", drawImage: (imagen: ImagenDePrueba) => void dibujados.push(imagen.src) } as unknown as CanvasRenderingContext2D;
  } as unknown as HTMLCanvasElement["getContext"]);
  dispositivo.fijar(false);
  arribaDeLaSeccion = 5000;
  anchoDeLaPantalla = 390;
  punteroFino = false;
  observadoresDeTamano.length = 0;
  pedidas = [];
  dibujados = [];
  animaciones = new Map();
  scroll.llamadas = [];
  scroll.avance = null;
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  for (const enlace of document.head.querySelectorAll('link[rel="preload"]')) enlace.remove();
  observadores.length = 0;
  window.matchMedia = matchMediaDelDispositivo;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function elementoDe(seccion: SeccionDeProductoEstrella, manifiesto: ManifiestoDeLujo, estilo: ClaveEstilo = "suave") {
  return (
    <ProveedorDeMovimiento estilo={estilo}>
      <Renderizador secciones={[seccion]} ajustes={AJUSTES} registro={crearRegistroDeLujo(manifiesto)} />
    </ProveedorDeMovimiento>
  );
}

async function hidratar({
  seccion = seccionDeEstrella(),
  manifiesto = MANIFIESTO_DE_LA_ESTRELLA,
  estilo = "suave",
}: { seccion?: SeccionDeProductoEstrella; manifiesto?: ManifiestoDeLujo; estilo?: ClaveEstilo } = {}): Promise<HTMLElement> {
  const elemento = elementoDe(seccion, manifiesto, estilo);
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

const seccionDe = (contenedor: ParentNode) => contenedor.querySelector<HTMLElement>("[data-estrella]");
const modo = (contenedor: ParentNode) => seccionDe(contenedor)?.dataset["modo"];
const lienzo = (contenedor: ParentNode) => contenedor.querySelector<HTMLCanvasElement>("canvas");
const poster = (contenedor: ParentNode) => contenedor.querySelector<HTMLImageElement>("[data-poster]")!;
const rutaDe = (medida: "grande" | "chico", indice: number) => `/lujo/${SECUENCIA_DE_PRUEBA.cuadros[medida][indice]}`;

async function disparar(objetivo: EventTarget, evento: string): Promise<void> {
  await act(async () => {
    objetivo.dispatchEvent(new Event(evento));
  });
}

async function avanzar(avance: number): Promise<void> {
  await act(async () => {
    scroll.avance!.set(avance);
  });
}

/** Hidrata con material y movimiento, la sección se acerca y llega el póster: empiezan a pedirse los cuadros. */
async function cargando(): Promise<HTMLElement> {
  const contenedor = await hidratar();
  await verse(true);
  await disparar(poster(contenedor), "load");
  return contenedor;
}

/** El texto visible de la sección, sin espacios repetidos. */
const textoDe = (elemento: Element) => elemento.textContent!.replace(/\s+/g, " ").trim();

describe("el producto estrella", () => {
  it("si el producto llega en null (no puede salir), la sección no se dibuja", async () => {
    const seccion = seccionDeEstrella({ producto: null });
    const html = renderToStaticMarkup(elementoDe(seccion, MANIFIESTO_DE_LA_ESTRELLA));

    expect(html).not.toContain("<section");
    expect(html).toMatch(/^<div data-movimiento="suave"[^>]*><\/div>$/);

    const contenedor = await hidratar({ seccion });
    await verse(true);
    expect(seccionDe(contenedor)).toBeNull();
    expect(pedidas).toEqual([]);
  });

  it("la versión estática muestra el póster y los momentos en lista, y al final el nombre, el precio y el botón", () => {
    const seccion = seccionDeEstrella();
    const plantilla = document.createElement("div");
    plantilla.innerHTML = renderToStaticMarkup(elementoDe(seccion, MANIFIESTO_DE_LA_ESTRELLA));
    const estrella = seccionDe(plantilla)!;

    expect(estrella.dataset["modo"]).toBe("estatica");
    expect(estrella.querySelector("canvas")).toBeNull();
    expect(poster(plantilla).getAttribute("srcset")).toBe("/lujo/prueba/secuencia/poster-720.svg 720w, /lujo/prueba/secuencia/poster-1440.svg 1440w");
    expect(poster(plantilla).getAttribute("alt")).toBe(PRODUCTO_ESTRELLA.imagen!.textoAlternativo);
    expect(poster(plantilla).getAttribute("loading")).toBe("lazy");
    // Los momentos, una lista normal y en su orden.
    const momentos = [...estrella.querySelectorAll("ol > li")];
    expect(momentos.map((momento) => momento.querySelector("h3")!.textContent)).toEqual(seccion.momentos.map(({ titulo }) => titulo));
    expect(momentos.map((momento) => momento.querySelector("p")!.textContent)).toEqual(seccion.momentos.map(({ texto }) => texto));
    expect(estrella.querySelector("h2")!.textContent).toBe(seccion.titulo);
    expect(estrella.getAttribute("aria-labelledby")).toBe(estrella.querySelector("h2")!.id);
    // Al final, después de los momentos, el nombre, el precio de la primera presentación y el botón.
    const cierre = estrella.querySelector("[data-cierre]")!;
    expect(momentos.at(-1)!.compareDocumentPosition(cierre) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cierre.querySelector("[data-nombre]")!.textContent).toBe(PRODUCTO_ESTRELLA.nombre);
    expect(textoDe(cierre)).toContain(PRODUCTO_ESTRELLA.casa);
    expect(textoDe(cierre)).toContain(PRODUCTO_ESTRELLA.presentaciones[0]!.etiqueta);
    expect(textoDe(cierre)).toMatch(/\$\s?112\.500/);
    // Se ve sin JavaScript: nada arranca con opacidad 0, y la sección mide lo que su contenido.
    expect(plantilla.innerHTML).not.toMatch(/opacity:\s*0[;"]/);
  });

  it("el botón es el principal, con el texto y la acción del CMS", () => {
    const seccion = seccionDeEstrella();
    const plantilla = document.createElement("div");
    plantilla.innerHTML = renderToStaticMarkup(elementoDe(seccion, MANIFIESTO_DE_LA_ESTRELLA));
    const boton = plantilla.querySelector<HTMLAnchorElement>("[data-cierre] a[data-boton-de-accion]")!;

    expect(boton.textContent).toBe(seccion.boton.texto);
    expect(boton.getAttribute("style")).toContain("var(--acento-texto)");
    expect(boton.getAttribute("href")).toContain(encodeURIComponent("Hola, quería consultar por Lapacho."));
  });

  it("sin material, la versión estática usa la foto del producto del CMS, y sin foto, la silueta", async () => {
    const html = renderToStaticMarkup(elementoDe(seccionDeEstrella(), {}));
    expect(html).toContain(`<img src="${PRODUCTO_ESTRELLA.imagen!.url}" alt="${PRODUCTO_ESTRELLA.imagen!.textoAlternativo}"`);
    expect(html).not.toContain("/lujo/");

    const sinFoto = renderToStaticMarkup(elementoDe(seccionDeEstrella({ producto: { ...structuredClone(PRODUCTO_ESTRELLA), imagen: null } }), {}));
    expect(sinFoto).not.toContain("<img");
    expect(sinFoto).toMatch(/<div aria-hidden="true"[^>]*><i class="ph/);

    // Hidratada, con movimiento y en pantalla, sigue estática: no hay cuadros que mostrar.
    const contenedor = await hidratar({ manifiesto: {} });
    await verse(true);
    expect(modo(contenedor)).toBe("estatica");
    expect(lienzo(contenedor)).toBeNull();
    expect(pedidas).toEqual([]);
  });

  it("no hay aviso de bajar: todo el texto de la sección es del CMS y no hay flechas ni íconos de scroll", async () => {
    const seccion = seccionDeEstrella();
    const delCms = [
      seccion.titulo,
      ...seccion.momentos.flatMap(({ titulo, texto }) => [titulo, texto]),
      seccion.boton.texto,
      PRODUCTO_ESTRELLA.casa,
      PRODUCTO_ESTRELLA.nombre,
      PRODUCTO_ESTRELLA.presentaciones[0]!.etiqueta,
    ];
    const sinLoDelCms = (elemento: Element) => {
      let resto = textoDe(elemento);
      for (const texto of delCms) resto = resto.replace(texto, "");
      // Queda solo el precio, que arma `Precio` con los números del CMS.
      return resto.replace(/\$\s?112\.500/, "").replace(/\s+/g, "");
    };

    const plantilla = document.createElement("div");
    plantilla.innerHTML = renderToStaticMarkup(elementoDe(seccion, MANIFIESTO_DE_LA_ESTRELLA));
    const contenedor = await cargando();
    expect(modo(contenedor)).toBe("secuencia");

    for (const estrella of [seccionDe(plantilla)!, seccionDe(contenedor)!]) {
      expect(sinLoDelCms(estrella)).toBe("");
      expect(estrella.querySelector('[class*="arrow-down"], [class*="caret-down"], [class*="mouse"], [class*="scroll"]')).toBeNull();
      expect(estrella.querySelectorAll("i")).toHaveLength(1);
      expect(estrella.querySelector("[data-cierre] [data-boton-de-accion] i")).not.toBeNull();
    }
  });

  it("con movimiento, material y la sección todavía abajo, pasa a la secuencia: un lienzo fijo encima del póster", async () => {
    const contenedor = await hidratar();

    expect(modo(contenedor)).toBe("secuencia");
    const canvas = lienzo(contenedor)!;
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    // El póster queda debajo del lienzo: es lo que se ve hasta que llega el primer cuadro.
    expect(canvas.parentElement!.contains(poster(contenedor))).toBe(true);
    expect(canvas.parentElement!.className).toContain("estrella-lienzo");
    // Nada se pide hasta que la sección se acerca, aunque el póster ya haya llegado.
    await disparar(poster(contenedor), "load");
    expect(pedidas).toEqual([]);
    await verse(true);
    expect(pedidas.map(({ src }) => src)).toContain(rutaDe("chico", 0));
  });

  it("el póster primero, después uno de cada ocho cuadros, después los demás", async () => {
    const contenedor = await hidratar();
    await verse(true);
    // La sección se acercó, pero el póster todavía no llegó: ningún cuadro.
    expect(pedidas).toEqual([]);

    await disparar(poster(contenedor), "load");
    expect(pedidas.slice(0, 3).map(({ src }) => src)).toEqual([rutaDe("chico", 0), rutaDe("chico", 8), rutaDe("chico", 16)]);

    // A medida que llegan se piden los que siguen, siempre en ese orden.
    await lleganTodos();
    expect(pedidas.map(({ src }) => src)).toEqual([0, 8, 16, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17].map((indice) => rutaDe("chico", indice)));
  });

  it("el avance se lee con useScroll sobre la sección, no con el evento de scroll, y se dibuja el cuadro que le toca", async () => {
    const escuchados: Array<{ destino: EventTarget; tipo: string }> = [];
    const original = EventTarget.prototype.addEventListener;
    vi.spyOn(EventTarget.prototype, "addEventListener").mockImplementation(function (this: EventTarget, tipo, ...resto) {
      escuchados.push({ destino: this, tipo });
      return original.call(this, tipo, ...resto);
    });
    const contenedor = await cargando();
    await lleganTodos();
    await pintar();

    const { target, offset } = scroll.llamadas.at(-1)!;
    expect(target!.current).toBe(seccionDe(contenedor));
    expect(offset).toEqual(["start start", "end end"]);

    await avanzar(0.5);
    await pintar();
    expect(dibujados.at(-1)).toBe(rutaDe("chico", cuadroParaAvance(0.5, CUADROS_CHICOS)));
    await avanzar(1);
    await pintar();
    expect(dibujados.at(-1)).toBe(rutaDe("chico", CUADROS_CHICOS - 1));
    expect(lienzo(contenedor)!.dataset["cuadro"]).toBe(String(CUADROS_CHICOS - 1));

    // React escucha todos los eventos en la raíz donde monta, para repartirlos: eso no es del componente.
    expect(escuchados.filter(({ destino, tipo }) => tipo === "scroll" && destino !== contenedor)).toEqual([]);
    // Ni en el código del producto estrella.
    const archivos = archivosDe(join(RAIZ, "src", "lujo", "estrella"), [".ts", ".tsx"]).map((archivo) => relative(RAIZ, archivo));
    expect(archivos).toContain("src/lujo/estrella/Secuencia.tsx");
    const conElEvento = archivos.filter((archivo) => /addEventListener\(\s*["'`]scroll|onScroll|\.onscroll/.test(readFileSync(join(RAIZ, archivo), "utf8")));
    expect(conElEvento).toEqual([]);
    expect(readFileSync(join(RAIZ, "src/lujo/estrella/Secuencia.tsx"), "utf8")).toMatch(/useScroll\(\{\s*target:/);
  });

  it("dibuja en el siguiente cuadro de animación: varios avances seguidos dejan un solo dibujo, el del último", async () => {
    await cargando();
    await lleganTodos();
    await pintar();
    dibujados = [];

    await avanzar(0.2);
    await avanzar(0.4);
    await avanzar(0.6);
    expect(dibujados).toEqual([]);
    await pintar();

    expect(dibujados).toEqual([rutaDe("chico", cuadroParaAvance(0.6, CUADROS_CHICOS))]);
  });

  it("si el cuadro pedido no llegó, dibuja el más cercano que haya; cuando llega, dibuja ese", async () => {
    const contenedor = await cargando();
    // Antes de que llegue ninguno, el lienzo no dibuja nada y se ve el póster.
    await avanzar(0.5);
    await pintar();
    expect(dibujados).toEqual([]);

    await llegan(0);
    await pintar();
    expect(dibujados).toEqual([rutaDe("chico", 0)]);

    const pedido = cuadroParaAvance(0.5, CUADROS_CHICOS);
    expect(pedido).toBe(9);
    await llegan(8, 16);
    await pintar();
    expect(dibujados.at(-1)).toBe(rutaDe("chico", 8));

    await act(async () => {
      for (const pedida of pedidas) pedida.terminar();
    });
    await llegan(9);
    await pintar();
    expect(dibujados.at(-1)).toBe(rutaDe("chico", 9));
    expect(lienzo(contenedor)!.dataset["cuadro"]).toBe("9");
    // Un cuadro que llega y no está más cerca que el que se ve no vuelve a dibujar.
    const antes = dibujados.length;
    await act(async () => {
      for (const pedida of pedidas) pedida.terminar();
    });
    await pintar();
    expect(dibujados).toHaveLength(antes);
  });

  it("en pantallas de menos de 768 px pide los cuadros de celular", async () => {
    anchoDeLaPantalla = 767;
    await cargando();

    expect(pedidas[0]!.src).toBe(rutaDe("chico", 0));
    await lleganTodos();
    expect(pedidas.every(({ src }) => src.includes("/chico-"))).toBe(true);
  });

  it.each([
    ["un iPad en vertical (820 px, con el dedo)", 820, false, "chico"],
    ["una ventana de 820 px con mouse", 820, true, "grande"],
    ["una pantalla de 1024 px, con el dedo", 1024, false, "grande"],
    ["una pantalla de 1440 px", 1440, true, "grande"],
  ] as const)("los grandes solo desde 1024 px o con un puntero fino: %s (%i px, puntero fino: %s) pide los %s", async (_caso, ancho, fino, medida) => {
    anchoDeLaPantalla = ancho;
    punteroFino = fino;
    await cargando();
    await lleganTodos();

    expect(pedidas[0]!.src).toBe(rutaDe(medida, 0));
    expect(pedidas.every(({ src }) => src.includes(`/${medida}-`))).toBe(true);
    expect(new Set(pedidas.map(({ src }) => src)).size).toBe(medida === "grande" ? CUADROS_GRANDES : CUADROS_CHICOS);
  });

  it.each([
    ["con menos movimiento del dispositivo", "suave", true, undefined],
    ["con el estilo sin animación", "sin-animacion", false, undefined],
    ["con ahorro de datos", "suave", false, { saveData: true, effectiveType: "4g" }],
    ["con una conexión 3g", "suave", false, { saveData: false, effectiveType: "3g" }],
  ] as const)("%s, queda la versión estática aunque haya material", async (_caso, estilo, pideMenos, conexion) => {
    dispositivo.fijar(pideMenos);
    if (conexion !== undefined) Object.defineProperty(navigator, "connection", { value: conexion, configurable: true });
    try {
      const contenedor = await hidratar({ estilo });
      await verse(true);
      await disparar(poster(contenedor), "load");

      expect(modo(contenedor)).toBe("estatica");
      expect(lienzo(contenedor)).toBeNull();
      expect(pedidas).toEqual([]);
    } finally {
      delete (navigator as { connection?: unknown }).connection;
    }
  });

  it("si la sección ya está a la vista al hidratar, queda estática: no cambia de alto delante de la persona", async () => {
    arribaDeLaSeccion = 200;
    const contenedor = await hidratar();
    await verse(true);

    expect(modo(contenedor)).toBe("estatica");
    expect(pedidas).toEqual([]);
  });

  describe("pegada a una portada que mide la pantalla (D67)", () => {
    // La sección arranca justo donde termina la pantalla: con la página arriba, `top` vale `innerHeight`. Unos pocos píxeles de
    // scroll antes de hidratar (la persona empezó a bajar) no pueden dejarla estática para siempre.
    it("con 1 px de scroll antes de hidratar, igual pasa a la secuencia", async () => {
      arribaDeLaSeccion = window.innerHeight - 1;
      const contenedor = await hidratar();

      expect(modo(contenedor)).toBe("secuencia");
    });

    it("con lo que asoma dentro del margen del arranque, también: ahí las dos versiones muestran solo el fondo y el póster", async () => {
      arribaDeLaSeccion = window.innerHeight - MARGEN_DEL_ARRANQUE;
      const contenedor = await hidratar();

      expect(modo(contenedor)).toBe("secuencia");
    });

    it("un píxel más allá del margen, queda estática", async () => {
      arribaDeLaSeccion = window.innerHeight - MARGEN_DEL_ARRANQUE - 1;
      const contenedor = await hidratar();

      expect(modo(contenedor)).toBe("estatica");
    });

    it("el margen es más chico que el aire de arriba de la versión estática, en el celular y en escritorio", () => {
      // Lo que asoma en ese margen es el aire de arriba del texto (en escritorio) o el póster (en el celular, arriba de todo): el
      // cambio de versión no mueve ningún texto que la persona ya esté viendo.
      const estilos = readFileSync(join(RAIZ, "src/lujo/estrella/Secuencia.tsx"), "utf8");
      const aireDeEscritorio = /\.estrella-texto \{[^}]*padding-block: clamp\((\d+)px/.exec(estilos)?.[1];
      expect(Number(aireDeEscritorio)).toBeGreaterThanOrEqual(MARGEN_DEL_ARRANQUE);
    });
  });

  it("si el primer cuadro no llega en 4 segundos con la sección todavía abajo, queda la versión estática y no pide más", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await cargando();
    expect(modo(contenedor)).toBe("secuencia");

    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO - 1));
    expect(modo(contenedor)).toBe("secuencia");
    await act(async () => vi.advanceTimersByTime(1));

    expect(modo(contenedor)).toBe("estatica");
    const cuantas = pedidas.length;
    await verse(false);
    await verse(true);
    expect(modo(contenedor)).toBe("estatica");
    expect(pedidas).toHaveLength(cuantas);
  });

  it("si el primer cuadro no llega en 4 segundos con la sección a la vista, se queda en el póster sin cambiar de alto y no pide más", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await cargando();
    arribaDeLaSeccion = 0;

    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO));

    expect(modo(contenedor)).toBe("secuencia");
    const cuantas = pedidas.length;
    await act(async () => {
      for (const pedida of pedidas) pedida.terminar();
    });
    await avanzar(0.5);
    await pintar();
    expect(pedidas).toHaveLength(cuantas);
    expect(dibujados).toEqual([]);
    expect(poster(contenedor)).not.toBeNull();
  });

  it("si el primer cuadro falla, pasa lo mismo que si no llega", async () => {
    const contenedor = await cargando();

    await act(async () => pedidas[0]!.fallar());

    expect(modo(contenedor)).toBe("estatica");
  });

  describe("con una secuencia de 120 cuadros, como la real", () => {
    const LARGA: MaterialDeSecuencia = {
      ...SECUENCIA_DE_PRUEBA,
      cuadros: {
        grande: Array.from({ length: 120 }, (_, indice) => `prueba/secuencia/grande-${indice}.svg`),
        chico: Array.from({ length: 120 }, (_, indice) => `prueba/secuencia/chico-${indice}.svg`),
      },
    };
    const MANIFIESTO_LARGO: ManifiestoDeLujo = { "lapacho-secuencia": LARGA };
    const PRIMERA = primeraPasada(120);

    async function cargandoLarga(): Promise<HTMLElement> {
      const contenedor = await hidratar({ manifiesto: MANIFIESTO_LARGO });
      await verse(true);
      await disparar(poster(contenedor), "load");
      await lleganTodos();
      await pintar();
      return contenedor;
    }

    it(`recorrida entera de ida y de vuelta, nunca tiene más de ${TOPE_DE_CUADROS_DECODIFICADOS} cuadros decodificados, y el lienzo dibuja el de cada avance`, async () => {
      const contenedor = await cargandoLarga();
      let mayor = 0;

      for (const cuadro of [...Array.from({ length: 120 }, (_, indice) => indice), ...Array.from({ length: 120 }, (_, indice) => 119 - indice)]) {
        await avanzar(cuadro / 119);
        await pintar();
        await lleganTodos();
        await pintar();
        mayor = Math.max(mayor, decodificados().length);
        expect(decodificados().length, `en el cuadro ${cuadro}`).toBeLessThanOrEqual(TOPE_DE_CUADROS_DECODIFICADOS);
        expect(PRIMERA.every((indice) => decodificados().includes(indice)), `la primera pasada, en el cuadro ${cuadro}`).toBe(true);
        expect(lienzo(contenedor)!.dataset["cuadro"]).toBe(String(cuadro));
      }
      expect(mayor).toBe(TOPE_DE_CUADROS_DECODIFICADOS);
    });

    it("al salir de pantalla quedan solo los de la primera pasada, y al volver se rearma la ventana donde está el avance", async () => {
      const contenedor = await cargandoLarga();
      await avanzar(0.5);
      await pintar();
      await lleganTodos();
      expect(decodificados().length).toBe(TOPE_DE_CUADROS_DECODIFICADOS);

      await verse(false);
      expect(decodificados().sort((a, b) => a - b)).toEqual(PRIMERA);

      await verse(true);
      await lleganTodos();
      await pintar();
      expect(decodificados()).toContain(60);
      expect(decodificados().length).toBe(TOPE_DE_CUADROS_DECODIFICADOS);
      expect(lienzo(contenedor)!.dataset["cuadro"]).toBe("60");
    });
  });

  it("la espera de 4 segundos corre desde que la sección se acerca, aunque el póster no llegue", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const contenedor = await hidratar();
    await verse(true);
    expect(pedidas).toEqual([]);

    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO));

    expect(modo(contenedor)).toBe("estatica");
    expect(pedidas).toEqual([]);
  });

  it("si falla el primer cuadro cuando ya llegaron otros, la carga sigue y se dibuja el más cercano que llegó", async () => {
    const contenedor = await cargando();
    await llegan(8, 16);

    await act(async () => pedidas.find(({ src }) => src === rutaDe("chico", 0))!.fallar());
    await pintar();

    expect(modo(contenedor)).toBe("secuencia");
    expect(dibujados.at(-1)).toBe(rutaDe("chico", 8));
    await lleganTodos();
    expect(new Set(pedidas.map(({ src }) => src)).size).toBe(CUADROS_CHICOS);
  });

  it("el tamaño del lienzo lo da el ResizeObserver: no se mide en cada dibujo, y al cambiar se vuelve a dibujar a la medida nueva", async () => {
    const contenedor = await cargando();
    await lleganTodos();
    await pintar();
    const medir = vi.mocked(Element.prototype.getBoundingClientRect);
    medir.mockClear();

    for (const avance of [0.2, 0.4, 0.6, 0.8]) {
      await avanzar(avance);
      await pintar();
    }
    expect(medir.mock.contexts).not.toContain(lienzo(contenedor));

    const antes = dibujados.length;
    await redimensionar(400, 300);
    await pintar();
    expect(dibujados.length).toBe(antes + 1);
    expect([lienzo(contenedor)!.width, lienzo(contenedor)!.height]).toEqual([400, 300]);
  });

  it("en el celular, lo que recibe el foco en el recorrido queda debajo del lienzo fijo y no tapado (WCAG 2.4.11)", async () => {
    const contenedor = await cargando();
    // El estilo de la sección, donde React lo haya puesto (en el `head` o en el lugar del componente).
    const estilo = document.documentElement.innerHTML;
    const celular = estilo.slice(estilo.indexOf("@media (max-width: 767px)"));

    expect(celular).toMatch(/--alto-del-lienzo:\s*62svh/);
    expect(celular).toMatch(/\.estrella-lienzo \{[^}]*height: var\(--alto-del-lienzo\)/);
    expect(celular).toMatch(/\.estrella-recorrido :is\(a, button[^)]*\) \{\s*scroll-margin-top: var\(--alto-del-lienzo\);/);
    expect(contenedor.querySelector(".estrella-recorrido [data-cierre] a[data-boton-de-accion]")).not.toBeNull();
  });

  it("hidrata sin diferencias con lo del servidor", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    await hidratar();
    await hidratar({ manifiesto: {} });

    expect(errores).not.toHaveBeenCalled();
  });

  it("el registro de lujo tiene la secuencia del producto estrella, además de la pasarela en sus dos variantes y la portada con giro", () => {
    const registro = crearRegistroDeLujo(MANIFIESTO_DE_LA_ESTRELLA);

    expect(Object.keys(registro).sort()).toEqual(["pasarelaDeProductos", "portada", "productoEstrella"]);
    expect(Object.keys(registro.portada!)).toEqual(["giro"]);
    expect(Object.keys(registro.productoEstrella!)).toEqual(["secuencia"]);
    expect(Object.keys(registro.pasarelaDeProductos!)).toEqual(["escenario", "giros"]);
    expect(renderToStaticMarkup(elementoDe(seccionDeEstrella(), MANIFIESTO_DE_LA_ESTRELLA))).toContain("data-estrella");
  });
});

describe("el manifiesto separa el material de cada sección por su tipo", () => {
  const MEZCLADO: ManifiestoDeLujo = { ...MANIFIESTO_DE_PRUEBA, "ambar-zarqa": SECUENCIA_DE_PRUEBA, "lapacho-secuencia": MATERIAL_DE_PRUEBA };

  it("materialDePasarela no devuelve una secuencia, ni materialDeSecuencia un material de pasarela", () => {
    expect(materialDePasarela(MEZCLADO, "ambar-zarqa")).toBeNull();
    expect(materialDePasarela(MEZCLADO, "midad-noir")).toBe(MATERIAL_DE_PRUEBA);
    expect(materialDeSecuencia(MEZCLADO, "lapacho-secuencia")).toBeNull();
    expect(materialDeSecuencia(MANIFIESTO_DE_LA_ESTRELLA, "lapacho-secuencia")).toBe(SECUENCIA_DE_PRUEBA);
    expect(materialDeSecuencia(MANIFIESTO_DE_LA_ESTRELLA, "toString")).toBeNull();
  });

  it("una pasarela cuya clave tiene una secuencia queda estática, con la foto del CMS en esa diapositiva", () => {
    const html = renderToStaticMarkup(
      <ProveedorDeMovimiento estilo="suave">
        <Renderizador secciones={[seccionDePasarela()]} ajustes={AJUSTES} registro={crearRegistroDeLujo(MEZCLADO)} />
      </ProveedorDeMovimiento>,
    );

    expect(html).toContain(`src="${DIAPOSITIVAS_DE_PRUEBA[0]!.producto.imagen!.url}"`);
    expect(html).not.toContain("secuencia/");
  });

  it("un producto estrella cuya clave tiene material de pasarela queda estático, con la foto del CMS", async () => {
    const html = renderToStaticMarkup(elementoDe(seccionDeEstrella(), MEZCLADO));
    expect(html).toContain(`<img src="${PRODUCTO_ESTRELLA.imagen!.url}"`);
    expect(html).not.toContain("/lujo/");

    const contenedor = await hidratar({ manifiesto: MEZCLADO });
    await verse(true);
    expect(modo(contenedor)).toBe("estatica");
  });
});
