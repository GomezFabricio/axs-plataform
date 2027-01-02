import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ArchivoDeLaBiblioteca } from "@/panel/datos/archivosDelEspacio";
import { Biblioteca } from "@/panel/vistas/Biblioteca";
import { MINIATURA_DE_PRUEBA } from "../../soporte/miniaturaDePrueba";

/**
 * Lo que dibuja la grilla de la biblioteca para cada tipo de archivo. Sin navegador: los ganchos de Payload
 * y de Next se simulan y se mira el HTML. Una foto se dibuja con su imagen; un video no carga nada (un
 * `<video>` pide sus metadatos al abrir la página y no se puede diferir), solo una ficha con su ícono.
 */

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@payloadcms/ui", () => ({
  useModal: () => ({ openModal: () => undefined }),
  useBulkUpload: () => ({
    drawerSlug: "cajon",
    setCollectionSlug: () => undefined,
    setInitialFiles: () => undefined,
    setOnSuccess: () => undefined,
  }),
}));

const FOTO: ArchivoDeLaBiblioteca = { coleccion: "medios", id: 1, titulo: "Portada 1", url: "/api/medios/file/portada.jpg", enUso: [], creado: "2026-12-15T00:00:00.000Z", miniatura: null, esIlustrativa: false };
const VIDEO: ArchivoDeLaBiblioteca = { coleccion: "videos", id: 2, titulo: "Reel 1", url: "/api/videos/file/reel.mp4", enUso: [], creado: "2026-12-15T00:00:00.000Z", miniatura: null, esIlustrativa: false };

function dibujar(archivos: ArchivoDeLaBiblioteca[]): string {
  return renderToStaticMarkup(
    createElement(Biblioteca, {
      archivos,
      mostrarUsos: true,
      puedeSubirFotos: true,
      puedeSubirVideos: true,
      rutaDelAdmin: "/admin",
      verFotos: true,
      verVideos: true,
    }),
  );
}

describe("la grilla de la biblioteca", () => {
  it("una foto se dibuja con su imagen", () => {
    const html = dibujar([FOTO]);

    expect(html).toContain('<img class="axs-archivo__medio" src="/api/medios/file/portada.jpg"');
  });

  it("un video sin miniatura no dibuja un <video> ni pide su archivo: es una ficha con el ícono de reproducir", () => {
    const html = dibujar([VIDEO]);

    expect(html).not.toContain("<video");
    expect(html).not.toContain("reel.mp4");
    expect(html).toContain("axs-archivo__medio--video");
    expect(html).toContain("ph-play-circle");
    expect(html).toContain("Reel 1");
  });

  it("un video con miniatura dibuja su cuadro en lugar de la ficha, sin pedir su archivo", () => {
    const html = dibujar([{ ...VIDEO, miniatura: MINIATURA_DE_PRUEBA }]);

    expect(html).toContain(`<img class="axs-archivo__medio axs-archivo__medio--cuadro" src="${MINIATURA_DE_PRUEBA}"`);
    expect(html).not.toContain("<video");
    expect(html).not.toContain("reel.mp4");
    expect(html).not.toContain("axs-archivo__medio--video");
    expect(html).toContain("Reel 1");
  });

  it("cada archivo enlaza a su propia página", () => {
    const html = dibujar([FOTO, VIDEO]);

    expect(html).toContain('href="/admin/collections/medios/1"');
    expect(html).toContain('href="/admin/collections/videos/2"');
  });

  it("la biblioteca dice «Ilustrativa» debajo de la miniatura de una foto marcada, y nada en una sin marcar", () => {
    const [, marcada, sinMarcar] = dibujar([{ ...FOTO, esIlustrativa: true }, { ...FOTO, id: 3, titulo: "Portada 3" }]).split("<li ");

    // Entre la imagen y el título: una línea de texto debajo de la miniatura, no un pill encima de la foto.
    expect(marcada).toMatch(/<img [^>]*\/><span class="axs-archivo__marca">Ilustrativa<\/span><span class="axs-archivo__titulo">Portada 1</);
    expect(sinMarcar).not.toContain("axs-archivo__marca");
    expect(sinMarcar).not.toContain("Ilustrativa");
  });
});
