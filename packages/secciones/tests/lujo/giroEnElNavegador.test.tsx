// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { ClaveEstilo } from "@axs/cms-client";
import { act, useState, type ReactNode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento } from "../../src";
import { ControlDelGiro } from "../../src/lujo/giro/ControlDelGiro";
import { ESPERA_DEL_PRIMER_VIDEO } from "../../src/lujo";
import { MARGEN_DE_LA_FUENTE } from "../../src/lujo/giro/fuente";
import { pausarLosGiros, seguirLosGiros } from "../../src/lujo/giro/pausa";
import { VideoDelGiro } from "../../src/lujo/giro/VideoDelGiro";
import { instalarDispositivo } from "../soporte/dispositivo";
import { GIRO_DE_PRUEBA, instalarObservadores } from "../soporte/giro";
import { archivosDe } from "../soporte/guardias";

/**
 * El giro en el navegador (DP7 del rediseño de los sitios): cuándo el video recibe su fuente (cerca de la pantalla, solo si puede andar),
 * cuándo anda (activo, en pantalla y sin pausa), qué cuadro se ve quieto, y el control que lo pausa. Con un `IntersectionObserver` y un
 * dispositivo que el test maneja; nada escucha el scroll.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TEXTOS = { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" };
const ALT = "El frasco de prueba en el estudio";

const dispositivo = instalarDispositivo();
let observadores: ReturnType<typeof instalarObservadores>;
const raices: Root[] = [];

beforeEach(() => {
  observadores = instalarObservadores();
  dispositivo.fijar(false);
  // Un celular: happy-dom dice 1024 de ancho.
  vi.stubGlobal("innerWidth", 390);
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  observadores.reiniciar();
  act(() => seguirLosGiros());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function hidratar(contenido: ReactNode, estilo: ClaveEstilo = "suave"): Promise<HTMLElement> {
  const elemento = <ProveedorDeMovimiento estilo={estilo}>{contenido}</ProveedorDeMovimiento>;
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

function unGiro(props: Partial<Parameters<typeof VideoDelGiro>[0]> = {}): ReactNode {
  return <VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt={ALT} alFallar={() => {}} {...props} />;
}

const giros = (contenedor: HTMLElement) => [...contenedor.querySelectorAll<HTMLElement>("[data-giro]")];
const videoDe = (giro: Element) => giro.querySelector("video")!;
const fuentes = (contenedor: HTMLElement) => giros(contenedor).map((giro) => videoDe(giro).getAttribute("src"));
const control = (contenedor: HTMLElement) => contenedor.querySelector<HTMLButtonElement>("[data-control-giro]")!;
const icono = (contenedor: HTMLElement) => control(contenedor).querySelector("i")!.className;

describe("cuándo el giro recibe su fuente", () => {
  it("un giro fuera de la pantalla no tiene fuente", async () => {
    const contenedor = await hidratar(unGiro());
    const [giro] = giros(contenedor);
    // El servidor no da fuente nunca: no sabe dónde está el giro.
    expect(fuentes(contenedor)).toEqual([null]);

    await observadores.poner("lejos");
    expect(fuentes(contenedor)).toEqual([null]);

    // A una pantalla de distancia recibe la fuente, sin andar: todavía no se ve.
    expect(observadores.margenesDe(giro!)).toContain(MARGEN_DE_LA_FUENTE);
    await observadores.poner("cerca");
    expect(fuentes(contenedor)).toEqual(["/lujo/botella-uno/bucle-720.mp4?v=7"]);
    expect(videoDe(giro!).paused).toBe(true);

    // En pantalla anda; al salir se pausa y conserva la fuente, para no volver a pedirla.
    await observadores.poner("enPantalla");
    expect(videoDe(giro!).paused).toBe(false);
    await observadores.poner("lejos");
    expect(videoDe(giro!).paused).toBe(true);
    expect(fuentes(contenedor)).toEqual(["/lujo/botella-uno/bucle-720.mp4?v=7"]);
  });

  it("la fuente es WebM si el navegador lo reproduce y la grande desde 900 de ancho", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockImplementation((tipo) => (tipo === 'video/webm; codecs="vp9"' ? "probably" : ""));
    vi.stubGlobal("innerWidth", 1440);
    const contenedor = await hidratar(unGiro());
    await observadores.poner("cerca");

    expect(fuentes(contenedor)).toEqual(["/lujo/botella-uno/bucle-1080.webm?v=6"]);
  });

  it("solo el giro activo recibe su fuente y anda; al cambiar el activo, el anterior se pausa", async () => {
    function Dos(): ReactNode {
      const [activo, setActivo] = useState(0);
      return (
        <>
          {unGiro({ activo: activo === 0 })}
          {unGiro({ activo: activo === 1 })}
          <button type="button" data-cambiar="" onClick={() => setActivo(1)} />
        </>
      );
    }
    const contenedor = await hidratar(<Dos />);
    await observadores.poner("enPantalla");
    const [primero, segundo] = giros(contenedor).map(videoDe);
    expect(fuentes(contenedor)).toEqual(["/lujo/botella-uno/bucle-720.mp4?v=7", null]);
    expect([primero!.paused, segundo!.paused]).toEqual([false, true]);

    await act(async () => contenedor.querySelector<HTMLButtonElement>("[data-cambiar]")!.click());
    expect([primero!.paused, segundo!.paused]).toEqual([true, false]);
  });

  it("con menos movimiento ningún video tiene fuente", async () => {
    dispositivo.fijar(true);
    const conPedidoDeMenos = await hidratar(unGiro());
    const conSinAnimacion = await hidratar(unGiro(), "sin-animacion");
    await observadores.poner("enPantalla");

    expect(fuentes(conPedidoDeMenos)).toEqual([null]);
    expect(fuentes(conSinAnimacion)).toEqual([null]);
  });

  it("con menos movimiento, el que la persona pidió recibe su fuente y anda en bucle", async () => {
    dispositivo.fijar(true);
    const contenedor = await hidratar(
      <>
        {unGiro({ pedido: true })}
        {unGiro()}
      </>,
    );
    await observadores.poner("enPantalla");
    const [pedido, otro] = giros(contenedor).map(videoDe);

    expect(fuentes(contenedor)).toEqual(["/lujo/botella-uno/bucle-720.mp4?v=7", null]);
    expect(pedido!.paused).toBe(false);
    expect(pedido!.loop).toBe(true);
    expect(otro!.paused).toBe(true);
  });

  it("con ahorro de datos o una conexión lenta no hay fuente, aunque lo pida la persona", async () => {
    for (const conexion of [{ saveData: true }, { effectiveType: "3g" }]) {
      vi.stubGlobal("navigator", { ...navigator, connection: conexion });
      const contenedor = await hidratar(
        <>
          {unGiro()}
          {unGiro({ pedido: true })}
        </>,
      );
      await observadores.poner("enPantalla");
      expect(fuentes(contenedor), JSON.stringify(conexion)).toEqual([null, null]);
      vi.unstubAllGlobals();
      observadores = instalarObservadores();
    }
  });
});

describe("la pestaña oculta", () => {
  /** La pestaña se oculta o vuelve: `document.visibilityState` cambia y llega `visibilitychange`, como en el navegador. */
  async function pestana(estado: "hidden" | "visible"): Promise<void> {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(estado);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
  }

  it("con la pestaña oculta el giro se pausa y la espera del primer cuadro no cuenta; al volver, sigue", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // Un video que no arranca todavía: `play()` no termina y no llega `playing`, así se ve la espera.
    const reproducir = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => new Promise<void>(() => {}));
    const pausar = vi.spyOn(HTMLMediaElement.prototype, "pause");
    const alFallar = vi.fn();
    const contenedor = await hidratar(unGiro({ alFallar }));
    await observadores.poner("enPantalla");
    expect(reproducir).toHaveBeenCalledTimes(1);

    pausar.mockClear();
    await pestana("hidden");
    expect(pausar).toHaveBeenCalled();
    // Oculta, el tiempo pasa sin que el giro falle: el navegador puede no dar el primer cuadro en una pestaña de fondo.
    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO * 3));
    expect(alFallar).not.toHaveBeenCalled();
    expect(fuentes(contenedor)).toEqual(["/lujo/botella-uno/bucle-720.mp4?v=7"]);

    await pestana("visible");
    expect(reproducir).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("el servidor y la primera pasada creen que la pestaña se ve: hidrata sin diferencias", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const contenedor = await hidratar(unGiro());
    await observadores.poner("enPantalla");

    expect(errores).not.toHaveBeenCalled();
    expect(videoDe(giros(contenedor)[0]!).paused).toBe(true);
  });
});

