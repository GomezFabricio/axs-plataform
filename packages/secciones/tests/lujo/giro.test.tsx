// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento } from "../../src";
import { ESPERA_DEL_PRIMER_VIDEO, materialDeGiro, materialDePasarela, materialDeSecuencia, srcSetDelCuadroDeGiro } from "../../src/lujo";
import { ControlDelGiro } from "../../src/lujo/giro/ControlDelGiro";
import { fuenteDelGiro } from "../../src/lujo/giro/fuente";
import { seguirLosGiros } from "../../src/lujo/giro/pausa";
import { VideoDelGiro } from "../../src/lujo/giro/VideoDelGiro";
import { instalarDispositivo } from "../soporte/dispositivo";
import { GIRO_DE_PRUEBA, instalarObservadores, MANIFIESTO_CON_GIRO } from "../soporte/giro";

/**
 * El giro de cada perfume (DP6 y DP7 del rediseño de los sitios): el material de la clave, la fuente que elige el navegador, la pausa
 * que comparten todos los giros de la página y lo que pasa con un video que no llega. happy-dom no reproduce video: `play()` marca el
 * video como andando y dispara `playing`, y los tests miran qué hace el giro con eso.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TEXTOS = { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" };

// Una sola vez: `useSeMueve` guarda la lista del dispositivo que recibe la primera vez.
const dispositivo = instalarDispositivo();
let observadores: ReturnType<typeof instalarObservadores>;
const raices: Root[] = [];

beforeEach(() => {
  observadores = instalarObservadores();
  dispositivo.fijar(false);
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  observadores.reiniciar();
  // La pausa vive en el módulo y dura lo que dura la página: cada test empieza con los giros andando.
  act(() => seguirLosGiros());
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Dibuja en el servidor e hidrata, como llega la página. */
async function hidratar(contenido: ReactNode): Promise<HTMLElement> {
  const elemento = <ProveedorDeMovimiento estilo="suave">{contenido}</ProveedorDeMovimiento>;
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

const videos = (contenedor: HTMLElement) => [...contenedor.querySelectorAll<HTMLVideoElement>("[data-giro] video")];
const control = (contenedor: HTMLElement) => contenedor.querySelector<HTMLButtonElement>("[data-control-giro]")!;

describe("el material de giro", () => {
  it("fuenteDelGiro elige 720 debajo de 900 y 1080 desde 900, WebM si se puede y MP4 si no", () => {
    expect(fuenteDelGiro(GIRO_DE_PRUEBA, { ancho: 899, puedeWebm: true })).toBe("/lujo/botella-uno/bucle-720.webm?v=8");
    expect(fuenteDelGiro(GIRO_DE_PRUEBA, { ancho: 899, puedeWebm: false })).toBe("/lujo/botella-uno/bucle-720.mp4?v=7");
    expect(fuenteDelGiro(GIRO_DE_PRUEBA, { ancho: 900, puedeWebm: true })).toBe("/lujo/botella-uno/bucle-1080.webm?v=6");
    expect(fuenteDelGiro(GIRO_DE_PRUEBA, { ancho: 900, puedeWebm: false })).toBe("/lujo/botella-uno/bucle-1080.mp4?v=5");
    expect(fuenteDelGiro(GIRO_DE_PRUEBA, { ancho: 390, puedeWebm: false })).toBe("/lujo/botella-uno/bucle-720.mp4?v=7");
    expect(fuenteDelGiro(GIRO_DE_PRUEBA, { ancho: 1440, puedeWebm: true })).toBe("/lujo/botella-uno/bucle-1080.webm?v=6");
  });

  it("materialDeGiro devuelve nulo para una clave de pasarela o de secuencia", () => {
    expect(materialDeGiro(MANIFIESTO_CON_GIRO, "botella-uno")).toBe(GIRO_DE_PRUEBA);
    expect(materialDeGiro(MANIFIESTO_CON_GIRO, "botella-dos")).toBeNull();
    expect(materialDeGiro(MANIFIESTO_CON_GIRO, "botella-tres")).toBeNull();
    expect(materialDeGiro(MANIFIESTO_CON_GIRO, "no-existe")).toBeNull();
    // Una clave heredada del objeto no es material.
    expect(materialDeGiro(MANIFIESTO_CON_GIRO, "toString")).toBeNull();
    // Y al revés: un giro no es material de la pasarela por tramos ni del producto estrella.
    expect(materialDePasarela(MANIFIESTO_CON_GIRO, "botella-uno")).toBeNull();
    expect(materialDeSecuencia(MANIFIESTO_CON_GIRO, "botella-uno")).toBeNull();
  });

  it("srcSetDelCuadroDeGiro da los dos tamaños del cuadro, 720 y 1080 de ancho", () => {
    expect(srcSetDelCuadroDeGiro(GIRO_DE_PRUEBA.final)).toBe("/lujo/botella-uno/final-720.webp?v=4 720w, /lujo/botella-uno/final-1080.webp?v=3 1080w");
  });
});

describe("la pausa de los giros", () => {
  it("pausar pausa todos los giros montados y seguir los vuelve a andar", async () => {
    const contenedor = await hidratar(
      <>
        <VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt="" alFallar={() => {}} />
        <VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="final" alt="" alFallar={() => {}} />
        <ControlDelGiro textos={TEXTOS} modo="pausa" />
      </>,
    );
    await observadores.poner("enPantalla");
    expect(videos(contenedor).map((video) => video.paused)).toEqual([false, false]);
    expect(control(contenedor).textContent).toBe("Pausar el giro");

    await act(async () => control(contenedor).click());
    expect(videos(contenedor).map((video) => video.paused)).toEqual([true, true]);
    expect(control(contenedor).textContent).toBe("Seguir el giro");

    // En pausa, salir de la pantalla y volver no lo hace arrancar.
    await observadores.poner("lejos");
    await observadores.poner("enPantalla");
    expect(videos(contenedor).map((video) => video.paused)).toEqual([true, true]);

    await act(async () => control(contenedor).click());
    expect(videos(contenedor).map((video) => video.paused)).toEqual([false, false]);
    expect(control(contenedor).textContent).toBe("Pausar el giro");
  });

  it("la pausa la comparten los giros que se montan después, como la pasarela que llega después de la portada", async () => {
    const primero = await hidratar(
      <>
        <VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt="" alFallar={() => {}} />
        <ControlDelGiro textos={TEXTOS} modo="pausa" />
      </>,
    );
    await observadores.poner("enPantalla");
    await act(async () => control(primero).click());

    const segundo = await hidratar(<VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="final" alt="" alFallar={() => {}} />);
    await observadores.poner("enPantalla");
    expect(videos(segundo)[0]!.paused).toBe(true);
  });
});

describe("un video que no llega", () => {
  it("un video que no puede reproducirse en 4 segundos llama a alFallar y queda en el cuadro", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // Un video que nunca empieza: `play()` no termina y no llega `playing`.
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => new Promise<void>(() => {}));
    const alFallar = vi.fn();
    const contenedor = await hidratar(<VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt="" alFallar={alFallar} />);
    await observadores.poner("enPantalla");
    const [video] = videos(contenedor);
    expect(video!.getAttribute("src")).not.toBeNull();

    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO - 1));
    expect(alFallar).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTime(1));
    expect(alFallar).toHaveBeenCalledTimes(1);

    // Queda en el cuadro: el video sin fuente y sin mostrarse, y no lo vuelve a intentar al volver a la pantalla.
    expect(video!.getAttribute("src")).toBeNull();
    expect(video!.hasAttribute("data-andando")).toBe(false);
    expect(contenedor.querySelector("[data-giro] img")!.getAttribute("src")).toBe("/lujo/botella-uno/inicio-720.webp?v=2");
    await observadores.poner("lejos");
    await observadores.poner("enPantalla");
    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO * 3));
    expect(video!.getAttribute("src")).toBeNull();
    expect(alFallar).toHaveBeenCalledTimes(1);
  });

  it("la espera cuenta solo mientras tiene que andar: pausado o fuera de la pantalla no falla", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => new Promise<void>(() => {}));
    const alFallar = vi.fn();
    await hidratar(<VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt="" alFallar={alFallar} />);
    await observadores.poner("enPantalla");
    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO - 1));
    await observadores.poner("cerca");
    await act(async () => vi.advanceTimersByTime(ESPERA_DEL_PRIMER_VIDEO * 3));

    expect(alFallar).not.toHaveBeenCalled();
  });

  it("un video que falla o que el navegador no deja reproducir llama a alFallar una sola vez", async () => {
    const alFallar = vi.fn();
    const contenedor = await hidratar(<VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt="" alFallar={alFallar} />);
    await observadores.poner("enPantalla");
    const [video] = videos(contenedor);
    await act(async () => {
      video!.dispatchEvent(new Event("error"));
      video!.dispatchEvent(new Event("error"));
    });

    expect(alFallar).toHaveBeenCalledTimes(1);
    expect(video!.getAttribute("src")).toBeNull();

    // `play()` rechazado porque el navegador no deja (un iPhone con ahorro de energía): también queda en el cuadro.
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new DOMException("No", "NotAllowedError"));
    const otroAviso = vi.fn();
    const otro = await hidratar(<VideoDelGiro material={GIRO_DE_PRUEBA} activo quieto="inicio" alt="" alFallar={otroAviso} />);
    await observadores.poner("enPantalla", otro.querySelector("[data-giro]")!);
    expect(otroAviso).toHaveBeenCalledTimes(1);
  });
});
