// @vitest-environment happy-dom
import { act, isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot, type Root } from "react-dom/client";
import { ErrorCms, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeAcosta, contenidoDeRocio, contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETA_AZAHAR, PALETA_LAPACHO, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

/**
 * La vista del alta, del lado de la aplicación genérica (proyecto 6, tarea 15, foco 1): el borrador de un alta sin pagar, que el
 * sitio de Axs enmarca dentro de `/alta/<clave>`. La página le pide al CMS el borrador con el token del alta y el slug del host (el CMS
 * decide todo: firma, vencimiento, que el alta siga viva, que el sitio sea del cliente del alta y que el cliente sea el del host) y lo
 * dibuja con la misma vista del borrador que el panel. Un token que no vale, falta o es de otro host no dibuja nada del borrador.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cms = vi.hoisted(() => ({ obtenerVistaPreviaDelAlta: vi.fn(), obtenerSitio: vi.fn() }));
vi.mock("@axs/cms-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@axs/cms-client")>()),
  obtenerVistaPreviaDelAlta: cms.obtenerVistaPreviaDelAlta,
  obtenerSitio: cms.obtenerSitio,
}));
// Esta página no pone cookie ni enciende el modo borrador: si algo las pide, el test falla.
const encabezados = vi.hoisted(() => ({ cookies: vi.fn(), draftMode: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: encabezados.cookies, draftMode: encabezados.draftMode }));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NO-EXISTE");
  },
  redirect: (): never => {
    throw new Error("REDIRIGE");
  },
}));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "fuente-de-titulos" }),
  Schibsted_Grotesk: () => ({ variable: "fuente-de-texto" }),
  Bodoni_Moda: () => ({ variable: "fuente-de-titulos-de-perfumes" }),
  Jost: () => ({ variable: "fuente-de-texto-de-perfumes" }),
  Archivo: () => ({ variable: "fuente-de-titulos-de-comercios" }),
  Libre_Franklin: () => ({ variable: "fuente-de-texto-de-comercios" }),
}));

const TOKEN = "datos.firma";
const SLUG = "rocio-villalba";

afterEach(() => {
  vi.clearAllMocks();
});

beforeEach(() => {
  cms.obtenerVistaPreviaDelAlta.mockResolvedValue(contenidoDeRocio);
});

async function abrirPagina(token: string | string[] | undefined, slug = SLUG, consulta: Record<string, string> = {}): Promise<ReactElement> {
  const { default: Pagina } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/alta/page");
  const resultado: unknown = await Pagina({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({ ...(token === undefined ? {} : { token }), ...consulta }) });
  if (!isValidElement(resultado)) throw new Error("La página no devolvió un elemento");
  return resultado;
}

/** Lo que se ve de verdad: la página dentro del layout de la vista previa, que pone las fuentes de marca personal en `<html>`. */
async function dibujada(contenido: ContenidoDeSitio, slug = SLUG): Promise<string> {
  cms.obtenerVistaPreviaDelAlta.mockResolvedValue(contenido);
  const { default: Layout } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/layout");
  return renderToStaticMarkup(<Layout>{await abrirPagina(TOKEN, slug)}</Layout>);
}

describe("la página /vista-previa/alta con un token que vale", () => {
  it("le pide al CMS el borrador con el slug del host y el token, y lo dibuja con la tipografía y la paleta del molde", async () => {
    const html = await dibujada(contenidoDeRocio);

    expect(cms.obtenerVistaPreviaDelAlta).toHaveBeenCalledWith(SLUG, TOKEN);
    expect(html).toContain('class="fuente-de-titulos fuente-de-texto"');
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_LAPACHO))) expect(html).toContain(`${variable}:${valor}`);
    expect(html).toContain(contenidoDeRocio.ajustes.nombre);
  });

  it("en perfumes dibuja con las fuentes y la paleta de perfumes aunque el layout ponga las de marca personal", async () => {
    const html = await dibujada(contenidoDeAcosta, "perfumeria-acosta");

    // El layout pone marca personal en `<html>`; el contenedor del borrador trae las de perfumes y su paleta.
    expect(html).toMatch(/^<html lang="es" class="fuente-de-titulos fuente-de-texto"/);
    expect(html).toMatch(/<div class="fuente-de-titulos-de-perfumes fuente-de-texto-de-perfumes" style="[^"]*--fondo:/);
    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETA_AZAHAR))) expect(html).toContain(`${variable}:${valor}`);
  });

  it("el slug es el del host (la ruta interna), y uno que venga en la dirección no se mira", async () => {
    await abrirPagina(TOKEN, "beto", { slug: "ana" });

    expect(cms.obtenerVistaPreviaDelAlta).toHaveBeenCalledTimes(1);
    expect(cms.obtenerVistaPreviaDelAlta).toHaveBeenCalledWith("beto", TOKEN);
  });

  it("trae `SinSalir`: los enlaces del borrador no sacan a la persona de la página", async () => {
    const { SinSalir } = await import("@/components/SinSalir");
    const pagina = await abrirPagina(TOKEN);

    const tipos = (hijos: unknown): unknown[] => {
      if (!isValidElement<{ children?: unknown }>(hijos)) return [];
      const dentro = hijos.props.children;
      return [hijos.type, ...(Array.isArray(dentro) ? dentro.flatMap(tipos) : tipos(dentro))];
    };
    expect(tipos(pagina)).toContain(SinSalir);
  });

  it("no pone cookie ni enciende el modo borrador, y no le pregunta al CMS por el sitio publicado", async () => {
    await dibujada(contenidoDeRocio);

    expect(encabezados.cookies).not.toHaveBeenCalled();
    expect(encabezados.draftMode).not.toHaveBeenCalled();
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("no se indexa y no cuenta de dónde viene", async () => {
    const { metadata } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/alta/page");

    expect(metadata.robots).toMatchObject({ index: false, follow: false });
    expect(metadata.referrer).toBe("no-referrer");
  });

  it("la respuesta no escribe el token en ninguna dirección ni texto del contenido", async () => {
    const html = await dibujada(contenidoDeRocio);

    expect(html).not.toContain(TOKEN);
  });
});

