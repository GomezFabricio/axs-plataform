import { ErrorCms, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeRocio, contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * La vista previa del borrador en la aplicación genérica (tarea 9, foco 2 del plan). Copia a sabiendas los tests de la de Sabrina
 * (`sites/influencers/sabrina/tests/vistaPrevia.test.ts`, DP16): `GET /vista-previa?token=` le pregunta al CMS si el token vale
 * para el slug del host y solo entonces enciende el modo borrador de Next y guarda el token en una cookie; en modo borrador,
 * `contenidoParaMostrar(slug)` pide con el token de la cookie. El sitio no decide nada de lo que el token permite: el CMS lo hace
 * cada vez. A eso se suma lo que es de la aplicación genérica: cada host es un sitio, así que nada acepta ni lleva a otro.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn() }));
const next = vi.hoisted(() => ({
  encender: vi.fn(),
  apagar: vi.fn(),
  ponerCookie: vi.fn(),
  borrarCookie: vi.fn(),
  cookieDe: vi.fn(),
  modoBorrador: { isEnabled: false },
  redirigir: vi.fn((direccion: string): never => {
    throw new Error(`REDIRIGE:${direccion}`);
  }),
}));

vi.mock("@axs/cms-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@axs/cms-client")>()), obtenerSitio: cms.obtenerSitio }));
vi.mock("next/headers", () => ({
  draftMode: async () => ({ get isEnabled() { return next.modoBorrador.isEnabled; }, enable: next.encender, disable: next.apagar }),
  cookies: async () => ({ get: next.cookieDe, set: next.ponerCookie, delete: next.borrarCookie }),
}));
vi.mock("next/navigation", () => ({ redirect: next.redirigir }));

const AHORA = new Date("2026-12-17T12:00:00.000Z");
const SLUG = "rocio-villalba";

