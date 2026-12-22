// @vitest-environment happy-dom
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BotonFlotante, ProveedorDeMovimiento } from "../src/basicos";

/**
 * El botón flotante de WhatsApp de los sitios genéricos (revisión de la tarea 8 del molde de perfumerías, D59): mientras la
 * portada se ve, no aparece, porque a 390 px tapaba el botón de la portada; aparece cuando la portada sale de la vista. Lo dice un
 * `IntersectionObserver`, nunca el evento de scroll. Sin JavaScript (el HTML del servidor) se ve, y sin movimiento aparece sin
 * transición.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Un `IntersectionObserver` de prueba: guarda a quién mira y deja decir si se ve. */
class Observador {
  static todos: Observador[] = [];
  readonly mirados: Element[] = [];
  constructor(private readonly aviso: (entradas: Array<{ target: Element; isIntersecting: boolean; intersectionRatio: number }>) => void) {
    Observador.todos.push(this);
  }
  observe(elemento: Element) {
    this.mirados.push(elemento);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
  avisar(seVe: boolean) {
    for (const target of this.mirados) this.aviso([{ target, isIntersecting: seVe, intersectionRatio: seVe ? 1 : 0 }]);
  }
}

const AJUSTES = contenidoDeRocio.ajustes;
const raices: Root[] = [];

beforeEach(() => {
  Observador.todos = [];
  vi.stubGlobal("IntersectionObserver", Observador);
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

async function hidratar({ conPortada, estilo = "suave" }: { conPortada: boolean; estilo?: "suave" | "sin-animacion" }) {
  const elemento = (
    <ProveedorDeMovimiento estilo={estilo}>
      {conPortada ? <section id="portada">La portada</section> : null}
      <BotonFlotante ajustes={AJUSTES} />
    </ProveedorDeMovimiento>
  );
  const html = renderToString(elemento);
  const contenedor = document.createElement("div");
  contenedor.innerHTML = html;
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return { html, boton: () => contenedor.querySelector<HTMLAnchorElement>("a[href^='https://wa.me']")! };
}

describe("el botón flotante en el navegador", () => {
  it("sin JavaScript se ve: el HTML del servidor no lo esconde, y la hoja lo esconde solo si hay scripts", async () => {
    const { html } = await hidratar({ conPortada: true });
    const enlace = /<a [^>]*href="https:\/\/wa\.me[^>]*>/.exec(html)![0];

    expect(enlace).not.toMatch(/opacity:0(?![.\d])|inert|visibility:hidden|data-listo/);
    // Lo único que lo esconde antes de hidratar es la hoja, y solo con scripts: sin ellos, `scripting` no es `enabled`.
    const hoja = /<style[^>]*>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? "";
    expect(hoja).toMatch(/@media \(scripting: enabled\)\s*\{\s*\.axs-boton-flotante:not\(\[data-listo\]\)\s*\{[^}]*opacity:\s*0;/);
    expect(hoja.replace(/@media \(scripting: enabled\)\s*\{[\s\S]*\}\s*\}/, "")).not.toContain("opacity");
  });

  it("con JavaScript no parpadea: hasta que la portada dice si se ve, sigue escondido por la hoja", async () => {
    // Revisión final (4b T8): el HTML lo traía visible y, al hidratar con la portada en pantalla, desaparecía.
    const { boton } = await hidratar({ conPortada: true });
    expect(boton().hasAttribute("data-listo")).toBe(false);
    expect(boton().getAttribute("style") ?? "").not.toMatch(/(?:^|;)\s*opacity:/);

    await act(async () => Observador.todos[0]!.avisar(true));
    expect(boton().hasAttribute("data-listo")).toBe(true);
    expect(boton().getAttribute("style")).toMatch(/opacity: ?0(?![.\d])/);
  });

  it("mientras la portada se ve no aparece, y aparece cuando la portada sale de la vista", async () => {
    const { boton } = await hidratar({ conPortada: true });
    const [observador] = Observador.todos;
    expect(observador?.mirados.map((elemento) => elemento.id)).toEqual(["portada"]);

    await act(async () => observador!.avisar(true));
    expect(boton().hasAttribute("inert")).toBe(true);
    expect(boton().getAttribute("style")).toMatch(/opacity: ?0(?![.\d])/);

    await act(async () => observador!.avisar(false));
    expect(boton().hasAttribute("inert")).toBe(false);
    expect(boton().getAttribute("style")).toMatch(/opacity: ?1/);
  });

  it("sin portada en la página se ve siempre", async () => {
    const { boton } = await hidratar({ conPortada: false });

    expect(Observador.todos).toEqual([]);
    expect(boton().hasAttribute("inert")).toBe(false);
    expect(boton().hasAttribute("data-listo")).toBe(true);
    expect(boton().getAttribute("style")).toMatch(/opacity: ?1/);
  });

  it("con movimiento entra con opacidad y transform; sin movimiento, sin transición", async () => {
    const conMovimiento = (await hidratar({ conPortada: true })).boton().getAttribute("style") ?? "";
    expect(conMovimiento).toMatch(/transition: ?opacity [^;]*, transform /);
    expect(conMovimiento).not.toMatch(/transition:[^;]*(?:visibility|bottom|right|width)/);

    document.body.innerHTML = "";
    const sinMovimiento = (await hidratar({ conPortada: true, estilo: "sin-animacion" })).boton().getAttribute("style") ?? "";
    expect(sinMovimiento).not.toContain("transition");
  });

  it("no escucha el scroll", () => {
    // happy-dom cambia `import.meta.url`: la ruta sale de la carpeta del paquete, donde corre vitest.
    const codigo = readFileSync(join(process.cwd(), "src/basicos/BotonFlotante.tsx"), "utf8");

    expect(codigo).toContain("IntersectionObserver");
    expect(codigo).not.toMatch(/addEventListener\(\s*["']scroll|onScroll/);
  });
});
