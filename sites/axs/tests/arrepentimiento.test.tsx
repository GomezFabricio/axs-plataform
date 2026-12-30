import { existsSync } from "node:fs";
import { join } from "node:path";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, DocumentoLegal, SeccionDeAxsLegales } from "@axs/cms-client";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { accionDelFormularioDeArrepentimiento, comprobarElContactoDeAxs, plazoDeArrepentimiento } from "@/lib/arrepentimiento";
import { parrafosDe } from "@/lib/legales";
import { CONTACTO_DE_EJEMPLO, TEXTOS_DEL_SITIO } from "@/lib/textos";
import { ORIGEN_DEL_CMS, PRECIOS, RAIZ_DEL_SITIO, cmsDeMentira, contenidoDeLaVidriera, documentoDe, enlacesA } from "./soporte/vidriera";

/**
 * La página del botón de arrepentimiento (tarea 12b, sección 15 del diseño, D32, D48, D111): un formulario sin sesión que va directo del
 * navegador al CMS (`POST /api/cobros/arrepentimiento`) y, debajo, el documento `arrepentimiento` de `axsLegales` si llega. Vive en el
 * grupo `(marco)`: se dibuja aunque el CMS no responda, con sus textos del código (`TEXTOS_DEL_SITIO.formularioDeArrepentimiento`), y
 * dice el plazo de arrepentimiento de los parámetros de cobros. Lo que hace con JavaScript se prueba en `formularioDeArrepentimiento.test.tsx`.
 */

// La hoja de estilos y las fuentes las procesa Next: acá no hacen falta (como en `marco.test.tsx`).
vi.mock("@/app/globals.css", () => ({}));
vi.mock("next/font/google", () => ({ Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }) }));

const T = TEXTOS_DEL_SITIO.formularioDeArrepentimiento;

type Pagina = { default: () => Promise<ReactElement>; generateMetadata: () => Promise<Metadata>; revalidate: number };

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(marco)/legales/arrepentimiento/page")) as Pagina;
}

const PUBLICADO = contenidoDeLaVidriera();
const LEGALES = PUBLICADO.secciones.find((seccion): seccion is SeccionDeAxsLegales => seccion.tipo === "axsLegales")!;
const DEL_ARREPENTIMIENTO = LEGALES.documentos.find(({ documento }) => documento === "arrepentimiento")!;
const CON_EL_PLAZO = { ...PRECIOS, diasDeArrepentimiento: 12 };

/** El contenido con los documentos que deje `cambiar`. */
function conDocumentos(cambiar: (documentos: DocumentoLegal[]) => DocumentoLegal[]): ContenidoDeSitio {
  return {
    ...PUBLICADO,
    secciones: PUBLICADO.secciones.map((seccion) => (seccion.tipo === "axsLegales" ? { ...seccion, documentos: cambiar(seccion.documentos) } : seccion)),
  };
}

type Respuesta = { estado: number; cuerpo: unknown } | "falla";

function responder(contenido: Respuesta = { estado: 200, cuerpo: PUBLICADO }, precios: Respuesta = { estado: 200, cuerpo: CON_EL_PLAZO }): string[] {
  return cmsDeMentira({ contenido, precios });
}

async function dibujar(): Promise<Document> {
  return documentoDe(await (await pagina()).default());
}

