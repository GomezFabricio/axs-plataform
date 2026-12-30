import { anclaDe } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, DocumentoLegal, SeccionDeAxsLegales } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxsDocumentoLegal } from "@/components/vidriera/AxsDocumentoLegal";
import { COLUMNA_ANCHA_A_LA_DERECHA, COLUMNA_ANGOSTA_A_LA_IZQUIERDA } from "@/components/vidriera/clases";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { parrafosDe, rutaDelDocumento } from "@/lib/legales";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe, fotoDelCms, sinSecciones } from "./soporte/vidriera";

/**
 * La página de la política de privacidad (tarea 12, secciones 6, 8.8 y 15 del diseño): el documento `privacidad` de `axsLegales`, con su
 * título como el único `h1`, la fecha de actualización arriba y, por cada apartado, su título y un párrafo por cada bloque de texto separado
 * por una línea en blanco. Texto plano: ningún HTML del CMS se interpreta. Solo `privacidad` tiene página en la vidriera; el arrepentimiento es
 * la página del marco (12b) y las condiciones, las del alta.
 */

type Parametros = { params: Promise<{ documento: string }> };
type Pagina = {
  default: (props: Parametros) => Promise<ReactElement | null>;
  generateMetadata: (props: Parametros) => Promise<Metadata>;
  generateStaticParams: () => Promise<Array<{ documento: string }>>;
  revalidate: number;
};

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(vidriera)/legales/[documento]/page")) as Pagina;
}

function conRuta(documento: string): Parametros {
  return { params: Promise.resolve({ documento }) };
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());

function legalesDe(contenido: ContenidoDeSitio): SeccionDeAxsLegales {
  return contenido.secciones.find((seccion): seccion is SeccionDeAxsLegales => seccion.tipo === "axsLegales")!;
}

const PRIVACIDAD = legalesDe(PUBLICADO).documentos.find(({ documento }) => documento === "privacidad")!;
const ARREPENTIMIENTO = legalesDe(PUBLICADO).documentos.find(({ documento }) => documento === "arrepentimiento")!;

/** El contenido con los documentos de `axsLegales` cambiados. */
function conDocumentos(cambio: (documentos: DocumentoLegal[]) => DocumentoLegal[], contenido: ContenidoDeSitio = PUBLICADO): ContenidoDeSitio {
  return { ...contenido, secciones: contenido.secciones.map((una) => (una.tipo === "axsLegales" ? { ...una, documentos: cambio(una.documentos) } : una)) };
}

/** Un documento de privacidad con un apartado de dos bloques (uno con un `<script>` escrito en el panel) y otro sin título. */
const CON_HTML: DocumentoLegal = {
  ...PRIVACIDAD,
  actualizadoEl: "2027-04-01",
  apartados: [
    { titulo: "Qué datos pedimos", texto: "Tu nombre y tu correo.\n\nNada más <script>alert(1)</script> que eso.\nY sigue en el mismo párrafo." },
    { titulo: null, texto: "Un apartado sin título, con un solo bloque." },
  ],
};

function responder(contenido: unknown = PUBLICADO) {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido }, precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
}

