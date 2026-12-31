import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ErrorCms, TOPE_DEL_CUERPO_EN_VIVO, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeAcosta, contenidoDeRocio, contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETAS, variablesDePaleta } from "@axs/secciones/paletas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * La vista al costado del editor, del lado de la aplicación genérica (tarea 9b, foco 6 del plan). El panel enmarca
 * `/vista-previa/en-vivo?token=` en el subdominio del sitio y le manda, en cada cambio del formulario, lo que la persona tiene
 * escrito sin guardar; la aplicación se lo pide armado al CMS (desde el servidor) y lo dibuja con la misma página que el público.
 * Copia a sabiendas los tests de la de Sabrina (`sites/influencers/sabrina/tests/vistaEnVivo.test.tsx`, DP16), con el slug del
 * host en lugar de uno fijo: la página y la ruta de contenido lo reciben de la ruta interna, que el proxy arma desde el host.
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
// La hoja de estilos la procesa PostCSS (Tailwind) dentro de Next, y las fuentes las carga Next: acá no hace falta.
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "fuente-de-titulos" }),
  Schibsted_Grotesk: () => ({ variable: "fuente-de-texto" }),
  Bodoni_Moda: () => ({ variable: "fuente-de-titulos-de-perfumes" }),
  Jost: () => ({ variable: "fuente-de-texto-de-perfumes" }),
  Archivo: () => ({ variable: "fuente-de-titulos-de-comercios" }),
  Libre_Franklin: () => ({ variable: "fuente-de-texto-de-comercios" }),
}));

const PANEL = "https://panel.prueba.test";
const TOKEN = "datos.firma";
const SLUG = "rocio-villalba";