function textoDe(elemento: Element | null | undefined): string {
  return (elemento?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Todo texto que el documento del CMS podría poner en la página: su título y cada párrafo de sus apartados. */
function textosDelDocumento(documento: DocumentoLegal): string[] {
  return [documento.titulo, ...documento.apartados.flatMap(({ titulo, texto }) => [...(titulo === null ? [] : [titulo]), ...parrafosDe(texto)])];
}

/** Lo que no viene del CMS: el formulario y sus textos del código están, y ningún texto del documento ni de otra sección. */
function soloLoDelCodigo(documento: Document): void {
  expect(documento.querySelector("form")).not.toBeNull();
  expect(textoDe(documento.querySelector("h1"))).toBe(T.titulo);
  expect(documento.querySelector("article")).toBeNull();
  const texto = textoDe(documento.body);
  for (const delCms of textosDelDocumento(DEL_ARREPENTIMIENTO).map((uno) => uno.replace(/\{plazo\}/g, "").slice(0, 40))) expect(texto).not.toContain(delCms);
  expect(texto).not.toContain(PUBLICADO.ajustes.seo.descripcion);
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

describe("la ruta", () => {
  it("la ruta de la página es RUTA_DEL_ARREPENTIMIENTO", () => {
    // Un grupo entre paréntesis no suma a la dirección: `app/(marco)/legales/arrepentimiento/page.tsx` es `/legales/arrepentimiento`.
    expect(RUTA_DEL_ARREPENTIMIENTO).toBe("/legales/arrepentimiento");
    expect(existsSync(join(RAIZ_DEL_SITIO, "app", "(marco)", ...RUTA_DEL_ARREPENTIMIENTO.split("/").filter(Boolean), "page.tsx"))).toBe(true);
    // La vidriera no tiene otra página para la misma dirección (la de los documentos da 404 para `arrepentimiento`, D109 e).
    expect(existsSync(join(RAIZ_DEL_SITIO, "app", "(vidriera)", "legales", "arrepentimiento"))).toBe(false);
  });

  it("se revalida cada 60 segundos, como el contenido (DP7): el documento y el plazo cambian desde el panel", async () => {
    expect((await pagina()).revalidate).toBe(60);
  });
});

describe("sin el CMS", () => {
  it("el formulario se dibuja con el CMS caído, y no hay texto que venga del CMS", async () => {
    responder("falla", "falla");

    soloLoDelCodigo(await dibujar());
  });

  it("el formulario se dibuja con el sitio noDisponible, y no hay texto que venga del CMS", async () => {
    responder({ estado: 200, cuerpo: { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." } });
    const documento = await dibujar();

    soloLoDelCodigo(documento);
    expect(textoDe(documento.body)).not.toContain("Este sitio no está disponible por ahora.");
  });

  it("el formulario se dibuja con axsLegales sin el documento arrepentimiento, y no hay texto que venga del CMS", async () => {
    responder({ estado: 200, cuerpo: conDocumentos((documentos) => documentos.filter(({ documento }) => documento !== "arrepentimiento")) });
    const documento = await dibujar();

    soloLoDelCodigo(documento);
    // La privacidad tampoco se cuela: es de su página.
    const privacidad = LEGALES.documentos.find(({ documento: clave }) => clave === "privacidad")!;
    expect(textoDe(documento.body)).not.toContain(privacidad.titulo);
  });

  it("con el CMS que responde 500, igual", async () => {
    responder({ estado: 500, cuerpo: {} }, { estado: 500, cuerpo: {} });

    soloLoDelCodigo(await dibujar());
  });
});

describe("el plazo de arrepentimiento (D87 c, D111)", () => {
  it("la página dice el plazo de los parámetros de cobros, que llega con los precios", async () => {
    responder();

    expect(textoDe((await dibujar()).querySelector("main, body"))).toContain(T.plazo.replace("{plazo}", "12 días corridos"));
  });

  it("sin el CMS lo dice igual, con el mínimo de la ley y sin un número inventado", async () => {
    responder("falla", "falla");
    const texto = textoDe((await dibujar()).body);

    expect(texto).toContain(T.plazo.replace("{plazo}", T.plazoSinDato));
    expect(texto).not.toContain("{plazo}");
  });

  it("con precios que no traen el plazo (un CMS de antes), lo dice como sin el CMS", async () => {
    responder({ estado: 200, cuerpo: PUBLICADO }, { estado: 200, cuerpo: PRECIOS });

    expect(textoDe((await dibujar()).body)).toContain(T.plazo.replace("{plazo}", T.plazoSinDato));
  });

  it("plazoDeArrepentimiento dice los días corridos, o el mínimo de la ley sin el dato", () => {
    expect(plazoDeArrepentimiento(10)).toBe("10 días corridos");
    expect(plazoDeArrepentimiento(30)).toBe("30 días corridos");
    expect(plazoDeArrepentimiento(undefined)).toBe(T.plazoSinDato);
    expect(plazoDeArrepentimiento(null)).toBe(T.plazoSinDato);
  });
});

describe("con el documento", () => {
  it("con el documento, se dibuja debajo del formulario, como h2 con sus apartados en h3 y el plazo en su marca", async () => {
    responder();
    const documento = await dibujar();
    const formulario = documento.querySelector("form")!;
    const articulo = documento.querySelector("article")!;

    expect(articulo).not.toBeNull();
    // Debajo: el formulario va antes en el documento.
    expect(formulario.compareDocumentPosition(articulo) & 4).toBe(4);
    // El `h1` es siempre el del código, también con el documento: la página se titula igual con el CMS y sin él.
    expect(documento.querySelectorAll("h1")).toHaveLength(1);
    expect(textoDe(documento.querySelector("h1"))).toBe(T.titulo);
    expect(textoDe(articulo.querySelector("h2"))).toBe(DEL_ARREPENTIMIENTO.titulo);
    expect([...articulo.querySelectorAll("h3")].map(textoDe)).toEqual(DEL_ARREPENTIMIENTO.apartados.flatMap(({ titulo }) => (titulo === null ? [] : [titulo])));
    // El texto de partida dice el plazo con `{plazo}`: la página lo llena con el mismo dato que dice arriba.
    expect(textoDe(articulo)).toContain("12 días corridos");
    expect(textoDe(articulo)).not.toContain("{plazo}");
  });

  it("con el documento y sin el plazo, la marca se llena con el mínimo de la ley: nunca queda {plazo} a la vista", async () => {
    responder({ estado: 200, cuerpo: PUBLICADO }, "falla");
    const articulo = (await dibujar()).querySelector("article");

    expect(textoDe(articulo)).toContain(T.plazoSinDato);
    expect(textoDe(articulo)).not.toContain("{plazo}");
  });

  it("el formulario y el documento declaran su fondo, y entre los dos queda un solo aire (D102)", async () => {
    responder();
    const documento = await dibujar();
    const seccion = documento.querySelector("form")!.closest("section")!;
    const articulo = documento.querySelector("article")!;

    expect(seccion.getAttribute("data-fondo")).toBe("base");
    expect(articulo.getAttribute("data-fondo")).toBe("base");
    // El grupo (marco) no carga `vidriera.css`, que saca el aire de arriba de la segunda: la sección no suma el suyo de abajo.
    expect(seccion.getAttribute("class") ?? "").not.toMatch(/(^|\s)pb-/);
  });
});

describe("sin JavaScript (Foco 13, D48)", () => {
  it("el HTML del servidor tiene un <form method=\"post\"> con action en POST /api/cobros/arrepentimiento del CMS y los campos correo y sitio con esos name", async () => {
    responder("falla", "falla");
    const formulario = (await dibujar()).querySelector("form")!;

    expect(formulario.getAttribute("method")).toBe("post");
    expect(formulario.getAttribute("action")).toBe(`${ORIGEN_DEL_CMS}/api/cobros/arrepentimiento`);
    expect([...formulario.querySelectorAll("input")].map((campo) => campo.getAttribute("name"))).toEqual(["correo", "sitio"]);
    // El navegador valida solo antes de mandar: sin `novalidate` en el HTML del servidor (con JavaScript, lo pone el formulario).
    expect(formulario.hasAttribute("novalidate")).toBe(false);
    expect(formulario.querySelector('input[name="correo"]')?.getAttribute("type")).toBe("email");
    expect([...formulario.querySelectorAll("input")].every((campo) => campo.hasAttribute("required"))).toBe(true);
  });

  it("ningún dato puede terminar en la dirección: ni GET, ni una consulta en el action, ni un botón que cambie el método o el destino", async () => {
    responder();
    const formulario = (await dibujar()).querySelector("form")!;
    const accion = new URL(formulario.getAttribute("action")!);

    expect(formulario.getAttribute("method")).not.toMatch(/get/i);
    expect(accion.search).toBe("");
    expect(accion.hash).toBe("");
    for (const control of formulario.querySelectorAll("button, input")) {
      expect(control.hasAttribute("formmethod"), control.outerHTML).toBe(false);
      expect(control.hasAttribute("formaction"), control.outerHTML).toBe(false);
    }
    // Ningún campo escondido: lo único que se manda es lo que la persona escribe.
    expect(formulario.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
  });

  it("el <noscript> muestra el correo y el WhatsApp de Axs de TEXTOS_DEL_SITIO", async () => {
    responder("falla", "falla");
    const html = renderToStaticMarkup(await (await pagina()).default());
    const sinJavaScript = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";

    expect(sinJavaScript).toContain(`href="mailto:${T.correoDeAxs}"`);
    expect(sinJavaScript).toContain(T.correoDeAxs);
    expect(sinJavaScript).toContain(`href="https://wa.me/${T.whatsappDeAxs.numero}"`);
    expect(sinJavaScript).toContain(T.whatsappDeAxs.texto);
  });

  it("el <noscript> no manda al panel como camino sin JavaScript: el panel pide iniciar sesión (D48)", async () => {
    responder();
    const html = renderToStaticMarkup(await (await pagina()).default());
    const sinJavaScript = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";
    const destinos = [...sinJavaScript.matchAll(/href="([^"]*)"/g)].map(([, destino]) => destino);

    expect(destinos).toEqual([`mailto:${T.correoDeAxs}`, `https://wa.me/${T.whatsappDeAxs.numero}`]);
    expect(sinJavaScript).not.toMatch(/panel|admin|iniciar sesi/i);
  });
});

describe("accionDelFormularioDeArrepentimiento (B4, D64)", () => {
  it("con URL_DEL_CMS interna y NEXT_PUBLIC_URL_DEL_CMS pública, el action es la pública", () => {
    vi.stubEnv("URL_DEL_CMS", "http://cms-interno:3000");
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "https://cms.axs.example");

    expect(accionDelFormularioDeArrepentimiento()).toBe("https://cms.axs.example/api/cobros/arrepentimiento");
  });

  it("la página dibuja el action público aunque el servidor lea el CMS por la dirección interna", async () => {
    vi.stubEnv("URL_DEL_CMS", "http://cms-interno:3000");
    const pedidas = responder();
    const formulario = (await dibujar()).querySelector("form")!;

    expect(formulario.getAttribute("action")).toBe(`${ORIGEN_DEL_CMS}/api/cobros/arrepentimiento`);
    expect(pedidas.every((pedida) => pedida.startsWith("http://cms-interno:3000/"))).toBe(true);
  });

  it("una barra al final de la dirección no duplica la del camino", () => {
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "https://cms.axs.example/");

    expect(accionDelFormularioDeArrepentimiento()).toBe("https://cms.axs.example/api/cobros/arrepentimiento");
  });

  it("en desarrollo, sin la variable, el CMS local, como opcionesDelCms", () => {
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "");
    vi.stubEnv("NODE_ENV", "development");

    expect(accionDelFormularioDeArrepentimiento()).toBe("http://localhost:3101/api/cobros/arrepentimiento");
  });

  it("en producción, sin la variable, no adivina: lanza con un mensaje que la nombra", () => {
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "");
    vi.stubEnv("URL_DEL_CMS", "http://cms-interno:3000");
    vi.stubEnv("NODE_ENV", "production");

    expect(() => accionDelFormularioDeArrepentimiento()).toThrow(/NEXT_PUBLIC_URL_DEL_CMS/);
  });
});

describe("los metadatos", () => {
  it("el título y la descripción son de TEXTOS_DEL_SITIO, no del CMS, con el título tal cual (D89) y sin pedirle nada al CMS", async () => {
    const pedidas = responder();
    const datos = await (await pagina()).generateMetadata();

    expect(datos.title).toEqual({ absolute: `${T.titulo} · ${TEXTOS_DEL_SITIO.marca}` });
    expect(datos.description).toBe(T.descripcion);
    expect(pedidas).toEqual([]);
  });

  it("sin la señal de indexar, noindex; con la señal y la dirección, se indexa con su canónica (D50, D44)", async () => {
    responder();
    expect((await (await pagina()).generateMetadata()).robots).toEqual({ index: false, follow: false });
    expect((await (await pagina()).generateMetadata()).alternates).toBeUndefined();

    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const datos = await (await pagina()).generateMetadata();
    expect(datos.robots).toEqual({ index: true, follow: true });
    expect(datos.alternates).toEqual({ canonical: RUTA_DEL_ARREPENTIMIENTO });
    expect(String(datos.metadataBase)).toBe("https://axs.com.ar/");
  });
});

describe("el correo y el WhatsApp de ejemplo (D112)", () => {
  /** Un número de WhatsApp que no es el de ejemplo, como se lee. */
  const REAL = "WhatsApp: +54 9 370 411-1111";

  it("con la señal de indexar, la página lanza si el correo o el WhatsApp de Axs son los de ejemplo: el build de producción no pasa", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    responder();

    await expect((await pagina()).default()).rejects.toThrow(/correoDeAxs[\s\S]*whatsappDeAxs|whatsappDeAxs[\s\S]*correoDeAxs/);
    expect(() => comprobarElContactoDeAxs({ correo: CONTACTO_DE_EJEMPLO.correo, whatsapp: "5493704111111", textoDelWhatsapp: REAL })).toThrow(/correoDeAxs/);
    expect(() => comprobarElContactoDeAxs({ correo: "arrepentimiento@axs.com.ar", whatsapp: CONTACTO_DE_EJEMPLO.whatsapp, textoDelWhatsapp: T.whatsappDeAxs.texto })).toThrow(/whatsappDeAxs/);
    expect(() => comprobarElContactoDeAxs({ correo: "arrepentimiento@axs.com.ar", whatsapp: "5493704111111", textoDelWhatsapp: REAL })).not.toThrow();
  });

  it("con la señal de indexar, también lanza si el número que se lee no es el del enlace: el real en el enlace y el de ejemplo a la vista no pasan", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");

    // Al poner el número real, el enlace va al real; si el texto sigue diciendo el de ejemplo, la persona lee otro número.
    expect(() => comprobarElContactoDeAxs({ correo: "arrepentimiento@axs.com.ar", whatsapp: "5493704111111", textoDelWhatsapp: T.whatsappDeAxs.texto })).toThrow(
      /whatsappDeAxs\.texto/,
    );
    expect(() => comprobarElContactoDeAxs({ correo: "arrepentimiento@axs.com.ar", whatsapp: "5493704111111", textoDelWhatsapp: "WhatsApp: +54 9 370 411-1112" })).toThrow(
      /whatsappDeAxs\.texto/,
    );
  });

  it("sin la señal (desarrollo, la copia de prueba), la página se dibuja con los de ejemplo", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    responder();

    await expect((await pagina()).default()).resolves.toBeTruthy();
    expect(() => comprobarElContactoDeAxs({ correo: CONTACTO_DE_EJEMPLO.correo, whatsapp: "5493704111111", textoDelWhatsapp: T.whatsappDeAxs.texto })).not.toThrow();
  });

  it("los textos de hoy son los de ejemplo, de la constante compartida, no una copia", () => {
    expect(T.correoDeAxs).toBe(CONTACTO_DE_EJEMPLO.correo);
    expect(T.whatsappDeAxs.numero).toBe(CONTACTO_DE_EJEMPLO.whatsapp);
  });

  it("el número que se lee es el del enlace: las cifras del texto del WhatsApp son las de su número (D124)", () => {
    expect(T.whatsappDeAxs.texto.replace(/\D/g, "")).toBe(T.whatsappDeAxs.numero);
  });
});

describe("en el marco", () => {
  it("la página está en el grupo (marco): tiene la cabecera y el pie del 6 con su enlace fijo", async () => {
    responder("falla", "falla");
    const { default: MarcoDeAxs } = (await import("@/app/(marco)/layout")) as { default: (props: { children: ReactNode }) => ReactElement };
    const documento = documentoDe(<MarcoDeAxs>{await (await pagina()).default()}</MarcoDeAxs>);

    // La cabecera y el pie, cada uno con el enlace al botón de arrepentimiento, y la página adentro de `main`.
    expect(documento.querySelector("header")).not.toBeNull();
    expect(documento.querySelector("footer")).not.toBeNull();
    expect(enlacesA(documento, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(2);
    expect(documento.querySelector("main#contenido form")).not.toBeNull();
  });
});
