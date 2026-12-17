// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS, VistaEnVivo } from "../src/vistaPrevia";

/**
 * La vista al costado con un DOM (DP26): lo que decide el navegador. Avisa que está lista al montarse, solo escucha al
 * origen del panel, espera sin cambios antes de pedir, dibuja solo la respuesta del último pedido y, si el CMS no
 * contesta lo que sirve, deja lo último que dibujó.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PANEL = "https://panel.prueba.test";

function conNombre(nombre: string): ContenidoDeSitio {
  return { ...contenidoDeSabrina, ajustes: { ...contenidoDeSabrina.ajustes, nombre } };
}

const raices: Root[] = [];
let contenedor: HTMLElement;
let avisos: Array<[unknown, string]>;

beforeEach(() => {
  vi.useFakeTimers();
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  // La página abierta por el botón de Payload en su propia ventana: avisa a `window.opener`.
  avisos = [];
  vi.spyOn(window, "opener", "get").mockReturnValue({ postMessage: (mensaje: unknown, origen: string) => avisos.push([mensaje, origen]) });
});

afterEach(async () => {
  await act(async () => raices.splice(0).forEach((raiz) => raiz.unmount()));
  contenedor.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function montar(pedirContenido: (datos: unknown) => Promise<ContenidoDeSitio | null>, origenDelPanel = PANEL): Promise<void> {
  const raiz = createRoot(contenedor);
  raices.push(raiz);
  const dibujar = (contenido: ContenidoDeSitio): ReactNode => <p>{contenido.ajustes.nombre}</p>;
  await act(async () => raiz.render(<VistaEnVivo inicial={conNombre("Guardado")} origenDelPanel={origenDelPanel} pedirContenido={pedirContenido} dibujar={dibujar} />));
}

/** Lo que manda Payload al marco en cada cambio del formulario. */
function mensajeDelPanel(datos: unknown, origen = PANEL): MessageEvent {
  return new MessageEvent("message", { origin: origen, data: { type: "payload-live-preview", data: datos } });
}

async function recibir(evento: MessageEvent): Promise<void> {
  await act(async () => void window.dispatchEvent(evento));
}

async function pasar(milisegundos: number): Promise<void> {
  await act(async () => void (await vi.advanceTimersByTimeAsync(milisegundos)));
}

function texto(): string {
  return contenedor.textContent ?? "";
}

