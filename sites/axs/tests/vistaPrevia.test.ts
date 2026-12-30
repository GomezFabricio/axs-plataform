import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ErrorCms, type ContenidoDeSitio, type Seccion } from "@axs/cms-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { opcionesDelCms } from "@/lib/cms";
import { OPCIONES_DEL_ALTA, PRECIOS, cmsDeMentira, contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * Copiado de `sites/perfumerias/decants/tests/vistaPrevia.test.ts` (D23, D57), con el slug del sitio de Axs, la dirección del CMS de
 * `opcionesDelCms` y la pestaña en su propia página (B3, D64).
 *
 * La vista previa del borrador en una pestaña (sección 20 del diseño). `GET /vista-previa?token=` le pregunta al CMS si el token vale y
 * solo entonces enciende el modo borrador de Next, guarda el token en una cookie y lleva a `/vista-previa/borrador`, que dibuja el
 * borrador con la cookie. Las páginas de la vidriera no leen el modo borrador: siguen estáticas (D64). El sitio no decide nada de lo que el
 * token permite: el CMS lo hace cada vez.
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
  draftMode: async () => ({
    get isEnabled() {
      return next.modoBorrador.isEnabled;
    },
    enable: next.encender,
    disable: next.apagar,
  }),
  cookies: async () => ({ get: next.cookieDe, set: next.ponerCookie, delete: next.borrarCookie }),
}));
vi.mock("next/navigation", async (importOriginal) => ({ ...(await importOriginal<typeof import("next/navigation")>()), redirect: next.redirigir }));

const AHORA = new Date("2026-12-17T12:00:00.000Z");

/** Un token con la forma del del CMS: datos en base64url, un punto y la firma (el sitio no la lee). */
function tokenQueVence(vence: number): string {
  return `${Buffer.from(JSON.stringify({ sitio: 1, persona: 2, vence })).toString("base64url")}.firma`;
}

/** Lo que la cookie del token y su borrado llevan: solo se manda a las rutas de la vista previa (D113). */
const CAMINO_DE_LA_COOKIE = "/vista-previa";

/** Lo publicado y el borrador, distintos en el título de la portada: así se ve cuál se dibujó. */
const TITULO_PUBLICADO = "Lo que ya está publicado";
const TITULO_DEL_BORRADOR = "Lo que todavía es borrador";

