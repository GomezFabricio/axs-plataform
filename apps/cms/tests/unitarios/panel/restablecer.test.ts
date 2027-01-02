import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DialogoRestablecer } from "@/panel/campos/DialogoRestablecer";
import {
  accionAlCerrarElDialogo,
  ESTADO_INICIAL_DEL_DIALOGO,
  pedirClaveProvisoria,
  reducirDialogo,
  textoDeHoras,
  textoDeLaProvisoriaPendiente,
} from "@/panel/restablecer";
import type { ClaveProvisoria, EstadoDelDialogo } from "@/panel/restablecer";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * Lo que decide el botón Restablecer sin navegador: el pedido al endpoint, los estados del diálogo y los
 * textos que dependen de un número o de una fecha. La contraseña provisoria vive solo en el estado `clave`:
 * al cerrar el diálogo el estado vuelve al inicial y no guarda ninguna.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.acceso;
const URL = "/api/usuarios/7/clave-provisoria";
const PROVISORIA: ClaveProvisoria = { clave: "jazmin-4827-rio", vence: "2026-12-16T17:30:00.000Z", horas: 24 };

function respuestaJson(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { "Content-Type": "application/json" } });
}

describe("pedirClaveProvisoria", () => {
  it("hace un POST a la URL, con la sesión y sin cuerpo, y devuelve la provisoria", async () => {
    const pedir = vi.fn<typeof fetch>().mockResolvedValue(respuestaJson(200, PROVISORIA));

    const resultado = await pedirClaveProvisoria(URL, pedir);

    expect(resultado).toEqual({ ok: true, provisoria: PROVISORIA });
    expect(pedir).toHaveBeenCalledTimes(1);
    const [url, opciones] = pedir.mock.calls[0] ?? [];
    expect(url).toBe(URL);
    expect(opciones?.method).toBe("POST");
    expect(opciones?.credentials).toBe("include");
    expect(opciones?.body).toBeUndefined();
    // El navegador no guarda la respuesta que lleva la contraseña.
    expect(opciones?.cache).toBe("no-store");
  });

  it("un rechazo del servidor muestra su mensaje", async () => {
    const mensaje = "No se puede restablecer la contraseña de esa persona.";
    const pedir = vi.fn<typeof fetch>().mockResolvedValue(respuestaJson(403, { errors: [{ message: mensaje }] }));

    expect(await pedirClaveProvisoria(URL, pedir)).toEqual({ ok: false, mensaje });
  });

  it("un rechazo sin mensaje legible dice el error de siempre", async () => {
    const pedir = vi.fn<typeof fetch>().mockResolvedValue(new Response("<html>", { status: 500 }));

    expect(await pedirClaveProvisoria(URL, pedir)).toEqual({ ok: false, mensaje: TEXTOS.errorDeRed });
  });

  it("si la red falla no lanza: dice el error de siempre", async () => {
    const pedir = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await pedirClaveProvisoria(URL, pedir)).toEqual({ ok: false, mensaje: TEXTOS.errorDeRed });
  });

  it.each([
    ["sin clave", { vence: PROVISORIA.vence, horas: 24 }],
    ["con una clave vacía", { ...PROVISORIA, clave: "" }],
    ["sin horas", { clave: PROVISORIA.clave, vence: PROVISORIA.vence }],
    ["con una clave que no es texto", { ...PROVISORIA, clave: 12 }],
  ])("una respuesta ok %s no sirve: no se muestra nada", async (_caso, cuerpo) => {
    const pedir = vi.fn<typeof fetch>().mockResolvedValue(respuestaJson(200, cuerpo));

    expect(await pedirClaveProvisoria(URL, pedir)).toEqual({ ok: false, mensaje: TEXTOS.errorDeRed });
  });
});

