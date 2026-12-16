import { describe, expect, it, vi } from "vitest";
import { CLAVE_DE_PREFERENCIA_DEL_ESPACIO } from "@/panel/eleccionDelEspacio";
import {
  CLAVE_DE_PREFERENCIA_DEL_MENU,
  cambiarDeEspacio,
  guardarPreferencia,
  leerMenuAchicado,
} from "@/panel/preferencias";

/**
 * Guardar una preferencia del panel desde el navegador (el espacio elegido, el menú achicado). Payload
 * trae `setPreference`, pero no mira la respuesta: un rechazo del servidor pasaba por un guardado y el
 * panel navegaba sin cambiar de espacio. Acá cuenta solo una respuesta `ok`.
 */

function respuesta(estado: number): Response {
  return new Response(JSON.stringify({}), { status: estado, headers: { "Content-Type": "application/json" } });
}

describe("guardarPreferencia", () => {
  it("guarda con un POST a las preferencias de Payload, con la sesión solo del mismo origen y el valor como JSON", async () => {
    const pedir = vi.fn(async () => respuesta(200));

    const guardo = await guardarPreferencia({ rutaDeLaApi: "/api", pedir }, "espacio", { tipo: "axs" });

    expect(guardo).toBe(true);
    expect(pedir).toHaveBeenCalledWith("/api/payload-preferences/espacio", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: { tipo: "axs" } }),
    });
  });

  it("un rechazo del servidor no cuenta como guardado", async () => {
    const guardo = await guardarPreferencia({ rutaDeLaApi: "/api", pedir: async () => respuesta(403) }, "espacio", 1);

    expect(guardo).toBe(false);
  });

  it("sin red no cuenta como guardado, y no lanza", async () => {
    const pedir = async (): Promise<Response> => {
      throw new TypeError("Failed to fetch");
    };

    await expect(guardarPreferencia({ rutaDeLaApi: "/api", pedir }, "espacio", 1)).resolves.toBe(false);
  });
});

describe("cambiarDeEspacio", () => {
  it("guarda el espacio y después va al inicio del panel", async () => {
    const llamadas: string[] = [];
    const pedir = vi.fn(async () => {
      llamadas.push("guardar");
      return respuesta(200);
    });
    const ir = vi.fn(() => {
      llamadas.push("ir");
    });

    const cambio = await cambiarDeEspacio({ rutaDeLaApi: "/api", rutaDelAdmin: "/admin", ir, pedir }, { tipo: "clienta", clienta: 3 });

    expect(cambio).toBe(true);
    expect(pedir).toHaveBeenCalledWith(`/api/payload-preferences/${CLAVE_DE_PREFERENCIA_DEL_ESPACIO}`, expect.objectContaining({
      body: JSON.stringify({ value: { tipo: "clienta", clienta: 3 } }),
    }));
    expect(ir).toHaveBeenCalledWith("/admin");
    expect(llamadas).toEqual(["guardar", "ir"]);
  });

  it("si el servidor rechaza el cambio, no va a ningún lado", async () => {
    const ir = vi.fn();

    const cambio = await cambiarDeEspacio(
      { rutaDeLaApi: "/api", rutaDelAdmin: "/admin", ir, pedir: async () => respuesta(403) },
      { tipo: "axs" },
    );

    expect(cambio).toBe(false);
    expect(ir).not.toHaveBeenCalled();
  });
});

describe("el menú achicado", () => {
  it("se guarda en la preferencia menuAchicado", () => {
    expect(CLAVE_DE_PREFERENCIA_DEL_MENU).toBe("menuAchicado");
  });

  it("solo un true guardado lo achica: lo demás (nada, un texto, un número) lo deja abierto", () => {
    expect(leerMenuAchicado(true)).toBe(true);
    expect(leerMenuAchicado(false)).toBe(false);
    expect(leerMenuAchicado(undefined)).toBe(false);
    expect(leerMenuAchicado("true")).toBe(false);
    expect(leerMenuAchicado(1)).toBe(false);
  });
});
