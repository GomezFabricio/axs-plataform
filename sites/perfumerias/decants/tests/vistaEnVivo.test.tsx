import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { ErrorCms, TOPE_DEL_CUERPO_EN_VIVO, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDibujableDeDecants as contenidoDeDecants } from "./soporte/contenidoDibujable";
import { PALETAS_DE_ESTUDIO, PALETA_DECANTS_NOCHE, PALETA_DECANTS_BOTELLA, variablesDelEstudio, variablesDePaleta } from "@axs/secciones/paletas";
import { paletaDe } from "@/lib/metadatos";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Copiado de `sites/perfumerias/casa-benitez/tests/vistaEnVivo.test.tsx` (D18, D36), con el slug y las paletas del sitio de decants.
 *
 * La vista al costado del editor, del lado del sitio (tarea 16b, DP26). El panel enmarca `/vista-previa/en-vivo?token=`
 * y le manda, en cada cambio del formulario, lo que la persona tiene escrito sin guardar; el sitio se lo pide armado al
 * CMS (desde el servidor: sin CORS ni cookies de terceros, que Safari bloquea en un marco) y lo dibuja con la misma
 * página que el público. Solo el panel puede enmarcarla, y sin panel configurado ni existe.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn(), armarVistaEnVivo: vi.fn() }));
vi.mock("@axs/cms-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@axs/cms-client")>()),
  obtenerSitio: cms.obtenerSitio,
  armarVistaEnVivo: cms.armarVistaEnVivo,
}));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NO-EXISTE");
  },
}));

const PANEL = "https://panel.prueba.test";
const TOKEN = "datos.firma";

