import type { AdminViewServerProps } from "payload";
import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClaveNueva } from "@/panel/vistas/ClaveNueva";
import { FormularioClaveNueva } from "@/panel/vistas/FormularioClaveNueva";
import { OlvidoDeClave } from "@/panel/vistas/OlvidoDeClave";
import { SinAcceso } from "@/panel/vistas/SinAcceso";
import { debeCambiarSuClave } from "@/permisos/persona";

/**
 * Las ramas de las tres vistas de la pantalla de la contraseña nueva que se deciden en el servidor: a
 * dónde va cada persona según tenga sesión y la marca de la provisoria, y qué se dibuja. Sin servidor:
 * `next/navigation` lanza como lo hace Next al redirigir, la marca la da una función simulada (el
 * motor la lee de la base) y se mira el árbol de elementos que devuelve cada vista.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));

vi.mock("@/permisos/persona", () => ({ debeCambiarSuClave: vi.fn(), resolverPersona: vi.fn() }));
vi.mock("@/claves/claveProvisoria", () => ({ LARGO_MINIMO_DE_CLAVE: 10 }));
vi.mock("@payloadcms/next/templates", () => ({ MinimalTemplate: () => null }));
vi.mock("@payloadcms/ui", () => ({ toast: { success: () => undefined } }));

/** Lo mínimo de `initPageResult` que leen las vistas: la sesión y las rutas de la configuración. */
function vista(user: unknown): AdminViewServerProps {
  return {
    initPageResult: {
      req: {
        user,
        payload: {
          config: {
            routes: { admin: "/admin", api: "/api" },
            admin: { user: "usuarios", routes: { login: "/login", logout: "/logout" } },
          },
        },
      },
    },
  } as unknown as AdminViewServerProps;
}

const CON_SESION = { id: 7 };

function conLaMarca(marca: boolean): void {
  vi.mocked(debeCambiarSuClave).mockResolvedValue(marca);
}

/** Todos los elementos del árbol, en orden. */
function elementos(nodo: ReactNode): ReactElement<{ children?: ReactNode; href?: string }>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode; href?: string }>;
  return [elemento, ...elementos(elemento.props.children)];
}

/** Todos los textos del árbol, juntos. */
function textos(nodo: ReactNode): string {
  if (Array.isArray(nodo)) return nodo.map(textos).join(" ");
  if (typeof nodo === "string" || typeof nodo === "number") return String(nodo);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return "";
  return textos((nodo as ReactElement<{ children?: ReactNode }>).props.children);
}

beforeEach(() => {
  vi.mocked(debeCambiarSuClave).mockReset();
});

describe("ClaveNueva", () => {
  it("sin sesión manda al ingreso", async () => {
    conLaMarca(true);
    await expect(ClaveNueva(vista(null))).rejects.toThrow("redirect:/admin/login");
  });

  it("con sesión y sin la marca manda al panel", async () => {
    conLaMarca(false);
    await expect(ClaveNueva(vista(CON_SESION))).rejects.toThrow("redirect:/admin");
  });

  it("con la marca dibuja el formulario, con las rutas del panel y el largo que exige el servidor", async () => {
    conLaMarca(true);
    const formulario = elementos(await ClaveNueva(vista(CON_SESION))).find((e) => e.type === FormularioClaveNueva);

    expect(formulario?.props).toMatchObject({
      destino: "/admin",
      largoMinimo: 10,
      rutaDeSalir: "/admin/logout",
      urlDelEndpoint: "/api/usuarios/clave-nueva",
    });
  });
});

describe("SinAcceso", () => {
  it("con la marca de la contraseña provisoria manda a elegir la nueva", async () => {
    conLaMarca(true);
    await expect(SinAcceso(vista(CON_SESION))).rejects.toThrow("redirect:/admin/clave-nueva");
  });

  it("sin la marca dibuja el mensaje y la única salida: Salir", async () => {
    conLaMarca(false);
    const arbol = await SinAcceso(vista(CON_SESION));

    expect(textos(arbol)).toContain("No tenés acceso a esta parte del panel.");
    expect(elementos(arbol).filter((e) => e.type === "a").map((e) => e.props.href)).toEqual(["/admin/logout"]);
    expect(textos(arbol)).not.toContain("Volver al inicio");
  });
});

describe("OlvidoDeClave", () => {
  it("con sesión manda al panel", () => {
    expect(() => OlvidoDeClave(vista(CON_SESION))).toThrow("redirect:/admin");
  });

  it("sin sesión dibuja el texto y el enlace al ingreso, sin formulario", () => {
    const arbol = OlvidoDeClave(vista(null));
    const etiquetas = elementos(arbol).map((e) => e.type);

    expect(textos(arbol)).toContain("Pedile a quien administra tu espacio que te restablezca la contraseña");
    expect(elementos(arbol).filter((e) => e.type === "a").map((e) => e.props.href)).toEqual(["/admin/login"]);
    expect(etiquetas).not.toContain("form");
    expect(etiquetas).not.toContain("input");
  });
});
