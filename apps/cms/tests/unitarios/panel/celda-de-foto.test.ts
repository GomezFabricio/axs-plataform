import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CeldaDeFoto } from "@/panel/campos/CeldaDeFoto";

/**
 * La celda de la foto en la lista de fotos y en el cajón de «elegir una que ya está subida» (tarea 2 del sitio de decants): la
 * primera columna (`filename`) sigue dibujando lo de Payload (la miniatura y, si corresponde, el vínculo que abre la foto o la
 * elige) y, debajo, una línea «Ilustrativa» solo en la foto marcada. Sin navegador: la celda por defecto de Payload se simula.
 */

vi.mock("@payloadcms/ui", () => ({
  DefaultCell: (props: { cellData: unknown; link?: boolean }) =>
    createElement("span", { className: "celda-por-defecto", "data-link": String(props.link) }, String(props.cellData)),
}));

type Props = ComponentProps<typeof CeldaDeFoto>;

function dibujar(rowData: Record<string, unknown>, cambios?: Partial<Props>): string {
  const base = {
    cellData: "frasco.webp",
    collectionSlug: "medios",
    field: { name: "filename", type: "text" },
    link: true,
    rowData: { id: 4, ...rowData },
  } as unknown as Props;
  return renderToStaticMarkup(createElement(CeldaDeFoto, { ...base, ...cambios } as Props));
}

describe("la celda de la foto", () => {
  it("dice «Ilustrativa» debajo de la miniatura de una foto marcada", () => {
    const html = dibujar({ esIlustrativa: true });

    expect(html).toMatch(/celda-por-defecto[^>]*>frasco.webp<\/span><span class="axs-celda-de-foto__marca">Ilustrativa<\/span>/);
  });

  it("no dice nada en una foto sin marcar, ni en una que todavía no trae el dato", () => {
    for (const rowData of [{ esIlustrativa: false }, { esIlustrativa: null }, {}]) {
      const html = dibujar(rowData);

      expect(html, JSON.stringify(rowData)).not.toContain("Ilustrativa");
      expect(html, JSON.stringify(rowData)).toContain("celda-por-defecto");
    }
  });

  it("le pasa a la celda de Payload todo lo que recibió, así sigue siendo el vínculo de la fila", () => {
    expect(dibujar({}, { link: true })).toContain('data-link="true"');
    expect(dibujar({}, { link: false })).toContain('data-link="false"');
  });
});
