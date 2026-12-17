import type { AccessArgs } from "payload";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reglaConPermisoExtra } from "@/permisos/acceso";
import { resolverPersona } from "@/permisos/persona";
import type { Persona } from "@/permisos/tipos";

vi.mock("@/permisos/persona", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/permisos/persona")>()),
  resolverPersona: vi.fn(),
}));

/**
 * `reglaConPermisoExtra`: la regla de un permiso base que, solo cuando `cuando` lo dice, pide además otro
 * permiso. Si alguna de las dos da `false`, `false`; si las dos dan un filtro, los dos unidos con `and`.
 */

function personaCon(permisos: string[], clientas: number[] = [1, 2]): Persona {
  return { id: 7, tipo: "clienta", alcance: "asignadas", clientas, perfiles: [{ id: null, tipo: "clienta", clave: null, permisos }] };
}

const argumentos = (data?: Record<string, unknown>) => ({ req: {}, data }) as unknown as AccessArgs;
const publicando = (args: AccessArgs) => (args.data as { _status?: string } | undefined)?._status === "published";
const OPCIONES = { campoClienta: "clienta" };
const FILTRO = { clienta: { in: [1, 2] } };

beforeEach(() => {
  vi.mocked(resolverPersona).mockReset();
});

describe("reglaConPermisoExtra", () => {
  const regla = reglaConPermisoExtra("sitio.editar", "sitio.publicar", publicando, OPCIONES);

  it("si no se cumple la condición, vale solo la regla base: quien edita sin publicar guarda borradores", async () => {
    vi.mocked(resolverPersona).mockResolvedValue(personaCon(["sitio.editar"]));

    expect(await regla(argumentos({ nombre: "Otro" }))).toEqual(FILTRO);
    expect(await regla(argumentos(undefined))).toEqual(FILTRO);
    expect(await regla(argumentos({ _status: "draft" }))).toEqual(FILTRO);
  });

  it("si se cumple la condición y falta el permiso extra, da false", async () => {
    vi.mocked(resolverPersona).mockResolvedValue(personaCon(["sitio.editar"]));

    expect(await regla(argumentos({ _status: "published" }))).toBe(false);
  });

  it("si se cumple la condición y falta el permiso base, da false", async () => {
    vi.mocked(resolverPersona).mockResolvedValue(personaCon(["fotos.ver"]));

    expect(await regla(argumentos({ _status: "published" }))).toBe(false);
  });

  it("si se cumple la condición y la persona tiene los dos permisos, junta los dos filtros con and", async () => {
    vi.mocked(resolverPersona).mockResolvedValue(personaCon(["sitio.editar", "sitio.publicar"]));

    expect(await regla(argumentos({ _status: "published" }))).toEqual({ and: [FILTRO, FILTRO] });
  });

  it("quien tiene todas las clientas pasa sin filtro", async () => {
    vi.mocked(resolverPersona).mockResolvedValue({
      id: 7,
      tipo: "axs",
      alcance: "todas",
      clientas: [],
      perfiles: [{ id: null, tipo: "axs", clave: null, permisos: ["sitio.editar", "sitio.publicar"] }],
    });

    expect(await regla(argumentos({ _status: "published" }))).toBe(true);
  });

  it("sin persona da false, con o sin la condición", async () => {
    vi.mocked(resolverPersona).mockResolvedValue(null);

    expect(await regla(argumentos({ _status: "published" }))).toBe(false);
    expect(await regla(argumentos({ nombre: "Otro" }))).toBe(false);
  });
});