describe("reducirDialogo", () => {
  it("empieza pidiendo confirmación, sin error ni clave", () => {
    expect(ESTADO_INICIAL_DEL_DIALOGO).toEqual({ fase: "confirmar", error: null });
  });

  it("pedir deja la fase de espera y recibir la provisoria muestra la clave sin copiar", () => {
    const pidiendo = reducirDialogo(ESTADO_INICIAL_DEL_DIALOGO, { tipo: "pedir" });
    const conClave = reducirDialogo(pidiendo, { tipo: "recibida", provisoria: PROVISORIA });

    expect(pidiendo).toEqual({ fase: "pidiendo" });
    expect(conClave).toEqual({ fase: "clave", provisoria: PROVISORIA, copia: "sin-copiar" });
  });

  it("un rechazo vuelve a la confirmación con el mensaje, para poder intentarlo otra vez", () => {
    const pidiendo = reducirDialogo(ESTADO_INICIAL_DEL_DIALOGO, { tipo: "pedir" });

    expect(reducirDialogo(pidiendo, { tipo: "rechazada", mensaje: "No." })).toEqual({ fase: "confirmar", error: "No." });
  });

  it("copiar y no poder copiar quedan anotados en la fase de la clave", () => {
    const conClave: EstadoDelDialogo = { fase: "clave", provisoria: PROVISORIA, copia: "sin-copiar" };

    expect(reducirDialogo(conClave, { tipo: "copiada" })).toEqual({ ...conClave, copia: "copiada" });
    expect(reducirDialogo(conClave, { tipo: "no-se-copio" })).toEqual({ ...conClave, copia: "fallo" });
  });

  it("cerrar vuelve al inicio y no deja la clave en ningún lugar del estado", () => {
    const conClave: EstadoDelDialogo = { fase: "clave", provisoria: PROVISORIA, copia: "copiada" };

    const cerrado = reducirDialogo(conClave, { tipo: "cerrar" });

    expect(cerrado).toEqual(ESTADO_INICIAL_DEL_DIALOGO);
    expect(JSON.stringify(cerrado)).not.toContain(PROVISORIA.clave);
  });

  it("una respuesta que llega con el diálogo ya cerrado no muestra la clave", () => {
    // Es la segunda red: el diálogo no deja cerrarse mientras se pide (`accionAlCerrarElDialogo`), pero si
    // el estado ya no estaba pidiendo, la provisoria que llega no se muestra.
    const cerrado = reducirDialogo(ESTADO_INICIAL_DEL_DIALOGO, { tipo: "recibida", provisoria: PROVISORIA });

    expect(cerrado).toEqual(ESTADO_INICIAL_DEL_DIALOGO);
    expect(JSON.stringify(cerrado)).not.toContain(PROVISORIA.clave);
  });
});

describe("accionAlCerrarElDialogo", () => {
  it("con un pedido en camino, el diálogo se vuelve a abrir: la respuesta lleva una contraseña que nadie más va a ver", () => {
    // Escape no se puede frenar siempre (la tercera vez el navegador cierra sin preguntar): cerrar durante
    // el pedido descartaría una provisoria que el servidor ya puso y cerró las sesiones.
    expect(accionAlCerrarElDialogo(true)).toBe("reabrir");
  });

  it("sin pedido en camino, se cierra y el estado vuelve al inicial", () => {
    expect(accionAlCerrarElDialogo(false)).toBe("cerrar");
  });
});

describe("textoDeHoras", () => {
  it("dice las horas en plural y una hora en singular", () => {
    expect(textoDeHoras(24)).toBe("24 horas");
    expect(textoDeHoras(168)).toBe("168 horas");
    expect(textoDeHoras(1)).toBe("1 hora");
  });
});

describe("textoDeLaProvisoriaPendiente", () => {
  const vence = "2026-12-16T17:30:00.000Z";

  it("sin provisoria pendiente no dice nada", () => {
    expect(textoDeLaProvisoriaPendiente(null, new Date("2026-12-15T12:00:00Z"))).toBeNull();
    expect(textoDeLaProvisoriaPendiente(undefined, new Date("2026-12-15T12:00:00Z"))).toBeNull();
    expect(textoDeLaProvisoriaPendiente("no es una fecha", new Date("2026-12-15T12:00:00Z"))).toBeNull();
  });

  it("dice hasta cuándo vale, en la hora de Formosa", () => {
    expect(textoDeLaProvisoriaPendiente(vence, new Date("2026-12-15T12:00:00Z"))).toBe(
      "Tiene una contraseña provisoria sin estrenar. Vale hasta el 16 de diciembre a las 14:30.",
    );
  });

  it("vencida, dice que venció y que hay que generar otra", () => {
    expect(textoDeLaProvisoriaPendiente(vence, new Date("2026-12-17T12:00:00Z"))).toBe(
      "La contraseña provisoria venció el 16 de diciembre a las 14:30. Generá otra para que pueda entrar.",
    );
  });
});

describe("DialogoRestablecer", () => {
  const html = renderToStaticMarkup(createElement(DialogoRestablecer, { nombre: "Lucía", urlDelEndpoint: URL }));

  it("dibuja el botón «Restablecer» y un diálogo nativo con la confirmación, sin ninguna contraseña", () => {
    expect(html).toContain(">Restablecer</button>");
    expect(html).toContain("<dialog");
    expect(html).toContain("¿Restablecer la contraseña de Lucía?");
    expect(html).toContain(
      "Se cierra su sesión en todos lados y la contraseña actual deja de servir. Al entrar con la provisoria va a tener que elegir una nueva.",
    );
    expect(html).toContain(">Cancelar</button>");
    expect(html).not.toContain("Contraseña provisoria de");
    expect(html).not.toContain("axs-clave");
  });

  it("el diálogo se nombra con su título, para los lectores de pantalla", () => {
    const idDelTitulo = /aria-labelledby="([^"]+)"/.exec(html)?.[1];

    expect(idDelTitulo).toBeDefined();
    expect(html).toContain(`id="${idDelTitulo}"`);
  });

  it("todos sus botones son de tipo button: dentro del formulario de la ficha, ninguno la guarda", () => {
    const botones = html.match(/<button[^>]*>/g) ?? [];

    expect(botones.length).toBeGreaterThan(0);
    for (const boton of botones) expect(boton).toContain('type="button"');
  });
});
