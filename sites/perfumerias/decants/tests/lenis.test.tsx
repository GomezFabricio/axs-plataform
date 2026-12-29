// @vitest-environment happy-dom
// Copiado de `sites/perfumerias/casa-benitez/tests/lenis.test.tsx` (D18, D36).
import { act, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { instalarDispositivo } from "@axs/secciones/dispositivo";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LenisProvider } from "@/components/LenisProvider";

/**
 * Lenis (el smooth scroll) solo se monta si algo se mueve: ni con el estilo `sin-animacion` ni con un dispositivo que
 * pide menos movimiento. Se prueba con el `LenisProvider` de verdad, un DOM y `lenis` reemplazado por un espía.
 */

const { Lenis } = vi.hoisted(() => ({
  Lenis: vi.fn(),
}));
vi.mock("lenis", () => ({ default: Lenis }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const dispositivo = instalarDispositivo();
const raices: Root[] = [];
const destruir = vi.fn();

/** Cada `new Lenis` da una instancia que cuenta su `destroy`. */
beforeEach(() => {
  Lenis.mockReset();
  destruir.mockReset();
  Lenis.mockImplementation(function () {
    return { raf: vi.fn(), scrollTo: vi.fn(), destroy: destruir };
  });
});

afterEach(async () => {
  await act(async () => raices.splice(0).forEach((raiz) => raiz.unmount()));
  dispositivo.fijar(false);
  document.body.replaceChildren();
});

function pagina(estilo: "suave" | "sin-animacion"): ReactNode {
  return (
    <ProveedorDeMovimiento estilo={estilo}>
      <LenisProvider>
        <p>La página</p>
      </LenisProvider>
    </ProveedorDeMovimiento>
  );
}

function nuevoContenedor(): HTMLElement {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  return contenedor;
}

async function montar(estilo: "suave" | "sin-animacion"): Promise<Root> {
  const raiz = createRoot(nuevoContenedor());
  raices.push(raiz);
  await act(async () => raiz.render(pagina(estilo)));
  return raiz;
}

describe("Lenis y el estilo de animación", () => {
  it("con suave y un dispositivo que no pide nada, se monta una vez", async () => {
    await montar("suave");

    expect(Lenis).toHaveBeenCalledTimes(1);
    expect(destruir).not.toHaveBeenCalled();
  });

  it("al desmontar la página, Lenis se destruye", async () => {
    const raiz = await montar("suave");

    await act(async () => raiz.unmount());

    expect(destruir).toHaveBeenCalledTimes(1);
  });

  it("con sin-animacion nunca se crea Lenis", async () => {
    await montar("sin-animacion");

    expect(Lenis).not.toHaveBeenCalled();
  });

  it("con suave y un dispositivo que pide menos movimiento nunca se crea Lenis", async () => {
    dispositivo.fijar(true);

    await montar("suave");

    expect(Lenis).not.toHaveBeenCalled();
  });

  it("si el dispositivo pide menos movimiento con la página abierta, Lenis se destruye; si lo deja de pedir, vuelve", async () => {
    await montar("suave");
    expect(Lenis).toHaveBeenCalledTimes(1);

    await act(async () => dispositivo.cambiar(true));
    expect(destruir).toHaveBeenCalledTimes(1);

    await act(async () => dispositivo.cambiar(false));
    expect(Lenis).toHaveBeenCalledTimes(2);
    expect(destruir).toHaveBeenCalledTimes(1);
  });

  it("al hidratar con un dispositivo que pide menos movimiento, todo Lenis que se creó queda destruido", async () => {
    const errores: unknown[] = [];
    const contenedor = nuevoContenedor();
    contenedor.innerHTML = renderToString(pagina("suave"));
    dispositivo.fijar(true);

    await act(async () => {
      raices.push(hydrateRoot(contenedor, pagina("suave"), { onRecoverableError: (error) => void errores.push(error) }));
    });

    expect(errores).toEqual([]);
    expect(destruir).toHaveBeenCalledTimes(Lenis.mock.calls.length);
  });

  it("la página dibuja a sus hijos con y sin Lenis", async () => {
    const contenedor = nuevoContenedor();
    raices.push(createRoot(contenedor));
    await act(async () => raices[0]!.render(pagina("sin-animacion")));

    expect(contenedor.textContent).toBe("La página");
  });
});

describe("un salto a una sección", () => {
  it("le pasa el foco sin volver a mover la página y deja el ancla en la dirección (S7 de la revisión final)", async () => {
    await montar("suave");
    const seccion = document.createElement("section");
    seccion.id = "contacto";
    const enlace = document.createElement("a");
    enlace.href = "#contacto";
    document.body.append(seccion, enlace);
    const enfocar = vi.spyOn(seccion, "focus");

    enlace.click();

    const lenis = Lenis.mock.results.at(-1)!.value as { scrollTo: ReturnType<typeof vi.fn> };
    expect(lenis.scrollTo).toHaveBeenCalledWith(seccion);
    expect(seccion.getAttribute("tabindex")).toBe("-1");
    expect(enfocar).toHaveBeenCalledWith({ preventScroll: true });
    expect(window.location.hash).toBe("#contacto");
  });

  it("una sección que ya es enfocable conserva su tabindex", async () => {
    await montar("suave");
    const seccion = document.createElement("section");
    seccion.id = "faq";
    seccion.setAttribute("tabindex", "0");
    const enlace = document.createElement("a");
    enlace.href = "#faq";
    document.body.append(seccion, enlace);

    enlace.click();

    expect(seccion.getAttribute("tabindex")).toBe("0");
    expect(document.activeElement).toBe(seccion);
  });

  it("el aire de arriba es solo el scroll-margin-top de la sección (el alto de la cabecera), que Lenis ya lee: no le suma otro", async () => {
    await montar("suave");
    const seccion = document.createElement("section");
    seccion.id = "catalogo";
    seccion.style.scrollMarginTop = "76px";
    const enlace = document.createElement("a");
    enlace.href = "#catalogo";
    document.body.append(seccion, enlace);

    enlace.click();

    const lenis = Lenis.mock.results.at(-1)!.value as { scrollTo: ReturnType<typeof vi.fn> };
    expect(lenis.scrollTo.mock.calls.at(-1)).toEqual([seccion]);
  });

  it("un enlace a algo que no es una sección (la ficha de un perfume, #perfume/<ancla>) sigue el camino del navegador", async () => {
    await montar("suave");
    const ficha = document.createElement("article");
    ficha.id = "perfume/afnan-9pm";
    const enlace = document.createElement("a");
    enlace.href = "#perfume/afnan-9pm";
    document.body.append(ficha, enlace);
    const empujar = vi.spyOn(history, "pushState");
    let prevenido: boolean | null = null;
    document.addEventListener("click", (evento) => void (prevenido = evento.defaultPrevented), { once: true });

    enlace.click();

    const lenis = Lenis.mock.results.at(-1)!.value as { scrollTo: ReturnType<typeof vi.fn> };
    expect(lenis.scrollTo).not.toHaveBeenCalled();
    expect(empujar).not.toHaveBeenCalled();
    expect(prevenido).toBe(false);
    empujar.mockRestore();
  });

  it("un clic que ya atendió otro (la tarjeta de la vitrina abre la ficha y lo previene) no se toca", async () => {
    await montar("suave");
    const seccion = document.createElement("section");
    seccion.id = "catalogo";
    const enlace = document.createElement("a");
    enlace.href = "#catalogo";
    enlace.addEventListener("click", (evento) => evento.preventDefault());
    document.body.append(seccion, enlace);

    enlace.click();

    const lenis = Lenis.mock.results.at(-1)!.value as { scrollTo: ReturnType<typeof vi.fn> };
    expect(lenis.scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Cmd", { metaKey: true }],
    ["Mayús", { shiftKey: true }],
    ["Alt", { altKey: true }],
    ["el botón del medio", { button: 1 }],
  ] as const)("un clic con %s es del navegador (abrir en otra pestaña o ventana): no lo toca", async (_nombre, modificador) => {
    await montar("suave");
    const seccion = document.createElement("section");
    seccion.id = "catalogo";
    const enlace = document.createElement("a");
    enlace.href = "#catalogo";
    document.body.append(seccion, enlace);
    let prevenido: boolean | null = null;
    document.addEventListener("click", (evento) => void (prevenido = evento.defaultPrevented), { once: true });

    enlace.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...modificador }));

    const lenis = Lenis.mock.results.at(-1)!.value as { scrollTo: ReturnType<typeof vi.fn> };
    expect(lenis.scrollTo).not.toHaveBeenCalled();
    expect(prevenido).toBe(false);
  });
});