describe("lo que se ve del giro", () => {
  it("el video va mudo, en bucle, en línea, sin precarga, fuera del lector y del teclado, con su tamaño", async () => {
    const contenedor = await hidratar(unGiro());
    const video = videoDe(giros(contenedor)[0]!);

    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.hasAttribute("playsinline")).toBe(true);
    expect(video.getAttribute("preload")).toBe("none");
    expect(video.getAttribute("aria-hidden")).toBe("true");
    expect(video.getAttribute("tabindex")).toBe("-1");
    expect([video.getAttribute("width"), video.getAttribute("height")]).toEqual(["1080", "1440"]);
    // Recién se muestra cuando arranca: hasta ahí se ve el cuadro, que es su primer cuadro.
    expect(video.hasAttribute("data-andando")).toBe(false);
    await observadores.poner("enPantalla");
    expect(video.hasAttribute("data-andando")).toBe(true);
  });

  it("quieto en el inicio, el cuadro de inicio con el final para menos movimiento; en el final, solo el final", async () => {
    const contenedor = await hidratar(
      <>
        {unGiro({ quieto: "inicio" })}
        {unGiro({ quieto: "final" })}
      </>,
    );
    const [inicio, final] = giros(contenedor);

    const imagen = inicio!.querySelector("picture > img")!;
    expect(imagen.getAttribute("srcset")).toBe("/lujo/botella-uno/inicio-720.webp?v=2 720w, /lujo/botella-uno/inicio-1080.webp?v=1 1080w");
    expect(imagen.getAttribute("alt")).toBe(ALT);
    const fuente = inicio!.querySelector("picture > source")!;
    expect(fuente.getAttribute("media")).toBe("(prefers-reduced-motion: reduce)");
    expect(fuente.getAttribute("srcset")).toBe("/lujo/botella-uno/final-720.webp?v=4 720w, /lujo/botella-uno/final-1080.webp?v=3 1080w");

    expect(final!.querySelector("picture > img")!.getAttribute("srcset")).toBe("/lujo/botella-uno/final-720.webp?v=4 720w, /lujo/botella-uno/final-1080.webp?v=3 1080w");
    expect(final!.querySelector("picture > source")).toBeNull();
  });

  it("con prioridad, el cuadro se pide primero; sin ella, cuando se acerca", async () => {
    const contenedor = await hidratar(
      <>
        {unGiro({ prioridad: true })}
        {unGiro()}
      </>,
    );
    const [conPrioridad, sinPrioridad] = giros(contenedor).map((giro) => giro.querySelector("img")!);

    expect(conPrioridad!.getAttribute("fetchpriority")).toBe("high");
    expect(conPrioridad!.hasAttribute("loading")).toBe(false);
    expect(sinPrioridad!.getAttribute("loading")).toBe("lazy");
    expect(sinPrioridad!.hasAttribute("fetchpriority")).toBe(false);
  });
});

