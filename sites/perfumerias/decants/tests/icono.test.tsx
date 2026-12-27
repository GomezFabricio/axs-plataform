import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { PALETA_DECANTS_BOTELLA, PALETA_DECANTS_NOCHE } from "@axs/secciones/paletas";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * El ícono de la pestaña (`app/icon.tsx`, sección 14 del diseño): la gota sola, en el acento de la paleta sobre su fondo. No lleva la
 * inicial ni el nombre: no depende del nombre del negocio, que todavía no está decidido.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
const dibujado = vi.hoisted(() => ({ elemento: undefined as unknown, opciones: undefined as unknown }));

vi.mock("@axs/cms-client", async (importarOriginal) => ({ ...(await importarOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(elemento: unknown, opciones: unknown) {
      dibujado.elemento = elemento;
      dibujado.opciones = opciones;
    }
  },
}));

const conPaleta = (paleta: "decantsBotella" | "decantsNoche", nombre = contenidoDeDecants.ajustes.nombre) => ({
  ...contenidoDeDecants,
  ajustes: { ...contenidoDeDecants.ajustes, paleta, nombre },
});

beforeEach(() => cms.obtenerSitio.mockReset());

describe("el ícono del sitio", () => {
  it("es la gota en el acento sobre el fondo de la paleta, en PNG cuadrado", async () => {
    cms.obtenerSitio.mockResolvedValue(conPaleta("decantsBotella"));
    const icono = await import("@/app/icon");
    await icono.default();
    const json = JSON.stringify(dibujado.elemento);

    expect(icono.contentType).toBe("image/png");
    expect(icono.size.width).toBe(icono.size.height);
    expect(json).toContain(PALETA_DECANTS_BOTELLA.acento);
    expect(json).toContain(PALETA_DECANTS_BOTELLA.fondo);
  });

  it("toma los colores de la paleta que tiene el sitio", async () => {
    cms.obtenerSitio.mockResolvedValue(conPaleta("decantsNoche"));
    const icono = await import("@/app/icon");
    await icono.default();
    const json = JSON.stringify(dibujado.elemento);

    expect(json).toContain(PALETA_DECANTS_NOCHE.acento);
    expect(json).toContain(PALETA_DECANTS_NOCHE.fondo);
  });

  it("el ícono no usa el nombre ni escribe ninguna letra", async () => {
    cms.obtenerSitio.mockResolvedValue(conPaleta("decantsBotella", "Nombre Inconfundible"));
    const icono = await import("@/app/icon");
    await icono.default();
    const json = JSON.stringify(dibujado.elemento);

    expect(json).not.toContain("Nombre Inconfundible");
    expect(json).not.toContain("N");
    expect(json).not.toMatch(/"children":"[^"]+"/);
  });
});
