// @vitest-environment happy-dom
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo } from "../../src/lujo";
import { ESPERA_DE_LA_FUENTE_EN_LA_PISTA } from "../../src/lujo/estatica";
import { seguirLosGiros } from "../../src/lujo/giro/pausa";
import { instalarDispositivo } from "../soporte/dispositivo";
import { instalarObservadores } from "../soporte/giro";
import { MANIFIESTO_DE_LOS_GIROS, pasarelaDeGiros } from "../soporte/giros";

/**
 * La pasarela de giros en el navegador (tarea 9 del rediseño de los sitios, DP12): qué tramo está activo lo dicen los centinelas de la
 * pista con un `IntersectionObserver` (nada escucha el scroll), y con menos movimiento la persona recorre la sección sin que ningún video
 * reciba su fuente. El arreglo es el de `movimientoEnElNavegador.test.tsx`: un dispositivo y un `IntersectionObserver` que el test maneja.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const dispositivo = instalarDispositivo();
let observadores: ReturnType<typeof instalarObservadores>;
const raices: Root[] = [];

beforeEach(() => {
  observadores = instalarObservadores();
  dispositivo.fijar(false);
  vi.stubGlobal("innerWidth", 1440);
  // El tramo activo recibe su fuente después de `ESPERA_DE_LA_FUENTE_EN_LA_PISTA`: el reloj lo maneja el test.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  observadores.reiniciar();
  act(() => seguirLosGiros());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function hidratar(): Promise<HTMLElement> {
  const elemento = (
    <ProveedorDeMovimiento estilo="suave">
      <Renderizador secciones={[pasarelaDeGiros()]} ajustes={contenidoDeDecants.ajustes} registro={crearRegistroDeLujo(MANIFIESTO_DE_LOS_GIROS)} />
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

const pasos = (contenedor: HTMLElement) => [...contenedor.querySelectorAll<HTMLElement>("[data-paso]")];
const centinelas = (contenedor: HTMLElement) => [...contenedor.querySelectorAll<HTMLElement>("[data-centinela]")];
const conFuente = (contenedor: HTMLElement) => contenedor.querySelectorAll("video[src]").length;

/** La persona baja: el centinela del tramo cruza el medio de la pantalla (el anterior ya lo dejó), y se queda ahí lo que espera la fuente. */
async function bajarHasta(contenedor: HTMLElement, indice: number): Promise<void> {
  const todos = centinelas(contenedor);
  if (indice > 0) await observadores.poner("lejos", todos[indice - 1]!);
  await observadores.poner("enPantalla", todos[indice]!);
  await act(async () => vi.advanceTimersByTime(ESPERA_DE_LA_FUENTE_EN_LA_PISTA));
}

describe("la pasarela de giros al bajar", () => {
  it("el tramo activo cambia al bajar, sin escuchar el scroll", async () => {
    const escuchas = [vi.spyOn(window, "addEventListener"), vi.spyOn(document, "addEventListener")];
    const contenedor = await hidratar();
    for (const giro of contenedor.querySelectorAll("[data-giro]")) await observadores.poner("enPantalla", giro);

    // Cada centinela se mira con el medio de la pantalla: el tramo activo es el que cruza esa línea.
    expect(centinelas(contenedor)).toHaveLength(5);
    expect(observadores.margenesDe(centinelas(contenedor)[0]!)).toEqual(["-50% 0px -50% 0px"]);
    for (let indice = 0; indice < 5; indice++) {
      await bajarHasta(contenedor, indice);
      expect(pasos(contenedor).findIndex((paso) => paso.dataset.estado === "activo")).toBe(indice);
      expect(pasos(contenedor).filter((paso) => paso.querySelector("video")!.paused === false)).toEqual([pasos(contenedor)[indice]]);
    }
    // Un centinela que sale de la línea sin que entre otro (la persona pasó de largo) no cambia el activo.
    await observadores.poner("lejos", centinelas(contenedor)[4]!);
    expect(pasos(contenedor)[4]!.dataset.estado).toBe("activo");

    const deScroll = escuchas.flatMap((escucha) => escucha.mock.calls).filter(([tipo]) => tipo === "scroll");
    expect(deScroll).toEqual([]);
  });

  it("con menos movimiento, cero videos con fuente al recorrer la sección", async () => {
    dispositivo.fijar(true);
    const contenedor = await hidratar();
    for (const giro of contenedor.querySelectorAll("[data-giro]")) {
      await observadores.poner("cerca", giro);
      await observadores.poner("enPantalla", giro);
      expect(conFuente(contenedor)).toBe(0);
    }
    for (const giro of contenedor.querySelectorAll("[data-giro]")) await observadores.poner("lejos", giro);

    expect(conFuente(contenedor)).toBe(0);
    expect(contenedor.querySelector<HTMLElement>("[data-giros]")!.dataset.modo).toBe("fila");
  });
});
