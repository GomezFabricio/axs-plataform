// @vitest-environment happy-dom
import type { Ajustes, SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";
import { TOPE_DE_LA_SALIDA } from "../src/catalogo/vitrina/Vitrina";
import { ESTILO_DE_LA_FICHA_DE_LA_VITRINA } from "../src/catalogo/vitrina/ficha.css";

/**
 * La ficha de la vitrina como `<dialog>` (tarea 11 del rediseño de los sitios), en lo que happy-dom deja probar: la salida espera sus
 * animaciones (`getAnimations()`, con un tope) antes de cerrar, Escape (el evento `cancel`) pasa por el mismo camino, y entrar con la
 * dirección de una ficha la abre. Las animaciones de verdad se miran en Chromium (las capturas del paso 6).
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SITIO = contenidoDeDecants;
const AJUSTES: Ajustes = SITIO.ajustes;
const MUESTRA = SITIO.secciones.find((seccion): seccion is SeccionDeCatalogo => seccion.tipo === "catalogo")!;
const Vitrina = REGISTRO_DE_CATALOGO.catalogo!.vitrina!;

const raices: Root[] = [];

beforeEach(() => {
  history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

async function hidratar(estilo: "suave" | "sin-animacion" = "suave"): Promise<HTMLElement> {
  const elemento = (
    <ProveedorDeMovimiento estilo={estilo}>
      <Vitrina seccion={structuredClone(MUESTRA)} ajustes={AJUSTES} />
    </ProveedorDeMovimiento>
  );
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

function dialogo(): HTMLDialogElement {
  return document.querySelector<HTMLDialogElement>("dialog")!;
}

/** Una animación de salida que termina cuando el test lo dice, puesta en el `<dialog>`. */
function salidaQueEspera(elemento: HTMLDialogElement): () => void {
  let terminar = () => {};
  const finished = new Promise<void>((resolver) => {
    terminar = resolver;
  });
  const animacion = { playState: "running", finished, effect: { target: elemento } } as unknown as Animation;
  elemento.getAnimations = () => [animacion];
  return terminar;
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

describe("la ficha de la vitrina en el navegador", () => {
  it("entrar por la dirección abre la ficha", async () => {
    const producto = MUESTRA.productos[1]!;
    history.replaceState(null, "", `/#perfume/${producto.ancla}`);

    await hidratar();

    expect(dialogo().open).toBe(true);
    const nombre = document.getElementById(dialogo().getAttribute("aria-labelledby") ?? "");
    expect(nombre?.textContent).toBe(producto.nombre);
    expect(location.hash).toBe(`#perfume/${producto.ancla}`);
  });

  it("Escape cierra después de la salida", async () => {
    const contenedor = await hidratar();
    const enlace = contenedor.querySelector<HTMLAnchorElement>("[data-producto] a")!;
    await act(async () => enlace.click());
    expect(dialogo().open).toBe(true);
    const terminar = salidaQueEspera(dialogo());

    const cancelar = new Event("cancel", { cancelable: true });
    await act(async () => {
      dialogo().dispatchEvent(cancelar);
    });

    // Escape no cierra de golpe: marca la salida y espera a que termine.
    expect(cancelar.defaultPrevented).toBe(true);
    expect(dialogo().open).toBe(true);
    expect(dialogo().hasAttribute("data-cerrando")).toBe(true);
    expect(location.hash).toBe(`#perfume/${MUESTRA.productos[0]!.ancla}`);

    await act(async () => {
      terminar();
      await esperar(0);
    });

    expect(dialogo().open).toBe(false);
    expect(dialogo().hasAttribute("data-cerrando")).toBe(false);
    expect(location.hash).toBe("");
    expect(document.activeElement).toBe(enlace);
  });

  it("una salida que no termina cierra igual al llegar al tope", async () => {
    const contenedor = await hidratar();
    await act(async () => contenedor.querySelector<HTMLAnchorElement>("[data-producto] a")!.click());
    salidaQueEspera(dialogo());

    await act(async () => dialogo().querySelector<HTMLButtonElement>("button[data-cerrar]")!.click());
    expect(dialogo().open).toBe(true);

    await act(async () => esperar(TOPE_DE_LA_SALIDA + 50));
    expect(dialogo().open).toBe(false);
  });

  it("tocar el fondo también pasa por la salida", async () => {
    const contenedor = await hidratar();
    await act(async () => contenedor.querySelector<HTMLAnchorElement>("[data-producto] a")!.click());
    const terminar = salidaQueEspera(dialogo());

    await act(async () => dialogo().click());
    expect(dialogo().hasAttribute("data-cerrando")).toBe(true);
    await act(async () => {
      terminar();
      await esperar(0);
    });
    expect(dialogo().open).toBe(false);
  });

  it("un toque dentro de la ficha no la cierra", async () => {
    const contenedor = await hidratar();
    await act(async () => contenedor.querySelector<HTMLAnchorElement>("[data-producto] a")!.click());

    await act(async () => dialogo().querySelector<HTMLElement>("[data-nombre]")!.click());

    expect(dialogo().open).toBe(true);
    expect(dialogo().hasAttribute("data-cerrando")).toBe(false);
  });

  it("la entrada y la salida: con movimiento, el panel sube y las capas entran en escalera; con menos, un fundido corto", async () => {
    const hoja = ESTILO_DE_LA_FICHA_DE_LA_VITRINA;
    // Lo que se mueve vive dentro de la consulta de movimiento y de `data-se-mueve` (el servidor no lo pone con `sin-animacion`).
    expect(hoja).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*\.vitrina\[data-se-mueve\] \.vitrina-dialogo\[open\]/);
    expect(hoja).toMatch(/\.vitrina-dialogo\[data-cerrando\]/);
    // Solo `transform` y `opacity` (con `translate`, `scale`) en los cuadros clave.
    for (const [, cuerpo] of hoja.matchAll(/@keyframes [a-z-]+ \{([\s\S]*?)\n\}/g)) {
      const propiedades = [...cuerpo!.matchAll(/([a-z-]+):/g)].map(([, propiedad]) => propiedad);
      expect(propiedades.every((propiedad) => ["opacity", "translate", "scale"].includes(propiedad!)), cuerpo).toBe(true);
    }
    // Las capas entran de arriba abajo, 90 ms entre una y otra.
    for (const [posicion, demora] of [[1, 340], [2, 430], [3, 520]]) {
      expect(hoja).toMatch(new RegExp(`\\.vitrina-capa:nth-child\\(${posicion}\\) \\{\\s*animation-delay: ${demora}ms;`));
    }

    const conMovimiento = await hidratar("suave");
    expect(conMovimiento.querySelector("section")!.hasAttribute("data-se-mueve")).toBe(true);
    act(() => raices.splice(0).forEach((raiz) => raiz.unmount()));
    document.body.innerHTML = "";
    const sinAnimacion = await hidratar("sin-animacion");
    expect(sinAnimacion.querySelector("section")!.hasAttribute("data-se-mueve")).toBe(false);
  });

  it("abrir la ficha con la página bajada no la mueve, tampoco al cerrarla (C1 de la revisión)", async () => {
    const contenedor = await hidratar();
    // La vitrina de decants va debajo de la portada y de la pasarela: siempre se abre con la página bajada.
    await act(async () => window.scrollTo(0, 3000));
    expect(window.scrollY).toBe(3000);
    const enfoques = vi.spyOn(HTMLElement.prototype, "focus");
    const enlace = contenedor.querySelector<HTMLAnchorElement>("[data-producto] a")!;

    await act(async () => enlace.click());

    // El modal queda fijo en la pantalla: uno «relative» pasa a «absolute» en la capa de arriba, pegado al principio del documento,
    // y el navegador baja hasta él al poner el foco en el botón de cerrar.
    expect(dialogo().open).toBe(true);
    expect(getComputedStyle(dialogo()).position).toBe("fixed");
    expect(window.scrollY).toBe(3000);

    await act(async () => dialogo().querySelector<HTMLButtonElement>("button[data-cerrar]")!.click());

    expect(dialogo().open).toBe(false);
    expect(window.scrollY).toBe(3000);
    // El foco vuelve a la tarjeta sin mover la página.
    const devuelto = enfoques.mock.calls.at(-1);
    expect(enfoques.mock.contexts.at(-1)).toBe(enlace);
    expect(devuelto?.[0]).toEqual({ preventScroll: true });
  });

  it("la caja de la ficha sin JavaScript sigue siendo la referencia de su botón de cerrar; el diálogo, fijo", () => {
    const hoja = ESTILO_DE_LA_FICHA_DE_LA_VITRINA;

    expect(hoja).toMatch(/\.vitrina-dialogo \{\s*position: fixed;\s*inset: 0;/);
    expect(hoja).toMatch(/\.vitrina-ficha-sin-js \.vitrina-ficha-caja \{\s*position: relative;/);
    // Ninguna regla le da «position» a la caja que comparte el diálogo.
    expect(hoja).not.toMatch(/(^|\n)\.vitrina-ficha-caja \{[^}]*position:/);
  });

  it("pasar de una ficha a otra con la abierta vuelve arriba del panel (m2 de la revisión)", async () => {
    const [primero, segundo] = MUESTRA.productos;
    history.replaceState(null, "", `/#perfume/${primero!.ancla}`);
    await hidratar();
    const panel = dialogo().querySelector<HTMLElement>(".vitrina-ficha-panel")!;
    panel.scrollTop = 500;
    expect(panel.scrollTop).toBe(500);

    await act(async () => {
      history.pushState(null, "", `/#perfume/${segundo!.ancla}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    const nombre = document.getElementById(dialogo().getAttribute("aria-labelledby") ?? "");
    expect(nombre?.textContent).toBe(segundo!.nombre);
    expect(dialogo().querySelector(".vitrina-ficha-panel")).toBe(panel);
    expect(panel.scrollTop).toBe(0);
  });
});
