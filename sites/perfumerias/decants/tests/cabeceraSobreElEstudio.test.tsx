// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Seccion } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Cabecera } from "@/components/Cabecera";

/**
 * La cabecera toma el color del estudio cuando pasa sobre una sección con `data-estudio` (la portada con giro y la pasarela de giros,
 * D7 del rediseño): un `IntersectionObserver` que mira una línea de 1 px justo debajo de la cabecera lo marca en `<html>` con
 * `data-sobre-estudio`, y la hoja de la cabecera y la del sitio (el botón flotante) cambian de color con eso (D24). Nada escucha el
 * scroll. Se prueba con el componente de verdad y un `IntersectionObserver` que maneja el test.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

interface Observador {
  callback: IntersectionObserverCallback;
  opciones: IntersectionObserverInit | undefined;
  observados: Set<Element>;
  desconectado: boolean;
}

const observadores: Observador[] = [];

class ObservadorDePrueba {
  readonly estado: Observador;
  constructor(callback: IntersectionObserverCallback, opciones?: IntersectionObserverInit) {
    this.estado = { callback, opciones, observados: new Set(), desconectado: false };
    observadores.push(this.estado);
  }
  observe(elemento: Element) {
    this.estado.observados.add(elemento);
  }
  unobserve(elemento: Element) {
    this.estado.observados.delete(elemento);
  }
  disconnect() {
    this.estado.desconectado = true;
    this.estado.observados.clear();
  }
  takeRecords() {
    return [];
  }
}

/** Cuenta que `elemento` entró o salió de la franja de la cabecera, como lo haría el navegador. */
function cruzar(elemento: Element, cruza: boolean) {
  const observador = observadores.find((candidato) => !candidato.desconectado && candidato.observados.has(elemento));
  if (observador === undefined) throw new Error("nadie mira esa sección");
  act(() => observador.callback([{ target: elemento, isIntersecting: cruza } as IntersectionObserverEntry], {} as IntersectionObserver));
}

const raices: Root[] = [];
let escuchaDelScroll: { mock: { calls: unknown[][] }; mockRestore: () => void };

beforeEach(() => {
  observadores.length = 0;
  vi.stubGlobal("IntersectionObserver", ObservadorDePrueba);
  escuchaDelScroll = vi.spyOn(window, "addEventListener");
});

afterEach(async () => {
  await act(async () => raices.splice(0).forEach((raiz) => raiz.unmount()));
  vi.unstubAllGlobals();
  escuchaDelScroll.mockRestore();
  document.body.replaceChildren();
  delete document.documentElement.dataset.sobreEstudio;
});

/** La página: la cabecera, `bandas` secciones del estudio y una clara debajo. Con otras `secciones`, la cabecera cambia de firma. */
function pagina(bandas: number, secciones: readonly Seccion[] = contenidoDeDecants.secciones) {
  return (
    <>
      <Cabecera ajustes={contenidoDeDecants.ajustes} secciones={secciones} />
      <main>
        {Array.from({ length: bandas }, (_, i) => (
          <section key={i} id={`estudio-${i}`} data-estudio="" />
        ))}
        <section id="catalogo" />
      </main>
    </>
  );
}

/** Monta la página y devuelve sus secciones. */
async function montar(bandas = 1): Promise<{ estudios: HTMLElement[]; clara: HTMLElement; raiz: Root }> {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  const raiz = createRoot(contenedor);
  raices.push(raiz);
  await act(async () => raiz.render(pagina(bandas)));
  return { estudios: [...document.querySelectorAll<HTMLElement>("[data-estudio]")], clara: document.getElementById("catalogo")!, raiz };
}

const vivos = () => observadores.filter((observador) => !observador.desconectado);

describe("la cabecera sobre la banda de estudio", () => {
  it("sobre una sección con data-estudio la cabecera marca data-sobre-estudio", async () => {
    const {
      estudios: [estudio],
    } = await montar();

    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(false);
    cruzar(estudio!, true);
    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(true);
  });

  it("al salir del estudio la marca se va", async () => {
    const {
      estudios: [estudio],
    } = await montar();

    cruzar(estudio!, true);
    cruzar(estudio!, false);

    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(false);
  });

  it("solo mira las secciones del estudio, en una línea de 1 px justo debajo de la cabecera", async () => {
    const { estudios, clara } = await montar();

    expect(vivos()).toHaveLength(1);
    expect([...vivos()[0]!.observados]).toEqual(estudios);
    expect(vivos()[0]!.observados.has(clara)).toBe(false);
    // El DOM de mentira no mide la cabecera: vale el alto de la maqueta, 76 px. La caja va de 76 a 77 px desde arriba.
    const [, arriba, abajo] = /^-(\d+)px 0px -(\d+)px 0px$/.exec(vivos()[0]!.opciones?.rootMargin ?? "") ?? [];
    expect(Number(arriba)).toBe(76);
    expect(window.innerHeight - Number(arriba) - Number(abajo)).toBe(1);
  });

  it("con dos bandas, sigue sobre el estudio mientras alguna cruce la franja", async () => {
    const {
      estudios: [primera, segunda],
    } = await montar(2);

    cruzar(primera!, true);
    cruzar(segunda!, true);
    cruzar(primera!, false);
    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(true);
    cruzar(segunda!, false);
    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(false);
  });

  it("si la página cambia (la vista al costado del editor), vuelve a mirar las bandas que hay ahora", async () => {
    const { raiz } = await montar(0);
    expect(vivos().flatMap((observador) => [...observador.observados])).toEqual([]);

    await act(async () => raiz.render(pagina(1, [...contenidoDeDecants.secciones].reverse())));
    const [estudio] = document.querySelectorAll("[data-estudio]");

    expect(vivos()).toHaveLength(1);
    expect(vivos()[0]!.observados.has(estudio!)).toBe(true);
    cruzar(estudio!, true);
    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(true);
  });

  it("nada escucha el scroll", async () => {
    await montar();

    expect(escuchaDelScroll.mock.calls.map((llamada) => llamada[0]).filter((tipo) => tipo === "scroll")).toEqual([]);
  });

  it("al desmontar, deja de mirar y saca la marca", async () => {
    const {
      estudios: [estudio],
      raiz,
    } = await montar();
    cruzar(estudio!, true);

    await act(async () => raiz.unmount());
    raices.splice(raices.indexOf(raiz), 1);

    expect(observadores.every((observador) => observador.desconectado)).toBe(true);
    expect(document.documentElement.hasAttribute("data-sobre-estudio")).toBe(false);
  });
});
