// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReproductorDelLujo } from "@/components/vidriera/ReproductorDelLujo";

/**
 * La grabación del lujo con JavaScript (sección 8.6 del diseño, D63): el HTML del servidor trae el `<video>` con sus controles (lo prueba
 * `aMedida.test.tsx`); en el navegador, un botón con `textoDelBoton` y `detalleDelVideo` tapa el póster y, al tocarlo, reproduce el video con
 * los controles del navegador. Nunca arranca solo. El DOM es happy-dom.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PROPIEDADES = {
  video: "https://cms.axs.example/api/videos/file/lujo-giro.mp4",
  poster: "https://cms.axs.example/api/medios/file/lujo-poster.webp",
  ancho: 1080,
  alto: 1440,
  textoDelBoton: "Ver la grabación",
  detalleDelVideo: "10 s, sin sonido",
  descritoPor: "axs-lujo-texto",
};

let raiz: Root | null = null;
let reproducir: ReturnType<typeof vi.fn>;

beforeEach(() => {
  reproducir = vi.fn(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(reproducir as unknown as () => Promise<void>);
});

afterEach(() => {
  if (raiz !== null) act(() => raiz!.unmount());
  raiz = null;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function montar(): Promise<HTMLElement> {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
  await act(async () => raiz!.render(<ReproductorDelLujo {...PROPIEDADES} />));
  return contenedor;
}

describe("la grabación del lujo con JavaScript", () => {
  it("con JavaScript, el botón con textoDelBoton y detalleDelVideo tapa el póster, y el video espera sin sus controles", async () => {
    const contenedor = await montar();
    const boton = contenedor.querySelector("button");
    const video = contenedor.querySelector("video")!;

    expect(boton?.textContent).toContain(PROPIEDADES.textoDelBoton);
    expect(boton?.textContent).toContain(PROPIEDADES.detalleDelVideo);
    expect(boton?.getAttribute("type")).toBe("button");
    // Va encima del video, en el mismo marco: tapa el póster.
    expect(boton?.className.split(/\s+/)).toContain("absolute");
    expect(boton?.parentElement).toBe(video.parentElement);
    expect(video.controls).toBe(false);
    expect(video.getAttribute("poster")).toBe(PROPIEDADES.poster);
  });

  it("al tocarlo reproduce el video con sus controles, sin sonido, y el foco pasa al video", async () => {
    const contenedor = await montar();
    const video = contenedor.querySelector("video")!;

    await act(async () => contenedor.querySelector("button")!.click());

    expect(reproducir).toHaveBeenCalledTimes(1);
    expect(video.controls).toBe(true);
    expect(video.muted).toBe(true);
    expect(contenedor.querySelector("button")).toBeNull();
    expect(document.activeElement).toBe(video);
  });

  it("nunca arranca solo: sin tocar el botón no se reproduce", async () => {
    const contenedor = await montar();
    const video = contenedor.querySelector("video")!;

    expect(reproducir).not.toHaveBeenCalled();
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute("preload")).toBe("none");
  });
});