/** Un token con la forma del del CMS: datos en base64url, un punto y la firma (el sitio no la lee). */
function tokenQueVence(vence: number): string {
  return `${Buffer.from(JSON.stringify({ sitio: 1, persona: 2, vence })).toString("base64url")}.firma`;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(AHORA);
  next.modoBorrador.isEnabled = false;
  next.cookieDe.mockReturnValue(undefined);
  cms.obtenerSitio.mockResolvedValue(contenidoDeRocio);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

/** A dónde redirige `/vista-previa` con ese token en el sitio de ese slug. */
async function entrarCon(token: string | null, slug = SLUG): Promise<string> {
  const { GET } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/route");
  const direccion = token === null ? "http://sitio.test/vista-previa" : `http://sitio.test/vista-previa?token=${encodeURIComponent(token)}`;
  try {
    await GET(new Request(direccion), { params: Promise.resolve({ slug }) });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "";
    if (mensaje.startsWith("REDIRIGE:")) return mensaje.slice("REDIRIGE:".length);
    throw error;
  }
  throw new Error("La ruta no redirigió");
}

describe("GET /vista-previa", () => {
  it("un token aceptado enciende el modo borrador para ese slug", async () => {
    const token = tokenQueVence(AHORA.getTime() + 10 * 60_000);

    const destino = await entrarCon(token);

    expect(destino).toBe("/");
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
    expect(cms.obtenerSitio).toHaveBeenCalledWith(SLUG, { tokenDeVistaPrevia: token });
    expect(next.encender).toHaveBeenCalledTimes(1);
    expect(next.ponerCookie).toHaveBeenCalledTimes(1);
    expect(next.ponerCookie).toHaveBeenCalledWith("vista-previa", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 600,
    });
  });

  it("la cookie no tiene Domain: es del host del sitio y de ningún otro", async () => {
    await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    const opciones = next.ponerCookie.mock.calls[0]![2] as Record<string, unknown>;
    expect(Object.keys(opciones)).not.toContain("domain");
    expect(Object.keys(opciones).sort()).toEqual(["httpOnly", "maxAge", "path", "sameSite", "secure"]);
  });

  it("la cookie vive lo que le queda al token, nunca más de lo que vive uno", async () => {
    await entrarCon(tokenQueVence(AHORA.getTime() + 90_000));
    expect(next.ponerCookie.mock.calls[0]![2]).toMatchObject({ maxAge: 90 });

    next.ponerCookie.mockClear();
    // Un token con un vencimiento lejano que el CMS aceptó: la cookie no pasa del tope.
    await entrarCon(tokenQueVence(AHORA.getTime() + 30 * 24 * 3_600_000));
    expect(next.ponerCookie.mock.calls[0]![2]).toMatchObject({ maxAge: 24 * 3600 });
  });

  it("la cookie es segura en producción", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(next.ponerCookie.mock.calls[0]![2]).toMatchObject({ secure: true, httpOnly: true, sameSite: "lax" });
  });

  it("un token de otro sitio no enciende nada (el CMS responde 401) y lleva a la página de la vista previa que no está, no a lo publicado", async () => {
    // El token es de otro sitio: el CMS no lo acepta para este slug.
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    const destino = await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(destino).toBe("/vista-previa/no-disponible");
    expect(next.encender).not.toHaveBeenCalled();
    expect(next.ponerCookie).not.toHaveBeenCalled();
    // No miró lo publicado: la única pregunta al CMS fue con el token.
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
    expect(cms.obtenerSitio.mock.calls[0]![1]).toHaveProperty("tokenDeVistaPrevia");
  });

  it("le pregunta al CMS por el slug del host, no por otro: el token no elige el sitio", async () => {
    await entrarCon(tokenQueVence(AHORA.getTime() + 600_000), "beto");

    expect(cms.obtenerSitio.mock.calls.map((llamada) => llamada[0])).toEqual(["beto"]);
  });

  it("un rechazo apaga el modo borrador y borra la cookie que hubiera: no queda una vista previa vieja abierta", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(next.apagar).toHaveBeenCalledTimes(1);
    expect(next.borrarCookie).toHaveBeenCalledWith("vista-previa");
  });

  it("si el CMS no responde tampoco enciende nada: lleva a la misma página", async () => {
    cms.obtenerSitio.mockRejectedValue(new TypeError("fetch failed"));

    expect(await entrarCon(tokenQueVence(AHORA.getTime() + 600_000))).toBe("/vista-previa/no-disponible");
    expect(next.encender).not.toHaveBeenCalled();
    expect(next.ponerCookie).not.toHaveBeenCalled();
  });

  describe("lo que no se pudo preguntar queda en el registro, sin el token ni datos del cliente (M8 de la tarea 9)", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("una falla que no es del token (el CMS caído, un 500, un contrato que no cumple) se registra con su tipo y su estado", async () => {
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const token = tokenQueVence(AHORA.getTime() + 600_000);

      cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));
      expect(await entrarCon(token)).toBe("/vista-previa/no-disponible");
      cms.obtenerSitio.mockRejectedValue(new TypeError("fetch failed"));
      expect(await entrarCon(token)).toBe("/vista-previa/no-disponible");

      expect(registro).toHaveBeenCalledTimes(2);
      expect(String(registro.mock.calls[0]![0])).toMatch(/ErrorCms.*500/);
      expect(String(registro.mock.calls[1]![0])).toContain("TypeError");
    });

    it("lo registrado no lleva el token ni el mensaje del error, que puede traer lo que el cliente escribió", async () => {
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const token = tokenQueVence(AHORA.getTime() + 600_000);
      cms.obtenerSitio.mockRejectedValue(new Error(`Falló con ${token} y el nombre «Rocío Villalba»`));

      await entrarCon(token);

      const registrado = registro.mock.calls.flat().map(String).join("\n");
      expect(registrado).not.toContain(token);
      expect(registrado).not.toContain(token.split(".")[0]!);
      expect(registrado).not.toContain("Rocío");
      expect(registrado).not.toContain("Falló");
    });

    it("un token que el CMS no acepta (401), un sitio que no existe (404) o uno a medida son lo esperable: no se registra", async () => {
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const token = tokenQueVence(AHORA.getTime() + 600_000);

      for (const estado of [401, 404]) {
        cms.obtenerSitio.mockRejectedValue(new ErrorCms(estado, "No se pudo obtener el sitio"));
        expect(await entrarCon(token)).toBe("/vista-previa/no-disponible");
      }
      cms.obtenerSitio.mockResolvedValue(contenidoDeSabrina);
      expect(await entrarCon(token, "sabrina")).toBe("/vista-previa/no-disponible");
      expect(await entrarCon(null)).toBe("/vista-previa/no-disponible");

      expect(registro).not.toHaveBeenCalled();
    });

    it("un token que sí vale no registra nada", async () => {
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);

      expect(await entrarCon(tokenQueVence(AHORA.getTime() + 600_000))).toBe("/");

      expect(registro).not.toHaveBeenCalled();
    });
  });

  it("sin token, con uno vacío o enorme no le pregunta al CMS ni enciende nada: la misma página", async () => {
    for (const token of [null, "", "x".repeat(2000)]) {
      expect(await entrarCon(token)).toBe("/vista-previa/no-disponible");
    }

    expect(cms.obtenerSitio).not.toHaveBeenCalled();
    expect(next.encender).not.toHaveBeenCalled();
    expect(next.ponerCookie).not.toHaveBeenCalled();
  });

  it("un sitio de un molde a medida no se abre acá: el CMS acepta el token, pero la aplicación no lo dibuja", async () => {
    cms.obtenerSitio.mockResolvedValue(contenidoDeSabrina);

    expect(await entrarCon(tokenQueVence(AHORA.getTime() + 600_000), "sabrina")).toBe("/vista-previa/no-disponible");
    expect(next.encender).not.toHaveBeenCalled();
    expect(next.ponerCookie).not.toHaveBeenCalled();
  });

  it("uno que el CMS acepta no apaga ni borra nada", async () => {
    await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(next.apagar).not.toHaveBeenCalled();
    expect(next.borrarCookie).not.toHaveBeenCalled();
  });

  it("un token que el CMS acepta pero cuyo vencimiento no se puede leer guarda la cookie por 10 minutos", async () => {
    await entrarCon("no-es-base64.firma");

    expect(next.ponerCookie.mock.calls[0]![2]).toMatchObject({ maxAge: 600 });
  });

  it("ninguna redirección lleva a /s/: solo a la portada o a las dos páginas públicas de la vista previa", async () => {
    const token = tokenQueVence(AHORA.getTime() + 600_000);
    cms.obtenerSitio.mockImplementation(async (_slug: string, opciones?: { tokenDeVistaPrevia?: string }) => {
      if (opciones?.tokenDeVistaPrevia === "rechazado") throw new ErrorCms(401, "No se pudo obtener el sitio");
      return contenidoDeRocio;
    });
    const { GET } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/route");
    const destinos: string[] = [];
    const pedidos = [
      `http://sitio.test/vista-previa?token=${encodeURIComponent(token)}&siguiente=https://otro.test&slug=ana`,
      "http://sitio.test/vista-previa?token=rechazado",
      "http://sitio.test/vista-previa",
    ];
    for (const direccion of pedidos) {
      await GET(new Request(direccion), { params: Promise.resolve({ slug: SLUG }) }).catch((error: Error) => destinos.push(error.message.replace("REDIRIGE:", "")));
    }
    await (await import("@/app/(vista-previa)/s/[slug]/vista-previa/cerrar/route")).GET().catch((error: Error) => destinos.push(error.message.replace("REDIRIGE:", "")));

    expect(destinos).toEqual(["/", "/vista-previa/no-disponible", "/vista-previa/no-disponible", "/vista-previa/no-disponible"]);
    expect(destinos.some((destino) => destino.startsWith("/s/"))).toBe(false);
  });
});

