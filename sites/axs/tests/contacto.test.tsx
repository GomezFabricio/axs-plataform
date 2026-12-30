import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeContacto } from "@axs/cms-client";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CABEZA_DE_PAGINA, TITULO_DE_PAGINA } from "@/components/vidriera/clases";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { RUTAS } from "@/lib/paginas";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe, fotoDelCms, sinSecciones } from "./soporte/vidriera";

/**
 * La página de contacto (tarea 12, sección 6 del diseño): la sección `contacto` del documento, dibujada con el componente de Axs sobre la
 * grilla de la página (D106; el brief pedía «la sección del catálogo», de antes del pase de diseño, D109). Es para quien prefiere hablar:
 * el formulario abre el WhatsApp de Axs con lo escrito. Con la sección oculta, la página no existe.
 */

type Pagina = { default: () => Promise<ReactElement | null>; generateMetadata: () => Promise<Metadata>; revalidate: number };

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(vidriera)/contacto/page")) as Pagina;
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());
const CONTACTO = PUBLICADO.secciones.find((seccion): seccion is SeccionDeContacto => seccion.tipo === "contacto")!;

function responder(contenido: unknown = PUBLICADO) {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido }, precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
}

async function dibujar(contenido: unknown = PUBLICADO): Promise<Document> {
  responder(contenido);
  const arbol = await (await pagina()).default();
  if (arbol === null) throw new Error("La página de contacto no dibujó nada.");
  return documentoDe(arbol);
}

/** Lo que lanza `notFound()` de Next: la página da 404 con el `not-found.tsx` del grupo. */
async function esNoEncontrada(promesa: Promise<unknown>): Promise<boolean> {
  try {
    await promesa;
    return false;
  } catch (error) {
    return (error as { digest?: unknown }).digest === "NEXT_HTTP_ERROR_FALLBACK;404";
  }
}

function textoDe(elemento: Element | null | undefined): string {
  return (elemento?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function lleva(elemento: Element | null | undefined, clases: string): boolean {
  if (!elemento) return false;
  const propias = new Set((elemento.getAttribute("class") ?? "").split(/\s+/));
  return clases.split(/\s+/).every((clase) => propias.has(clase));
}

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", ORIGEN_DEL_CMS);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("la página de contacto", () => {
  it("se revalida cada 60 segundos, como el contenido (DP7)", async () => {
    expect((await pagina()).revalidate).toBe(60);
  });

  it("contacto dibuja la sección de contacto con el componente de Axs (D106): su título es el único h1, con el formulario del CMS", async () => {
    const documento = await dibujar();
    const seccion = documento.getElementById(anclaDe("contacto"));
    const titulos = documento.querySelectorAll("h1");
    const boton = seccion?.querySelector('button[type="submit"]');

    expect(seccion).not.toBeNull();
    expect(titulos).toHaveLength(1);
    expect(textoDe(titulos[0])).toBe(CONTACTO.titulo);
    expect(textoDe(seccion)).toContain(CONTACTO.descripcion);
    expect([...(seccion?.querySelectorAll("label") ?? [])].map(textoDe)).toEqual([
      CONTACTO.formulario.etiquetaNombre,
      CONTACTO.formulario.etiquetaContacto,
      CONTACTO.formulario.etiquetaMensaje,
    ]);
    // El botón del componente de Axs, no la píldora con sombra del catálogo (D100, D106).
    expect(textoDe(boton)).toBe(CONTACTO.formulario.textoDelBoton);
    expect(boton?.getAttribute("style")).toContain("border-radius:var(--radio-boton)");
    expect(boton?.getAttribute("style")).not.toContain("--radio-pill");
  });

  it("el título tiene la forma del título de las otras páginas y la sección arranca a la misma distancia de la cabecera", async () => {
    const seccion = (await dibujar()).getElementById(anclaDe("contacto"));

    expect(seccion?.querySelector("h1")?.getAttribute("class")).toBe(TITULO_DE_PAGINA);
    expect(lleva(seccion, CABEZA_DE_PAGINA)).toBe(true);
    expect(seccion?.getAttribute("data-fondo")).toBe("base");
  });

  it("con contacto oculta, /contacto da 404", async () => {
    responder({ ...PUBLICADO, secciones: sinSecciones("contacto")(PUBLICADO.secciones) });

    expect(await esNoEncontrada((await pagina()).default())).toBe(true);
  });

  it("sin servicio no dibuja nada: el layout pone la página neutra", async () => {
    responder({ estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });

    expect(await (await pagina()).default()).toBeNull();
  });

  it("sin JavaScript (o antes de hidratar), lo escrito nunca va en la dirección: el formulario se manda por POST a la misma página (D110)", async () => {
    const formulario = (await dibujar()).querySelector("main form, form");

    expect(formulario?.getAttribute("method")).toBe("post");
    expect(formulario?.hasAttribute("action")).toBe(false);
  });

  it("sin JavaScript, un <noscript> ofrece el WhatsApp de Axs con el texto del enlace de la confirmación, del CMS (D110)", async () => {
    responder();
    const html = renderToStaticMarkup((await (await pagina()).default())!);
    const sinJavaScript = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";

    expect(sinJavaScript).toContain(`href="https://wa.me/${PUBLICADO.ajustes.datosDeContacto.whatsapp.replace(/[^0-9]/g, "")}"`);
    expect(sinJavaScript).toContain(CONTACTO.confirmacion.textoDelEnlace);
  });

  it("no pide los precios ni las opciones del alta: no muestra ninguno", async () => {
    const pedidas = cmsDeMentira({ contenido: { estado: 200, cuerpo: PUBLICADO } });
    await (await pagina()).default();

    expect(pedidas.filter((pedida) => !pedida.endsWith("/api/sitios/sitio-de-axs/contenido"))).toEqual([]);
  });
});

