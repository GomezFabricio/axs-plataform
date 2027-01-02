import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `app/robots.ts` y `app/sitemap.ts` (sección 19 del diseño): mientras el cliente no tiene dominio, el sitio dice «no indexar». Con
 * dirección, `robots` deja pasar a todos y apunta al mapa.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
vi.mock("@axs/cms-client", async (importarOriginal) => ({ ...(await importarOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));

const sinDominio = contenidoDeDecants;
const conDominio = { ...contenidoDeDecants, ajustes: { ...contenidoDeDecants.ajustes, urlDelSitio: "https://decants.example.test" } };

beforeEach(() => cms.obtenerSitio.mockReset());

describe("robots", () => {
  it("sin dominio, dice no indexar y no apunta a ningún mapa", async () => {
    cms.obtenerSitio.mockResolvedValue(sinDominio);
    const { default: robots } = await import("@/app/robots");
    const reglas = await robots();

    expect(reglas.rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(reglas.sitemap).toBeUndefined();
    expect(cms.obtenerSitio).toHaveBeenCalledWith("decants");
  });

  it("con dominio, deja pasar a todos y apunta al mapa del sitio", async () => {
    cms.obtenerSitio.mockResolvedValue(conDominio);
    const { default: robots } = await import("@/app/robots");
    const reglas = await robots();

    expect(reglas.rules).toEqual({ userAgent: "*", allow: "/" });
    expect(reglas.sitemap).toBe("https://decants.example.test/sitemap.xml");
  });
});

describe("el mapa del sitio", () => {
  it("sin dominio no lista nada y con dominio lista la portada", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    cms.obtenerSitio.mockResolvedValue(sinDominio);
    expect(await sitemap()).toEqual([]);

    cms.obtenerSitio.mockResolvedValue(conDominio);
    expect(await sitemap()).toEqual([{ url: "https://decants.example.test", changeFrequency: "monthly", priority: 1 }]);
  });
});
