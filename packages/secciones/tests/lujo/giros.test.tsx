// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Ajustes, ClaveEstilo, SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo, type ManifiestoDeLujo } from "../../src/lujo";
import { ESPERA_DE_LA_FUENTE_EN_LA_PISTA } from "../../src/lujo/estatica";
import { TAMANOS_DEL_GIRO } from "../../src/lujo/giro/fuente";
import { seguirLosGiros } from "../../src/lujo/giro/pausa";
import { ESTILO_DE_LOS_GIROS } from "../../src/lujo/pasarela/giros.css";
import { TOKENS_DEL_CATALOGO } from "../../src/paletas";
import { TOKENS_DEL_ESTUDIO } from "../../src/paletas/estudio";
import { TOKENS_QUE_PONE_EL_SITIO } from "../../src/tokensDelSitio";
import { instalarDispositivo } from "../soporte/dispositivo";
import { instalarObservadores, MANIFIESTO_CON_GIRO } from "../soporte/giro";
import { CLAVES_DE_LOS_GIROS, MANIFIESTO_DE_LOS_GIROS, pasarelaDeGiros } from "../soporte/giros";
import { portadaConGiro } from "../soporte/portada";

/**
 * La pasarela de giros (tarea 9 del rediseño de los sitios, DP12): una lista con dos modos. El servidor dibuja la fila quieta, con el
 * cuadro final de cada giro; al hidratar, con movimiento y con el material de todos, pasa a la pista: el escenario pegado, un tramo por
 * perfume, y solo anda el giro del tramo activo. Sin material para alguno, la fila con las fotos del CMS. Sin leyenda con el material
 * (D8, G5): el giro se produce con el frasco real.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const AJUSTES = contenidoDeDecants.ajustes;

const dispositivo = instalarDispositivo();
let observadores: ReturnType<typeof instalarObservadores>;
const raices: Root[] = [];

beforeEach(() => {
  observadores = instalarObservadores();
  dispositivo.fijar(false);
  vi.stubGlobal("innerWidth", 390);
  // El tramo activo recibe su fuente después de `ESPERA_DE_LA_FUENTE_EN_LA_PISTA`: el reloj lo maneja el test.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  observadores.reiniciar();
  act(() => seguirLosGiros());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

interface Opciones {
  manifiesto?: ManifiestoDeLujo;
  estilo?: ClaveEstilo;
  ajustes?: Ajustes;
}

function elementoDe(seccion: SeccionDePasarelaDeProductos, { manifiesto = MANIFIESTO_DE_LOS_GIROS, estilo = "suave", ajustes = AJUSTES }: Opciones) {
  return (
    <ProveedorDeMovimiento estilo={estilo}>
      <Renderizador secciones={[seccion]} ajustes={ajustes} registro={crearRegistroDeLujo(manifiesto)} />
    </ProveedorDeMovimiento>
  );
}

/** Lo que manda el servidor, en un documento para buscar en él. */
function delServidor(seccion = pasarelaDeGiros(), opciones: Opciones = {}): HTMLElement {
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToStaticMarkup(elementoDe(seccion, opciones));
  return contenedor;
}