describe("generateMetadata de /contacto", () => {
  const IMAGEN = fotoDelCms("axs-compartir.png", 1200, 630);
  const CON_IMAGEN = { ...PUBLICADO, ajustes: { ...PUBLICADO.ajustes, seo: { ...PUBLICADO.ajustes.seo, imagen: IMAGEN } } };

  async function metadatos(contenido: unknown = CON_IMAGEN): Promise<Metadata> {
    responder(contenido);
    return (await pagina()).generateMetadata();
  }

  it("da el título de la sección con la marca, la descripción y la imagen para compartir de ajustes.seo y la canónica, con URL_DEL_SITIO_DE_AXS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos();

    // La sección no tiene `seo` propio (sección 16 del diseño): su título con la marca, como los `seo.titulo` de partida (D109).
    expect(datos.title).toEqual({ absolute: `${CONTACTO.titulo} · ${PUBLICADO.ajustes.nombre}` });
    expect(datos.description).toBe(PUBLICADO.ajustes.seo.descripcion);
    expect(datos.alternates).toEqual({ canonical: RUTAS.contacto });
    expect(datos.openGraph).toMatchObject({ url: "https://axs.com.ar/contacto", images: [{ url: IMAGEN.url, width: 1200, height: 630 }] });
    expect(datos.robots).toEqual({ index: false, follow: false });
  });

  it("sin URL_DEL_SITIO_DE_AXS, sin canónica ni imagen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: `${CONTACTO.titulo} · ${PUBLICADO.ajustes.nombre}` });
    expect(datos.description).toBe(PUBLICADO.ajustes.seo.descripcion);
    expect(datos.alternates).toBeUndefined();
    expect(datos.openGraph).not.toHaveProperty("images");
    expect(datos.openGraph).not.toHaveProperty("url");
  });

  it("noindex con el sitio noDisponible, aunque se pueda indexar (D51)", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const datos = await metadatos({ estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });

    expect(datos.robots).toEqual({ index: false, follow: false });
    expect(datos.title).toBe("Este sitio no está disponible por ahora.");
  });

  it("con contacto oculta no dice ninguna canónica: queda lo del layout y el 404", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");

    expect(await metadatos({ ...CON_IMAGEN, secciones: sinSecciones("contacto")(CON_IMAGEN.secciones) })).toEqual({});
  });
});
