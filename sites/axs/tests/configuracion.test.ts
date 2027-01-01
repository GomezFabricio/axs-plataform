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

  it("ninguna otra regla toca el resto del sitio, salvo la del marco", async () => {
    const reglas = (await nextConfig.headers?.()) ?? [];

    expect(reglas.map(({ source }) => source)).toEqual(["/alta/:path*", "/alta/:path+", FUENTE_DEL_MARCO]);
  });
});

/**
 * La regla estática del marco: todo menos `/alta` y `/vista-previa` y lo que cuelga de ellas, que ponen su propia política desde `proxy.ts`.
 * La negación es por tramo, no por prefijo: `/altair` no es de `/alta` y también se queda sin marco.
 */
const FUENTE_DEL_MARCO = "/((?!(?:alta|vista-previa)(?:/|$)).*)";

describe("el marco de las páginas de la vidriera (M1)", () => {
  async function reglaDelMarco() {
    const reglas = (await nextConfig.headers?.()) ?? [];
    return reglas.find((regla) => regla.source === FUENTE_DEL_MARCO);
  }

  /** Lo que Next hace con `source`: la expresión anclada a la ruta entera. */
  function alcanza(direccion: string): boolean {
    return new RegExp(`^${FUENTE_DEL_MARCO}$`).test(direccion);
  }

  it("ninguna página de la vidriera se deja enmarcar: frame-ancestors 'none'", async () => {
    const regla = await reglaDelMarco();

    expect(regla, "una regla para el resto del sitio").toBeDefined();
    expect(Object.fromEntries(regla!.headers.map(({ key, value }) => [key, value]))).toEqual({
      "Content-Security-Policy": "frame-ancestors 'none'",
    });
    for (const direccion of ["/", "/planes", "/a-medida", "/contacto", "/legales/arrepentimiento", "/rubros/perfumes"]) {
      expect(alcanza(direccion), direccion).toBe(true);
    }
  });

  it("no alcanza a /alta ni a /vista-previa: dos políticas se combinarían y la más estricta taparía la vista previa del panel", () => {
    for (const direccion of ["/alta", "/alta/AAAA", "/alta/listo/abc", "/vista-previa", "/vista-previa/en-vivo"]) {
      expect(alcanza(direccion), direccion).toBe(false);
    }
  });

  it("la negación es por tramo: una ruta que solo empieza igual, como /altair o /vista-previa-x, también lleva el marco", async () => {
    expect(await reglaDelMarco(), "la regla del marco de la configuración").toBeDefined();
    for (const direccion of ["/altair", "/altair/x", "/alta-baja", "/vista-previa-x", "/vista-previas/en-vivo"]) {
      expect(alcanza(direccion), direccion).toBe(true);
    }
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

  it("tampoco escribe /vista-previa?token= ni /vista-previa/en-vivo?token= (M2, el mismo criterio que D54)", () => {
    expect(ignora("/vista-previa?token=eyJhbGciOiJIUzI1NiJ9.abc")).toBe(true);
    expect(ignora("/vista-previa/en-vivo?token=eyJhbGciOiJIUzI1NiJ9.abc")).toBe(true);
  });

  it("el resto de los pedidos sigue registrándose, /alta incluida", () => {
    expect(ignora("/")).toBe(false);
    expect(ignora("/alta")).toBe(false);
    expect(ignora("/alta?plan=generico&rubro=perfumes")).toBe(false);
    expect(ignora("/legales/arrepentimiento")).toBe(false);
    // Sin query string no hay token que esconder.
    expect(ignora("/vista-previa")).toBe(false);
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

describe("las imágenes del CMS (D42)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  /** La configuración tal como la arma Next al construir, con estas variables. */
  async function configuracionCon(variables: Record<string, string>): Promise<typeof nextConfig> {
    for (const [nombre, valor] of Object.entries(variables)) vi.stubEnv(nombre, valor);
    vi.resetModules();
    return (await import("../next.config")).default;
  }

  it("next.config.ts tiene remotePatterns con el origen del CMS de producción y el de desarrollo, y no tiene unoptimized", async () => {
    const configuracion = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "https://cms.axs.example", NODE_ENV: "development" });

    expect(configuracion.images?.unoptimized).toBeUndefined();
    expect(configuracion.images?.remotePatterns).toEqual([
      { protocol: "https", hostname: "cms.axs.example", port: "", pathname: "/api/medios/file/**" },
      { protocol: "http", hostname: "localhost", port: "3101", pathname: "/api/medios/file/**" },
    ]);
  });

  it("en desarrollo deja optimizar las fotos del CMS local; en producción, no (Next 16 bloquea las direcciones locales)", async () => {
    expect((await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "https://cms.axs.example", NODE_ENV: "development" })).images?.dangerouslyAllowLocalIP).toBe(true);

    const produccion = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "https://cms.axs.example", NODE_ENV: "production" });
    expect(produccion.images?.dangerouslyAllowLocalIP).toBe(false);
    // En producción solo el CMS de producción: el local no entra.
    expect(produccion.images?.remotePatterns).toEqual([{ protocol: "https", hostname: "cms.axs.example", port: "", pathname: "/api/medios/file/**" }]);
  });

  it("en producción, con el CMS local y sin la señal de las mediciones, el permiso queda apagado", async () => {
    const copia = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "http://localhost:3101", NODE_ENV: "production", OPTIMIZAR_FOTOS_DEL_CMS_LOCAL: "" });

    expect(copia.images?.dangerouslyAllowLocalIP).toBe(false);
  });

  it("una copia de medición lo enciende solo con OPTIMIZAR_FOTOS_DEL_CMS_LOCAL=1", async () => {
    const copia = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "http://localhost:3101", NODE_ENV: "production", OPTIMIZAR_FOTOS_DEL_CMS_LOCAL: "1" });
    expect(copia.images?.dangerouslyAllowLocalIP).toBe(true);
    expect(copia.images?.remotePatterns).toEqual([{ protocol: "http", hostname: "localhost", port: "3101", pathname: "/api/medios/file/**" }]);

    const otroValor = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "http://localhost:3101", NODE_ENV: "production", OPTIMIZAR_FOTOS_DEL_CMS_LOCAL: "true" });
    expect(otroValor.images?.dangerouslyAllowLocalIP).toBe(false);
  });

  it("con un NODE_ENV que no es development el permiso queda apagado y el CMS local no entra", async () => {
    for (const entorno of ["staging", "test", ""]) {
      const configuracion = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "https://cms.axs.example", NODE_ENV: entorno, OPTIMIZAR_FOTOS_DEL_CMS_LOCAL: "" });
      expect(configuracion.images?.dangerouslyAllowLocalIP, entorno).toBe(false);
      expect(configuracion.images?.remotePatterns, entorno).toEqual([{ protocol: "https", hostname: "cms.axs.example", port: "", pathname: "/api/medios/file/**" }]);
    }
  });

  it("el optimizador no sigue redirecciones: Next no vuelve a mirar remotePatterns en cada salto", async () => {
    for (const entorno of ["development", "production"]) {
      expect((await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "https://cms.axs.example", NODE_ENV: entorno })).images?.maximumRedirects, entorno).toBe(0);
    }
  });

  it("sin la dirección del CMS, o con una que no es una dirección, no se abre ningún origen de más", async () => {
    const sinDireccion = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "", NODE_ENV: "production" });
    expect(sinDireccion.images?.remotePatterns).toEqual([]);
    expect(sinDireccion.images?.dangerouslyAllowLocalIP).toBe(false);

    const rota = await configuracionCon({ NEXT_PUBLIC_URL_DEL_CMS: "cms sin esquema", NODE_ENV: "production" });
    expect(rota.images?.remotePatterns).toEqual([]);
  });
});
