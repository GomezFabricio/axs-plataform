// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxsFormularioDeArrepentimiento } from "@/components/vidriera/AxsFormularioDeArrepentimiento";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * El formulario de arrepentimiento con JavaScript (tarea 12b, sección 15 del diseño, D48): el mismo `<form>` que el servidor dibuja para
 * mandarse solo, mejorado. Con JavaScript no se manda: llama `pedirArrepentimiento` desde el navegador (con `credentials: "omit"`, así el
 * límite por dirección del CMS ve a la persona y no al servidor del sitio, D32) y muestra lo que responde el CMS en una región `aria-live`
 * sin salir de la página. El HTML sin JavaScript se prueba en `arrepentimiento.test.tsx`. El DOM es happy-dom.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const T = TEXTOS_DEL_SITIO.formularioDeArrepentimiento;
const ORIGEN = "https://cms.axs.example";
const ACCION = `${ORIGEN}/api/cobros/arrepentimiento`;
const MENSAJE_DEL_CMS = "Recibimos tu pedido. Te mandamos un correo con el código del trámite.";

let raiz: Root | null = null;

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", ORIGEN);
});

afterEach(() => {
  if (raiz !== null) act(() => raiz!.unmount());
  raiz = null;
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** El CMS de mentira: responde lo que se le diga a `POST /api/cobros/arrepentimiento` y anota cada pedido. */
function cms(respuesta: (() => Promise<Response>) | "falla" = async () => Response.json({ mensaje: MENSAJE_DEL_CMS })) {
  const pedido = vi.fn(async (_direccion: string | URL, _opciones?: RequestInit) => {
    if (respuesta === "falla") throw new TypeError("Failed to fetch");
    return respuesta();
  });
  vi.stubGlobal("fetch", pedido);
  return pedido;
}

async function montar(): Promise<HTMLElement> {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
  await act(async () => raiz!.render(<AxsFormularioDeArrepentimiento accion={ACCION} />));
  return contenedor;
}

function campo(contenedor: HTMLElement, nombre: "correo" | "sitio"): HTMLInputElement {
  return contenedor.querySelector<HTMLInputElement>(`input[name="${nombre}"]`)!;
}

/** Escribe en un campo como el navegador: el valor y el evento `input` (React lee el valor nativo). */
async function escribir(contenedor: HTMLElement, nombre: "correo" | "sitio", valor: string): Promise<void> {
  const elemento = campo(contenedor, nombre);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(elemento, valor);
    elemento.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Manda el formulario como lo haría el botón, y dice si alguien canceló el envío del navegador. */
async function mandar(contenedor: HTMLElement): Promise<{ cancelado: boolean }> {
  const formulario = contenedor.querySelector("form")!;
  const evento = new Event("submit", { bubbles: true, cancelable: true });
  await act(async () => {
    formulario.dispatchEvent(evento);
  });
  // La respuesta del CMS llega después: un turno más para que React la dibuje.
  await act(async () => {
    await new Promise((listo) => setTimeout(listo, 0));
  });
  return { cancelado: evento.defaultPrevented };
}

function textoDe(elemento: Element | null | undefined): string {
  return (elemento?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Los elementos que nombra `aria-describedby` de un campo. */
function descripcionesDe(contenedor: HTMLElement, elemento: HTMLElement): Element[] {
  return (elemento.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => contenedor.ownerDocument.getElementById(id)!)
    .filter(Boolean);
}

describe("con JavaScript", () => {
  it("enviar llama pedirArrepentimiento con el correo y el sitio tal como se escribieron, sin mandar el formulario", async () => {
    const pedido = cms();
    const contenedor = await montar();
    // Las mayúsculas y los espacios quedan: los recorta el CMS. Un campo de correo ya llega sin los espacios de los costados (HTML).
    await escribir(contenedor, "correo", "Lucia@Correo.com");
    await escribir(contenedor, "sitio", "  Lucía Benítez Nutrición ");

    const { cancelado } = await mandar(contenedor);

    expect(cancelado).toBe(true);
    expect(pedido).toHaveBeenCalledTimes(1);
    const [direccion, opciones] = pedido.mock.calls[0]!;
    expect(String(direccion)).toBe(ACCION);
    expect(opciones?.method).toBe("POST");
    // Sin cookies: el CORS del CMS no las acepta y el pedido no es de una sesión.
    expect(opciones?.credentials).toBe("omit");
    expect(JSON.parse(String(opciones?.body))).toEqual({ correo: "Lucia@Correo.com", sitio: "  Lucía Benítez Nutrición " });
  });

  it("muestra el mensaje que devuelve el CMS en una región aria-live, y el foco va al mensaje", async () => {
    cms(async () => Response.json({ mensaje: "Mensaje del CMS, el que sea." }));
    const contenedor = await montar();
    await escribir(contenedor, "correo", "lucia@correo.com");
    await escribir(contenedor, "sitio", "Lucía Benítez Nutrición");

    await mandar(contenedor);

    const region = contenedor.querySelector('[aria-live="polite"][data-respuesta]');
    expect(textoDe(region)).toBe("Mensaje del CMS, el que sea.");
    expect(contenedor.ownerDocument.activeElement).toBe(region);
    // Con el pedido hecho, el formulario se va: no se manda dos veces.
    expect(contenedor.querySelector("form")).toBeNull();
  });

  it("la región aria-live existe antes de la respuesta: una que aparece ya con el texto no siempre se anuncia", async () => {
    cms();
    const contenedor = await montar();

    expect(contenedor.querySelector('[aria-live="polite"][data-respuesta]')).not.toBeNull();
    expect(textoDe(contenedor.querySelector('[aria-live="polite"][data-respuesta]'))).toBe("");
  });

  it("si pedirArrepentimiento lanza, muestra el error de red de TEXTOS_DEL_SITIO.formularioDeArrepentimiento, con el correo y el WhatsApp de Axs", async () => {
    cms("falla");
    const contenedor = await montar();
    await escribir(contenedor, "correo", "lucia@correo.com");
    await escribir(contenedor, "sitio", "Lucía Benítez Nutrición");

    await mandar(contenedor);

    const error = contenedor.querySelector("[data-error-del-pedido]");
    expect(textoDe(error)).toBe(T.errores.red);
    expect(error?.closest('[aria-live="polite"]')).not.toBeNull();
    // El botón estuvo deshabilitado mientras mandaba y perdió el foco: el foco va al error, así quien usa teclado no vuelve al principio.
    expect(contenedor.ownerDocument.activeElement).toBe(error);
    // Lo escrito queda, para volver a probar, y el botón vuelve a andar.
    expect(campo(contenedor, "correo").value).toBe("lucia@correo.com");
    expect(contenedor.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
    const enlaces = [...contenedor.querySelectorAll("a")].map((enlace) => enlace.getAttribute("href"));
    expect(enlaces).toEqual([`mailto:${T.correoDeAxs}`, `https://wa.me/${T.whatsappDeAxs.numero}`]);
  });

  it("un 500 del CMS también es el error de red: nada que la persona pueda corregir", async () => {
    cms(async () => Response.json({ error: "No se pudo recibir el pedido" }, { status: 500 }));
    const contenedor = await montar();
    await escribir(contenedor, "correo", "lucia@correo.com");
    await escribir(contenedor, "sitio", "Lucía Benítez Nutrición");

    await mandar(contenedor);

    expect(textoDe(contenedor.querySelector("[data-error-del-pedido]"))).toBe(T.errores.red);
  });

  it("un 429 del CMS dice que hubo muchos pedidos seguidos", async () => {
    cms(async () => Response.json({ error: "Demasiadas solicitudes" }, { status: 429, headers: { "Retry-After": "600" } }));
    const contenedor = await montar();
    await escribir(contenedor, "correo", "lucia@correo.com");
    await escribir(contenedor, "sitio", "Lucía Benítez Nutrición");

    await mandar(contenedor);

    expect(textoDe(contenedor.querySelector("[data-error-del-pedido]"))).toBe(T.errores.demasiados);
  });

  it("mientras manda, el botón dice que está mandando y no deja mandar otra vez", async () => {
    let responder: (respuesta: Response) => void = () => {};
    const pedido = cms(() => new Promise<Response>((listo) => (responder = listo)));
    const contenedor = await montar();
    await escribir(contenedor, "correo", "lucia@correo.com");
    await escribir(contenedor, "sitio", "Lucía Benítez Nutrición");

    await mandar(contenedor);
    const boton = contenedor.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(textoDe(boton)).toBe(T.enviando);
    expect(boton.disabled).toBe(true);
    await mandar(contenedor);
    expect(pedido).toHaveBeenCalledTimes(1);

    await act(async () => responder(Response.json({ mensaje: MENSAJE_DEL_CMS })));
    expect(textoDe(contenedor.querySelector("[data-respuesta]"))).toBe(MENSAJE_DEL_CMS);
  });

  it("con JavaScript el formulario valida él: novalidate, para mostrar sus propios errores", async () => {
    cms();
    const contenedor = await montar();

    expect(contenedor.querySelector("form")?.noValidate).toBe(true);
  });
});

describe("los campos y sus errores", () => {
  it("cada campo tiene su etiqueta y su error unido por aria-describedby", async () => {
    const pedido = cms();
    const contenedor = await montar();

    for (const nombre of ["correo", "sitio"] as const) {
      const elemento = campo(contenedor, nombre);
      const etiqueta = contenedor.querySelector(`label[for="${elemento.id}"]`);
      expect(textoDe(etiqueta)).toBe(T[nombre].etiqueta);
      // Antes de mandar no hay error que leer: el campo no se anuncia inválido.
      expect(elemento.getAttribute("aria-invalid")).toBe("false");
    }
    // Antes de mandar, `aria-describedby` nombra solo la ayuda del sitio: un error nombrado ahí se lee aunque esté vacío o escondido.
    expect(campo(contenedor, "correo").hasAttribute("aria-describedby")).toBe(false);
    expect(descripcionesDe(contenedor, campo(contenedor, "sitio")).map(textoDe)).toEqual([T.sitio.ayuda]);

    await mandar(contenedor);

    expect(pedido).not.toHaveBeenCalled();
    for (const nombre of ["correo", "sitio"] as const) {
      const elemento = campo(contenedor, nombre);
      expect(elemento.getAttribute("aria-invalid"), nombre).toBe("true");
      expect(descripcionesDe(contenedor, elemento).map(textoDe), nombre).toContain(T.errores[nombre]);
    }
    // El foco va al primer campo con error, que es lo que lee un lector de pantalla.
    expect(contenedor.ownerDocument.activeElement).toBe(campo(contenedor, "correo"));
  });

  it("un correo vacío o sin @ no se manda", async () => {
    const pedido = cms();
    const contenedor = await montar();
    await escribir(contenedor, "sitio", "Lucía Benítez Nutrición");

    for (const correo of ["", "   ", "lucia.correo.com", "lucia@", "@correo.com"]) {
      await escribir(contenedor, "correo", correo);
      await mandar(contenedor);
      expect(pedido, `«${correo}»`).not.toHaveBeenCalled();
      expect(campo(contenedor, "correo").getAttribute("aria-invalid"), `«${correo}»`).toBe("true");
    }
    // El sitio estaba bien: no se marca.
    expect(campo(contenedor, "sitio").getAttribute("aria-invalid")).toBe("false");
  });

  it("un sitio vacío no se manda", async () => {
    const pedido = cms();
    const contenedor = await montar();
    await escribir(contenedor, "correo", "lucia@correo.com");
    await escribir(contenedor, "sitio", "   ");

    await mandar(contenedor);

    expect(pedido).not.toHaveBeenCalled();
    expect(campo(contenedor, "sitio").getAttribute("aria-invalid")).toBe("true");
    expect(contenedor.ownerDocument.activeElement).toBe(campo(contenedor, "sitio"));
  });

  it("el error de un campo se va al corregirlo", async () => {
    cms();
    const contenedor = await montar();
    await mandar(contenedor);
    expect(campo(contenedor, "correo").getAttribute("aria-invalid")).toBe("true");

    await escribir(contenedor, "correo", "lucia@correo.com");

    expect(campo(contenedor, "correo").getAttribute("aria-invalid")).toBe("false");
    expect(descripcionesDe(contenedor, campo(contenedor, "correo")).map(textoDe)).not.toContain(T.errores.correo);
  });
});