describe("el control del giro", () => {
  it("el control dice Pausar el giro y Seguir el giro según el estado, con los íconos pause y play", async () => {
    const contenedor = await hidratar(<ControlDelGiro textos={TEXTOS} modo="pausa" />);

    expect(control(contenedor).textContent).toBe("Pausar el giro");
    expect(icono(contenedor)).toContain("ph-pause");
    // Cambia la etiqueta, así que no lleva `aria-pressed` (el lector diría «Seguir, presionado»).
    expect(control(contenedor).hasAttribute("aria-pressed")).toBe(false);
    expect(control(contenedor).getAttribute("type")).toBe("button");

    await act(async () => control(contenedor).click());
    expect(control(contenedor).textContent).toBe("Seguir el giro");
    expect(icono(contenedor)).toContain("ph-play");

    await act(async () => control(contenedor).click());
    expect(control(contenedor).textContent).toBe("Pausar el giro");
    expect(icono(contenedor)).toContain("ph-pause");

    // Lo pausado desde otro lado (el control de otra sección) también se ve acá.
    await act(async () => pausarLosGiros());
    expect(control(contenedor).textContent).toBe("Seguir el giro");
  });

  it("en modo pedido dice Ver el giro con el ícono play, pide el giro y saca la pausa", async () => {
    const alPedir = vi.fn();
    const contenedor = await hidratar(<ControlDelGiro textos={TEXTOS} modo="pedido" alPedir={alPedir} />);
    await act(async () => pausarLosGiros());

    expect(control(contenedor).textContent).toBe("Ver el giro");
    expect(icono(contenedor)).toContain("ph-play");
    await act(async () => control(contenedor).click());

    expect(alPedir).toHaveBeenCalledTimes(1);
    // Lo que la persona pidió anda aunque antes hubiera pausado los giros.
    const otro = await hidratar(<ControlDelGiro textos={TEXTOS} modo="pausa" />);
    expect(control(otro).textContent).toBe("Pausar el giro");
  });

  it("con el nombre de su giro, Ver el giro deja andar solo ese: los demás siguen en pausa", async () => {
    dispositivo.fijar(true);
    const contenedor = await hidratar(
      <>
        {unGiro({ pedido: true, idDelGiro: "uno" })}
        {unGiro({ pedido: true, idDelGiro: "dos" })}
        <ControlDelGiro textos={TEXTOS} modo="pausa" idDelGiro="uno" />
        <ControlDelGiro textos={TEXTOS} modo="pedido" idDelGiro="dos" />
        <ControlDelGiro textos={TEXTOS} modo="pausa" />
      </>,
    );
    await observadores.poner("enPantalla");
    await act(async () => pausarLosGiros());
    const [uno, dos] = giros(contenedor).map(videoDe);
    const [delUno, delDos, sinNombre] = [...contenedor.querySelectorAll<HTMLButtonElement>("[data-control-giro]")];
    expect([uno!.paused, dos!.paused]).toEqual([true, true]);

    await act(async () => delDos!.click());
    expect([uno!.paused, dos!.paused]).toEqual([true, false]);
    expect(delUno!.textContent).toBe("Seguir el giro");
    expect(sinNombre!.textContent).toBe("Seguir el giro");

    // «Pausar el giro» vuelve a pausar todos, también el pedido; «Seguir el giro» los anda a todos.
    await act(async () => pausarLosGiros());
    expect(dos!.paused).toBe(true);
    await act(async () => delUno!.click());
    expect([uno!.paused, dos!.paused]).toEqual([false, false]);
  });

  it("sin JavaScript, o con ahorro de datos, el control no se ve: no habría giro que pausar", async () => {
    const html = renderToString(<ControlDelGiro textos={TEXTOS} modo="pausa" />);
    expect(html).toMatch(/<button[^>]*hidden=""/);

    const conJs = await hidratar(<ControlDelGiro textos={TEXTOS} modo="pausa" />);
    expect(control(conJs).hidden).toBe(false);

    vi.stubGlobal("navigator", { ...navigator, connection: { saveData: true } });
    const conAhorro = await hidratar(<ControlDelGiro textos={TEXTOS} modo="pausa" />);
    expect(control(conAhorro).hidden).toBe(true);
  });
});

describe("el giro no escucha el scroll", () => {
  it("ningún archivo del giro escucha el scroll: la pantalla la dice un IntersectionObserver", () => {
    const archivos = archivosDe(join(RAIZ, "src", "lujo", "giro"), [".ts", ".tsx"]).map((archivo) => relative(RAIZ, archivo));

    expect(archivos).toContain("src/lujo/giro/VideoDelGiro.tsx");
    expect(archivos.filter((archivo) => /["'`]scroll["'`]|onScroll|useScroll/.test(readFileSync(join(RAIZ, archivo), "utf8")))).toEqual([]);
  });
});
