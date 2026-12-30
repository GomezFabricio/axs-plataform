// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { anclaDe } from "@axs/cms-client/claves";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { OpcionesDeLaVidriera } from "@/lib/contenido";
import { PRECIOS, conFotos, contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * La vista al costado del editor, montada en el navegador (sección 20 del diseño): los enlaces internos no navegan. Dentro del marco del
 * panel, un clic en «Planes» o en un botón al alta dejaría el marco en otra página (lo publicado, o el alta) y la persona dejaría de ver lo
 * que escribe. Se cancela el clic en todo enlace que no sea un ancla de la misma página, también el del medio y el que abriría otra
 * pestaña; las anclas siguen andando. Va en su propio archivo, en happy-dom, como `tests/reproductorDelLujo.test.tsx` (D107 i).
 */

const PANEL = "https://panel.prueba.test";
const OPCIONES: OpcionesDeLaVidriera = { altaSolaAbierta: true, rubros: ["marcaPersonal", "perfumes"] };

let raiz: Root | null = null;
let contenedor: HTMLElement;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  contenedor = document.createElement("div");
  document.body.append(contenedor);
});

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  contenedor.remove();
});

async function montar(): Promise<void> {
  const { VistaEnVivoDeLaVidriera } = await import("@/components/VistaEnVivoDeLaVidriera");
  raiz = createRoot(contenedor);
  await act(async () => {
    raiz!.render(<VistaEnVivoDeLaVidriera inicial={conFotos(contenidoDeLaVidriera())} token="datos.firma" origenDelPanel={PANEL} precios={PRECIOS} opciones={OPCIONES} />);
  });
}

/**
 * Hace un clic (o un clic del medio) en el enlace y dice si llegó cancelado al enlace, es decir, si el navegador no lo sigue. Se mira en el
 * propio enlace, antes de que lo vean los manejadores de React (que escuchan en la raíz): `Link` de Next cancela él mismo el clic para
 * navegar con su router, y eso no cuenta. Después se cancela igual, así la prueba no navega.
 */
function clicCancelado(enlace: Element, tipo: "click" | "auxclick" = "click"): boolean {
  let cancelado = false;
  const mirar = (evento: Event) => {
    cancelado = evento.defaultPrevented;
    evento.preventDefault();
  };
  enlace.addEventListener(tipo, mirar, { once: true });
  enlace.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, button: tipo === "click" ? 0 : 1 }));
  return cancelado;
}

describe("la vista al costado", () => {
  it("los enlaces internos no navegan en la vista al costado", async () => {
    await montar();
    const enlaces = [...contenedor.querySelectorAll("a[href]")];
    const internos = enlaces.filter((enlace) => (enlace.getAttribute("href") ?? "").startsWith("/"));

    // Hay de los dos: los de otra página de la vidriera (`/planes`, `/a-medida`) y los botones al alta.
    expect(internos.some((enlace) => enlace.getAttribute("href") === "/planes")).toBe(true);
    expect(internos.some((enlace) => (enlace.getAttribute("href") ?? "").startsWith("/alta"))).toBe(true);
    for (const enlace of internos) {
      expect(clicCancelado(enlace), enlace.getAttribute("href") ?? "").toBe(true);
      expect(clicCancelado(enlace, "auxclick"), enlace.getAttribute("href") ?? "").toBe(true);
    }
  });

  it("un ancla de la misma página sigue andando", async () => {
    await montar();
    const ancla = document.createElement("a");
    ancla.setAttribute("href", `#${anclaDe("axsPlanes")}`);
    contenedor.append(ancla);

    expect(clicCancelado(ancla)).toBe(false);
  });

  it("al desmontarse deja de cancelar: no queda escuchando en el documento", async () => {
    await montar();
    act(() => raiz?.unmount());
    raiz = null;
    const suelto = document.createElement("a");
    suelto.setAttribute("href", "/planes");
    document.body.append(suelto);

    expect(clicCancelado(suelto)).toBe(false);
    suelto.remove();
  });
});