async function hidratar(seccion = pasarelaDeGiros(), opciones: Opciones = {}): Promise<HTMLElement> {
  const elemento = elementoDe(seccion, opciones);
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

const seccionDe = (contenedor: HTMLElement) => contenedor.querySelector<HTMLElement>("[data-giros]")!;
const pasosDe = (contenedor: HTMLElement) => [...contenedor.querySelectorAll<HTMLElement>("[data-paso]")];
const videoDe = (paso: Element) => paso.querySelector<HTMLVideoElement>("[data-giro] video");
const cuadroDe = (paso: Element) => paso.querySelector<HTMLImageElement>("img")!;
const controlDe = (paso: Element) => paso.querySelector<HTMLButtonElement>("[data-control-giro]");
const centinelasDe = (contenedor: HTMLElement) => [...contenedor.querySelectorAll<HTMLElement>("[data-centinela]")];
const fuentes = (contenedor: HTMLElement) => pasosDe(contenedor).map((paso) => videoDe(paso)?.getAttribute("src") ?? null);
const andando = (contenedor: HTMLElement) => pasosDe(contenedor).map((paso) => videoDe(paso)?.paused === false);

/** Todos los giros en pantalla: en la pista, el escenario pegado los tiene a todos a la vista (los que no son el activo, tapados). */
async function giroEnPantalla(contenedor: HTMLElement): Promise<void> {
  for (const giro of contenedor.querySelectorAll("[data-giro]")) await observadores.poner("enPantalla", giro);
}

/** La persona pasa por el tramo `indice`: su centinela cruza el medio de la pantalla y los demás no. */
async function pasarPorElTramo(contenedor: HTMLElement, indice: number): Promise<void> {
  const centinelas = centinelasDe(contenedor);
  for (const [i, centinela] of centinelas.entries()) if (i !== indice) await observadores.poner("lejos", centinela);
  await observadores.poner("enPantalla", centinelas[indice]!);
}

/** La persona baja hasta el tramo `indice` y se queda ahí lo que el tramo espera antes de pedir su video. */
async function irAlTramo(contenedor: HTMLElement, indice: number): Promise<void> {
  await pasarPorElTramo(contenedor, indice);
  await act(async () => vi.advanceTimersByTime(ESPERA_DE_LA_FUENTE_EN_LA_PISTA));
}

/**
 * La hoja de la pasarela de giros, la que va en la página. React junta en un `<style>` las hojas con la misma precedencia (la del giro y
 * la de su control también): se busca la de la sección entera adentro.
 */
function hojaDeLosGiros(): string {
  const html = renderToStaticMarkup(elementoDe(pasarelaDeGiros(), {}));
  const hojas = [...html.matchAll(/<style[^>]*>([^<]*)<\/style>/g)].map((coincidencia) => coincidencia[1]!);
  expect(hojas.some((hoja) => hoja.includes(ESTILO_DE_LOS_GIROS))).toBe(true);
  return ESTILO_DE_LOS_GIROS;
}

describe("la fila quieta del servidor", () => {
  it("el servidor dibuja la fila quieta con el cuadro final de cada uno y Ver el giro", () => {
    const contenedor = delServidor();
    const pasos = pasosDe(contenedor);

    expect(seccionDe(contenedor).dataset.modo).toBe("fila");
    expect(seccionDe(contenedor).hasAttribute("data-estudio")).toBe(true);
    expect(pasos).toHaveLength(5);
    for (const [i, paso] of pasos.entries()) {
      const clave = CLAVES_DE_LOS_GIROS[i];
      expect(cuadroDe(paso).getAttribute("src")).toBe(`/lujo/${clave}/final-720.webp`);
      expect(cuadroDe(paso).getAttribute("srcset")).toBe(`/lujo/${clave}/final-720.webp 720w, /lujo/${clave}/final-1080.webp 1080w`);
      expect(videoDe(paso)!.hasAttribute("src")).toBe(false);
      // «Ver el giro» va en la fila, escondido hasta que JavaScript sabe si hay movimiento y conexión.
      expect(controlDe(paso)!.textContent).toBe("Ver el giro");
      expect(controlDe(paso)!.hidden).toBe(true);
      expect(paso.hasAttribute("data-estado")).toBe(false);
    }
    // Lo que busca el visitante se ve sin JavaScript: la casa, el nombre, las notas y el precio de cada uno.
    const primero = pasarelaDeGiros().diapositivas[0]!.producto;
    expect(pasos[0]!.querySelector("h3")!.textContent).toBe(primero.nombre);
    expect(pasos[0]!.textContent).toContain(primero.casa);
    expect([...pasos[0]!.querySelectorAll("[data-notas] li")].map((nota) => nota.textContent)).toEqual(primero.notasSimples);
    expect(pasos[0]!.querySelector("[data-cifra] [data-precio-monto]")).not.toBeNull();
    // El índice es de la pista: en la fila no hay a dónde llevar.
    expect(contenedor.querySelector("nav")).toBeNull();
  });

  it("el título y la bajada van arriba de la lista, y la sección se nombra con el título", () => {
    const seccion = seccionDe(delServidor());
    const titulo = seccion.querySelector("h2")!;

    expect(titulo.textContent).toBe("Lo que vas a oler");
    expect(seccion.getAttribute("aria-labelledby")).toBe(titulo.id);
    expect(seccion.querySelector("[data-bajada]")!.textContent).toBe(pasarelaDeGiros().bajada);
    expect(delServidor(pasarelaDeGiros({ bajada: null })).querySelector("[data-bajada]")).toBeNull();
  });

  it("la fila pide el cuadro del ancho de su columna, no el de la mitad de la pantalla", async () => {
    dispositivo.fijar(true);
    const fila = await hidratar();
    expect(cuadroDe(pasosDe(fila)[0]!).getAttribute("sizes")).toBe("(max-width: 899px) 80vw, 20vw");

    dispositivo.fijar(false);
    const pista = await hidratar();
    expect(cuadroDe(pasosDe(pista)[0]!).getAttribute("sizes")).toBe(TAMANOS_DEL_GIRO);
  });
});

describe("la pista", () => {
  it("al hidratar con movimiento y material pasa a la pista con un tramo por perfume", async () => {
    const contenedor = await hidratar();
    const seccion = seccionDe(contenedor);

    expect(seccion.dataset.modo).toBe("pista");
    expect(centinelasDe(contenedor)).toHaveLength(5);
    expect(contenedor.querySelector<HTMLElement>("[data-pista]")!.style.getPropertyValue("--pasos")).toBe("5");
    expect(pasosDe(contenedor).map((paso) => paso.dataset.estado)).toEqual(["activo", "despues", "despues", "despues", "despues"]);
    // Con movimiento, el cuadro quieto es el de inicio: el primero del bucle, así el giro no salta al arrancar.
    expect(cuadroDe(pasosDe(contenedor)[0]!).getAttribute("src")).toBe("/lujo/giro-uno/inicio-720.webp");
    // Los tramos que no son el activo no se leen ni se enfocan.
    expect(pasosDe(contenedor).map((paso) => paso.hasAttribute("inert"))).toEqual([false, true, true, true, true]);
  });

  it("con cuatro disponibles, cuatro tramos y cuatro botones; con uno, la sección no se dibuja", async () => {
    const cinco = pasarelaDeGiros();
    const cuatro = await hidratar(pasarelaDeGiros({ diapositivas: cinco.diapositivas.slice(0, 4) }));

    expect(pasosDe(cuatro)).toHaveLength(4);
    expect(centinelasDe(cuatro)).toHaveLength(4);
    expect(cuatro.querySelectorAll("nav button")).toHaveLength(4);
    expect(cuatro.querySelector<HTMLElement>("[data-pista]")!.style.getPropertyValue("--pasos")).toBe("4");

    const uno = pasarelaDeGiros({ diapositivas: cinco.diapositivas.slice(0, 1) });
    expect(delServidor(uno).querySelector("[data-giros]")).toBeNull();
    expect((await hidratar(uno)).querySelector("[data-giros]")).toBeNull();
  });

  it("solo anda el giro del tramo activo; al cambiar de tramo el anterior se pausa", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);

    expect(fuentes(contenedor)).toEqual(["/lujo/giro-uno/bucle-720.mp4", null, null, null, null]);
    expect(andando(contenedor)).toEqual([true, false, false, false, false]);

    await irAlTramo(contenedor, 1);
    expect(pasosDe(contenedor).map((paso) => paso.dataset.estado)).toEqual(["antes", "activo", "despues", "despues", "despues"]);
    expect(andando(contenedor)).toEqual([false, true, false, false, false]);
    // El que salió conserva su fuente (no la pide de nuevo al volver); los que todavía no fueron activos no tienen ninguna.
    expect(fuentes(contenedor)).toEqual(["/lujo/giro-uno/bucle-720.mp4", "/lujo/giro-dos/bucle-720.mp4", null, null, null]);
  });

  // M2 de la revisión de la tarea 9, visto en Chromium en la tarea 17: saltar del primero al quinto con el índice pedía los tres videos
  // de en medio (cada tramo que pasa de largo queda activo de 65 a 200 ms).
  it("al saltar con el índice, los tramos que pasan de largo no piden su video: lo pide el que queda activo, después de la espera", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);
    expect(fuentes(contenedor)).toEqual(["/lujo/giro-uno/bucle-720.mp4", null, null, null, null]);

    for (const tramo of [1, 2, 3]) {
      await pasarPorElTramo(contenedor, tramo);
      await act(async () => vi.advanceTimersByTime(200));
    }
    await pasarPorElTramo(contenedor, 4);
    await act(async () => vi.advanceTimersByTime(ESPERA_DE_LA_FUENTE_EN_LA_PISTA - 1));
    expect(fuentes(contenedor)).toEqual(["/lujo/giro-uno/bucle-720.mp4", null, null, null, null]);

    await act(async () => vi.advanceTimersByTime(1));
    expect(fuentes(contenedor)).toEqual(["/lujo/giro-uno/bucle-720.mp4", null, null, null, "/lujo/giro-cinco/bucle-720.mp4"]);
    expect(andando(contenedor)).toEqual([false, false, false, false, true]);
  });

  it("en pausa, el tramo nuevo no arranca", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);
    await act(async () => controlDe(pasosDe(contenedor)[0]!)!.click());

    expect(andando(contenedor)).toEqual([false, false, false, false, false]);
    await irAlTramo(contenedor, 2);
    expect(andando(contenedor)).toEqual([false, false, false, false, false]);
    expect(controlDe(pasosDe(contenedor)[2]!)!.textContent).toBe("Seguir el giro");

    await act(async () => controlDe(pasosDe(contenedor)[2]!)!.click());
    expect(andando(contenedor)).toEqual([false, false, true, false, false]);
  });

  it("si el giro de un tramo falla, su control deja de dibujarse y queda el cuadro", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);
    const [primero, segundo] = pasosDe(contenedor);

    await act(async () => videoDe(primero!)!.dispatchEvent(new Event("error")));
    expect(controlDe(primero!)).toBeNull();
    expect(controlDe(segundo!)).not.toBeNull();
    expect(cuadroDe(primero!).getAttribute("src")).toBe("/lujo/giro-uno/inicio-720.webp");
  });

  it("con conexión 3g o ahorro de datos, la pista sin video", async () => {
    for (const conexion of [{ effectiveType: "3g" }, { saveData: true }]) {
      vi.stubGlobal("navigator", { ...navigator, connection: conexion });
      const contenedor = await hidratar();
      await giroEnPantalla(contenedor);
      await irAlTramo(contenedor, 1);

      expect(seccionDe(contenedor).dataset.modo, JSON.stringify(conexion)).toBe("pista");
      expect(pasosDe(contenedor).map((paso) => paso.dataset.estado)).toEqual(["antes", "activo", "despues", "despues", "despues"]);
      expect(fuentes(contenedor)).toEqual([null, null, null, null, null]);
      // Los cuadros quietos, los finales: sin giro que arranque, se ve el perfume con su prueba.
      expect(cuadroDe(pasosDe(contenedor)[1]!).getAttribute("src")).toBe("/lujo/giro-dos/final-720.webp");
      expect(pasosDe(contenedor).every((paso) => controlDe(paso)!.hidden)).toBe(true);

      for (const raiz of raices.splice(0)) act(() => raiz.unmount());
      vi.unstubAllGlobals();
      observadores.reiniciar();
      observadores = instalarObservadores();
    }
  });

  it("el índice tiene el nombre de la sección para el lector y un botón por perfume", async () => {
    const seccion = pasarelaDeGiros();
    const contenedor = await hidratar(seccion);
    const indice = contenedor.querySelector("nav")!;
    const botones = [...indice.querySelectorAll("button")];

    expect(indice.getAttribute("aria-label")).toBe("Perfumes de esta sección");
    expect(botones.map((boton) => boton.textContent)).toEqual(seccion.diapositivas.map(({ producto }) => producto.nombre));
    expect(botones.map((boton) => boton.getAttribute("type"))).toEqual(["button", "button", "button", "button", "button"]);
    expect(botones.map((boton) => boton.getAttribute("aria-current"))).toEqual(["true", null, null, null, null]);

    await irAlTramo(contenedor, 3);
    expect(botones.map((boton) => boton.getAttribute("aria-current"))).toEqual([null, null, null, "true", null]);
  });

  it("un botón del índice lleva a su tramo: al centinela, con scrollIntoView", async () => {
    const llevar = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: llevar });
    const contenedor = await hidratar();
    await act(async () => contenedor.querySelectorAll<HTMLButtonElement>("nav button")[2]!.click());

    expect(llevar).toHaveBeenCalledTimes(1);
    expect(llevar.mock.contexts[0]).toBe(centinelasDe(contenedor)[2]);
    expect(llevar.mock.calls[0]![0]).toMatchObject({ block: "center" });
    delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });
});

