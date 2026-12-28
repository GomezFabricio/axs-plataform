import { describe, expect, it, vi } from "vitest";

/**
 * El limitador entre copias del mismo módulo (D86). En un servidor de Next las rutas de la API y las páginas del panel cargan cada
 * módulo por separado: si cada copia de `rateLimit.ts` tuviera sus propios buckets, un tope (los 200 cupones fallidos por hora de la
 * ruta de cotizar, el límite de cada ruta con su prefijo) se repartiría entre las copias y valdría el doble. Acá cada copia es un
 * `import` después de `vi.resetModules()`, como dos bundles.
 */

type ModuloDelLimitador = typeof import("@/lib/rateLimit");

async function dosCopias(): Promise<[ModuloDelLimitador, ModuloDelLimitador]> {
  vi.resetModules();
  const una: ModuloDelLimitador = await import("@/lib/rateLimit");
  vi.resetModules();
  const otra: ModuloDelLimitador = await import("@/lib/rateLimit");
  return [una, otra];
}

describe("el limitador entre dos copias del módulo", () => {
  it("las dos copias del módulo son de verdad distintas", async () => {
    const [una, otra] = await dosCopias();
    expect(una).not.toBe(otra);
    expect(una.consultarRateLimit).not.toBe(otra.consultarRateLimit);
  });

  it("lo que cuenta una copia lo ve la otra: el tope no se reparte", async () => {
    const [una, otra] = await dosCopias();
    const opciones = { tope: 4, ventanaMs: 3_600_000 };

    expect(una.consultarRateLimit("copias:tope", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 3 });
    expect(otra.consultarRateLimit("copias:tope", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 2 });
    expect(una.consultarRateLimit("copias:tope", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 1 });
    expect(otra.consultarRateLimit("copias:tope", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 0 });
    expect(una.consultarRateLimit("copias:tope", 1_000, opciones).permitido).toBe(false);
    expect(otra.consultarRateLimit("copias:tope", 1_000, opciones).permitido).toBe(false);
  });

  it("sumar en una copia y restar en la otra actúan sobre el mismo contador", async () => {
    const [una, otra] = await dosCopias();
    const opciones = { tope: 2, ventanaMs: 60_000 };

    expect(una.sumarAlRateLimit("copias:sumar", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 1 });
    expect(otra.sumarAlRateLimit("copias:sumar", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 0 });
    expect(una.sumarAlRateLimit("copias:sumar", 1_000, opciones).permitido).toBe(false);
    otra.restarAlRateLimit("copias:sumar", 1_000);
    expect(una.consultarRateLimit("copias:sumar", 1_000, { ...opciones, contar: false })).toMatchObject({ permitido: false, restantes: 0 });
    una.restarAlRateLimit("copias:sumar", 1_000);
    expect(otra.consultarRateLimit("copias:sumar", 1_000, { ...opciones, contar: false })).toMatchObject({ permitido: true, restantes: 1 });
  });

  it("los buckets viven en una clave de Symbol.for que nadie reemplaza ni borra", async () => {
    const [una] = await dosCopias();
    una.consultarRateLimit("copias:clave", 1_000);
    const registro = globalThis as unknown as Record<symbol, unknown>;
    const clave = Symbol.for("axs.rateLimit");

    expect(registro[clave]).toBeInstanceOf(Map);
    expect((registro[clave] as Map<string, unknown>).has("copias:clave")).toBe(true);
    expect(() => {
      "use strict";
      registro[clave] = new Map();
    }).toThrow(TypeError);
    expect(() => delete registro[clave]).toThrow(TypeError);
  });
});
