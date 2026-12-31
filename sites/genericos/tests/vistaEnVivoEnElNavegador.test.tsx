// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Import fijo, no dentro de un test: cargar el componente arrastra todas las secciones, y bajo la carga de `pnpm -r test` eso
// tardaba más que los 5 s del primer test que lo importaba (D75). Los `vi.mock` de abajo se aplican igual: Vitest los sube antes.
import { VistaEnVivoGenerica } from "@/components/VistaEnVivoGenerica";

/**
 * La vista al costado de la aplicación genérica con un DOM (tarea 9b, foco 6): lo que decide el navegador del panel. El panel
 * le manda el formulario sin guardar en un mensaje; la vista solo escucha al origen exacto del panel, le pide el contenido al
 * propio sitio (nunca al CMS) y dibuja la respuesta del último pedido. Un mensaje de otro origen no cambia nada ni dispara
 * ningún pedido. La mecánica (esperas, reintentos, el último pedido) la prueban los tests del paquete: acá, que la aplicación
 * genérica la monta bien y con lo que debe.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "fuente-de-titulos" }),
  Schibsted_Grotesk: () => ({ variable: "fuente-de-texto" }),
  Bodoni_Moda: () => ({ variable: "fuente-de-titulos-de-perfumes" }),
  Jost: () => ({ variable: "fuente-de-texto-de-perfumes" }),
  Archivo: () => ({ variable: "fuente-de-titulos-de-comercios" }),
  Libre_Franklin: () => ({ variable: "fuente-de-texto-de-comercios" }),
}));

const PANEL = "https://panel.prueba.test";
const OTRO_ORIGEN = "https://otro.prueba.test";
const TOKEN = "datos.firma";
const MENSAJE = "payload-live-preview";

function conNombre(nombre: string): ContenidoDeSitio {
  return { ...contenidoDeRocio, ajustes: { ...contenidoDeRocio.ajustes, nombre } };
}

const raices: Root[] = [];
let contenedor: HTMLElement;
let avisos: Array<[unknown, string]>;
let pedido: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  // La página dentro de un marco de un panel: avisa a su ventana madre.
  avisos = [];
  vi.spyOn(window, "parent", "get").mockReturnValue({ postMessage: (mensaje: unknown, origen: string) => avisos.push([mensaje, origen]) } as unknown as Window);
  pedido = vi.fn(async (_direccion: string, opciones?: RequestInit) => {
    const { datos } = JSON.parse(String(opciones?.body)) as { datos: { nombre?: string } };
    return new Response(JSON.stringify(conNombre(datos.nombre ?? "sin nombre")), { status: 200 });
  });
  vi.stubGlobal("fetch", pedido);
});

afterEach(async () => {
  await act(async () => raices.splice(0).forEach((raiz) => raiz.unmount()));
  contenedor.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function montar(): Promise<void> {
  const raiz = createRoot(contenedor);
  raices.push(raiz);
  await act(async () => raiz.render(<VistaEnVivoGenerica inicial={conNombre("Guardado")} token={TOKEN} origenDelPanel={PANEL} />));
}

function mensajeDe(origen: string, datos: unknown): MessageEvent {
  return new MessageEvent("message", { origin: origen, data: { type: MENSAJE, data: datos } });
}

async function recibir(evento: MessageEvent): Promise<void> {
  await act(async () => void window.dispatchEvent(evento));
}

async function pasar(milisegundos: number): Promise<void> {
  await act(async () => void (await vi.advanceTimersByTimeAsync(milisegundos)));
}

describe("la vista al costado en el navegador", () => {
  it("al montarse avisa al panel, y solo a su origen, que está lista", async () => {
    await montar();

    expect(avisos).toEqual([[{ type: MENSAJE, ready: true }, PANEL]]);
  });

  it("un mensaje del panel cambia la vista sin guardar: pide el contenido al sitio con el token y lo dibuja", async () => {
    await montar();
    expect(contenedor.textContent).toContain("Guardado");

    await recibir(mensajeDe(PANEL, { nombre: "Escrito sin guardar" }));
    await pasar(1000);

    expect(pedido).toHaveBeenCalledTimes(1);
    const [direccion, opciones] = pedido.mock.calls[0]! as [string, RequestInit];
    expect(direccion).toBe("/vista-previa/en-vivo/contenido");
    expect(JSON.parse(String(opciones.body))).toEqual({ token: TOKEN, datos: { nombre: "Escrito sin guardar" } });
    expect(contenedor.textContent).toContain("Escrito sin guardar");
  });

  it("un mensaje de otro origen no cambia la vista ni dispara ningún pedido", async () => {
    await montar();

    await recibir(mensajeDe(OTRO_ORIGEN, { nombre: "Lo manda otro sitio" }));
    await pasar(2000);

    expect(pedido).not.toHaveBeenCalled();
    expect(contenedor.textContent).toContain("Guardado");
    expect(contenedor.textContent).not.toContain("Lo manda otro sitio");
  });

  it("un mensaje con el origen del panel pero otro esquema, puerto o subdominio tampoco: es el origen exacto", async () => {
    await montar();

    for (const origen of ["http://panel.prueba.test", "https://panel.prueba.test:8443", "https://x.panel.prueba.test", "https://panel.prueba.test.otro.test", "null", ""]) {
      await recibir(mensajeDe(origen, { nombre: "No es el panel" }));
    }
    await pasar(2000);

    expect(pedido).not.toHaveBeenCalled();
    expect(contenedor.textContent).not.toContain("No es el panel");
  });

  it("un mensaje del panel que no es el de Payload (otro tipo, sin datos) tampoco", async () => {
    await montar();

    await recibir(new MessageEvent("message", { origin: PANEL, data: { type: "otra-cosa", data: { nombre: "Otro tipo" } } }));
    await recibir(new MessageEvent("message", { origin: PANEL, data: "texto" }));
    await recibir(new MessageEvent("message", { origin: PANEL, data: { type: MENSAJE } }));
    await pasar(2000);

    expect(pedido).not.toHaveBeenCalled();
    expect(contenedor.textContent).toContain("Guardado");
  });

  it("lo que el mensaje diga de otro cliente o de otro molde viaja como dato, sin cambiar la dirección a la que se pide", async () => {
    await montar();

    await recibir(mensajeDe(PANEL, { nombre: "Mío", slug: "ana", clienta: 99, molde: "sabrina" }));
    await pasar(1000);

    // El sitio siempre pide a su propia ruta: no hay forma de que el mensaje elija a qué sitio se le pregunta.
    expect(pedido.mock.calls.map(([direccion]) => direccion)).toEqual(["/vista-previa/en-vivo/contenido"]);
  });
});