/** Todo lo que no vale da lo mismo: la página de «no disponible», sin una sola parte del borrador. */
describe("la página /vista-previa/alta con un token que no vale", () => {
  async function esNoDisponible(token: string | string[] | undefined, slug = SLUG): Promise<boolean> {
    const html = renderToStaticMarkup(await abrirPagina(token, slug));
    return html.includes(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaDelAlta) && !html.includes(contenidoDeRocio.ajustes.nombre) && !html.includes("data-movimiento");
  }

  it("sin token, con uno vacío, enorme o repetido: no disponible, y ni se le pregunta al CMS", async () => {
    for (const token of [undefined, "", "a".repeat(2000), ["uno.firma", "otro.firma"]]) {
      expect(await esNoDisponible(token), String(token)).toBe(true);
    }
    expect(cms.obtenerVistaPreviaDelAlta).not.toHaveBeenCalled();
  });

  it("dice lo del alta y nunca lo del panel («Volvé al panel…»)", async () => {
    for (const token of [undefined, TOKEN]) {
      if (token === TOKEN) cms.obtenerVistaPreviaDelAlta.mockRejectedValue(new ErrorCms(404, "No se pudo obtener la vista previa"));
      const html = renderToStaticMarkup(await abrirPagina(token));

      expect(html).toContain(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaDelAlta);
      expect(html).toContain(TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaDelAlta);
      expect(html).not.toContain(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia);
      expect(html).not.toContain(TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaPrevia);
      expect(html).not.toMatch(/panel/i);
    }
  });

  it("la vista previa del panel conserva su texto", async () => {
    const { default: NoDisponible } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/no-disponible/page");
    const html = renderToStaticMarkup(<NoDisponible />);

    expect(html).toContain(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia);
    expect(html).toContain("Volvé al panel");
    expect(html).not.toContain(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaDelAlta);
  });

  it("el CMS dice 404 (token vencido, de otro host, de otra alta, alta pagada o vencida): no disponible, sin dibujar nada", async () => {
    cms.obtenerVistaPreviaDelAlta.mockRejectedValue(new ErrorCms(404, "No se pudo obtener la vista previa"));

    expect(await esNoDisponible(TOKEN)).toBe(true);
  });

  it("el CMS dice 429 (demasiados pedidos de esa alta): tampoco dibuja nada", async () => {
    cms.obtenerVistaPreviaDelAlta.mockRejectedValue(new ErrorCms(429, "No se pudo obtener la vista previa"));

    expect(await esNoDisponible(TOKEN)).toBe(true);
  });

  it("un sitio a medida (el CMS acepta el token pero la aplicación no lo dibuja): no disponible", async () => {
    cms.obtenerVistaPreviaDelAlta.mockResolvedValue(contenidoDeSabrina);

    expect(await esNoDisponible(TOKEN, "sabrina")).toBe(true);
  });

  it("un CMS que falla por otra razón no se disfraza de enlace que venció", async () => {
    cms.obtenerVistaPreviaDelAlta.mockRejectedValue(new ErrorCms(500, "No se pudo obtener la vista previa"));

    await expect(abrirPagina(TOKEN)).rejects.toThrow("No se pudo obtener la vista previa");
  });
});

