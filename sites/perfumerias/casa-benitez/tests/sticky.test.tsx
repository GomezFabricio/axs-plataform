// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { archivosDe } from "@axs/secciones/guardias";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PaginaConAvisos } from "@/components/PaginaConAvisos";

/**
 * El lienzo del producto estrella queda fijo con `position: sticky` mientras se baja (diseño, sección 8.2). `sticky` se pega a la
 * caja que hace scroll más cercana: un ancestro con `overflow` `hidden`, `auto` o `scroll` pasa a ser esa caja y el lienzo deja de
 * quedarse quieto (se va con la página). Ningún contenedor del sitio, desde la sección hasta `<html>`, puede tener uno. Para que
 * nada se salga de costado, el sitio usa `overflow-x: clip`, que recorta sin hacer scroll (D67).
 */

vi.mock("@/lib/contenido", () => ({ contenidoParaMostrar: async () => contenidoDeCasaBenitez }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Libre_Caslon_Display: () => ({ variable: "fuente-de-titulos" }),
  Hanken_Grotesk: () => ({ variable: "fuente-de-texto" }),
}));

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
/** Un `overflow` que crea una caja de scroll: rompe el `sticky` de adentro. `clip` y `visible` no la crean. */
const OVERFLOW_QUE_ROMPE = /overflow(?:-[xy])?\s*:\s*(?:hidden|auto|scroll|overlay)/i;

describe("nada rompe el sticky del producto estrella", () => {
  it("ninguna hoja de estilos del sitio pone un overflow que haga scroll", () => {
    const hojas = ["app", "components", "lib"].flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".css"]));
    expect(hojas.length).toBeGreaterThan(0);

    const conOverflow = hojas.flatMap((hoja) =>
      readFileSync(hoja, "utf8")
        .split("\n")
        .filter((linea) => OVERFLOW_QUE_ROMPE.test(linea))
        .map((linea) => `${relative(RAIZ, hoja)}: ${linea.trim()}`),
    );
    expect(conOverflow).toEqual([]);
  });

  it("ningún componente del sitio escribe un overflow que haga scroll", () => {
    const componentes = ["components", "app"].flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".tsx", ".ts"]));
    const conOverflow = componentes.filter((archivo) => /overflow(?:X|Y)?\s*:\s*["'](?:hidden|auto|scroll|overlay)/.test(readFileSync(archivo, "utf8")));

    expect(conOverflow.map((archivo) => relative(RAIZ, archivo))).toEqual([]);
  });

  it("de la sección del producto estrella hasta la raíz de la página, ningún contenedor tiene un overflow que haga scroll", () => {
    document.body.innerHTML = renderToStaticMarkup(<PaginaConAvisos sitio={{ ...contenidoDeCasaBenitez, avisos: ["Un aviso de la vista previa."] }} />);
    const estrella = document.querySelector("[data-estrella]");
    expect(estrella).not.toBeNull();

    const ancestros: Element[] = [];
    for (let elemento = estrella!.parentElement; elemento !== null && elemento !== document.body; elemento = elemento.parentElement) ancestros.push(elemento);
    expect(ancestros.length).toBeGreaterThan(0);
    expect(ancestros.filter((elemento) => OVERFLOW_QUE_ROMPE.test(elemento.getAttribute("style") ?? "")).map((elemento) => elemento.outerHTML.slice(0, 80))).toEqual([]);
  });

  it("el layout del sitio no pone overflow en <html> ni en <body>", async () => {
    const { default: Layout } = await import("@/app/(sitio)/layout");
    const html = renderToStaticMarkup(await Layout({ children: null }));

    expect(html).toMatch(/^<html/);
    expect(OVERFLOW_QUE_ROMPE.test(html)).toBe(false);
  });

  it("el detector ve un overflow que rompe y deja pasar clip", () => {
    expect(OVERFLOW_QUE_ROMPE.test("  overflow-x: hidden;")).toBe(true);
    expect(OVERFLOW_QUE_ROMPE.test("overflow: auto")).toBe(true);
    expect(OVERFLOW_QUE_ROMPE.test("overflow-x: clip;")).toBe(false);
  });
});
