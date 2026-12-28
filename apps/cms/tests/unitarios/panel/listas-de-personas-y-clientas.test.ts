import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ClientaDeLaLista, PersonaDeLaLista } from "@/panel/datos/personasYClientas";
import { CLAVE_DE_PREFERENCIA_DEL_ESPACIO } from "@/panel/eleccionDelEspacio";
import { entrarAlEspacio, FilaDeClienta } from "@/panel/vistas/FilaDeClienta";
import { ListaDePersonas } from "@/panel/vistas/ListaDePersonas";

/**
 * Lo que dibujan las filas de personas y de clientas. Sin navegador: los ganchos de Payload y de Next se
 * simulan y se mira el HTML. Elegir una clienta guarda la preferencia del espacio y después va al inicio.
 */

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }) }));
vi.mock("@payloadcms/ui", () => ({ useConfig: () => ({ config: { routes: { api: "/api", admin: "/admin" } } }) }));

const SABRINA: PersonaDeLaLista = {
  id: 7,
  nombre: "Sabrina",
  correo: "sabrina@ejemplo.com",
  perfiles: ["Dueña"],
  clientas: ["Sabrina Báez"],
  todasLasClientas: false,
  esVos: true,
};
const LUCIA: PersonaDeLaLista = { ...SABRINA, id: 8, nombre: "Lucía", correo: "lucia@ejemplo.com", perfiles: ["Editora"], esVos: false };

describe("ListaDePersonas", () => {
  it("cada persona enlaza a su ficha, con la inicial de su nombre", () => {
    const html = renderToStaticMarkup(createElement(ListaDePersonas, { personas: [SABRINA, LUCIA], rutaDelAdmin: "/admin", mostrarClientas: false }));

    expect(html).toContain('href="/admin/collections/usuarios/7"');
    expect(html).toContain('href="/admin/collections/usuarios/8"');
    expect(html).toContain(">S</span>");
    expect(html).toContain(">L</span>");
  });

  it("marca con «(vos)» solo a la propia persona", () => {
    const html = renderToStaticMarkup(createElement(ListaDePersonas, { personas: [SABRINA, LUCIA], rutaDelAdmin: "/admin", mostrarClientas: false }));

    expect(html.match(/\(vos\)/g)).toHaveLength(1);
    expect(html.indexOf("(vos)")).toBeLessThan(html.indexOf("Lucía"));
  });

  it("dice los perfiles y, si se pide, las clientas", () => {
    const sin = renderToStaticMarkup(createElement(ListaDePersonas, { personas: [LUCIA], rutaDelAdmin: "/admin", mostrarClientas: false }));
    const con = renderToStaticMarkup(createElement(ListaDePersonas, { personas: [LUCIA], rutaDelAdmin: "/admin", mostrarClientas: true }));

    expect(sin).toContain(">Editora<");
    expect(con).toContain(">Editora, Sabrina Báez<");
  });

  it("sin personas dice que no hay ninguna", () => {
    const html = renderToStaticMarkup(createElement(ListaDePersonas, { personas: [], rutaDelAdmin: "/admin", mostrarClientas: false }));

    expect(html).toContain("Todavía no hay personas en este equipo.");
    expect(html).not.toContain("<ul");
  });
});

describe("FilaDeClienta", () => {
  const ACTIVA: ClientaDeLaLista = { id: 3, nombre: "Sabrina Báez", dominio: "sabrinabaez.com", activa: true, sinSuscripcion: false };

  it("dice el nombre, el dominio y si está activa, en un botón", () => {
    const html = renderToStaticMarkup(createElement(FilaDeClienta, { clienta: ACTIVA, rutaDelAdmin: "/admin" }));

    expect(html).toContain("<button");
    expect(html).toContain("Sabrina Báez");
    expect(html).toContain("sabrinabaez.com");
    expect(html).toContain("Activa");
  });

  it("una clienta en pausa dice «En pausa», y sin dominio dice «Sin dominio»", () => {
    const html = renderToStaticMarkup(
      createElement(FilaDeClienta, { clienta: { ...ACTIVA, dominio: null, activa: false }, rutaDelAdmin: "/admin" }),
    );

    expect(html).toContain("En pausa");
    expect(html).not.toContain(">Activa<");
    expect(html).toContain("Sin dominio");
  });

  it("un cliente sin suscripción lo dice en su fila («Sin suscripción», D57); uno con suscripción no", () => {
    const sin = renderToStaticMarkup(createElement(FilaDeClienta, { clienta: { ...ACTIVA, sinSuscripcion: true }, rutaDelAdmin: "/admin" }));
    const con = renderToStaticMarkup(createElement(FilaDeClienta, { clienta: ACTIVA, rutaDelAdmin: "/admin" }));

    expect(sin).toContain(">Sin suscripción<");
    expect(sin).toContain("Sabrina Báez, Activa, Sin suscripción");
    expect(con).not.toContain("Sin suscripción");
  });

  it("entrar guarda la preferencia del espacio con la clienta y después va al inicio del panel", async () => {
    const llamadas: string[] = [];
    const pedir = vi.fn(async () => {
      llamadas.push("guardar");
      return new Response("{}", { status: 200 });
    });
    const ir = vi.fn(() => {
      llamadas.push("ir");
    });

    await entrarAlEspacio({ rutaDeLaApi: "/api", rutaDelAdmin: "/admin", ir, pedir }, ACTIVA);

    expect(pedir).toHaveBeenCalledWith(
      `/api/payload-preferences/${CLAVE_DE_PREFERENCIA_DEL_ESPACIO}`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ value: { tipo: "clienta", clienta: 3 } }) }),
    );
    expect(ir).toHaveBeenCalledWith("/admin");
    expect(llamadas).toEqual(["guardar", "ir"]);
  });

  it("si el servidor rechaza el cambio de espacio, no va al inicio y lo dice", async () => {
    const ir = vi.fn();

    const resultado = await entrarAlEspacio(
      { rutaDeLaApi: "/api", rutaDelAdmin: "/admin", ir, pedir: async () => new Response("{}", { status: 403 }) },
      ACTIVA,
    );

    expect(ir).not.toHaveBeenCalled();
    expect(resultado).toBe(false);
  });

  it("sin red, tampoco", async () => {
    const ir = vi.fn();

    const resultado = await entrarAlEspacio(
      {
        rutaDeLaApi: "/api",
        rutaDelAdmin: "/admin",
        ir,
        pedir: () => Promise.reject(new TypeError("Failed to fetch")),
      },
      ACTIVA,
    );

    expect(ir).not.toHaveBeenCalled();
    expect(resultado).toBe(false);
  });
});
