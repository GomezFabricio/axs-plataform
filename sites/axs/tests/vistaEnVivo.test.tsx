import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ErrorCms, TOPE_DEL_CUERPO_EN_VIVO, type ContenidoDeSitio } from "@axs/cms-client";
import { anclaDe } from "@axs/cms-client/claves";
import { Renderizador } from "@axs/secciones";
import { PALETA_AXS_DIA, PALETA_AXS_NOCHE, estiloDeLaRaiz } from "@axs/secciones/paletas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { opcionesDelCms } from "@/lib/cms";
import type { OpcionesDeLaVidriera } from "@/lib/contenido";
import { seccionDe } from "@/lib/paginas";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { OPCIONES_DEL_ALTA, PRECIOS, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe, sinSecciones } from "./soporte/vidriera";

/**
 * Copiado de `sites/perfumerias/decants/tests/vistaEnVivo.test.tsx` (D23, D57), con el slug del sitio de Axs, sus paletas, la dirección del
 * CMS de `opcionesDelCms` y los precios que lee el servidor (sección 20 del diseño).
 *
 * La vista al costado del editor, del lado del sitio. El panel enmarca `/vista-previa/en-vivo?token=` y le manda, en cada cambio del
 * formulario, lo que la persona tiene escrito sin guardar; el sitio se lo pide armado al CMS (desde el servidor: sin CORS ni cookies de
 * terceros, que Safari bloquea en un marco) y lo dibuja con todas sus secciones, cada una con su componente completo. Solo el panel puede
 * enmarcarla (`tests/proxy.test.ts`), y sin panel configurado ni existe.
 */

const cms = vi.hoisted(() => ({ obtenerSitio: vi.fn(), armarVistaEnVivo: vi.fn() }));
vi.mock("@axs/cms-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@axs/cms-client")>()),
  obtenerSitio: cms.obtenerSitio,
  armarVistaEnVivo: cms.armarVistaEnVivo,
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: (): never => {
    throw new Error("NO-EXISTE");
  },
}));

const PANEL = "https://panel.prueba.test";
const TOKEN = "datos.firma";
const CONTENIDO = conFotos(contenidoDeLaVidriera());
const OPCIONES: OpcionesDeLaVidriera = { altaSolaAbierta: true, rubros: ["marcaPersonal", "perfumes"] };