describe("GET /vista-previa/cerrar", () => {
  it("apaga el modo borrador, borra la cookie y lleva a la página que explica que la vista previa venció", async () => {
    next.modoBorrador.isEnabled = true;
    const { GET } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/cerrar/route");

    await expect(GET()).rejects.toThrow("REDIRIGE:/vista-previa/no-disponible");

    expect(next.apagar).toHaveBeenCalledTimes(1);
    expect(next.borrarCookie).toHaveBeenCalledWith("vista-previa");
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });
});

describe("contenidoParaMostrar", () => {
  it("sin modo borrador pide lo publicado del slug, sin token, y no lee la cookie", async () => {
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    const contenido = await contenidoParaMostrar(SLUG);

    expect(contenido).toBe(contenidoDeRocio);
    expect(cms.obtenerSitio).toHaveBeenCalledWith(SLUG);
    expect(next.cookieDe).not.toHaveBeenCalled();
  });

  it("en modo borrador pide con el token de la cookie, para el slug que le dan", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await contenidoParaMostrar("beto");

    expect(next.cookieDe).toHaveBeenCalledWith("vista-previa");
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
    expect(cms.obtenerSitio).toHaveBeenCalledWith("beto", { tokenDeVistaPrevia: "el-token" });
  });

  it("en modo borrador sin cookie (la cookie venció con el token) no dibuja lo publicado: lleva a cerrar la vista previa", async () => {
    next.modoBorrador.isEnabled = true;
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await expect(contenidoParaMostrar(SLUG)).rejects.toThrow("REDIRIGE:/vista-previa/cerrar");
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("si el CMS dice que el token ya no vale (o es de otro sitio), no dibuja lo publicado en nombre del borrador: lleva a cerrar la vista previa", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "vencido" });
    const publicado: ContenidoDeSitio = { ...contenidoDeRocio, slug: "publicado" };
    cms.obtenerSitio.mockImplementation(async (_slug: string, opciones?: { tokenDeVistaPrevia?: string }) => {
      if (opciones?.tokenDeVistaPrevia !== undefined) throw new ErrorCms(401, "No se pudo obtener el sitio");
      return publicado;
    });
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await expect(contenidoParaMostrar(SLUG)).rejects.toThrow("REDIRIGE:/vista-previa/cerrar");
    // Ni siquiera lo pidió: lo publicado no se mira desde el modo borrador.
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
  });

  it("cualquier otro error del CMS no se disfraza de lo publicado", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    // Falla solo el pedido del borrador: lo publicado responde, y aun así el error no se tapa con eso.
    cms.obtenerSitio.mockImplementation(async (_slug: string, opciones?: { tokenDeVistaPrevia?: string }) => {
      if (opciones?.tokenDeVistaPrevia !== undefined) throw new ErrorCms(500, "No se pudo obtener el sitio");
      return contenidoDeRocio;
    });
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await expect(contenidoParaMostrar(SLUG)).rejects.toThrow(ErrorCms);
  });
});

describe("sitioGenerico y sitioGenericoPublicado", () => {
  it("el borrador de un sitio que no existe da null, no un error", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(404, "No se pudo obtener el sitio"));
    const { sitioGenerico } = await import("@/lib/contenido");

    expect(await sitioGenerico(SLUG)).toBeNull();
  });

  it("lo que mira un buscador (robots.txt y el mapa) es siempre lo publicado, aunque el navegador tenga el modo borrador", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    const { sitioGenericoPublicado } = await import("@/lib/contenido");

    expect(await sitioGenericoPublicado(SLUG)).toBe(contenidoDeRocio);
    expect(cms.obtenerSitio).toHaveBeenCalledWith(SLUG);
    expect(next.cookieDe).not.toHaveBeenCalled();
  });
});
