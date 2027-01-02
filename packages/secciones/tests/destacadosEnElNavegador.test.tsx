// @vitest-environment happy-dom
import type { SeccionDeDestacados } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";

/**
 * Los destacados al hidratar (diseño del molde de perfumerías, sección 6.2): tocar uno de la fila o de la tira abre su ficha, la
 * misma del catálogo, con los textos de la sección; Escape o el botón de cerrar la cierran y el foco vuelve al producto. Como en
 * el catálogo, happy-dom no traduce Escape en `cancel` ni devuelve el foco: lo hace el componente y es lo que se prueba acá.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const AJUSTES = contenidoDeAcosta.ajustes;
const MUESTRA = seccionesDeMuestraDePerfumes.destacados;

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

async function hidratar(variante: SeccionDeDestacados["variante"], cambios: Partial<SeccionDeDestacados> = {}): Promise<HTMLElement> {
  const Componente = REGISTRO_DE_CATALOGO.destacados![variante]!;
  const seccion: SeccionDeDestacados = { ...structuredClone(MUESTRA), variante, ...cambios };
  const elemento = (
    <ProveedorDeMovimiento estilo="sin-animacion">
      <Componente seccion={seccion} ajustes={AJUSTES} />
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

async function tocar(elemento: Element): Promise<void> {
  await act(async () => (elemento as HTMLElement).click());
}

function botonDelProducto(contenedor: HTMLElement, posicion: number): HTMLButtonElement {
  return contenedor.querySelectorAll<HTMLButtonElement>("[data-producto] button[aria-haspopup=dialog]")[posicion]!;
}

describe("la ficha de un destacado", () => {
  for (const variante of ["protagonista", "tira"] as const) {
    it(`en ${variante}, tocar un producto abre su ficha con los textos de la sección y cerrarla devuelve el foco`, async () => {
      const contenedor = await hidratar(variante);
      // El tercer destacado: en el protagonista es el segundo de la fila (el primero ya lo muestra todo); en la tira, el tercero.
      const producto = MUESTRA.productos[2]!;
      const boton = botonDelProducto(contenedor, variante === "protagonista" ? 1 : 2);
      boton.focus();

      await tocar(boton);

      const ficha = document.querySelector("dialog")!;
      expect(ficha.open).toBe(true);
      expect(ficha.textContent).toContain(producto.nombre);
      expect(ficha.textContent).toContain(MUESTRA.textos.salida);
      expect(ficha.querySelector(`button[aria-label="${MUESTRA.textos.cerrar}"]`)).not.toBeNull();
      expect(ficha.querySelectorAll("a[data-boton-de-accion]").length).toBe(producto.presentaciones.length);
      // El navegador pasa el foco a la ficha al abrirla (happy-dom no): sin esto, el foco ya estaría en el producto y no se probaría nada.
      ficha.querySelector<HTMLElement>("button[aria-label]")!.focus();

      await act(async () => {
        ficha.dispatchEvent(new Event("cancel", { cancelable: true }));
      });

      expect(document.querySelector("dialog")).toBeNull();
      expect(document.activeElement).toBe(boton);
    });

    it(`en ${variante}, el botón de cerrar de la ficha también devuelve el foco`, async () => {
      const contenedor = await hidratar(variante);
      const boton = botonDelProducto(contenedor, 0);
      boton.focus();
      await tocar(boton);
      const cerrar = document.querySelector<HTMLElement>(`dialog button[aria-label="${MUESTRA.textos.cerrar}"]`)!;
      cerrar.focus();

      await tocar(cerrar);

      expect(document.querySelector("dialog")).toBeNull();
      expect(document.activeElement).toBe(boton);
    });
  }

  it("el protagonista no se abre en una ficha: ya muestra todo", async () => {
    const contenedor = await hidratar("protagonista");

    expect(contenedor.querySelector("[data-protagonista] button[aria-haspopup=dialog]")).toBeNull();
    expect(document.querySelector("dialog")).toBeNull();
  });
});
