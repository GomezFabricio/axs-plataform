import { describe, expect, it, vi } from "vitest";
import { Forbidden } from "payload";

/**
 * `PermisoDenegado` y `ReglaIncumplida` entre dos copias del módulo (D86). En un servidor de Next, un hook de una colección (de la copia
 * que cargó la configuración) lanza el error de su copia, y la ruta que lo clasifica (`atender.ts`) es de otra: con `instanceof` un 403 o
 * un 400 salía como 500. `esPermisoDenegado` y `esReglaIncumplida` miran una marca de `Symbol.for`, la misma en todas las copias.
 */

type ModuloDeErrores = typeof import("@/permisos/errores");

async function dosCopias(): Promise<[ModuloDeErrores, ModuloDeErrores]> {
  vi.resetModules();
  const una: ModuloDeErrores = await import("@/permisos/errores");
  vi.resetModules();
  const otra: ModuloDeErrores = await import("@/permisos/errores");
  return [una, otra];
}

describe("los errores de la puerta entre dos copias del módulo", () => {
  it("las dos copias son de verdad distintas", async () => {
    const [una, otra] = await dosCopias();
    expect(otra.PermisoDenegado).not.toBe(una.PermisoDenegado);
  });

  it("un PermisoDenegado de una copia es un permiso denegado para la otra", async () => {
    const [una, otra] = await dosCopias();
    const error = new una.PermisoDenegado("Hace falta el permiso «cobros.pagar».");

    expect(otra.esPermisoDenegado(error)).toBe(true);
    expect(otra.esReglaIncumplida(error)).toBe(false);
  });

  it("una ReglaIncumplida de una copia es una regla incumplida para la otra", async () => {
    const [una, otra] = await dosCopias();
    const error = new una.ReglaIncumplida("Este cliente ya tiene una suscripción.");

    expect(otra.esReglaIncumplida(error)).toBe(true);
    expect(otra.esPermisoDenegado(error)).toBe(false);
  });

  it("las clases y los mensajes no cambian, y nada que no armó la clase pasa por uno de ellos", async () => {
    const { PermisoDenegado, ReglaIncumplida, esPermisoDenegado, esReglaIncumplida } = await import("@/permisos/errores");
    const denegado = new PermisoDenegado("No.");
    const regla = new ReglaIncumplida("Tampoco.");

    expect(denegado).toBeInstanceOf(Forbidden);
    expect([denegado.name, denegado.message, denegado.status]).toEqual(["PermisoDenegado", "No.", 403]);
    expect([regla.name, regla.message, regla.status]).toEqual(["ReglaIncumplida", "Tampoco.", 400]);
    expect(esPermisoDenegado(Object.assign(new Error("No."), { name: "PermisoDenegado", status: 403 }))).toBe(false);
    expect(esReglaIncumplida({ name: "ReglaIncumplida", message: "x", status: 400 })).toBe(false);
    expect(esPermisoDenegado(JSON.parse(JSON.stringify(denegado)))).toBe(false);
    expect(esPermisoDenegado(new Forbidden())).toBe(false);
    expect(esPermisoDenegado(null)).toBe(false);
    expect(esReglaIncumplida(undefined)).toBe(false);
  });
});
