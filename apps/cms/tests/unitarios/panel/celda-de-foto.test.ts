import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CeldaDeFoto } from "@/panel/campos/CeldaDeFoto";

/**
 * La celda de la foto en la lista de fotos y en el cajón de «elegir una que ya está subida» (tarea 2 del sitio de decants): la
 * primera columna (`filename`) sigue dibujando lo de Payload (la miniatura y, si corresponde, el vínculo que abre la foto o la
 * elige) y, debajo, una línea «Ilustrativa» solo en la foto marcada. Sin navegador: la celda por defecto de Payload se simula.
 */

const contexto = vi.hoisted(() => ({
  drawerSlug: undefined as string | undefined,
  onSelect: undefined as ((eleccion: unknown) => void) | undefined,
  /** Las propiedades con que la celda llamó a la de Payload, para ver qué le pasó. */
  recibidas: undefined as Record<string, unknown> | undefined,
}));

vi.mock("@payloadcms/ui", () => ({
  DefaultCell: (props: { cellData: unknown; link?: boolean }) => {
    contexto.recibidas = props as Record<string, unknown>;
    return createElement("span", { className: "celda-por-defecto", "data-link": String(props.link) }, String(props.cellData));
  },
  useListDrawerContext: () => contexto,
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

beforeEach(() => {
  contexto.drawerSlug = undefined;
  contexto.onSelect = undefined;
  contexto.recibidas = undefined;
});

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

  it("fuera del cajón no agrega ninguna acción de clic", () => {
    dibujar({});

    expect(contexto.recibidas?.["onClick"]).toBeUndefined();
    expect(contexto.recibidas?.["link"]).toBe(true);
  });

  it("dentro del cajón de elegir, la celda no es un vínculo y el clic elige la foto", () => {
    const elegidas: unknown[] = [];
    contexto.drawerSlug = "cajon";
    contexto.onSelect = (eleccion) => elegidas.push(eleccion);

    const html = dibujar({ esIlustrativa: true });

    expect(html).toContain('data-link="false"');
    expect(html).toContain("Ilustrativa");
    const onClick = contexto.recibidas?.["onClick"] as (datos: { collectionSlug: string; rowData: Record<string, unknown> }) => void;
    expect(typeof onClick).toBe("function");
    onClick({ collectionSlug: "medios", rowData: { id: 4, esIlustrativa: true } });
    expect(elegidas).toEqual([{ collectionSlug: "medios", doc: { id: 4, esIlustrativa: true }, docID: 4 }]);
  });

  it("dentro del cajón, una columna que no es la del vínculo (link falso) queda como está", () => {
    contexto.drawerSlug = "cajon";
    contexto.onSelect = () => undefined;

    dibujar({}, { link: false });

    expect(contexto.recibidas?.["onClick"]).toBeUndefined();
  });
});