describe("con menos movimiento", () => {
  for (const [nombre, preparar, estilo] of [
    ["el pedido del dispositivo", () => dispositivo.fijar(true), "suave"],
    ["el estilo sin-animacion", () => {}, "sin-animacion"],
  ] as const) {
    it(`con ${nombre}, la fila quieta con el cuadro final y ningún video con fuente`, async () => {
      preparar();
      const contenedor = await hidratar(pasarelaDeGiros(), { estilo });
      await giroEnPantalla(contenedor);

      expect(seccionDe(contenedor).dataset.modo).toBe("fila");
      expect(fuentes(contenedor)).toEqual([null, null, null, null, null]);
      expect(cuadroDe(pasosDe(contenedor)[0]!).getAttribute("src")).toBe("/lujo/giro-uno/final-720.webp");
      expect(pasosDe(contenedor).map((paso) => controlDe(paso)!.textContent)).toEqual(Array(5).fill("Ver el giro"));
      expect(pasosDe(contenedor).every((paso) => !controlDe(paso)!.hidden)).toBe(true);
    });
  }

  it("con menos movimiento, Ver el giro pone en bucle solo ese y pasa a Pausar el giro", async () => {
    dispositivo.fijar(true);
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await act(async () => controlDe(pasosDe(contenedor)[1]!)!.click());

    expect(fuentes(contenedor)).toEqual([null, "/lujo/giro-dos/bucle-720.mp4", null, null, null]);
    expect(andando(contenedor)).toEqual([false, true, false, false, false]);
    expect(videoDe(pasosDe(contenedor)[1]!)!.loop).toBe(true);
    expect(pasosDe(contenedor).map((paso) => controlDe(paso)!.textContent)).toEqual(["Ver el giro", "Pausar el giro", "Ver el giro", "Ver el giro", "Ver el giro"]);
  });

  it("Ver el giro de otro no saca la pausa del que estaba pausado: anda solo el pedido", async () => {
    dispositivo.fijar(true);
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    const [primero, segundo] = pasosDe(contenedor);
    await act(async () => controlDe(primero!)!.click());
    await act(async () => controlDe(primero!)!.click());
    expect(controlDe(primero!)!.textContent).toBe("Seguir el giro");
    expect(andando(contenedor)).toEqual([false, false, false, false, false]);

    await act(async () => controlDe(segundo!)!.click());
    expect(andando(contenedor)).toEqual([false, true, false, false, false]);
    expect(controlDe(primero!)!.textContent).toBe("Seguir el giro");
    expect(controlDe(segundo!)!.textContent).toBe("Pausar el giro");

    // «Seguir el giro» vuelve a andar todos los pedidos, como siempre.
    await act(async () => controlDe(primero!)!.click());
    expect(andando(contenedor)).toEqual([true, true, false, false, false]);
  });
});