describe("SinSalir", () => {
  const raices: Root[] = [];
  let contenedor: HTMLElement;

  beforeEach(async () => {
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    const { SinSalir } = await import("@/components/SinSalir");
    const raiz = createRoot(contenedor);
    raices.push(raiz);
    await act(async () => {
      raiz.render(<SinSalir />);
    });
  });

  afterEach(async () => {
    for (const raiz of raices.splice(0)) await act(async () => raiz.unmount());
    contenedor.remove();
  });

  /** Un enlace en la página, el clic sobre él (o sobre algo que tiene adentro) y si el navegador lo habría seguido. */
  function sigue(href: string, atributos: Record<string, string> = {}, tipoDeClic = "click", sobreElHijo = false): boolean {
    const ancla = document.createElement("a");
    ancla.setAttribute("href", href);
    for (const [nombre, valor] of Object.entries(atributos)) ancla.setAttribute(nombre, valor);
    const hijo = document.createElement("span");
    ancla.append(hijo);
    document.body.append(ancla);
    const clic = new MouseEvent(tipoDeClic, { bubbles: true, cancelable: true });
    (sobreElHijo ? hijo : ancla).dispatchEvent(clic);
    ancla.remove();
    return !clic.defaultPrevented;
  }

  it("deja las anclas de la misma página", () => {
    expect(sigue("#servicios")).toBe(true);
    expect(sigue("#")).toBe(true);
    expect(sigue(`${window.location.pathname}${window.location.search}#contacto`)).toBe(true);
    expect(sigue(`${window.location.href.split("#")[0]}#contacto`)).toBe(true);
    expect(sigue("#servicios", {}, "click", true)).toBe(true);
  });

  it("cancela el resto: enlaces externos, de otra ruta, de WhatsApp, correo y teléfono, y los que abren otra pestaña", () => {
    for (const href of ["https://example.test/", "//example.test/", "/", "/otra", "?otra=1", "https://wa.me/5493704000000", "mailto:a@example.test", "tel:+5493704000000", "javascript:void(0)", "/otra#ancla"]) {
      expect(sigue(href), href).toBe(false);
    }
    expect(sigue("#servicios", { target: "_blank" })).toBe(false);
    expect(sigue("https://example.test/", {}, "click", true)).toBe(false);
    expect(sigue("https://example.test/", {}, "auxclick")).toBe(false);
  });

  it("no toca un clic que no es sobre un enlace", () => {
    const boton = document.createElement("button");
    document.body.append(boton);
    const clic = new MouseEvent("click", { bubbles: true, cancelable: true });
    boton.dispatchEvent(clic);
    boton.remove();

    expect(clic.defaultPrevented).toBe(false);
  });

  it("al desmontarse deja de cancelar", async () => {
    for (const raiz of raices.splice(0)) await act(async () => raiz.unmount());

    expect(sigue("https://example.test/")).toBe(true);
  });
});
