import { describe, expect, it, vi } from "vitest";
import { guardarMiniaturaEnElVideo } from "@/panel/campos/guardarMiniaturaEnElVideo";
import { MINIATURA_DE_PRUEBA } from "../../soporte/miniaturaDePrueba";

/**
 * Un video ya subido sin miniatura la guarda solo al abrirse su ficha (tarea 18b): un `PATCH` de la API REST con la
 * sesión de la persona que solo lleva `miniatura`. Pasa por el acceso, los hooks y la validación de siempre.
 */

describe("guardarMiniaturaEnElVideo", () => {
  it("manda un PATCH solo con la miniatura, con la sesión de la persona", async () => {
    const pedir = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));

    const guardada = await guardarMiniaturaEnElVideo("/api/videos/7", MINIATURA_DE_PRUEBA, pedir);

    expect(guardada).toBe(true);
    expect(pedir).toHaveBeenCalledTimes(1);
    const [ruta, opciones] = pedir.mock.calls[0] as [string, RequestInit];
    expect(ruta).toBe("/api/videos/7");
    expect(opciones.method).toBe("PATCH");
    expect(opciones.credentials).toBe("include");
    expect(new Headers(opciones.headers).get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(opciones.body))).toEqual({ miniatura: MINIATURA_DE_PRUEBA });
  });

  it("si el servidor la rechaza (sin permiso, no válida), no está guardada", async () => {
    for (const status of [400, 403, 404, 500]) {
      const pedir = vi.fn().mockResolvedValue(new Response("{}", { status }));
      expect(await guardarMiniaturaEnElVideo("/api/videos/7", MINIATURA_DE_PRUEBA, pedir), String(status)).toBe(false);
    }
  });

  it("si no hay red, no está guardada y no lanza", async () => {
    const pedir = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await guardarMiniaturaEnElVideo("/api/videos/7", MINIATURA_DE_PRUEBA, pedir)).toBe(false);
  });

  it("no manda nada que no sea una miniatura válida", async () => {
    const pedir = vi.fn();

    expect(await guardarMiniaturaEnElVideo("/api/videos/7", "data:image/svg+xml,<svg/>", pedir)).toBe(false);
    expect(await guardarMiniaturaEnElVideo("/api/videos/7", "", pedir)).toBe(false);
    expect(pedir).not.toHaveBeenCalled();
  });
});