describe("la pausa a través de las secciones", () => {
  /** La portada con giro y la pasarela de giros en la misma página, como en decants. */
  async function conLaPortada(): Promise<{ portada: HTMLElement; pasarela: HTMLElement }> {
    const elemento = (
      <ProveedorDeMovimiento estilo="suave">
        <Renderizador secciones={[portadaConGiro(), pasarelaDeGiros()]} ajustes={AJUSTES} registro={crearRegistroDeLujo({ ...MANIFIESTO_CON_GIRO, ...MANIFIESTO_DE_LOS_GIROS })} />
      </ProveedorDeMovimiento>
    );
    const contenedor = document.createElement("div");
    contenedor.innerHTML = renderToString(elemento);
    document.body.append(contenedor);
    await act(async () => {
      raices.push(hydrateRoot(contenedor, elemento));
    });
    for (const giro of contenedor.querySelectorAll("[data-giro]")) await observadores.poner("enPantalla", giro);
    return { portada: contenedor.querySelector<HTMLElement>("#portada")!, pasarela: seccionDe(contenedor).parentElement! };
  }

  it("con Pausar el giro apretado en la pasarela, ni el tramo siguiente ni la portada arrancan solos hasta Seguir el giro", async () => {
    const { portada, pasarela } = await conLaPortada();
    const videoDeLaPortada = portada.querySelector("video")!;
    await irAlTramo(pasarela, 0);
    expect(videoDeLaPortada.paused).toBe(false);

    await act(async () => controlDe(pasosDe(pasarela)[0]!)!.click());
    await irAlTramo(pasarela, 1);
    await observadores.poner("lejos", portada.querySelector("[data-giro]")!);
    await observadores.poner("enPantalla", portada.querySelector("[data-giro]")!);
    expect(videoDeLaPortada.paused).toBe(true);
    expect(andando(pasarela)).toEqual([false, false, false, false, false]);

    await act(async () => portada.querySelector<HTMLButtonElement>("[data-control-giro]")!.click());
    expect(videoDeLaPortada.paused).toBe(false);
    expect(andando(pasarela)).toEqual([false, true, false, false, false]);
  });

  it("con menos movimiento, Ver el giro de una sección no saca de la pausa al giro pausado de la otra", async () => {
    dispositivo.fijar(true);
    const { portada, pasarela } = await conLaPortada();
    const videoDeLaPortada = portada.querySelector("video")!;
    const controlDeLaPortada = () => portada.querySelector<HTMLButtonElement>("[data-control-giro]")!;
    const controlDelCuarto = () => controlDe(pasosDe(pasarela)[3]!)!;

    // El de la pasarela, pedido y pausado; después, la portada pedida: el de la pasarela sigue en pausa.
    await act(async () => controlDelCuarto().click());
    await act(async () => controlDelCuarto().click());
    await act(async () => controlDeLaPortada().click());
    expect(videoDeLaPortada.paused).toBe(false);
    expect(andando(pasarela)).toEqual([false, false, false, false, false]);
    expect(controlDelCuarto().textContent).toBe("Seguir el giro");

    // Y al revés: la portada pausada, otro de la pasarela pedido, la portada sigue en pausa.
    await act(async () => controlDeLaPortada().click());
    await act(async () => controlDe(pasosDe(pasarela)[1]!)!.click());
    expect(andando(pasarela)).toEqual([false, true, false, false, false]);
    expect(videoDeLaPortada.paused).toBe(true);
    expect(controlDeLaPortada().textContent).toBe("Seguir el giro");
  });
});

