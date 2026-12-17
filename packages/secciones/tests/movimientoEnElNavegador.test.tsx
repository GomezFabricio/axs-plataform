// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, Reveal } from "../src";
import { instalarDispositivo } from "./soporte/dispositivo";

/**
 * El camino que lee el dispositivo (`useSeMueve`, `movimiento/seMueve.ts`): con un DOM y un `matchMedia` que el test
 * enciende y apaga. `movimiento.test.tsx` prueba lo que decide el estilo con el HTML del servidor; acá se prueba lo
 * que decide el navegador: el pedido de menos movimiento gana sobre `suave`, un cambio en vivo se nota y la
 * hidratación no choca con el HTML del servidor.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Framer Motion mira esta API para las entradas por `whileInView`; happy-dom no la trae.
class ObservadorDeInterseccion {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
vi.stubGlobal("IntersectionObserver", ObservadorDeInterseccion);

const dispositivo = instalarDispositivo();

const raices: Root[] = [];

function nuevoContenedor(): HTMLElement {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  return contenedor;
}

/** Monta en el navegador, sin hidratar, y recuerda la raíz para desmontarla al terminar el test. */
async function montar(contenedor: HTMLElement, contenido: ReactNode): Promise<Root> {
  const raiz = createRoot(contenedor);
  raices.push(raiz);
  await act(async () => raiz.render(contenido));
  return raiz;
}

function pagina(estilo: "suave" | "sin-animacion"): ReactNode {
  return (
    <ProveedorDeMovimiento estilo={estilo}>
      <Reveal>Un hijo</Reveal>
    </ProveedorDeMovimiento>
  );
}

/** Dibuja en el navegador (sin hidratar) y devuelve el contenedor. */
async function dibujar(estilo: "suave" | "sin-animacion"): Promise<HTMLElement> {
  const contenedor = nuevoContenedor();
  await montar(contenedor, pagina(estilo));
  return contenedor;
}

function seMueve(contenedor: HTMLElement): boolean {
  const hijo = contenedor.querySelector("[data-movimiento] > *");
  return /opacity/.test(hijo?.getAttribute("style") ?? "");
}

afterEach(async () => {
  await act(async () => raices.splice(0).forEach((raiz) => raiz.unmount()));
  dispositivo.fijar(false);
  document.body.replaceChildren();
});

describe("useSeMueve en el navegador", () => {
  // Va primera: la lista de la consulta se pide la primera vez que alguien pregunta y se comparte después.
  it("pregunta una sola vez por la consulta de menos movimiento, aunque haya varios componentes", async () => {
    await montar(
      nuevoContenedor(),
      <ProveedorDeMovimiento estilo="suave">
        <Reveal>Uno</Reveal>
        <Reveal>Dos</Reveal>
        <Reveal>Tres</Reveal>
      </ProveedorDeMovimiento>,
    );

    expect(dispositivo.matchMedia).toHaveBeenCalledTimes(1);
    expect(dispositivo.matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(dispositivo.oyentes()).toBe(3);
  });

  it("sin pedido del dispositivo, suave se mueve: Reveal arranca oculto", async () => {
    expect(seMueve(await dibujar("suave"))).toBe(true);
  });

  it("un dispositivo que pide menos movimiento gana sobre suave: Reveal queda quieto", async () => {
    dispositivo.fijar(true);

    const contenedor = await dibujar("suave");

    expect(contenedor.textContent).toBe("Un hijo");
    expect(seMueve(contenedor)).toBe(false);
  });

  it("sin-animacion queda quieto aunque el dispositivo no pida nada", async () => {
    expect(seMueve(await dibujar("sin-animacion"))).toBe(false);
  });

  it("un cambio del dispositivo se nota en vivo, en los dos sentidos", async () => {
    const contenedor = await dibujar("suave");
    expect(seMueve(contenedor)).toBe(true);

    await act(async () => dispositivo.cambiar(true));
    expect(seMueve(contenedor)).toBe(false);
    expect(contenedor.textContent).toBe("Un hijo");

    await act(async () => dispositivo.cambiar(false));
    expect(seMueve(contenedor)).toBe(true);
  });

  it("al desmontar deja de escuchar", async () => {
    const raiz = await montar(nuevoContenedor(), pagina("suave"));
    expect(dispositivo.oyentes()).toBe(1);

    await act(async () => raiz.unmount());

    expect(dispositivo.oyentes()).toBe(0);
  });
});

describe("la hidratación", () => {
  /** El servidor dibuja sin ver el dispositivo (acá, apagado); después el navegador hidrata con el pedido real. */
  async function hidratar(estilo: "suave" | "sin-animacion", pide: boolean) {
    dispositivo.fijar(false);
    const errores: unknown[] = [];
    const consola = vi.spyOn(console, "error").mockImplementation((...args) => void errores.push(args));
    const contenedor = nuevoContenedor();
    contenedor.innerHTML = renderToString(pagina(estilo));
    dispositivo.fijar(pide);
    await act(async () => {
      raices.push(hydrateRoot(contenedor, pagina(estilo), { onRecoverableError: (error) => void errores.push(error) }));
    });
    consola.mockRestore();
    return { contenedor, errores };
  }

  it("un dispositivo que pide menos movimiento hidrata sin choque y termina quieto", async () => {
    const { contenedor, errores } = await hidratar("suave", true);

    expect(errores).toEqual([]);
    expect(contenedor.textContent).toBe("Un hijo");
    expect(seMueve(contenedor)).toBe(false);
  });

  it("sin pedido del dispositivo hidrata sin choque y se mueve", async () => {
    const { contenedor, errores } = await hidratar("suave", false);

    expect(errores).toEqual([]);
    expect(seMueve(contenedor)).toBe(true);
  });

  it("sin-animacion con un dispositivo que pide menos hidrata sin choque", async () => {
    const { errores, contenedor } = await hidratar("sin-animacion", true);

    expect(errores).toEqual([]);
    expect(seMueve(contenedor)).toBe(false);
  });
});