beforeEach(() => {
  vi.stubEnv("URL_DEL_PANEL", PANEL);
  olvidarLosPrecios();
  olvidarLasOpciones();
  cms.obtenerSitio.mockResolvedValue(CONTENIDO);
  cms.armarVistaEnVivo.mockResolvedValue(CONTENIDO);
  cmsDeMentira({ precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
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
    expect(cms.obtenerSitio).toHaveBeenCalledWith("sitio-de-axs", { ...opcionesDelCms(), tokenDeVistaPrevia: TOKEN });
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

  it("con un token que vale dibuja la vista con lo guardado, el token, el origen del panel, los precios y las opciones del alta", async () => {
    const { VistaEnVivoDeLaVidriera } = await import("@/components/VistaEnVivoDeLaVidriera");

    const pagina = await abrirPagina(TOKEN);

    expect(cms.obtenerSitio).toHaveBeenCalledWith("sitio-de-axs", { ...opcionesDelCms(), tokenDeVistaPrevia: TOKEN });
    expect(pagina.type).toBe(VistaEnVivoDeLaVidriera);
    expect(pagina.props).toEqual({ inicial: CONTENIDO, token: TOKEN, origenDelPanel: PANEL, precios: PRECIOS, opciones: OPCIONES });
  });

  it("los precios llegan del servidor y sin ellos se ve textos.sinPrecios", async () => {
    const { VistaEnVivoDeLaVidriera } = await import("@/components/VistaEnVivoDeLaVidriera");
    const sinPrecios = seccionDe(CONTENIDO, "axsPlanes")!.textos.sinPrecios;

    const conPrecios = await abrirPagina(TOKEN);
    const html = renderToStaticMarkup(conPrecios as ReactElement<Parameters<typeof VistaEnVivoDeLaVidriera>[0]>);
    expect(html).toContain("29.900");
    expect(html).not.toContain(sinPrecios);

    // La lista de precios no responde: la página pasa `null` y la vista dice `sinPrecios`, sin ningún monto.
    olvidarLosPrecios();
    cmsDeMentira({ precios: { estado: 500, cuerpo: {} }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
    const sinLista = await abrirPagina(TOKEN);
    expect(sinLista.props["precios"]).toBeNull();
    const htmlSinLista = renderToStaticMarkup(sinLista as ReactElement<Parameters<typeof VistaEnVivoDeLaVidriera>[0]>);
    expect(htmlSinLista).toContain(sinPrecios);
    expect(htmlSinLista).not.toMatch(/\$\s?\d/);
  });

  it("la vista previa no indexa", async () => {
    const { metadata } = await import("@/app/(vista-previa)/vista-previa/en-vivo/page");

    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});

/** Lo que manda el panel por la ruta de contenido: el token y los datos sin guardar. */
function pedirContenido(cuerpo: unknown): Promise<Response> {
  return import("@/app/(vista-previa)/vista-previa/en-vivo/contenido/route").then(({ POST }) =>
    POST(
      new Request("http://sitio.test/vista-previa/en-vivo/contenido", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
      }),
    ),
  );
}

describe("POST /vista-previa/en-vivo/contenido", () => {
  it("la ruta de contenido pasa el token y los datos al CMS y devuelve lo que arma", async () => {
    const armado: ContenidoDeSitio = { ...CONTENIDO, avisos: ["Un aviso."] };
    cms.armarVistaEnVivo.mockResolvedValue(armado);

    const respuesta = await pedirContenido({ token: TOKEN, datos: { nombre: "Lo que se escribe" } });

    expect(cms.armarVistaEnVivo).toHaveBeenCalledWith("sitio-de-axs", { nombre: "Lo que se escribe" }, { ...opcionesDelCms(), tokenDeVistaPrevia: TOKEN });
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

  it("lo que dice el CMS (demasiado grande, demasiados pedidos) llega con su mismo estado, y el 429 con cuánto esperar", async () => {
    for (const estado of [413, 429]) {
      cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(estado, "No se pudo armar la vista previa"));
      expect((await pedirContenido({ token: TOKEN, datos: {} })).status).toBe(estado);
    }
    cms.armarVistaEnVivo.mockRejectedValue(new ErrorCms(429, "No se pudo armar la vista previa", 9));
    expect((await pedirContenido({ token: TOKEN, datos: {} })).headers.get("Retry-After")).toBe("9");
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
  it("manda el token y los datos por POST a la ruta del sitio, sin cookies ni caché", async () => {
    const pedido = vi.fn(async (_direccion: string, _opciones?: RequestInit) => new Response(JSON.stringify(CONTENIDO), { status: 200 }));
    vi.stubGlobal("fetch", pedido);
    const { pedirElContenidoEnVivo } = await import("@/lib/vistaEnVivo");

    const contenido = await pedirElContenidoEnVivo(TOKEN, { nombre: "Escrito" });

    const [direccion, opciones] = pedido.mock.calls[0]!;
    expect(direccion).toBe("/vista-previa/en-vivo/contenido");
    expect(opciones).toMatchObject({ method: "POST", cache: "no-store", credentials: "omit" });
    expect(JSON.parse(opciones!.body as string)).toEqual({ token: TOKEN, datos: { nombre: "Escrito" } });
    expect(contenido).toEqual(CONTENIDO);
  });

  it("un 429 lanza DemasiadosPedidos con los segundos de Retry-After, o con unos pocos si no vienen; un 401 da null y otro error lanza", async () => {
    const { pedirElContenidoEnVivo } = await import("@/lib/vistaEnVivo");
    const { DemasiadosPedidos } = await import("@axs/secciones/vista-previa");

    vi.stubGlobal("fetch", async () => new Response("{}", { status: 429, headers: { "Retry-After": "12" } }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toMatchObject({ reintentarEnSegundos: 12 });
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toBeInstanceOf(DemasiadosPedidos);
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 429 }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toMatchObject({ reintentarEnSegundos: 5 });
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).resolves.toBeNull();
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 502 }));
    await expect(pedirElContenidoEnVivo(TOKEN, {})).rejects.toThrow();
  });
});

describe("lo que dibuja la vista previa", () => {
  async function dibujar(contenido: ContenidoDeSitio, precios: typeof PRECIOS | null = PRECIOS): Promise<string> {
    const { VistaDelBorrador } = await import("@/components/VistaDelBorrador");
    return renderToStaticMarkup(<VistaDelBorrador contenido={contenido} precios={precios} opciones={OPCIONES} />);
  }

  /** Las secciones de la página, sin el valor de los `id` que arma `useId` (dependen de dónde está la página en el árbol). */
  const sinIds = (html: string) => html.replace(/_R_[0-9a-z]+_/g, "_ID_");
  /** React sube al principio los `<link>` y los `<style>` de las secciones (las fotos principales, las hojas): se comparan sin ellos. */
  const comoSeComparan = (html: string) => sinIds(html).replace(/<link [^>]*\/>/g, "").replace(/<style[^>]*>[\s\S]*?<\/style>/g, "");

  it("la vista previa dibuja todas las secciones visibles una debajo de otra con su componente completo", async () => {
    const html = await dibujar(CONTENIDO);

    // Todas, en el orden del documento: también las que no van al inicio (los legales, el contacto).
    const anclas = [...documentoDe(<div dangerouslySetInnerHTML={{ __html: html }} />).querySelectorAll("[id]")].map(({ id }) => id);
    const esperadas = CONTENIDO.secciones.map(({ tipo }) => anclaDe(tipo));
    expect(anclas.filter((id) => esperadas.includes(id))).toEqual(esperadas);
    expect(esperadas).toEqual(expect.arrayContaining([anclaDe("axsLegales"), anclaDe("contacto")]));

    // Cada una con el componente de su página, no el resumen del inicio: es lo que dibuja el registro `completa`.
    const datos = datosDelRegistroDe(CONTENIDO, PRECIOS, OPCIONES);
    const completas = renderToStaticMarkup(<Renderizador secciones={CONTENIDO.secciones} ajustes={CONTENIDO.ajustes} registro={crearRegistroDeLaVidriera(datos, "completa")} />);
    const delInicio = renderToStaticMarkup(<Renderizador secciones={CONTENIDO.secciones.filter(({ tipo }) => tipo !== "axsLegales" && tipo !== "contacto")} ajustes={CONTENIDO.ajustes} registro={crearRegistroDeLaVidriera(datos, "inicio")} />);
    expect(comoSeComparan(html)).toContain(comoSeComparan(completas));
    expect(comoSeComparan(html)).not.toContain(comoSeComparan(delInicio));
  });

  it("pone en su contenedor la paleta y el movimiento del contenido que recibe, no los guardados", async () => {
    for (const [clave, paleta] of [
      ["axsDia", PALETA_AXS_DIA],
      ["axsNoche", PALETA_AXS_NOCHE],
    ] as const) {
      const html = await dibujar(contenidoDeLaVidriera({ paleta: clave }));
      for (const [variable, valor] of Object.entries(estiloDeLaRaiz(paleta, clave)).filter(([variable]) => variable.startsWith("--"))) {
        expect(html, `${clave} ${variable}`).toContain(`${variable}:${valor}`);
      }
      expect(html).toMatch(/<div style="[^"]*--fondo:[^"]*background:var\(--fondo\);color:var\(--texto\)/);
    }
    const quieta = { ...CONTENIDO, ajustes: { ...CONTENIDO.ajustes, estiloDeAnimacion: "sin-animacion" as const } };
    expect(await dibujar(quieta)).toContain('data-movimiento="sin-animacion"');
  });

  it("los avisos del CMS van arriba, antes de la primera sección", async () => {
    const html = await dibujar({ ...CONTENIDO, avisos: ["La marca {total} no existe en este texto."] });

    expect(html).toContain("La marca {total} no existe en este texto.");
    expect(html.indexOf('role="note"')).toBeLessThan(html.indexOf(`id="${anclaDe("axsPortada")}"`));
    expect(await dibujar(CONTENIDO)).not.toContain('role="note"');
  });

  it("con «Planes» incompleta en el borrador (el CMS la deja afuera) dibuja solo los avisos, sin romperse", async () => {
    const aviso = "«Planes» está incompleta y no se muestra todavía.";
    const sinPlanes = { ...contenidoDeLaVidriera({ secciones: sinSecciones("axsPlanes") }), avisos: [aviso] };

    const html = await dibujar(sinPlanes);

    expect(html).toContain(aviso);
    expect(html).not.toContain(`id="${anclaDe("axsPortada")}"`);
  });

  it("la vista del marco arranca con lo guardado, sin esperar ningún mensaje, y no dibuja el token", async () => {
    const { VistaEnVivoDeLaVidriera } = await import("@/components/VistaEnVivoDeLaVidriera");
    const guardado = { ...CONTENIDO, ajustes: { ...CONTENIDO.ajustes, nombre: "Guardado en el CMS" } };
    const portada = seccionDe(guardado, "axsPortada")!;

    const html = renderToStaticMarkup(<VistaEnVivoDeLaVidriera inicial={guardado} token={TOKEN} origenDelPanel={PANEL} precios={PRECIOS} opciones={OPCIONES} />);

    expect(html).toContain(portada.titulo);
    expect(html).not.toContain(TOKEN);
  });
});