describe("VistaEnVivo en el navegador", () => {
  it("al montarse avisa que está lista, solo al origen del panel", async () => {
    await montar(async () => null);

    expect(avisos).toEqual([[{ type: "payload-live-preview", ready: true }, PANEL]]);
  });

  it("dibuja lo guardado hasta que llegan datos", async () => {
    await montar(async () => conNombre("Nuevo"));

    expect(texto()).toBe("Guardado");
  });

  it("pide el contenido con los datos del panel después de la demora y lo dibuja", async () => {
    const pedir = vi.fn(async (_datos: unknown) => conNombre("Escrito sin guardar"));
    await montar(pedir);

    await recibir(mensajeDelPanel({ nombre: "Escrito sin guardar" }));
    expect(pedir).not.toHaveBeenCalled();
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);

    expect(pedir).toHaveBeenCalledTimes(1);
    expect(pedir).toHaveBeenCalledWith({ nombre: "Escrito sin guardar" });
    expect(texto()).toBe("Escrito sin guardar");
  });

  it("espera sin cambios: varios mensajes seguidos hacen un solo pedido, con los últimos datos", async () => {
    const pedir = vi.fn(async (datos: unknown) => conNombre(String((datos as { nombre: string }).nombre)));
    await montar(pedir);

    await recibir(mensajeDelPanel({ nombre: "U" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS - 50);
    await recibir(mensajeDelPanel({ nombre: "Un" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS - 50);
    await recibir(mensajeDelPanel({ nombre: "Una" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);

    expect(pedir).toHaveBeenCalledTimes(1);
    expect(pedir).toHaveBeenCalledWith({ nombre: "Una" });
    expect(texto()).toBe("Una");
  });

  it("ignora los mensajes de otro origen y los que no son de Payload", async () => {
    const pedir = vi.fn(async () => conNombre("Ajeno"));
    await montar(pedir);

    await recibir(mensajeDelPanel({ nombre: "Ajeno" }, "https://sitio-ajeno.test"));
    await recibir(new MessageEvent("message", { origin: PANEL, data: { type: "otra-cosa", data: { nombre: "Ajeno" } } }));
    await recibir(new MessageEvent("message", { origin: PANEL, data: { type: "payload-document-event" } }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS * 3);

    expect(pedir).not.toHaveBeenCalled();
    expect(texto()).toBe("Guardado");
  });

  it("dibuja solo la respuesta del último pedido: una respuesta vieja que llega tarde se descarta", async () => {
    const pendientes: Array<(contenido: ContenidoDeSitio | null) => void> = [];
    const pedir = vi.fn(() => new Promise<ContenidoDeSitio | null>((resolver) => pendientes.push(resolver)));
    await montar(pedir);

    await recibir(mensajeDelPanel({ nombre: "Primero" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    await recibir(mensajeDelPanel({ nombre: "Segundo" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    expect(pedir).toHaveBeenCalledTimes(2);

    // Contesta primero el segundo y después el primero, que ya es viejo.
    await act(async () => pendientes[1]!(conNombre("Respuesta al segundo")));
    await act(async () => pendientes[0]!(conNombre("Respuesta al primero")));

    expect(texto()).toBe("Respuesta al segundo");
  });

  it("una respuesta que llega cuando ya hay datos más nuevos no se dibuja", async () => {
    const pendientes: Array<(contenido: ContenidoDeSitio | null) => void> = [];
    const pedir = vi.fn(() => new Promise<ContenidoDeSitio | null>((resolver) => pendientes.push(resolver)));
    await montar(pedir);

    await recibir(mensajeDelPanel({ nombre: "Primero" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    await recibir(mensajeDelPanel({ nombre: "Segundo" }));
    await act(async () => pendientes[0]!(conNombre("Respuesta al primero")));

    expect(texto()).toBe("Guardado");
  });

  it("si el CMS da null (el token venció) deja lo último que dibujó", async () => {
    const respuestas: Array<ContenidoDeSitio | null> = [conNombre("Lo último bueno"), null];
    await montar(async () => respuestas.shift() ?? null);

    await recibir(mensajeDelPanel({ nombre: "a" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    await recibir(mensajeDelPanel({ nombre: "b" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);

    expect(texto()).toBe("Lo último bueno");
  });

  it("si el pedido falla deja lo último que dibujó y sigue escuchando", async () => {
    const respuestas = [() => Promise.reject(new Error("sin red")), async () => conNombre("Ya volvió")];
    await montar(() => respuestas.shift()!());

    await recibir(mensajeDelPanel({ nombre: "a" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    expect(texto()).toBe("Guardado");

    await recibir(mensajeDelPanel({ nombre: "b" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    expect(texto()).toBe("Ya volvió");
  });

  it("al desmontarse deja de escuchar y de dibujar", async () => {
    const pedir = vi.fn(async () => conNombre("Tarde"));
    await montar(pedir);
    await recibir(mensajeDelPanel({ nombre: "a" }));

    await act(async () => raices.splice(0).forEach((raiz) => raiz.unmount()));
    await recibir(mensajeDelPanel({ nombre: "b" }));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS * 2);

    expect(pedir).not.toHaveBeenCalled();
  });

  it("con un origen del panel que no vale no avisa ni escucha", async () => {
    const pedir = vi.fn(async () => conNombre("Ajeno"));
    await montar(pedir, "*");

    await recibir(mensajeDelPanel({ nombre: "a" }, "*"));
    await pasar(DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS * 2);

    expect(avisos).toEqual([]);
    expect(pedir).not.toHaveBeenCalled();
  });
});