/** Los bloques `@media (max-width: 899px)` de la hoja, juntos: lo que vale en el celular. */
function reglasDelCelular(): string {
  return [...ESTILO_DE_LOS_GIROS.matchAll(/@media \(max-width: 899px\) \{([\s\S]*?)\n\}/g)].map((bloque) => bloque[1]!).join("\n");
}

describe("la pista con el teclado y el lector", () => {
  it("debajo de 900 px los botones del índice siguen en el orden del foco y para el lector, y se ven al recibir el foco", () => {
    const celular = reglasDelCelular();
    const delBoton = [...celular.matchAll(/\.giros-indice button \{([^}]*)\}/g)].map((regla) => regla[1]!).join("\n");

    expect(delBoton).not.toBe("");
    expect(delBoton).not.toMatch(/display: none|visibility: hidden/);
    expect(delBoton).toMatch(/clip-path: inset\(50%\)/);
    expect(celular).toMatch(/\.giros-indice:focus-within button \{[^}]*clip-path: none/);
  });

  it("con el índice, la ficha de cada perfume se alcanza con el teclado: su tramo deja de estar tapado", async () => {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: () => {} });
    const contenedor = await hidratar();
    const botones = [...contenedor.querySelectorAll<HTMLButtonElement>("nav button")];

    for (const [i, boton] of botones.entries()) {
      expect(boton.hidden || boton.tabIndex < 0 || boton.closest("[inert]") !== null).toBe(false);
      await act(async () => boton.click());
      await irAlTramo(contenedor, i);
      const ficha = pasosDe(contenedor)[i]!.querySelector<HTMLAnchorElement>("[data-ver-la-ficha]")!;
      expect(ficha.closest("[inert]"), `perfume ${i + 1}`).toBeNull();
    }
    delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it("si el foco está en el tramo que se tapa, pasa al mismo lugar del tramo nuevo: nunca queda en body", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);
    const ficha = (i: number) => pasosDe(contenedor)[i]!.querySelector<HTMLElement>("[data-ver-la-ficha]")!;

    await act(async () => ficha(0).focus());
    await irAlTramo(contenedor, 1);
    expect(document.activeElement).toBe(ficha(1));

    await act(async () => controlDe(pasosDe(contenedor)[1]!)!.focus());
    await irAlTramo(contenedor, 2);
    expect(document.activeElement).toBe(controlDe(pasosDe(contenedor)[2]!));
  });

  it("con el foco en el índice, cambiar de tramo no lo mueve, ni después de soltarlo", async () => {
    const contenedor = await hidratar();
    await irAlTramo(contenedor, 0);
    const boton = contenedor.querySelectorAll<HTMLButtonElement>("nav button")[3]!;
    await act(async () => pasosDe(contenedor)[0]!.querySelector<HTMLElement>("[data-ver-la-ficha]")!.focus());
    await act(async () => boton.focus());
    await irAlTramo(contenedor, 3);
    expect(document.activeElement).toBe(boton);

    // La persona soltó el foco (tocó la página): bajar no se lo da a ningún tramo.
    await act(async () => boton.blur());
    await irAlTramo(contenedor, 4);
    expect(document.activeElement).toBe(document.body);
  });

  // N1 de la revisión de la tarea 9, visto en Chromium en la tarea 17: con el foco en «Ver la ficha», un clic en un lugar que no se
  // enfoca (el texto del tramo) lo suelta sin `relatedTarget`; bajar al tramo siguiente se lo devolvía.
  it("si la persona soltó el foco de un tramo que se ve (un clic en un lugar que no se enfoca), bajar no se lo devuelve", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);
    const ficha = pasosDe(contenedor)[0]!.querySelector<HTMLElement>("[data-ver-la-ficha]")!;

    await act(async () => ficha.focus());
    await act(async () => ficha.blur());
    await irAlTramo(contenedor, 1);

    expect(document.activeElement).toBe(document.body);
  });

  it("si el navegador soltó el foco porque el tramo se tapó (`inert`), bajar sí lo pasa al tramo nuevo", async () => {
    const contenedor = await hidratar();
    await giroEnPantalla(contenedor);
    await irAlTramo(contenedor, 0);
    const ficha = (i: number) => pasosDe(contenedor)[i]!.querySelector<HTMLElement>("[data-ver-la-ficha]")!;

    await act(async () => ficha(0).focus());
    // Lo que haría un navegador que suelta el foco de lo tapado antes de que la pista lo mude.
    pasosDe(contenedor)[0]!.setAttribute("inert", "");
    await act(async () => ficha(0).blur());
    await irAlTramo(contenedor, 1);

    expect(document.activeElement).toBe(ficha(1));
  });
});

