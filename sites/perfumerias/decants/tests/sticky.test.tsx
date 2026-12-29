// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { archivosDe } from "@axs/secciones/guardias";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PaginaConAvisos } from "@/components/PaginaConAvisos";
import { pasarelaDeDecants } from "./soporte/lujo";

/**
 * Lo que queda fijo con `position: sticky` mientras se baja (el lienzo de la pasarela de productos, la sección de lujo que entra en la
 * tarea 18, y lo que las secciones del catálogo dejen quieto) se pega a la caja que hace scroll más cercana: un ancestro con
 * `overflow` `hidden`, `auto` o `scroll` pasa a ser esa caja y lo fijo deja de quedarse quieto (se va con la página). Ningún contenedor
 * del sitio, desde la sección hasta `<html>`, puede tener uno. Para que nada se salga de costado, el sitio usa `overflow-x: clip`, que
 * recorta sin hacer scroll (D67).
 */

vi.mock("@/lib/contenido", () => ({ contenidoParaMostrar: async () => contenidoDeDecants }));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Piazzolla: () => ({ variable: "fuente-de-titulos" }),
  Archivo: () => ({ variable: "fuente-de-texto" }),
}));

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
/** Un `overflow` que crea una caja de scroll: rompe el `sticky` de adentro. `clip` y `visible` no la crean. */
const OVERFLOW_QUE_ROMPE = /overflow(?:-[xy])?\s*:\s*(?:hidden|auto|scroll|overlay)/i;

describe("nada rompe lo sticky de la pasarela de productos", () => {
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

  it("de cada sección de la página hasta la raíz, ningún contenedor tiene un overflow que haga scroll", () => {
    document.body.innerHTML = renderToStaticMarkup(<PaginaConAvisos sitio={{ ...contenidoDeDecants, avisos: ["Un aviso de la vista previa."] }} />);
    const secciones = [...document.querySelectorAll("main > section")];
    expect(secciones.length).toBeGreaterThan(0);

    const ancestros = new Set<Element>();
    for (const seccion of secciones) {
      for (let elemento = seccion.parentElement; elemento !== null && elemento !== document.body; elemento = elemento.parentElement) ancestros.add(elemento);
    }
    expect(ancestros.size).toBeGreaterThan(0);
    expect([...ancestros].filter((elemento) => OVERFLOW_QUE_ROMPE.test(elemento.getAttribute("style") ?? "")).map((elemento) => elemento.outerHTML.slice(0, 80))).toEqual([]);
  });

  it("ningún ancestro de la pista tiene overflow: con la pasarela de giros en la página, de la pista hasta la raíz", () => {
    const giros = { ...pasarelaDeDecants(), variante: "giros" as const };
    const [portada, ...resto] = contenidoDeDecants.secciones;
    document.body.innerHTML = renderToStaticMarkup(<PaginaConAvisos sitio={{ ...contenidoDeDecants, secciones: [portada!, giros, ...resto] }} />);
    const pista = document.querySelector("[data-giros] [data-pista]");
    expect(pista).not.toBeNull();

    const ancestros: Element[] = [];
    for (let elemento = pista!.parentElement; elemento !== null && elemento !== document.body; elemento = elemento.parentElement) ancestros.push(elemento);
    expect(ancestros.length).toBeGreaterThan(2);
    expect(ancestros.filter((elemento) => OVERFLOW_QUE_ROMPE.test(elemento.getAttribute("style") ?? "")).map((elemento) => elemento.outerHTML.slice(0, 80))).toEqual([]);
  });

  it("la cabecera, pegada arriba, no tiene un overflow que la suelte", () => {
    document.body.innerHTML = renderToStaticMarkup(<PaginaConAvisos sitio={contenidoDeDecants} />);
    const cabecera = document.querySelector("[data-cabecera-decants]");
    expect(cabecera).not.toBeNull();

    for (let elemento: Element | null = cabecera; elemento !== null && elemento !== document.body; elemento = elemento.parentElement) {
      expect(OVERFLOW_QUE_ROMPE.test(elemento.getAttribute("style") ?? ""), elemento.outerHTML.slice(0, 80)).toBe(false);
    }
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
