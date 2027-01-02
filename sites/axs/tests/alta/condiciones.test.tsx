// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { OPCIONES } from "./soporte";

/** `/alta/condiciones`: el texto del parámetro `altas.condiciones`, tal cual lo escribió Axs (D18). */

beforeEach(() => {
  vi.stubEnv("URL_DEL_CMS", "http://cms.prueba");
  olvidarLasOpciones();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function documento(): Promise<Document> {
  const { default: Pagina } = await import("@/app/(marco)/alta/condiciones/page");
  const salida = document.implementation.createHTMLDocument("");
  salida.body.innerHTML = renderToStaticMarkup(await Pagina());
  return salida;
}

describe("condiciones", () => {
  it("muestra el texto del parámetro, un párrafo por cada bloque, con su título", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(OPCIONES)));

    const pagina = await documento();

    expect(pagina.querySelector("h1")?.textContent).toBe(TEXTOS_DEL_SITIO.condiciones);
    const parrafos = [...pagina.querySelectorAll("p")].map((p) => p.textContent);
    expect(parrafos).toEqual(["Primera condición.", "Segunda condición, con\nun salto de línea."]);
  });

  it("no ejecuta lo que traiga el texto: se dibuja como texto", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ...OPCIONES, condiciones: { version: "v", texto: "<script>alert(1)</script> y <b>negrita</b>" } })));

    const pagina = await documento();

    expect(pagina.querySelector("script")).toBeNull();
    expect(pagina.querySelector("b")).toBeNull();
    expect(pagina.body.textContent).toContain("<script>alert(1)</script>");
  });

  it("con el CMS caído dice que no se pudo cargar, y un enlace para probar de nuevo", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));

    const pagina = await documento();

    expect(pagina.body.textContent).toContain(TEXTOS_DEL_SITIO.alta.noRespondio.titulo);
    expect(pagina.querySelector('a[href="/alta/condiciones"]')).not.toBeNull();
  });
});