describe("el texto y el índice", () => {
  it("el texto le deja al índice el alto que mide: no lo puede pisar aunque el índice crezca", async () => {
    const avisos: Array<(entradas: Array<{ target: Element; borderBoxSize: Array<{ blockSize: number }> }>) => void> = [];
    const observados: Element[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(aviso: (typeof avisos)[number]) {
          avisos.push(aviso);
        }
        observe(elemento: Element) {
          observados.push(elemento);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    const contenedor = await hidratar();
    const indice = contenedor.querySelector("nav")!;
    const escena = contenedor.querySelector<HTMLElement>(".giros-escena")!;
    expect(observados).toContain(indice);

    await act(async () => avisos.forEach((aviso) => aviso([{ target: indice, borderBoxSize: [{ blockSize: 151 }] }])));
    expect(escena.style.getPropertyValue("--alto-del-indice")).toBe("151px");

    // El texto va en la caja de arriba del índice (centrado adentro), no centrado en la pantalla con translate.
    const texto = [...ESTILO_DE_LOS_GIROS.matchAll(/\.giros\[data-modo="pista"\] \.giros-texto \{([^}]*)\}/g)].map((regla) => regla[1]!).join("\n");
    expect(texto).toMatch(/bottom: calc\(var\(--alto-del-indice/);
    expect(texto).not.toMatch(/translate: 0 -50%/);
  });

  it("las notas empiezan en mayúscula como en castellano: en la lista en línea solo la primera, en la lista vertical cada una (M6 de la tarea 9)", () => {
    // El CMS guarda las notas simples en minúscula. `::first-letter` toma lo que pone `::before`: donde el separador es una coma (la fila
    // quieta y el celular), la primera letra de la segunda nota en adelante es la coma y se lee «Manzana, canela, vainilla», como la
    // tarjeta de la vitrina; donde la pista las pone una debajo de otra (escritorio), sin coma, cada línea empieza en mayúscula.
    const reglas = (selector: string) =>
      [...ESTILO_DE_LOS_GIROS.matchAll(new RegExp(`${selector.replace(/[.[\]"=+*]/g, "\\$&")}\\s*\\{([^}]*)\\}`, "g"))].map((regla) => regla[1]!.trim());
    const pista = '.giros[data-modo="pista"]';
    expect(reglas(".giros-notas li::first-letter")).toEqual(["text-transform: uppercase;"]);
    // En línea: la fila quieta separa con coma; la pista también en una pantalla ancha y baja y en el celular (sus dos consultas, en ese orden).
    expect(reglas(".giros-notas li + li::before")[0]).toMatch(/content: ",";/);
    const notasDeLaPista = reglas(`${pista} .giros-notas`);
    const separadoresDeLaPista = reglas(`${pista} .giros-notas li + li::before`);
    expect(separadoresDeLaPista).toHaveLength(3);
    for (const enLinea of [1, 2]) {
      expect(notasDeLaPista[enLinea]).toMatch(/display: flex;/);
      expect(separadoresDeLaPista[enLinea]).toMatch(/content: ",";/);
    }
    // Vertical: la pista de escritorio pone las notas en grilla, una por fila, y saca la coma.
    expect(notasDeLaPista[0]).toMatch(/display: grid;/);
    expect(separadoresDeLaPista[0]).toMatch(/content: none;/);
    // Y ninguna regla de las notas las pasa a minúscula: lo que escribió el cliente no se cambia.
    expect(ESTILO_DE_LOS_GIROS).not.toMatch(/\.giros-notas[^{]*\{[^}]*text-transform:\s*lowercase/);
  });
});

describe("la vista en vivo", () => {
  /**
   * La pasarela hidratada y la función que la vuelve a dibujar con otra sección, como la vista en vivo del panel: con el mismo registro
   * (el del sitio es uno solo), así React actualiza la sección en su lugar y no la vuelve a montar.
   */
  async function enVivo(seccion: SeccionDePasarelaDeProductos) {
    const registro = crearRegistroDeLujo(MANIFIESTO_DE_LOS_GIROS);
    const elemento = (una: SeccionDePasarelaDeProductos) => (
      <ProveedorDeMovimiento estilo="suave">
        <Renderizador secciones={[una]} ajustes={AJUSTES} registro={registro} />
      </ProveedorDeMovimiento>
    );
    const contenedor = document.createElement("div");
    contenedor.innerHTML = renderToString(elemento(seccion));
    document.body.append(contenedor);
    const raiz = await act(async () => hydrateRoot(contenedor, elemento(seccion)));
    raices.push(raiz);
    const montada = contenedor.querySelector("[data-giros]");
    return {
      contenedor,
      redibujar: async (otra: SeccionDePasarelaDeProductos) => {
        await act(async () => raiz.render(elemento(otra)));
        // La misma sección, actualizada en su lugar.
        expect(contenedor.querySelector("[data-giros]")).toBe(montada);
      },
    };
  }

  it("un perfume que se suma después tiene su tramo: su centinela se mira y deja de estar tapado", async () => {
    const cinco = pasarelaDeGiros();
    const { contenedor, redibujar } = await enVivo(pasarelaDeGiros({ diapositivas: cinco.diapositivas.slice(0, 4) }));
    await redibujar(cinco);

    expect(centinelasDe(contenedor)).toHaveLength(5);
    expect(observadores.margenesDe(centinelasDe(contenedor)[4]!)).toEqual(["-50% 0px -50% 0px"]);
    await irAlTramo(contenedor, 4);
    expect(pasosDe(contenedor)[4]!.dataset.estado).toBe("activo");
    expect(pasosDe(contenedor)[4]!.hasAttribute("inert")).toBe(false);
  });

  it("si se quita el perfume del tramo activo, queda activo el último que sigue", async () => {
    const cinco = pasarelaDeGiros();
    const { contenedor, redibujar } = await enVivo(cinco);
    await irAlTramo(contenedor, 4);
    await redibujar(pasarelaDeGiros({ diapositivas: cinco.diapositivas.slice(0, 4) }));

    expect(pasosDe(contenedor).map((paso) => paso.dataset.estado)).toEqual(["antes", "antes", "antes", "activo"]);
    expect(contenedor.querySelector<HTMLElement>("[data-pista]")!.style.getPropertyValue("--avance")).toBe("1");
  });
});

// M5 de la revisión de la tarea 9, visto en Chromium en la tarea 17: al entrar por `/#catalogo`, el navegador baja hasta el catálogo
// con la fila quieta; al hidratar, la pista mide cinco pantallas más y el catálogo quedaba 4122 px más abajo (el anclaje del scroll no
// lo corrige: las tarjetas de la vitrina se mueven con `view()`).
describe("la dirección al entrar", () => {
  /** Una sección de la página, con su lugar en la pantalla. */
  function seccionDespues(id: string, arriba: number): HTMLElement {
    const seccion = document.createElement("section");
    seccion.id = id;
    seccion.getBoundingClientRect = () => ({ top: arriba }) as DOMRect;
    seccion.scrollIntoView = vi.fn();
    document.body.append(seccion);
    return seccion;
  }
  afterEach(() => history.replaceState(null, "", location.pathname));
  /** La pasarela como la manda el servidor, hidratada en la página antes (o después) de la sección. */
  async function hidratarJuntoA(seccion: HTMLElement, lugar: "antes" | "despues"): Promise<HTMLElement> {
    const elemento = elementoDe(pasarelaDeGiros(), {});
    const contenedor = document.createElement("div");
    contenedor.innerHTML = renderToString(elemento);
    if (lugar === "antes") seccion.before(contenedor);
    else seccion.after(contenedor);
    await act(async () => {
      raices.push(hydrateRoot(contenedor, elemento));
    });
    return contenedor;
  }

  it("si el navegador ya bajó hasta la sección de la dirección, al pasar a la pista la vuelve a poner en su lugar", async () => {
    history.replaceState(null, "", "#catalogo");
    const catalogo = seccionDespues("catalogo", 0);
    const contenedor = await hidratarJuntoA(catalogo, "antes");

    expect(seccionDe(contenedor).dataset.modo).toBe("pista");
    expect(catalogo.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(catalogo.scrollIntoView).toHaveBeenCalledWith({ block: "start", behavior: "instant" });
  });

  it("si la persona ya se movió de la sección (no está en su lugar), no la mueve", async () => {
    history.replaceState(null, "", "#catalogo");
    const catalogo = seccionDespues("catalogo", 640);
    await hidratarJuntoA(catalogo, "antes");

    expect(catalogo.scrollIntoView).not.toHaveBeenCalled();
  });

  it("una dirección de ficha (`#perfume/<ancla>`) es de la vitrina: no la mueve", async () => {
    history.replaceState(null, "", "#perfume/afnan-9pm");
    const ficha = seccionDespues("perfume/afnan-9pm", 0);
    await hidratarJuntoA(ficha, "antes");

    expect(ficha.scrollIntoView).not.toHaveBeenCalled();
  });

  // I1 de la revisión de la tarea 17: `decodeURIComponent` lanza con una dirección mal escrita, y el efecto corre al montar.
  it.each(["#%E0%A4%A", "#%"])("una dirección mal escrita (%s) no lanza: la pasarela se hidrata y pasa a la pista", async (direccion) => {
    history.replaceState(null, "", direccion);
    const catalogo = seccionDespues("catalogo", 0);
    const contenedor = await hidratarJuntoA(catalogo, "antes");

    expect(seccionDe(contenedor).dataset.modo).toBe("pista");
    expect(catalogo.scrollIntoView).not.toHaveBeenCalled();
  });

  it("una sección antes de la pasarela no cambia de lugar: no la mueve", async () => {
    history.replaceState(null, "", "#portada");
    const portada = seccionDespues("portada", 0);
    const contenedor = await hidratarJuntoA(portada, "despues");

    expect(seccionDe(contenedor).dataset.modo).toBe("pista");

    expect(portada.scrollIntoView).not.toHaveBeenCalled();
  });
});

describe("sin material", () => {
  it("sin material para uno, la fila con las fotos del CMS y ningún video", async () => {
    const manifiesto = { ...MANIFIESTO_DE_LOS_GIROS };
    delete manifiesto["giro-tres"];
    const seccion = pasarelaDeGiros();

    for (const contenedor of [delServidor(seccion, { manifiesto }), await hidratar(seccion, { manifiesto })]) {
      expect(seccionDe(contenedor).dataset.modo).toBe("fila");
      expect(contenedor.querySelector("video")).toBeNull();
      expect(contenedor.querySelector("[data-control-giro]")).toBeNull();
      expect(contenedor.querySelector("nav")).toBeNull();
      expect(pasosDe(contenedor).map((paso) => cuadroDe(paso).getAttribute("src"))).toEqual(seccion.diapositivas.map(({ producto }) => producto.imagen!.url));
    }
  });

  it("una clave con el material de otra sección (la pasarela por tramos) cuenta como sin material", () => {
    const manifiesto: ManifiestoDeLujo = {
      ...MANIFIESTO_DE_LOS_GIROS,
      "giro-dos": { tipo: "secuencia", poster: { grande: "a.webp", chico: "b.webp" }, cuadros: { grande: ["c"], chico: ["d"] } },
    };

    expect(delServidor(pasarelaDeGiros(), { manifiesto }).querySelector("video")).toBeNull();
  });
});

describe("la ficha y las leyendas", () => {
  it("Ver la ficha lleva a #perfume/<ancla> del producto", () => {
    const seccion = pasarelaDeGiros();
    // El ancla es la del contrato (la calcula el CMS con todos los perfumes del cliente): ninguna sección la arma (G4).
    seccion.diapositivas[1]!.producto.ancla = "dar-layali-ambar-wadi-12";
    const enlaces = [...delServidor(seccion).querySelectorAll<HTMLAnchorElement>("a[data-ver-la-ficha]")];

    expect(enlaces.map((enlace) => enlace.getAttribute("href"))).toEqual(seccion.diapositivas.map(({ producto }) => `#perfume/${producto.ancla}`));
    expect(enlaces[1]!.getAttribute("href")).toBe("#perfume/dar-layali-ambar-wadi-12");
    expect(enlaces.map((enlace) => enlace.textContent)).toEqual(Array(5).fill("Ver la ficha"));
  });

  it("con el material del giro no hay leyenda, aunque la foto del CMS sea ilustrativa y el sitio tenga su texto", () => {
    const seccion = pasarelaDeGiros();
    for (const { producto } of seccion.diapositivas) producto.imagenIlustrativa = true;
    const ajustes = { ...AJUSTES, textosDeFotos: { ...AJUSTES.textosDeFotos, ilustrativa: "Imagen ilustrativa" } };

    expect(delServidor(seccion, { ajustes }).querySelector("[data-leyenda-ilustrativa]")).toBeNull();
    expect(delServidor(seccion, { ajustes }).textContent).not.toContain("Imagen ilustrativa");
  });

  it("con las fotos del CMS, la ilustrativa lleva la leyenda solo si el sitio tiene su texto (decants no lo tiene)", () => {
    const seccion = pasarelaDeGiros();
    seccion.diapositivas[0]!.producto.imagenIlustrativa = true;
    const conTexto = { ...AJUSTES, textosDeFotos: { ...AJUSTES.textosDeFotos, ilustrativa: "Imagen ilustrativa" } };

    const leyendas = delServidor(seccion, { manifiesto: {}, ajustes: conTexto }).querySelectorAll("[data-paso] [data-leyenda-ilustrativa]");
    expect([...leyendas].map((leyenda) => leyenda.textContent)).toEqual(["Imagen ilustrativa"]);
    expect(AJUSTES.textosDeFotos.ilustrativa).toBe("");
    expect(delServidor(seccion, { manifiesto: {} }).querySelector("[data-leyenda-ilustrativa]")).toBeNull();
  });
});

describe("lo que pide la pasarela de giros", () => {
  // Minor 3 de la revisión de la tarea 17: la maqueta v5 lo dibuja con la letra del cuerpo (17 px, 600); iba a 15 px.
  it("«Pausar el giro» del tramo va con la letra de la maqueta v5: 1,0625rem y 600", () => {
    const regla = hojaDeLosGiros().match(/\.giros-acciones \.giro-control \{([^}]*)\}/)?.[1] ?? "";

    expect(regla).toMatch(/font-size: 1\.0625rem;/);
    expect(regla).toMatch(/font-weight: 600;/);
  });

  it("va sobre la banda de estudio y pide solo tokens del catálogo, del estudio o del sitio", () => {
    const html = renderToStaticMarkup(elementoDe(pasarelaDeGiros(), {}));
    const nombre = (token: string) => `--${token.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`;
    const conocidas = new Set<string>([...TOKENS_DEL_CATALOGO.map(nombre), ...TOKENS_DEL_ESTUDIO.map(nombre), ...TOKENS_QUE_PONE_EL_SITIO]);
    const propias = new Set([...html.matchAll(/(--[a-z0-9-]+):/g)].map((coincidencia) => coincidencia[1]!));

    const pedidas = [...new Set([...html.matchAll(/var\((--[a-z0-9-]+)/g)].map((coincidencia) => coincidencia[1]!))];
    expect(pedidas).toEqual(expect.arrayContaining(["--estudio", "--estudio-luz", "--texto-sobre-estudio"]));
    expect(pedidas.filter((variable) => !conocidas.has(variable) && !propias.has(variable))).toEqual([]);
  });

  it("todo lo que se mueve vive dentro del pedido de movimiento, y solo con translate, scale y opacity", () => {
    const hoja = hojaDeLosGiros();
    const fueraDelPedido = hoja.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, "");

    expect(fueraDelPedido).not.toMatch(/animation|transition/);
    for (const [, propiedades] of hoja.matchAll(/transition(?:-property)?: ([^;]+);/g)) {
      // Cada transición de la lista, sin partir las comas de adentro de una curva.
      const animadas = propiedades!.split(/,(?![^(]*\))/).map((parte) => parte.trim().split(/\s+/)[0]);
      expect(animadas.filter((propiedad) => !["translate", "scale", "opacity", "none"].includes(propiedad!)), propiedades).toEqual([]);
    }
    for (const [, cuadros] of hoja.matchAll(/@keyframes [a-z-]+ \{([\s\S]*?)\n\}/g)) {
      const animadas = [...cuadros!.matchAll(/([a-z-]+):/g)].map((coincidencia) => coincidencia[1]);
      expect(animadas.filter((propiedad) => !["translate", "scale", "opacity"].includes(propiedad!))).toEqual([]);
    }
    // El riel avanza con la línea de tiempo de la pista donde la hay; donde no, por tramos.
    expect(hoja).toContain("@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))");
  });

  it("hidrata sin diferencias con lo del servidor", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    await hidratar();
    await hidratar(pasarelaDeGiros(), { manifiesto: {} });
    dispositivo.fijar(true);
    await hidratar();

    expect(errores).not.toHaveBeenCalled();
  });

  it("los componentes de la pasarela de giros no escuchan el evento de scroll", () => {
    for (const archivo of ["Giros.tsx", "usarTramoActivo.ts"]) {
      const codigo = readFileSync(join(RAIZ, "src", "lujo", "pasarela", archivo), "utf8");
      expect(codigo, archivo).not.toMatch(/["'`]scroll["'`]|onScroll|useScroll/);
    }
  });
});

describe("el registro de la pasarela de giros", () => {
  it("el registro de lujo dibuja la pasarela en sus dos variantes", () => {
    const registro = crearRegistroDeLujo(MANIFIESTO_DE_LOS_GIROS);

    expect(Object.keys(registro.pasarelaDeProductos!)).toEqual(["escenario", "giros"]);
    expect(renderToStaticMarkup(elementoDe(pasarelaDeGiros(), {}))).toContain("data-giros");
  });
});
