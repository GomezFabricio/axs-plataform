// @vitest-environment happy-dom
import type { SeccionDeGaleria } from "@axs/cms-client";
import { contenidoDeRocio, seccionesMinimas } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";

/**
 * La tira al hidratar (revisión de la tarea 12, M5): los botones se dibujan en el servidor, que no sabe si todo entra. Si al
 * medir resulta que entra, se esconden sin dejar de ocupar su lugar: la página no se mueve.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Un `IntersectionObserver` que dice que todo lo que mira se ve entero: la tira entra en el ancho. */
class TodoSeVe {
  constructor(private readonly aviso: (entradas: Array<{ target: Element; intersectionRatio: number; isIntersecting: boolean }>) => void) {}
  observe(objetivo: Element) {
    this.aviso([{ target: objetivo, intersectionRatio: 1, isIntersecting: true }]);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
vi.stubGlobal("IntersectionObserver", TodoSeVe);

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

describe("la tira en el navegador", () => {
  it("si todo entra, los botones se esconden sin cambiar el alto: sin título, la tira no salta al hidratar", async () => {
    const Tira = REGISTRO_DE_CATALOGO.galeria!.tira!;
    const seccion = { ...seccionesMinimas.galeria, variante: "tira" } as SeccionDeGaleria;
    expect(seccion.titulo).toBeNull();
    // Sin animación: la entrada de la tira no es lo que se prueba, y una animación cortada al desmontar deja un rechazo suelto.
    const elemento = (
      <ProveedorDeMovimiento estilo="sin-animacion">
        <Tira seccion={seccion} ajustes={contenidoDeRocio.ajustes} />
      </ProveedorDeMovimiento>
    );
    const contenedor = document.createElement("div");
    contenedor.innerHTML = renderToString(elemento);
    document.body.append(contenedor);
    // El estilo del encabezado como lo escribió el servidor: si React lo cambia al hidratar, cambia el texto del atributo.
    const encabezado = () => contenedor.querySelector(".galeria-tira-encabezado")!;
    const antes = encabezado().getAttribute("style");
    expect(antes).toContain("margin-bottom:clamp(");
    expect(contenedor.querySelectorAll(".galeria-tira-boton").length).toBe(2);

    await act(async () => {
      raices.push(hydrateRoot(contenedor, elemento));
    });

    // Midió que todo entra: los botones siguen ahí, ocupando su lugar, pero no se ven.
    expect(encabezado().getAttribute("style")).toBe(antes);
    const botones = contenedor.querySelector(".galeria-tira-botones");
    expect(botones).not.toBeNull();
    expect(botones!.getAttribute("style")).toContain("visibility: hidden");
    expect(contenedor.querySelectorAll(".galeria-tira-boton").length).toBe(2);
  });
});
