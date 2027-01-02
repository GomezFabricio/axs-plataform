import { ErrorCms, SitioNoDisponible } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETA_NEUTRA, PALETA_SABRINA_ROSA } from "@axs/secciones/paletas";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * El ícono de la pestaña (`app/icon.ts`). Con el servicio disponible es la marca de siempre, la «S» sobre el rosa, byte por byte el
 * `app/icon.svg` fijo que reemplaza, así la pestaña se ve igual. Sin servicio (la página neutra, sección 18 del diseño de cobros y D12:
 * «sin marca de la clienta») es un cuadrado neutro, sin la inicial ni los colores del sitio.
 */

/** El `app/icon.svg` de antes, tal cual. */
const ICONO_DE_SIEMPRE = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="#D98BA0"/>
  <text x="32" y="44" text-anchor="middle" font-family="Georgia, serif" font-size="38" fill="#FCF9F8">S</text>
</svg>
`;

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
vi.mock("@axs/cms-client", async (importarOriginal) => ({ ...(await importarOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));

beforeEach(() => {
  cms.obtenerSitio.mockReset();
});

async function iconoServido(): Promise<{ tipo: string | null; cuerpo: string }> {
  const { default: icono } = await import("@/app/icon");
  const respuesta = await icono();
  return { tipo: respuesta.headers.get("Content-Type"), cuerpo: await respuesta.text() };
}

describe("el ícono del sitio", () => {
  it("con el servicio disponible es la marca de siempre, byte por byte", async () => {
    cms.obtenerSitio.mockResolvedValue(contenidoDeSabrina);
    const { tipo, cuerpo } = await iconoServido();

    expect(tipo).toBe("image/svg+xml");
    expect(cuerpo).toBe(ICONO_DE_SIEMPRE);
    expect(cms.obtenerSitio).toHaveBeenCalledWith("sabrina");
  });

  it("la marca son el acento y el fondo de la Rosa, la paleta con que nació", () => {
    expect(PALETA_SABRINA_ROSA.acento).toBe("#D98BA0");
    expect(PALETA_SABRINA_ROSA.fondo).toBe("#FCF9F8");
  });

  it("sin servicio es neutro: sin la inicial ni los colores del sitio", async () => {
    cms.obtenerSitio.mockRejectedValue(new SitioNoDisponible("Este sitio no está disponible por ahora."));
    const { tipo, cuerpo } = await iconoServido();

    expect(tipo).toBe("image/svg+xml");
    expect(cuerpo).toContain(`fill="${PALETA_NEUTRA.acentoSuave}"`);
    expect(cuerpo).not.toContain("<text");
    expect(cuerpo).not.toContain(PALETA_SABRINA_ROSA.acento);
    expect(cuerpo).not.toContain(PALETA_SABRINA_ROSA.fondo);
  });

  it("si el CMS no responde, la pestaña no falla: dibuja la marca de siempre", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));

    expect((await iconoServido()).cuerpo).toBe(ICONO_DE_SIEMPRE);
  });

  it("declara el tipo y el tamaño de la imagen para la etiqueta de la pestaña", async () => {
    const icono = await import("@/app/icon");

    expect(icono.contentType).toBe("image/svg+xml");
    expect(icono.size).toEqual({ width: 64, height: 64 });
  });
});
