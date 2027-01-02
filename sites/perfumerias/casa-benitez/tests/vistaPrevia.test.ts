import { ErrorCms, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Copiado de `sites/influencers/sabrina/tests/vistaPrevia.test.ts` (D36), con el slug de la demo.
 *
 * La vista previa del borrador en el sitio (sección 10 del diseño). `GET /vista-previa?token=` le pregunta al CMS si
 * el token vale y solo entonces enciende el modo borrador de Next y guarda el token en una cookie; en modo borrador,
 * `contenidoParaMostrar` (lo que usan el layout y la página) pide con el token de la cookie. El sitio no decide nada
 * de lo que el token permite: el CMS lo hace cada vez.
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

/** Un token con la forma del del CMS: datos en base64url, un punto y la firma (el sitio no la lee). */
function tokenQueVence(vence: number): string {
  return `${Buffer.from(JSON.stringify({ sitio: 1, persona: 2, vence })).toString("base64url")}.firma`;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(AHORA);
  next.modoBorrador.isEnabled = false;
  next.cookieDe.mockReturnValue(undefined);
  cms.obtenerSitio.mockResolvedValue(contenidoDeCasaBenitez);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

async function entrarCon(token: string | null): Promise<string> {
  const { GET } = await import("@/app/(vista-previa)/vista-previa/route");
  const direccion = token === null ? "http://sitio.test/vista-previa" : `http://sitio.test/vista-previa?token=${encodeURIComponent(token)}`;
  try {
    await GET(new Request(direccion));
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "";
    if (mensaje.startsWith("REDIRIGE:")) return mensaje.slice("REDIRIGE:".length);
    throw error;
  }
  throw new Error("La ruta no redirigió");
}

describe("GET /vista-previa", () => {
  it("un token que el CMS acepta enciende el modo borrador y guarda la cookie", async () => {
    const token = tokenQueVence(AHORA.getTime() + 10 * 60_000);

    const destino = await entrarCon(token);

    expect(destino).toBe("/");
    expect(cms.obtenerSitio).toHaveBeenCalledWith("casa-benitez", { tokenDeVistaPrevia: token });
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

  it("uno que el CMS rechaza no enciende nada y lleva a la página que explica que la vista previa venció", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    const destino = await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(destino).toBe("/vista-previa/no-disponible");
    expect(next.encender).not.toHaveBeenCalled();
    expect(next.ponerCookie).not.toHaveBeenCalled();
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

  it("sin token, con uno vacío o enorme no le pregunta al CMS ni enciende nada: la misma página", async () => {
    for (const token of [null, "", "x".repeat(2000)]) {
      expect(await entrarCon(token)).toBe("/vista-previa/no-disponible");
    }

    expect(cms.obtenerSitio).not.toHaveBeenCalled();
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

  it("siempre redirige a la portada, nunca a una dirección que venga en el pedido", async () => {
    const { GET } = await import("@/app/(vista-previa)/vista-previa/route");
    const pedido = new Request(`http://sitio.test/vista-previa?token=${encodeURIComponent(tokenQueVence(AHORA.getTime() + 600_000))}&siguiente=https://otro.test`);

    await expect(GET(pedido)).rejects.toThrow("REDIRIGE:/");
  });
});

describe("GET /vista-previa/cerrar", () => {
  it("apaga el modo borrador, borra la cookie y lleva a la página que explica que la vista previa venció", async () => {
    next.modoBorrador.isEnabled = true;
    const { GET } = await import("@/app/(vista-previa)/vista-previa/cerrar/route");

    await expect(GET()).rejects.toThrow("REDIRIGE:/vista-previa/no-disponible");

    expect(next.apagar).toHaveBeenCalledTimes(1);
    expect(next.borrarCookie).toHaveBeenCalledWith("vista-previa");
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });
});

describe("contenidoParaMostrar", () => {
  it("sin modo borrador pide lo publicado, sin token, y no lee la cookie", async () => {
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    const contenido = await contenidoParaMostrar();

    expect(contenido).toBe(contenidoDeCasaBenitez);
    expect(cms.obtenerSitio).toHaveBeenCalledWith("casa-benitez");
    expect(next.cookieDe).not.toHaveBeenCalled();
  });

  it("en modo borrador pide con el token de la cookie", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await contenidoParaMostrar();

    expect(next.cookieDe).toHaveBeenCalledWith("vista-previa");
    expect(cms.obtenerSitio).toHaveBeenCalledWith("casa-benitez", { tokenDeVistaPrevia: "el-token" });
  });

  it("en modo borrador sin cookie (la cookie venció con el token) no dibuja lo publicado: lleva a cerrar la vista previa", async () => {
    next.modoBorrador.isEnabled = true;
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await expect(contenidoParaMostrar()).rejects.toThrow("REDIRIGE:/vista-previa/cerrar");
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("si el CMS dice que el token ya no vale, no dibuja lo publicado en nombre del borrador: lleva a cerrar la vista previa", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "vencido" });
    const publicado: ContenidoDeSitio = { ...contenidoDeCasaBenitez, slug: "publicado" };
    cms.obtenerSitio.mockImplementation(async (_slug: string, opciones?: { tokenDeVistaPrevia?: string }) => {
      if (opciones?.tokenDeVistaPrevia !== undefined) throw new ErrorCms(401, "No se pudo obtener el sitio");
      return publicado;
    });
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await expect(contenidoParaMostrar()).rejects.toThrow("REDIRIGE:/vista-previa/cerrar");
    // Ni siquiera lo pidió: lo publicado no se mira desde el modo borrador.
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
  });

  it("cualquier otro error del CMS no se disfraza de lo publicado", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    // Falla solo el pedido del borrador: lo publicado responde, y aun así el error no se tapa con eso.
    cms.obtenerSitio.mockImplementation(async (_slug: string, opciones?: { tokenDeVistaPrevia?: string }) => {
      if (opciones?.tokenDeVistaPrevia !== undefined) throw new ErrorCms(500, "No se pudo obtener el sitio");
      return contenidoDeCasaBenitez;
    });
    const { contenidoParaMostrar } = await import("@/lib/contenido");

    await expect(contenidoParaMostrar()).rejects.toThrow(ErrorCms);
  });
});
