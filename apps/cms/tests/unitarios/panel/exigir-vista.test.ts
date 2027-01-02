import type { InitPageResult } from "payload";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { exigirVista } from "@/panel/vistas/exigirVista";
import { debeCambiarSuClave, resolverPersona } from "@/permisos/persona";
import type { Persona } from "@/permisos/tipos";

/**
 * `exigirVista` es la comprobación de permiso de cada vista propia del panel (Payload no la hace: las
 * vistas propias no pasan por `canAccessAdmin`). Acá se prueba su decisión sin servidor: quién es la
 * persona y la marca de la contraseña provisoria llegan de dos funciones del motor que se simulan, y
 * `next/navigation` lanza como lo hace Next al redirigir o no encontrar. El permiso sí es el del motor.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));

vi.mock("@/permisos/persona", () => ({
  debeCambiarSuClave: vi.fn(),
  resolverPersona: vi.fn(),
}));

const RUTA_ACTUAL = "/admin/fotos-y-videos";

/** Una persona de clienta con un perfil armado con las claves dadas. */
function personaCon(...permisos: string[]): Persona {
  return {
    id: 7,
    tipo: "clienta",
    alcance: "asignadas",
    clientas: [1],
    perfiles: [{ id: null, tipo: "clienta", clave: null, permisos }],
  };
}

/** Lo mínimo de `initPageResult` que lee `exigirVista`: la sesión, la ruta y las rutas de la configuración. */
function vista(sobre: { user?: unknown } = { user: { id: 7 } }): InitPageResult {
  return {
    req: {
      user: sobre.user ?? null,
      pathname: RUTA_ACTUAL,
      payload: { config: { routes: { admin: "/admin" }, admin: { routes: { login: "/login" } } } },
    },
  } as unknown as InitPageResult;
}

function darPersona(persona: Persona | null, marca = false): void {
  vi.mocked(resolverPersona).mockResolvedValue(persona);
  vi.mocked(debeCambiarSuClave).mockResolvedValue(marca);
}

beforeEach(() => {
  vi.mocked(resolverPersona).mockReset();
  vi.mocked(debeCambiarSuClave).mockReset();
});

describe("exigirVista", () => {
  it("sin sesión manda al ingreso y vuelve a la ruta que se pidió", async () => {
    darPersona(null);
    await expect(exigirVista(vista({ user: null }), "fotos.ver")).rejects.toThrow(
      "redirect:/admin/login?redirect=%2Fadmin%2Ffotos-y-videos",
    );
  });

  it("con la marca de la contraseña provisoria manda a elegir la nueva, aunque tenga el permiso", async () => {
    darPersona(personaCon("fotos.ver"), true);
    await expect(exigirVista(vista(), "fotos.ver")).rejects.toThrow("redirect:/admin/clave-nueva");
  });

  it("con la marca manda a elegir la nueva también si la vista no pide permiso", async () => {
    darPersona(personaCon(), true);
    await expect(exigirVista(vista(), null)).rejects.toThrow("redirect:/admin/clave-nueva");
  });

  it("sin persona (inactiva o sin perfiles) da no encontrada", async () => {
    darPersona(null);
    await expect(exigirVista(vista(), "fotos.ver")).rejects.toThrow("notFound");
    await expect(exigirVista(vista(), null)).rejects.toThrow("notFound");
  });

  it("sin el permiso que pide la vista da no encontrada", async () => {
    darPersona(personaCon("videos.ver"));
    await expect(exigirVista(vista(), "fotos.ver")).rejects.toThrow("notFound");
  });

  it("con el permiso devuelve la persona", async () => {
    const persona = personaCon("fotos.ver");
    darPersona(persona);
    await expect(exigirVista(vista(), "fotos.ver")).resolves.toBe(persona);
  });

  it("si la vista no pide permiso, devuelve la persona sin comprobar ninguno", async () => {
    const persona = personaCon();
    darPersona(persona);
    await expect(exigirVista(vista(), null)).resolves.toBe(persona);
  });
});