function conTituloDePortada(titulo: string): ContenidoDeSitio {
  return contenidoDeLaVidriera({ secciones: (secciones) => secciones.map((seccion): Seccion => (seccion.tipo === "axsPortada" ? { ...seccion, titulo } : seccion)) });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(AHORA);
  olvidarLosPrecios();
  olvidarLasOpciones();
  next.modoBorrador.isEnabled = false;
  next.cookieDe.mockReturnValue(undefined);
  cms.obtenerSitio.mockImplementation(async (_slug: string, opciones?: { tokenDeVistaPrevia?: string }) =>
    conTituloDePortada(opciones?.tokenDeVistaPrevia === undefined ? TITULO_PUBLICADO : TITULO_DEL_BORRADOR),
  );
  cmsDeMentira({ precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

/** Lo que lanza `redirect`: la dirección a la que lleva. */
async function destinoDe(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "";
    if (mensaje.startsWith("REDIRIGE:")) return mensaje.slice("REDIRIGE:".length);
    throw error;
  }
  throw new Error("No redirigió");
}

async function entrarCon(token: string | null, extra = ""): Promise<string> {
  const { GET } = await import("@/app/(vista-previa)/vista-previa/route");
  const direccion = token === null ? "http://sitio.test/vista-previa" : `http://sitio.test/vista-previa?token=${encodeURIComponent(token)}${extra}`;
  return destinoDe(GET(new Request(direccion)));
}

describe("GET /vista-previa", () => {
  it("un token que el CMS acepta enciende el modo borrador y guarda la cookie, solo para la vista previa", async () => {
    const token = tokenQueVence(AHORA.getTime() + 10 * 60_000);

    await entrarCon(token);

    expect(cms.obtenerSitio).toHaveBeenCalledWith("sitio-de-axs", { ...opcionesDelCms(), tokenDeVistaPrevia: token });
    expect(next.encender).toHaveBeenCalledTimes(1);
    expect(next.ponerCookie).toHaveBeenCalledTimes(1);
    expect(next.ponerCookie).toHaveBeenCalledWith("vista-previa", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: CAMINO_DE_LA_COOKIE,
      maxAge: 600,
    });
  });

  it("el route.ts con un token válido redirige a /vista-previa/borrador, nunca a /", async () => {
    const destino = await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(destino).toBe("/vista-previa/borrador");
    expect(destino).not.toBe("/");
  });

  it("siempre redirige a la pestaña, nunca a una dirección que venga en el pedido", async () => {
    const token = tokenQueVence(AHORA.getTime() + 600_000);

    expect(await entrarCon(token, "&siguiente=https://otro.test")).toBe("/vista-previa/borrador");
    expect(await entrarCon(token, "&siguiente=/planes")).toBe("/vista-previa/borrador");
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
    vi.stubEnv("URL_DEL_CMS", "https://cms.axs.example");

    await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(next.ponerCookie.mock.calls[0]![2]).toMatchObject({ secure: true, httpOnly: true, sameSite: "lax" });
  });

  it("uno que el CMS rechaza no enciende nada, apaga lo que hubiera y lleva a la página que explica que la vista previa venció", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    const destino = await entrarCon(tokenQueVence(AHORA.getTime() + 600_000));

    expect(destino).toBe("/vista-previa/no-disponible");
    expect(next.encender).not.toHaveBeenCalled();
    expect(next.ponerCookie).not.toHaveBeenCalled();
    expect(next.apagar).toHaveBeenCalledTimes(1);
    expect(next.borrarCookie).toHaveBeenCalledWith({ name: "vista-previa", path: CAMINO_DE_LA_COOKIE });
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
});

describe("GET /vista-previa/cerrar", () => {
  it("apaga el modo borrador, borra la cookie y lleva a la página que explica que la vista previa venció", async () => {
    next.modoBorrador.isEnabled = true;
    const { GET } = await import("@/app/(vista-previa)/vista-previa/cerrar/route");

    expect(await destinoDe(GET())).toBe("/vista-previa/no-disponible");

    expect(next.apagar).toHaveBeenCalledTimes(1);
    expect(next.borrarCookie).toHaveBeenCalledWith({ name: "vista-previa", path: CAMINO_DE_LA_COOKIE });
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });
});

describe("la pestaña /vista-previa/borrador", () => {
  async function abrirLaPestana(): Promise<ReactElement> {
    const { default: Pestana } = await import("@/app/(vista-previa)/vista-previa/borrador/page");
    const resultado: unknown = await Pestana();
    if (!isValidElement(resultado)) throw new Error("La pestaña no devolvió un elemento");
    return resultado;
  }

  it("la pestaña dibuja el borrador, no lo publicado", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });

    const html = renderToStaticMarkup(await abrirLaPestana());

    expect(next.cookieDe).toHaveBeenCalledWith("vista-previa");
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
    expect(cms.obtenerSitio).toHaveBeenCalledWith("sitio-de-axs", { ...opcionesDelCms(), tokenDeVistaPrevia: "el-token" });
    expect(html).toContain(TITULO_DEL_BORRADOR);
    expect(html).not.toContain(TITULO_PUBLICADO);
  });

  it("le pasa a la vista los precios y las opciones del alta que leyó el servidor", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    const { VistaDelBorrador } = await import("@/components/VistaDelBorrador");

    const pestana = await abrirLaPestana();

    expect(pestana.type).toBe(VistaDelBorrador);
    expect(pestana.props).toEqual({
      contenido: conTituloDePortada(TITULO_DEL_BORRADOR),
      precios: PRECIOS,
      opciones: { altaSolaAbierta: true, rubros: ["marcaPersonal", "perfumes"] },
    });
  });

  it("sin el modo borrador, o sin la cookie (venció con el token), no dibuja nada: lleva a cerrar la vista previa", async () => {
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    expect(await destinoDe(abrirLaPestana())).toBe("/vista-previa/cerrar");

    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue(undefined);
    expect(await destinoDe(abrirLaPestana())).toBe("/vista-previa/cerrar");

    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("si el CMS dice que el token ya no vale, no dibuja lo publicado en nombre del borrador: lleva a cerrar la vista previa", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "vencido" });
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    expect(await destinoDe(abrirLaPestana())).toBe("/vista-previa/cerrar");
    // Ni siquiera lo pidió sin el token: lo publicado no se mira desde la pestaña.
    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
  });

  it("cualquier otro error del CMS no se disfraza de lo publicado", async () => {
    next.modoBorrador.isEnabled = true;
    next.cookieDe.mockReturnValue({ name: "vista-previa", value: "el-token" });
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));

    await expect(abrirLaPestana()).rejects.toThrow(ErrorCms);
  });

  it("la vista previa no indexa", async () => {
    const { metadata } = await import("@/app/(vista-previa)/vista-previa/borrador/page");

    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });

  it("se arma en cada pedido: nunca queda una pestaña construida al armar el sitio", async () => {
    const { dynamic } = await import("@/app/(vista-previa)/vista-previa/borrador/page");

    expect(dynamic).toBe("force-dynamic");
  });
});

describe("las páginas de la vidriera no miran el modo borrador", () => {
  it("ningún archivo de (vidriera) lee draftMode ni la cookie de la vista previa, y cada página sigue con revalidate = 60", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const { archivosDe } = await import("@axs/secciones/guardias");
    const { RAIZ_DEL_SITIO } = await import("./soporte/vidriera");
    const archivos = archivosDe(join(RAIZ_DEL_SITIO, "app", "(vidriera)"), [".ts", ".tsx"]);

    expect(archivos.filter((archivo) => /draftMode|next\/headers|cookiesDeLaVistaPrevia|lib\/vistaPrevia/.test(readFileSync(archivo, "utf8")))).toEqual([]);
    for (const pagina of archivos.filter((archivo) => archivo.endsWith("page.tsx"))) {
      expect(readFileSync(pagina, "utf8"), pagina).toMatch(/export const revalidate = 60;/);
    }
  });
});