beforeEach(() => {
  vi.stubEnv("URL_DEL_PANEL", PANEL);
  cms.obtenerSitio.mockResolvedValue(contenidoDeRocio);
  cms.armarVistaEnVivo.mockResolvedValue(contenidoDeRocio);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

/** La página con lo que le pone Next: el slug de la ruta interna y el `token` de la dirección. */
async function abrirPagina(token: string | string[] | undefined, slug = SLUG): Promise<ReactElement<Record<string, unknown>>> {
  const { default: Pagina } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/en-vivo/page");
  const resultado = await Pagina({ params: Promise.resolve({ slug }), searchParams: Promise.resolve(token === undefined ? {} : { token }) });
  if (!isValidElement<Record<string, unknown>>(resultado)) throw new Error("La página no devolvió un elemento");
  return resultado;
}

describe("la página /vista-previa/en-vivo", () => {
  it("sin URL_DEL_PANEL la página no existe, y ni se le pregunta al CMS", async () => {
    vi.stubEnv("URL_DEL_PANEL", "");

    await expect(abrirPagina(TOKEN)).rejects.toThrow("NO-EXISTE");
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("un panel que no vale (`*`, http fuera de localhost) tampoco abre la página", async () => {
    for (const valor of ["*", "http://panel.prueba.test", "https://panel.prueba.test; script-src *"]) {
      vi.stubEnv("URL_DEL_PANEL", valor);
      await expect(abrirPagina(TOKEN), valor).rejects.toThrow("NO-EXISTE");
    }
    expect(cms.obtenerSitio).not.toHaveBeenCalled();
  });

  it("con un token que el CMS rechaza la página no existe", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(401, "No se pudo obtener el sitio"));

    await expect(abrirPagina(TOKEN)).rejects.toThrow("NO-EXISTE");
    expect(cms.obtenerSitio).toHaveBeenCalledWith(SLUG, { tokenDeVistaPrevia: TOKEN });
  });

  it("un sitio que el CMS no tiene (404) tampoco existe: es el subdominio de nadie", async () => {
    cms.obtenerSitio.mockRejectedValue(new ErrorCms(404, "No se pudo obtener el sitio"));

    await expect(abrirPagina(TOKEN)).rejects.toThrow("NO-EXISTE");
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

  it("un sitio a medida (el subdominio `sabrina`) no se dibuja acá, aunque el CMS acepte el token", async () => {
    cms.obtenerSitio.mockResolvedValue(contenidoDeSabrina);

    await expect(abrirPagina(TOKEN, "sabrina")).rejects.toThrow("NO-EXISTE");
  });

  it("con un token que vale dibuja la vista con lo guardado, el token y el origen del panel", async () => {
    const { VistaEnVivoGenerica } = await import("@/components/VistaEnVivoGenerica");

    const pagina = await abrirPagina(TOKEN);

    expect(pagina.type).toBe(VistaEnVivoGenerica);
    expect(pagina.props).toEqual({ inicial: contenidoDeRocio, token: TOKEN, origenDelPanel: PANEL });
  });

  it("el slug es el de la ruta interna, el del host, y no otro: el token no elige el sitio", async () => {
    await abrirPagina(TOKEN, "beto");

    expect(cms.obtenerSitio).toHaveBeenCalledTimes(1);
    expect(cms.obtenerSitio).toHaveBeenCalledWith("beto", { tokenDeVistaPrevia: TOKEN });
  });

  it("no se indexa", async () => {
    const { metadata } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/en-vivo/page");

    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});

/** Lo que manda el panel por la ruta de contenido: el token y los datos sin guardar, al sitio del host. */
async function pedirContenido(cuerpo: unknown, slug = SLUG): Promise<Response> {
  const { POST } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/en-vivo/contenido/route");
  return POST(
    new Request("http://sitio.test/vista-previa/en-vivo/contenido", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
    }),
    { params: Promise.resolve({ slug }) },
  );
}

describe("POST /vista-previa/en-vivo/contenido", () => {
  it("la ruta de contenido pasa el token y los datos al CMS y devuelve lo que arma", async () => {
    const armado: ContenidoDeSitio = { ...contenidoDeRocio, avisos: ["Un aviso."] };
    cms.armarVistaEnVivo.mockResolvedValue(armado);

    const respuesta = await pedirContenido({ token: TOKEN, datos: { nombre: "Lo que se escribe" } });

    expect(cms.armarVistaEnVivo).toHaveBeenCalledWith(SLUG, { nombre: "Lo que se escribe" }, { tokenDeVistaPrevia: TOKEN });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual(armado);
  });

  it("el slug sale del host y no del mensaje: uno que venga en el cuerpo no se mira", async () => {
    await pedirContenido({ token: TOKEN, slug: "ana", datos: { slug: "ana", clienta: 99, molde: "sabrina", nombre: "Mío" } }, "beto");

    expect(cms.armarVistaEnVivo).toHaveBeenCalledTimes(1);
    const [slug, datos, opciones] = cms.armarVistaEnVivo.mock.calls[0]!;
    expect(slug).toBe("beto");
    expect(opciones).toEqual({ tokenDeVistaPrevia: TOKEN });
    // Lo que el cuerpo diga de otro cliente o de otro molde viaja como dato y el CMS lo reasigna a lo guardado; el sitio no lo toca.
    expect(datos).toEqual({ slug: "ana", clienta: 99, molde: "sabrina", nombre: "Mío" });
  });

  it("nada se guarda en un intermediario y no hay cookies", async () => {
    const respuesta = await pedirContenido({ token: TOKEN, datos: {} });

    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
    expect(respuesta.headers.get("Set-Cookie")).toBeNull();
  });

  it("un 401 del CMS (el token venció, es de otro sitio o la persona ya no puede) da 401, sin contenido", async () => {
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

  it("el contenido en vivo no pasa del tope: un cuerpo de más de 512 KB da 413 y no le llega al CMS", async () => {
    const respuesta = await pedirContenido({ token: TOKEN, datos: { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO) } });

    expect(respuesta.status).toBe(413);
    expect(cms.armarVistaEnVivo).not.toHaveBeenCalled();
  });

  it("el tope se mira también por lo que de verdad llega, no solo por lo que el pedido dice que pesa", async () => {
    const { POST } = await import("@/app/(vista-previa)/s/[slug]/vista-previa/en-vivo/contenido/route");
    const grande = JSON.stringify({ token: TOKEN, datos: { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO) } });
    const pedido = new Request("http://sitio.test/vista-previa/en-vivo/contenido", { method: "POST", headers: { "content-type": "application/json", "content-length": "20" }, body: grande });

    const respuesta = await POST(pedido, { params: Promise.resolve({ slug: SLUG }) });

    expect(respuesta.status).toBe(413);
    expect(cms.armarVistaEnVivo).not.toHaveBeenCalled();
  });

  it("lo que dice el CMS (demasiado grande, demasiados pedidos) llega con su mismo estado, y un 429 conserva Retry-After", async () => {
    for (const estado of [413, 429]) {
      cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(estado, "No se pudo armar la vista previa", 9));
      const respuesta = await pedirContenido({ token: TOKEN, datos: {} });
      expect(respuesta.status).toBe(estado);
      expect(respuesta.headers.get("Retry-After")).toBe(estado === 429 ? "9" : null);
    }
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

  it("manda el token y los datos por POST a la ruta del sitio, sin cookies ni caché, y sin decir qué sitio es", async () => {
    const pedido = vi.fn(async (_direccion: string, _opciones?: RequestInit) => new Response(JSON.stringify(contenidoDeRocio), { status: 200 }));
    vi.stubGlobal("fetch", pedido);
    const { pedirElContenidoEnVivo } = await import("@/lib/vistaEnVivo");

    const contenido = await pedirElContenidoEnVivo(TOKEN, { nombre: "Escrito" });

    const [direccion, opciones] = pedido.mock.calls[0]!;
    // Una dirección relativa del propio host: el proxy la lleva al slug de ese host.
    expect(direccion).toBe("/vista-previa/en-vivo/contenido");
    expect(opciones).toMatchObject({ method: "POST", cache: "no-store" });
    expect(opciones?.credentials).toBe("omit");
    expect(JSON.parse(opciones!.body as string)).toEqual({ token: TOKEN, datos: { nombre: "Escrito" } });
    expect(contenido).toEqual(contenidoDeRocio);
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
  /** El contenido de referencia con otros ajustes: lo que se elige en el editor sin guardar. */
  function conAjustes(base: ContenidoDeSitio, cambio: Partial<ContenidoDeSitio["ajustes"]>, extra: Partial<ContenidoDeSitio> = {}): ContenidoDeSitio {
    return { ...base, ajustes: { ...base.ajustes, ...cambio }, ...extra } as ContenidoDeSitio;
  }

  async function dibujar(contenido: ContenidoDeSitio): Promise<string> {
    const { VistaDelBorrador } = await import("@/components/VistaDelBorrador");
    return renderToStaticMarkup(<VistaDelBorrador contenido={contenido} />);
  }

  it("el contenedor lleva la paleta del borrador, con el fondo y el texto de esa paleta", async () => {
    const html = await dibujar(contenidoDeRocio);

    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETAS.lapacho!))) expect(html, variable).toContain(`${variable}:${valor}`);
    // Y el contenedor pinta con ellas: el `<html>` de este layout tiene la paleta de la vista previa, no la del borrador.
    expect(html).toMatch(/<div class="[^"]*" style="[^"]*--fondo:[^"]*background:var\(--fondo\);color:var\(--texto\)/);
  });

  it("con otra paleta lleva las variables de esa, no las de la anterior", async () => {
    const html = await dibujar(conAjustes(contenidoDeAcosta, { paleta: "azahar" }));

    for (const [variable, valor] of Object.entries(variablesDePaleta(PALETAS.azahar!))) expect(html, variable).toContain(`${variable}:${valor}`);
    expect(PALETAS.azahar!.fondo).not.toBe(PALETAS.lapacho!.fondo);
    expect(html).not.toContain(`--fondo:${PALETAS.lapacho!.fondo}`);
  });

  it("el contenedor lleva las fuentes del molde del borrador y las pone como fuente del texto", async () => {
    const deMarcaPersonal = await dibujar(contenidoDeRocio);
    const dePerfumes = await dibujar(contenidoDeAcosta);

    expect(deMarcaPersonal).toContain('class="fuente-de-titulos fuente-de-texto"');
    expect(dePerfumes).toContain('class="fuente-de-titulos-de-perfumes fuente-de-texto-de-perfumes"');
    // El `<body>` ya tomó la fuente de la vista previa: el contenedor la vuelve a pedir con las variables de su molde.
    expect(dePerfumes).toMatch(/<div class="fuente-de-titulos-de-perfumes fuente-de-texto-de-perfumes" style="[^"]*font-family:var\(--fuente-texto\)/);
  });

  it("el estilo de animación es el del borrador: el proveedor lo lleva y `sin-animacion` se nota", async () => {
    expect(await dibujar(conAjustes(contenidoDeRocio, { estiloDeAnimacion: "sin-animacion" }))).toContain('data-movimiento="sin-animacion"');
    const suave = await dibujar(conAjustes(contenidoDeRocio, { estiloDeAnimacion: "suave" }));
    expect(suave).toContain('data-movimiento="suave"');
    expect(suave).not.toContain('data-movimiento="sin-animacion"');
  });

  it("dibuja la misma página que el público, con los avisos arriba si los hay", async () => {
    const { PaginaGenerica } = await import("@/components/PaginaGenerica");
    // React sube a la cabecera los `<link>` y `<style>` de las secciones: se compara desde donde empieza la página.
    const desdeLaPagina = (html: string) => html.slice(html.indexOf('<div><script type="application/ld+json">'));
    const delPublico = desdeLaPagina(renderToStaticMarkup(<PaginaGenerica sitio={contenidoDeRocio} />));
    const sinAvisos = await dibujar(contenidoDeRocio);
    expect(desdeLaPagina(sinAvisos).startsWith(delPublico)).toBe(true);
    expect(sinAvisos).not.toContain('role="note"');

    const conAvisos = await dibujar({ ...contenidoDeRocio, avisos: ["Falta la foto en «Galería»."] });
    expect(conAvisos).toContain("Falta la foto en «Galería».");
    expect(conAvisos.indexOf('role="note"')).toBeLessThan(conAvisos.indexOf("<header"));
  });

  it("un molde a medida no se dibuja: falla, y la vista deja lo último que dibujó bien", async () => {
    await expect(dibujar(contenidoDeSabrina)).rejects.toThrow();
  });

  it("la vista del marco arranca con lo guardado, sin esperar ningún mensaje, y no dibuja el token", async () => {
    const { VistaEnVivoGenerica } = await import("@/components/VistaEnVivoGenerica");

    const html = renderToStaticMarkup(<VistaEnVivoGenerica inicial={conAjustes(contenidoDeRocio, { nombre: "Guardado en el CMS" })} token={TOKEN} origenDelPanel={PANEL} />);

    expect(html).toContain("Guardado en el CMS");
    expect(html).not.toContain(TOKEN);
  });
});