beforeEach(() => {
  vi.stubEnv("URL_DEL_PANEL", PANEL);
  cms.obtenerSitio.mockResolvedValue(contenidoDeDecants);
  cms.armarVistaEnVivo.mockResolvedValue(contenidoDeDecants);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("origenDelPanel", () => {
  it("el proxy y la página lo toman del paquete (DP15): sus casos viven en `packages/secciones/tests/panel.test.ts`", async () => {
    const { origenDelPanel } = await import("@axs/secciones/panel");

    expect(origenDelPanel()).toBe(PANEL);
  });
});

/** La página con lo que le pone Next: el `token` de la dirección. */
async function abrirPagina(token: string | string[] | undefined): Promise<ReactElement<Record<string, unknown>>> {
  const { default: Pagina } = await import("@/app/(vista-previa)/vista-previa/en-vivo/page");
  const resultado = await Pagina({ searchParams: Promise.resolve(token === undefined ? {} : { token }) });
  if (!isValidElement<Record<string, unknown>>(resultado)) throw new Error("La página no devolvió un elemento");
  return resultado;
}

describe("la página /vista-previa/en-vivo", () => {
  it("sin URL_DEL_PANEL la página no existe, y ni se le pregunta al CMS", async () => {
    vi.stubEnv("URL_DEL_PANEL", "");

    await expect(abrirPagina(TOKEN)).rejects.toThrow("NO-EXISTE");
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("con un token que el CMS rechaza la página no existe", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    await expect(abrirPagina(TOKEN)).rejects.toThrow("NO-EXISTE");
    expect(cms.obtenerSitio).toHaveBeenCalledWith("decants", { tokenDeVistaPrevia: TOKEN });
  });

  it("sin token, con uno enorme o repetido la página no existe, y ni se le pregunta al CMS", async () => {
    for (const token of [undefined, "", "a".repeat(2000), ["uno.firma", "otro.firma"]]) {
      await expect(abrirPagina(token), String(token)).rejects.toThrow("NO-EXISTE");
    }
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("un CMS que falla por otra razón no se disfraza de página que no existe", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(500, "No se pudo obtener el sitio"));

    await expect(abrirPagina(TOKEN)).rejects.toThrow("No se pudo obtener el sitio");
  });

  it("con un token que vale dibuja la vista con lo guardado, el token y el origen del panel", async () => {
    const { VistaEnVivoDeDecants } = await import("@/components/VistaEnVivoDeDecants");

    const pagina = await abrirPagina(TOKEN);

    expect(cms.obtenerSitio).toHaveBeenCalledWith("decants", { tokenDeVistaPrevia: TOKEN });
    expect(pagina.type).toBe(VistaEnVivoDeDecants);
    expect(pagina.props).toEqual({ inicial: contenidoDeDecants, token: TOKEN, origenDelPanel: PANEL });
  });

  it("no se indexa", async () => {
    const { metadata } = await import("@/app/(vista-previa)/vista-previa/en-vivo/page");

    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});

describe("quién puede enmarcar la página (el proxy)", () => {
  async function respuestaDe(direccion = "http://sitio.test/vista-previa/en-vivo?token=a.b") {
    const { proxy } = await import("@/proxy");
    return proxy(new NextRequest(direccion));
  }

  it("la respuesta solo deja enmarcarla al panel", async () => {
    const respuesta = await respuestaDe();

    expect(respuesta.headers.get("Content-Security-Policy")).toBe(`frame-ancestors ${PANEL}`);
  });

  it("sin panel configurado no la enmarca nadie", async () => {
    vi.stubEnv("URL_DEL_PANEL", "");

    expect((await respuestaDe()).headers.get("Content-Security-Policy")).toBe("frame-ancestors 'none'");
  });

  it("un panel que no vale tampoco: nunca un `*` ni una dirección con más que el origen", async () => {
    for (const valor of ["*", "https://panel.prueba.test; script-src *", "http://panel.prueba.test"]) {
      vi.stubEnv("URL_DEL_PANEL", valor);
      expect((await respuestaDe()).headers.get("Content-Security-Policy"), valor).toBe("frame-ancestors 'none'");
    }
  });

  it("no se guarda en ningún intermediario y no cuenta de dónde viene (el token va en la dirección)", async () => {
    const respuesta = await respuestaDe();

    expect(respuesta.headers.get("Cache-Control")).toBe("private, no-store");
    expect(respuesta.headers.get("Referrer-Policy")).toBe("no-referrer");
  });

  it("toda otra página de la vista previa, y la portada con el borrador, no la enmarca nadie (D71, S9 de la revisión final)", async () => {
    const NADIE = { "Content-Security-Policy": "frame-ancestors 'none'", "X-Frame-Options": "DENY", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
    const conCookie = (nombre: string) => new NextRequest("http://sitio.test/", { headers: { cookie: `${nombre}=x` } });
    const { proxy } = await import("@/proxy");
    for (const pedido of [new NextRequest("http://sitio.test/vista-previa?token=a.b"), new NextRequest("http://sitio.test/vista-previa/cerrar"), conCookie("vista-previa"), conCookie("__prerender_bypass")]) {
      const encabezados = proxy(pedido).headers;
      for (const [nombre, valor] of Object.entries(NADIE)) expect(encabezados.get(nombre), `${pedido.url} ${nombre}`).toBe(valor);
    }
    // La portada pública no lleva ninguno: se puede guardar en una caché.
    const publica = proxy(new NextRequest("http://sitio.test/")).headers;
    for (const nombre of Object.keys(NADIE)) expect(publica.get(nombre), nombre).toBeNull();
  });

  it("corre en toda página, menos lo que Next sirve por su cuenta", async () => {
    const { config } = await import("@/proxy");

    expect(config.matcher).toBe("/((?!_next/).*)");
  });
});

/** Lo que manda el panel por la ruta de contenido: el token y los datos sin guardar. */
function pedirContenido(cuerpo: unknown, cabeceras: Record<string, string> = {}): Promise<Response> {
  return import("@/app/(vista-previa)/vista-previa/en-vivo/contenido/route").then(({ POST }) =>
    POST(
      new Request("http://sitio.test/vista-previa/en-vivo/contenido", {
        method: "POST",
        headers: { "content-type": "application/json", ...cabeceras },
        body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
      }),
    ),
  );
}

describe("POST /vista-previa/en-vivo/contenido", () => {
  it("la ruta de contenido pasa el token y los datos al CMS y devuelve lo que arma", async () => {
    const armado: ContenidoDeSitio = { ...contenidoDeDecants, avisos: ["Un aviso."] };
    cms.armarVistaEnVivo.mockResolvedValue(armado);

    const respuesta = await pedirContenido({ token: TOKEN, datos: { nombre: "Lo que se escribe" } });

    expect(cms.armarVistaEnVivo).toHaveBeenCalledWith("decants", { nombre: "Lo que se escribe" }, { tokenDeVistaPrevia: TOKEN });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual(armado);
  });

  it("nada se guarda en un intermediario y no hay cookies", async () => {
    const respuesta = await pedirContenido({ token: TOKEN, datos: {} });

    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
    expect(respuesta.headers.get("Set-Cookie")).toBeNull();
  });

  it("un token que el CMS rechaza da 401, sin contenido", async () => {
    cms.armarVistaEnVivo.mockResolvedValue(null);

    const respuesta = await pedirContenido({ token: TOKEN, datos: {} });

    expect(respuesta.status).toBe(401);
    expect(await respuesta.json()).toEqual({ error: "Vista previa no válida" });
  });

  it("un cuerpo sin token, sin datos o que no es JSON da 400 y no le pregunta al CMS", async () => {
    for (const cuerpo of ["no es json", "{}", "[]", "null", { token: TOKEN }, { datos: {} }, { token: 7, datos: {} }, { token: "", datos: {} }, { token: "a".repeat(2000), datos: {} }]) {
      expect((await pedirContenido(cuerpo)).status, JSON.stringify(cuerpo)).toBe(400);
    }
    expect(cms.armarVistaEnVivo).not.toHaveBeenCalled();
  });

  it("un cuerpo de más de 512 KB da 413 y no le llega al CMS", async () => {
    const respuesta = await pedirContenido({ token: TOKEN, datos: { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO) } });

    expect(respuesta.status).toBe(413);
    expect(cms.armarVistaEnVivo).not.toHaveBeenCalled();
  });

  it("lo que dice el CMS (demasiado grande, demasiados pedidos) llega con su mismo estado", async () => {
    for (const estado of [413, 429]) {
      cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(estado, "No se pudo armar la vista previa"));
      expect((await pedirContenido({ token: TOKEN, datos: {} })).status).toBe(estado);
    }
  });

  it("un 429 del CMS conserva cuánto pide esperar (Retry-After) para que la vista reintente", async () => {
    cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(429, "No se pudo armar la vista previa", 9));
    expect((await pedirContenido({ token: TOKEN, datos: {} })).headers.get("Retry-After")).toBe("9");

    cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(429, "No se pudo armar la vista previa"));
    expect((await pedirContenido({ token: TOKEN, datos: {} })).headers.get("Retry-After")).toBeNull();
    // Solo el 429 lleva la cabecera.
    cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(413, "No se pudo armar la vista previa", 9));
    expect((await pedirContenido({ token: TOKEN, datos: {} })).headers.get("Retry-After")).toBeNull();
  });

  it("cualquier otra falla del CMS es un 502 sin detalles", async () => {
    cms.armarVistaEnVivo.mockRejectedValue(new Error("Contenido que escribió la persona"));

    const respuesta = await pedirContenido({ token: TOKEN, datos: {} });

    expect(respuesta.status).toBe(502);
    expect(JSON.stringify(await respuesta.json())).not.toContain("Contenido que escribió");
  });
});

describe("el navegador le pide el contenido al sitio, nunca al CMS", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("manda el token y los datos por POST a la ruta del sitio, sin cookies ni caché", async () => {
    const pedido = vi.fn(async (_direccion: string, _opciones?: RequestInit) => new Response(JSON.stringify(contenidoDeDecants), { status: 200 }));
    vi.stubGlobal("fetch", pedido);
    const { pedirElContenidoEnVivo } = await import("@/lib/vistaEnVivo");

    const contenido = await pedirElContenidoEnVivo(TOKEN, { nombre: "Escrito" });

    const [direccion, opciones] = pedido.mock.calls[0]!;
    expect(direccion).toBe("/vista-previa/en-vivo/contenido");
    expect(opciones).toMatchObject({ method: "POST", cache: "no-store" });
    expect(opciones?.credentials).toBe("omit");
    expect(JSON.parse(opciones!.body as string)).toEqual({ token: TOKEN, datos: { nombre: "Escrito" } });
    expect(contenido).toEqual(contenidoDeDecants);
  });

  it("un 429 lanza DemasiadosPedidos con los segundos de Retry-After, o con unos pocos si no vienen", async () => {
    const { pedirElContenidoEnVivo } = await import("@/lib/vistaEnVivo");
    const { DemasiadosPedidos } = await import("@axs/secciones/vista-previa");

    vi.stubGlobal("fetch", async () => new Response("{}", { status: 429, headers: { "Retry-After": "12" } }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toMatchObject({ reintentarEnSegundos: 12 });
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toBeInstanceOf(DemasiadosPedidos);

    vi.stubGlobal("fetch", async () => new Response("{}", { status: 429 }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toMatchObject({ reintentarEnSegundos: 5 });
  });

  it("un 401 da null (el token venció) y otro error lanza", async () => {
    const { pedirElContenidoEnVivo } = await import("@/lib/vistaEnVivo");

    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).resolves.toBeNull();

    vi.stubGlobal("fetch", async () => new Response("{}", { status: 502 }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toThrow();
  });
});

describe("lo que dibuja la vista al costado", () => {
  /** El contenido de referencia con otros ajustes de paleta y de movimiento: lo que se elige en el editor sin guardar. */
  function conAjustes(cambio: Partial<ContenidoDeSitio["ajustes"]>, extra: Partial<ContenidoDeSitio> = {}): ContenidoDeSitio {
    return { ...contenidoDeDecants, ajustes: { ...contenidoDeDecants.ajustes, ...cambio }, ...extra };
  }

  async function dibujar(contenido: ContenidoDeSitio): Promise<string> {
    const { VistaDelBorrador } = await import("@/components/VistaDelBorrador");
    return renderToStaticMarkup(<VistaDelBorrador contenido={contenido} />);
  }

  it("la vista en vivo pone en su contenedor las variables de la paleta del contenido que recibe", async () => {
    const html = await dibujar(contenidoDeDecants);

    const variables = variablesDePaleta(paletaDe(contenidoDeDecants.ajustes));
    for (const [variable, valor] of Object.entries(variables)) expect(html, variable).toContain(`${variable}:${valor}`);
    // Y el contenedor pinta su fondo y su texto con ellas: el `<html>` tiene la paleta guardada, no esta.
    expect(html).toMatch(/<div style="[^"]*--fondo:[^"]*background:var\(--fondo\);color:var\(--texto\)/);
  });

  it("la vista en vivo con Noche lleva sus variables, no las de la paleta guardada", async () => {
    const html = await dibujar(conAjustes({ paleta: "decantsNoche" }));

    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_DECANTS_NOCHE))) expect(html, variable).toContain(`${variable}:${valor}`);
    // La guardada (Botella) no se cuela en el contenedor: su fondo es otro.
    expect(PALETA_DECANTS_NOCHE.fondo).not.toBe(PALETA_DECANTS_BOTELLA.fondo);
    expect(html).not.toContain(`--fondo:${PALETA_DECANTS_BOTELLA.fondo}`);
  });

  it("la vista en vivo trae las variables de la banda de estudio, con la paleta que se elige sin guardar", async () => {
    for (const clave of ["decantsBotella", "decantsNoche"] as const) {
      const html = await dibujar(conAjustes({ paleta: clave }));
      for (const [variable, valor] of Object.entries(variablesDelEstudio(PALETAS_DE_ESTUDIO[clave]!))) expect(html, `${clave}: ${variable}`).toContain(`${variable}:${valor}`);
    }
  });

  it("el movimiento es el del estilo que recibe: el `<html>` tiene el guardado y la página no monta el proveedor", async () => {
    expect(await dibujar(conAjustes({ estiloDeAnimacion: "sin-animacion" }))).toContain('data-movimiento="sin-animacion"');
    const suave = await dibujar(conAjustes({ estiloDeAnimacion: "suave" }));
    expect(suave).toContain('data-movimiento="suave"');
    expect(suave).not.toContain('data-movimiento="sin-animacion"');
  });

  it("dibuja la misma página que el público, con los avisos arriba si los hay", async () => {
    const { PaginaDelSitio } = await import("@/components/PaginaDelSitio");
    // React sube a la cabecera los `<link>` y `<style>` de las secciones: se compara desde donde empieza la página. Las secciones de
    // lujo nombran su título con `useId`, que depende de dónde está la página en el árbol: el id se compara sin su valor.
    const desdeLaPagina = (html: string) => html.slice(html.indexOf('<div><script type="application/ld+json">')).replace(/_R_[0-9a-z]+_/g, "_ID_");
    const delPublico = desdeLaPagina(renderToStaticMarkup(<PaginaDelSitio sitio={contenidoDeDecants} />));
    const sinAvisos = await dibujar(contenidoDeDecants);
    expect(desdeLaPagina(sinAvisos).startsWith(delPublico)).toBe(true);
    expect(sinAvisos).not.toContain('role="note"');

    const conAvisos = await dibujar({ ...contenidoDeDecants, avisos: ["Solo un testimonio puede ir destacado."] });
    expect(conAvisos).toContain("Solo un testimonio puede ir destacado.");
    expect(conAvisos.indexOf('role="note"')).toBeLessThan(conAvisos.indexOf("<header"));
  });

  it("la vista del marco arranca con lo guardado, sin esperar ningún mensaje", async () => {
    const { VistaEnVivoDeDecants } = await import("@/components/VistaEnVivoDeDecants");

    const html = renderToStaticMarkup(<VistaEnVivoDeDecants inicial={conAjustes({ nombre: "Guardado en el CMS" })} token={TOKEN} origenDelPanel={PANEL} />);

    expect(html).toContain("Guardado en el CMS");
    // El token es una propiedad de la vista, no un texto de la página: no se dibuja.
    expect(html).not.toContain(TOKEN);
  });
});
