import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";
import { opcionesDelCms } from "@/lib/cms";

/**
 * Lo que la configuración de Next le cierra al sitio de Axs antes de que `/alta/**` exista: ninguna otra página puede enmarcarlo (D59),
 * el navegador no manda la dirección como referente y el servidor no la escribe en su registro (D54).
 */

describe("las cabeceras de /alta/**", () => {
  async function cabecerasDe(source: string): Promise<Record<string, string>> {
    const reglas = (await nextConfig.headers?.()) ?? [];
    const regla = reglas.find((candidata) => candidata.source === source);
    expect(regla, `una regla para ${source}`).toBeDefined();
    return Object.fromEntries(regla!.headers.map(({ key, value }) => [key, value]));
  }

  it("las respuestas de /alta/** llevan Referrer-Policy no-referrer (D59); la política de contenido la pone proxy.ts, en cada pedido", async () => {
    const cabeceras = await cabecerasDe("/alta/:path*");

    expect(cabeceras["Referrer-Policy"]).toBe("no-referrer");
    // Dos reglas para la misma cabecera se pisarían: la política vive en un solo lugar.
    expect(cabeceras["Content-Security-Policy"]).toBeUndefined();
  });

  it("las páginas de debajo de /alta no se indexan: X-Robots-Tag noindex, nofollow, sin tocar /alta sola", async () => {
    const cabeceras = await cabecerasDe("/alta/:path+");

    expect(cabeceras["X-Robots-Tag"]).toBe("noindex, nofollow");
    // `/alta` sola es la puerta de entrada y se indexa: ninguna de las reglas le pone `X-Robots-Tag`.
    expect((await cabecerasDe("/alta/:path*"))["X-Robots-Tag"]).toBeUndefined();
  });

  it("ninguna otra regla toca el resto del sitio", async () => {
    const reglas = (await nextConfig.headers?.()) ?? [];

    expect(reglas.map(({ source }) => source)).toEqual(["/alta/:path*", "/alta/:path+"]);
  });
});

describe("el registro de pedidos del servidor de desarrollo", () => {
  const ignora = (direccion: string): boolean => {
    const incomingRequests = nextConfig.logging === false ? undefined : nextConfig.logging?.incomingRequests;
    if (incomingRequests === undefined || incomingRequests === true) return false;
    if (incomingRequests === false) return true;
    return (incomingRequests.ignore ?? []).some((patron) => patron.test(direccion));
  };

  it("no escribe /alta/<clave>, /alta/abrir/<clave> ni /alta/listo/<referencia>, con su query string", () => {
    expect(ignora("/alta/abrir/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).toBe(true);
    expect(ignora("/alta/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA?periodicidad=anual")).toBe(true);
    expect(ignora("/alta/listo/abcdefghijklmnopqrstuvwx")).toBe(true);
  });

  it("el resto de los pedidos sigue registrándose, /alta incluida", () => {
    expect(ignora("/")).toBe(false);
    expect(ignora("/alta")).toBe(false);
    expect(ignora("/alta?plan=generico&rubro=perfumes")).toBe(false);
    expect(ignora("/legales/arrepentimiento")).toBe(false);
  });
});

describe("la configuración del sitio", () => {
  it("el 404 propio está encendido y los paquetes compartidos se transpilan", () => {
    expect(nextConfig.experimental?.globalNotFound).toBe(true);
    expect(nextConfig.transpilePackages).toEqual(["@axs/cms-client", "@axs/secciones"]);
  });
});

describe("las opciones del CMS", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("en el servidor sale de URL_DEL_CMS; sin ella, de NEXT_PUBLIC_URL_DEL_CMS", () => {
    vi.stubEnv("URL_DEL_CMS", "http://cms.interno:3101");
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "https://cms.axs.example");
    expect(opcionesDelCms()).toEqual({ baseUrl: "http://cms.interno:3101" });

    vi.stubEnv("URL_DEL_CMS", "");
    expect(opcionesDelCms()).toEqual({ baseUrl: "https://cms.axs.example" });
  });

  it("en desarrollo, sin ninguna variable, apunta al CMS local en el puerto 3101", () => {
    vi.stubEnv("URL_DEL_CMS", "");
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "");
    vi.stubEnv("NODE_ENV", "development");

    expect(opcionesDelCms()).toEqual({ baseUrl: "http://localhost:3101" });
  });

  it("en producción, sin ninguna variable, se niega a adivinar la dirección", () => {
    vi.stubEnv("URL_DEL_CMS", "");
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "");
    vi.stubEnv("NODE_ENV", "production");

    expect(() => opcionesDelCms()).toThrow(/URL_DEL_CMS/);
  });
});