async function dibujar(ruta: string, contenido: unknown = PUBLICADO): Promise<Document> {
  responder(contenido);
  const arbol = await (await pagina()).default(conRuta(ruta));
  if (arbol === null) throw new Error("La página del documento no dibujó nada.");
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

describe("la página de la política de privacidad", () => {
  it("se revalida cada 60 segundos, como el contenido (DP7)", async () => {
    expect((await pagina()).revalidate).toBe(60);
  });

  it("su dirección es /legales/privacidad", () => {
    expect(rutaDelDocumento("privacidad")).toBe("/legales/privacidad");
  });

  it("el documento de privacidad tiene su título, la fecha de actualización y un párrafo por bloque de texto, sin HTML", async () => {
    const documento = await dibujar("privacidad", conDocumentos((documentos) => documentos.map((uno) => (uno.documento === "privacidad" ? CON_HTML : uno))));
    const titulos = documento.querySelectorAll("h1");
    const fecha = documento.querySelector("time");
    const [conTitulo, sinTitulo] = [...documento.querySelectorAll("[data-apartado]")];

    expect(titulos).toHaveLength(1);
    expect(textoDe(titulos[0])).toBe(CON_HTML.titulo);
    // La fecha es un día de calendario: «1 de abril de 2027», también con el servidor en UTC (Foco 2), con su valor de máquina.
    expect(fecha?.getAttribute("datetime")).toBe("2027-04-01");
    expect(textoDe(fecha)).toBe("1 de abril de 2027");
    expect(textoDe(fecha?.parentElement)).toBe(`${TEXTOS_DEL_SITIO.vidriera.actualizadoEl} 1 de abril de 2027`);
    // Un título por apartado que lo tiene, un nivel debajo del de la página.
    expect([...documento.querySelectorAll("h2")].map(textoDe)).toEqual(["Qué datos pedimos"]);
    expect([...conTitulo!.querySelectorAll("p")].map(textoDe)).toEqual(["Tu nombre y tu correo.", "Nada más <script>alert(1)</script> que eso. Y sigue en el mismo párrafo."]);
    expect([...sinTitulo!.querySelectorAll("p")].map(textoDe)).toEqual(["Un apartado sin título, con un solo bloque."]);
    expect(sinTitulo!.querySelector("h2, h3")).toBeNull();
    // El `<script>` del panel sale como texto: ningún elemento nuevo en la página.
    expect(documento.querySelectorAll("script")).toHaveLength(0);
  });

  it("con el texto de partida, cada apartado con su título y sus párrafos, y nada del arrepentimiento", async () => {
    const documento = await dibujar("privacidad");
    const apartados = [...documento.querySelectorAll("[data-apartado]")];

    expect(apartados).toHaveLength(PRIVACIDAD.apartados.length);
    PRIVACIDAD.apartados.forEach((apartado, indice) => {
      expect(textoDe(apartados[indice]!.querySelector("h2"))).toBe(apartado.titulo);
      expect([...apartados[indice]!.querySelectorAll("p")].map(textoDe)).toEqual(parrafosDe(apartado.texto));
    });
    expect(textoDe(documento.body)).not.toContain(ARREPENTIMIENTO.titulo);
  });

  it("cada apartado es una fila de la grilla de la página: su título en la angosta de la izquierda y el texto en la ancha (D102)", async () => {
    const documento = await dibujar("privacidad", conDocumentos((documentos) => documentos.map((uno) => (uno.documento === "privacidad" ? CON_HTML : uno))));
    const [conTitulo, sinTitulo] = [...documento.querySelectorAll("[data-apartado]")];

    expect(documento.querySelector("[data-fondo]")?.getAttribute("data-fondo")).toBe("base");
    expect(lleva(conTitulo, "grid-cols-12")).toBe(true);
    expect(lleva(conTitulo!.querySelector("h2"), COLUMNA_ANGOSTA_A_LA_IZQUIERDA)).toBe(true);
    expect(lleva(conTitulo!.querySelector("p")?.parentElement, COLUMNA_ANCHA_A_LA_DERECHA)).toBe(true);
    // Sin título, el texto sigue en la misma columna: los textos de todos los apartados arrancan en la misma x.
    expect(lleva(sinTitulo!.querySelector("p")?.parentElement, COLUMNA_ANCHA_A_LA_DERECHA)).toBe(true);
    // El largo de línea de un texto para leer (anti-IA, sección 2: de 65 a 75 caracteres). Con Bricolage a 17 px, 68ch daban 83 a 87 por
    // renglón a 1440 (medido en el navegador); 60ch dan 75 o menos (D114).
    expect(conTitulo!.querySelector("p")?.parentElement?.getAttribute("class")).toContain("max-w-[60ch]");
  });
});

describe("las rutas de los legales", () => {
  it("/legales/otro y /legales/terminos dan 404", async () => {
    responder();
    // `terminos`: las condiciones son las del alta (sección 15). `arrepentimiento`: es la página del marco, no de la vidriera (12b).
    for (const ruta of ["otro", "terminos", "arrepentimiento", "Privacidad", "%2e%2e"]) {
      expect(await esNoEncontrada((await pagina()).default(conRuta(ruta))), ruta).toBe(true);
    }
  });

  it("sin el documento privacidad en axsLegales, /legales/privacidad da 404 y no se arma", async () => {
    const sinPrivacidad = conDocumentos((documentos) => documentos.filter(({ documento }) => documento !== "privacidad"));
    responder(sinPrivacidad);

    expect(await esNoEncontrada((await pagina()).default(conRuta("privacidad")))).toBe(true);
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([]);
  });

  it("se arma al construir la página de privacidad, y ninguna sin servicio", async () => {
    responder();
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([{ documento: "privacidad" }]);

    responder({ estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([]);
  });

  it("sin servicio no dibuja nada: el layout pone la página neutra", async () => {
    responder({ estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });

    expect(await (await pagina()).default(conRuta("privacidad"))).toBeNull();
  });
});

describe("parrafosDe", () => {
  it("cada línea en blanco separa un párrafo, también con espacios o con saltos de Windows; los bloques vacíos no cuentan", () => {
    expect(parrafosDe("Uno.\n\nDos.\r\n  \r\nTres.\n\n\n\n")).toEqual(["Uno.", "Dos.", "Tres."]);
    expect(parrafosDe("Una línea\ny la que sigue")).toEqual(["Una línea\ny la que sigue"]);
    expect(parrafosDe("   ")).toEqual([]);
  });
});

describe("AxsDocumentoLegal, también para la página del arrepentimiento (12b)", () => {
  it("con el nivel 2, el título es un h2 y los apartados h3: va debajo del h1 de otra página", () => {
    const documento = documentoDe(<AxsDocumentoLegal documento={ARREPENTIMIENTO} nivel={2} />);

    expect(documento.querySelector("h1")).toBeNull();
    expect(textoDe(documento.querySelector("h2"))).toBe(ARREPENTIMIENTO.titulo);
    expect([...documento.querySelectorAll("h3")].map(textoDe)).toEqual(ARREPENTIMIENTO.apartados.map(({ titulo }) => titulo));
  });

  it("llena las marcas del texto con los valores que recibe y nunca dibuja una marca sin llenar: la quita (D112)", () => {
    const conMarcas: DocumentoLegal = { ...ARREPENTIMIENTO, apartados: [{ titulo: null, texto: "Tenés {dias} días para arrepentirte. Esto {otra} queda." }] };
    const documento = documentoDe(<AxsDocumentoLegal documento={conMarcas} valores={{ dias: "10" }} />);

    expect(textoDe(documento.querySelector("p[data-parrafo]"))).toBe("Tenés 10 días para arrepentirte. Esto queda.");
  });

  it("sin valores, {plazo} dice el mínimo de la ley y no queda a la vista (la privacidad o la vista previa no lo llenan, D112)", () => {
    const conPlazo: DocumentoLegal = { ...ARREPENTIMIENTO, apartados: [{ titulo: null, texto: "Tenés {plazo} desde tu primer pago." }] };
    const documento = documentoDe(<AxsDocumentoLegal documento={conPlazo} />);

    expect(textoDe(documento.querySelector("p[data-parrafo]"))).toBe(`Tenés ${TEXTOS_DEL_SITIO.formularioDeArrepentimiento.plazoSinDato} desde tu primer pago.`);
    expect(textoDe(documento.body)).not.toMatch(/\{[A-Za-z]+\}/);
  });

  it("la página completa del registro dibuja axsLegales con los dos documentos (la vista previa, tarea 13), y el inicio no", () => {
    const datos = datosDelRegistroDe(PUBLICADO, PRECIOS, null);
    const documento = documentoDe(<Renderizador secciones={[legalesDe(PUBLICADO)]} ajustes={PUBLICADO.ajustes} registro={crearRegistroDeLaVidriera(datos, "completa")} />);

    expect([...documento.querySelectorAll("h1")].map(textoDe)).toEqual([PRIVACIDAD.titulo, ARREPENTIMIENTO.titulo]);
    expect(documento.getElementById(anclaDe("axsLegales"))).not.toBeNull();
    expect(crearRegistroDeLaVidriera(datos, "inicio").axsLegales).toBeUndefined();
  });
});

describe("generateMetadata de /legales/privacidad", () => {
  const IMAGEN = fotoDelCms("axs-compartir.png", 1200, 630);
  const CON_IMAGEN = { ...PUBLICADO, ajustes: { ...PUBLICADO.ajustes, seo: { ...PUBLICADO.ajustes.seo, imagen: IMAGEN } } };

  async function metadatos(contenido: unknown = CON_IMAGEN, ruta = "privacidad"): Promise<Metadata> {
    responder(contenido);
    return (await pagina()).generateMetadata(conRuta(ruta));
  }

  it("da el título del documento con la marca, la descripción y la imagen para compartir de ajustes.seo y la canónica, con URL_DEL_SITIO_DE_AXS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos();

    // El documento no tiene `seo` propio: su título con la marca, como los `seo.titulo` de partida («Planes y precios · Axs», D109).
    expect(datos.title).toEqual({ absolute: `${PRIVACIDAD.titulo} · ${PUBLICADO.ajustes.nombre}` });
    expect(datos.description).toBe(PUBLICADO.ajustes.seo.descripcion);
    expect(datos.alternates).toEqual({ canonical: "/legales/privacidad" });
    expect(datos.openGraph).toMatchObject({ url: "https://axs.com.ar/legales/privacidad", images: [{ url: IMAGEN.url, width: 1200, height: 630 }] });
    expect(datos.robots).toEqual({ index: false, follow: false });
  });

  it("sin URL_DEL_SITIO_DE_AXS, sin canónica ni imagen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: `${PRIVACIDAD.titulo} · ${PUBLICADO.ajustes.nombre}` });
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

  it("con la señal y la dirección, se indexa", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");

    expect((await metadatos()).robots).toEqual({ index: true, follow: true });
  });

  it("un documento sin página no dice ninguna canónica: queda lo del layout y el 404", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");

    expect(await metadatos(CON_IMAGEN, "terminos")).toEqual({});
    expect(await metadatos(conDocumentos((documentos) => documentos.filter(({ documento }) => documento !== "privacidad"), CON_IMAGEN))).toEqual({});
  });
});

describe("el contenido sin axsLegales (no debería pasar: es obligatoria)", () => {
  it("da 404", async () => {
    responder({ ...PUBLICADO, secciones: sinSecciones("axsLegales")(PUBLICADO.secciones) });

    expect(await esNoEncontrada((await pagina()).default(conRuta("privacidad")))).toBe(true);
  });
});
