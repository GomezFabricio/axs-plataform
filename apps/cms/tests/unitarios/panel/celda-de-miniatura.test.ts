import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CeldaDeMiniatura } from "@/panel/campos/CeldaDeMiniatura";
import { MINIATURA_DE_PRUEBA } from "../../soporte/miniaturaDePrueba";

/**
 * La celda de la miniatura en la lista de videos (tarea 18b). Reemplaza la celda de la primera columna, la que Payload
 * convierte en el vínculo de la fila, así que tiene que seguir siendo ese vínculo (abrir el video) y, dentro del cajón de
 * «elegir uno que ya está subido», el botón que lo elige. Sin navegador: los ganchos de Payload se simulan.
 */

const contexto = vi.hoisted(() => ({ drawerSlug: undefined as string | undefined, onSelect: undefined as (() => void) | undefined }));

vi.mock("@payloadcms/ui", () => ({
  Link: ({ children, href, ...resto }: { children: unknown; href: string }) => createElement("a", { href, ...resto }, children as never),
  useConfig: () => ({ config: { routes: { admin: "/admin" } } }),
  useListDrawerContext: () => contexto,
}));

type Props = ComponentProps<typeof CeldaDeMiniatura>;

function dibujar(cambios: Partial<Props>): string {
  const base = {
    cellData: MINIATURA_DE_PRUEBA,
    collectionSlug: "videos",
    field: { name: "miniatura", type: "text" },
    link: true,
    rowData: { id: 7, nombre: "Reel del taller" },
  } as unknown as Props;
  return renderToStaticMarkup(createElement(CeldaDeMiniatura, { ...base, ...cambios } as Props));
}

beforeEach(() => {
  contexto.drawerSlug = undefined;
  contexto.onSelect = undefined;
});

describe("la celda de la miniatura", () => {
  it("dibuja el cuadro guardado", () => {
    expect(dibujar({})).toContain(`src="${MINIATURA_DE_PRUEBA}"`);
  });

  it("sin miniatura dibuja la ficha neutra con el ícono de reproducir", () => {
    for (const cellData of [null, undefined, ""]) {
      const html = dibujar({ cellData } as Partial<Props>);
      expect(html).not.toContain("<img");
      expect(html).toContain("ph-play-circle");
    }
  });

  it("no dibuja como imagen un valor que no es un JPEG válido", () => {
    for (const cellData of ["data:image/svg+xml;base64,PHN2Zy8+", "http://ejemplo.com/a.jpg", "javascript:alert(1)", 42]) {
      const html = dibujar({ cellData } as Partial<Props>);
      expect(html, String(cellData)).not.toContain("<img");
      expect(html, String(cellData)).not.toContain("svg+xml");
      expect(html, String(cellData)).toContain("ph-play-circle");
    }
  });

  it("en la lista, es el vínculo que abre el video, con su nombre como nombre accesible", () => {
    const html = dibujar({});

    expect(html).toContain('href="/admin/collections/videos/7"');
    expect(html).toContain('aria-label="Reel del taller"');
  });

  it("dentro del cajón de elegir, es un botón que elige el video (no un vínculo)", () => {
    contexto.drawerSlug = "cajon";
    contexto.onSelect = () => undefined;

    const html = dibujar({});

    expect(html).toContain("<button");
    expect(html).toContain('aria-label="Reel del taller"');
    expect(html).not.toContain("<a ");
  });

  it("una columna que no es la del vínculo no enlaza nada", () => {
    const html = dibujar({ link: false });

    expect(html).not.toContain("<a ");
    expect(html).not.toContain("<button");
  });
});
