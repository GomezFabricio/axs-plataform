import type { MetadataRoute } from "next";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * `robots.txt` de la vidriera (tarea 12, sección 16 del diseño, D44 y D50): sin `INDEXAR_SITIO_DE_AXS=1` y una dirección válida en
 * `URL_DEL_SITIO_DE_AXS`, no se indexa nada (la copia de prueba también tiene la dirección, Foco 11); con las dos, todo menos la vista previa,
 * con el mapa del sitio. `/alta/**` no se bloquea: el 6 la marca `noindex` y un `Disallow` impediría que los buscadores lo lean.
 */

type Robots = { default: () => MetadataRoute.Robots | Promise<MetadataRoute.Robots>; dynamic?: string };

async function robots(): Promise<MetadataRoute.Robots> {
  return (await (await import("@/app/robots")) as Robots).default();
}

const NADA = { rules: { userAgent: "*", disallow: "/" } };

function bloqueadas(reglas: MetadataRoute.Robots["rules"]): string[] {
  return [reglas].flat().flatMap((regla) => [regla.disallow ?? []].flat());
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("robots", () => {
  it("robots sin INDEXAR_SITIO_DE_AXS no deja indexar nada aunque URL_DEL_SITIO_DE_AXS exista", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "");

    expect(await robots()).toEqual(NADA);
    // Un valor que no es «1» tampoco enciende la señal.
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "true");
    expect(await robots()).toEqual(NADA);
  });

  it("con la señal y sin la dirección, o con una dirección que no vale, tampoco", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    expect(await robots()).toEqual(NADA);

    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "http://axs.com.ar");
    expect(await robots()).toEqual(NADA);
  });

  it("con las dos no bloquea /alta/ y bloquea solo la vista previa, con el mapa", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const respuesta = await robots();

    expect(respuesta.rules).toEqual({ userAgent: "*", allow: "/", disallow: "/vista-previa" });
    expect(bloqueadas(respuesta.rules).filter((camino) => camino.startsWith("/alta"))).toEqual([]);
    expect(respuesta.sitemap).toBe("https://axs.com.ar/sitemap.xml");
  });

  it("se arma en cada pedido: la señal y la dirección son las del servidor que corre, no las del build (D50)", async () => {
    expect(((await import("@/app/robots")) as Robots).dynamic).toBe("force-dynamic");
  });
});
