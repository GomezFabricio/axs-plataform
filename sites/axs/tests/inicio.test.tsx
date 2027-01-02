import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ETIQUETAS_DE_PALETA, RUTA_DEL_ARREPENTIMIENTO, VAN_AL_INICIO, anclaDe } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, SeccionDe } from "@axs/cms-client";
import { MAXIMO_DE_MUESTRAS_DE_UN_RUBRO } from "@axs/cms-client";
import { PALETAS } from "@axs/secciones/paletas";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { enPesos } from "@/lib/alta/formato";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { CONTENEDOR } from "@/components/vidriera/clases";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS } from "@/lib/paginas";
import { rutaDelRubro } from "@/lib/rubros";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import {
  OPCIONES_DEL_ALTA,
  ORIGEN_DEL_CMS,
  PRECIOS,
  RAIZ_DEL_SITIO,
  cmsDeMentira,
  comoAntesDeLosTextosDeLaMaqueta,
  conFotos,
  contenidoDeLaVidriera,
  documentoDe,
  enlacesA,
  fotoDelCms,
  sinSecciones,
} from "./soporte/vidriera";

/**
 * El inicio de la vidriera (tarea 8, la maqueta aprobada de D63): las secciones que van al inicio en el orden del documento, cada una con
 * su resumen, los botones al alta, los precios de la lista y la Organization. Lo publicado trae siempre una foto: `conFotos` las pone.
 */

type Pagina = { default: () => Promise<ReactElement | null>; generateMetadata: () => Promise<Metadata>; revalidate: number };

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(vidriera)/page")) as Pagina;
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());

function seccionDe<T extends ContenidoDeSitio["secciones"][number]["tipo"]>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  return contenido.secciones.find((seccion) => seccion.tipo === tipo) as SeccionDe<T>;
}

const PORTADA = seccionDe(PUBLICADO, "axsPortada");
const RUBROS = seccionDe(PUBLICADO, "axsRubros");
/**
 * Los rubros que muestra el inicio con las opciones de partida (Marca personal y Perfumería abiertos): Comercios está cerrado, así que
 * Perfumerías, su caso, vuelve al inicio (molde de comercios, 5.7). Con los tres abiertos lo prueba `rubros.test.tsx`.
 */
const DEL_INICIO = RUBROS.rubros.filter((rubro) => OPCIONES_DEL_ALTA.rubros.some(({ clave }) => clave === rubro.rubro));
const PERFUMERIAS = RUBROS.rubros.find((rubro) => rubro.rubro === "perfumes")!;
const PLANES = seccionDe(PUBLICADO, "axsPlanes");
const A_MEDIDA = seccionDe(PUBLICADO, "axsAMedida");
const CIERRE = seccionDe(PUBLICADO, "axsCierre");
const PANEL = seccionDe(PUBLICADO, "axsPanel");

/** El contenido publicado con `axsPlanes` cambiada. */
function conPlanes(cambios: Partial<SeccionDe<"axsPlanes">>): ContenidoDeSitio {
  return { ...PUBLICADO, secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsPlanes" ? { ...una, ...cambios } : una)) };
}

/** Dibuja el inicio con lo que responde el CMS de mentira. */
async function dibujar(
  respuestas: { contenido?: ContenidoDeSitio; precios?: unknown; opciones?: unknown } = {},
): Promise<Document> {
  cmsDeMentira({
    contenido: { estado: 200, cuerpo: respuestas.contenido ?? PUBLICADO },
    precios: respuestas.precios === undefined ? { estado: 200, cuerpo: PRECIOS } : (respuestas.precios as { estado: number; cuerpo: unknown }),
    opciones: respuestas.opciones === undefined ? { estado: 200, cuerpo: OPCIONES_DEL_ALTA } : (respuestas.opciones as { estado: number; cuerpo: unknown }),
  });
  const arbol = await (await pagina()).default();
  if (arbol === null) throw new Error("El inicio no dibujó nada.");
  return documentoDe(arbol);
}

function seccion(documento: Document, tipo: Parameters<typeof anclaDe>[0]): HTMLElement {
  const encontrada = documento.getElementById(anclaDe(tipo));
  if (encontrada === null) throw new Error(`No está la sección ${tipo}`);
  return encontrada;
}

/** La dirección que pide `next/image` para una foto del CMS: el optimizador con la dirección codificada. */
function pedidoDeLaFoto(url: string): string {
  return `url=${encodeURIComponent(url)}`;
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

describe("el inicio", () => {
  it("se revalida cada 60 segundos, como el contenido (DP7)", async () => {
    expect((await pagina()).revalidate).toBe(60);
  });

  it("el inicio dibuja las secciones del inicio en el orden del documento", async () => {
    // Axs reordena en el panel: el cierre antes del panel, y las preguntas (que no van al inicio) entre medio.
    const reordenado = {
      ...PUBLICADO,
      secciones: [...PUBLICADO.secciones].sort((una, otra) => (una.tipo === "axsCierre" ? -1 : otra.tipo === "axsCierre" ? 1 : 0)),
    };
    const documento = await dibujar({ contenido: reordenado });
    const dibujadas = [...documento.querySelectorAll("section[id]")].map((elemento) => elemento.id);
    const esperadas = reordenado.secciones.filter((una) => VAN_AL_INICIO.includes(una.tipo)).map((una) => anclaDe(una.tipo));

    expect(dibujadas).toEqual(esperadas);
    expect(dibujadas[0]).toBe(anclaDe("axsCierre"));
    for (const fuera of ["faq", "contacto", "axsLegales"] as const) expect(dibujadas, fuera).not.toContain(anclaDe(fuera));
  });

  it("una sección oculta no se dibuja", async () => {
    const documento = await dibujar({ contenido: { ...PUBLICADO, secciones: sinSecciones("axsAMedida", "axsPanel")(PUBLICADO.secciones) } });

    expect(documento.getElementById(anclaDe("axsAMedida"))).toBeNull();
    expect(documento.getElementById(anclaDe("axsPanel"))).toBeNull();
    expect(documento.getElementById(anclaDe("axsCierre"))).not.toBeNull();
  });

  it("un solo h1, el de la portada, y los niveles sin saltos", async () => {
    const documento = await dibujar();
    const niveles = [...documento.querySelectorAll("h1, h2, h3, h4")].map((titulo) => Number(titulo.tagName.slice(1)));

    expect(documento.querySelectorAll("h1")).toHaveLength(1);
    expect(seccion(documento, "axsPortada").querySelector("h1")?.textContent).toBe(PORTADA.titulo);
    niveles.reduce((anterior, nivel) => {
      expect(nivel - anterior, String(niveles)).toBeLessThanOrEqual(1);
      return nivel;
    });
  });

  it("con el sitio sin servicio no dibuja nada: el layout pone la página neutra", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." } } });

    expect(await (await pagina()).default()).toBeNull();
  });
});

describe("la portada", () => {
  it("la portada tiene un h1, el texto, el botón al alta del genérico y el enlace secundario a /planes", async () => {
    const portada = seccion(await dibujar(), "axsPortada");

    expect(portada.querySelector("h1")?.textContent).toBe(PORTADA.titulo);
    expect([...portada.querySelectorAll("p")].map((parrafo) => parrafo.textContent)).toContain(PORTADA.texto);
    expect(enlacesA(portada, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico)).map((enlace) => enlace.textContent)).toEqual([PORTADA.textoDelBoton]);
    expect(enlacesA(portada, RUTAS.planes).map((enlace) => enlace.textContent)).toEqual([PORTADA.enlaceSecundario.texto]);
  });

  it("el enlace secundario lleva a /a-medida si Axs lo elige", async () => {
    const contenido = {
      ...PUBLICADO,
      secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsPortada" ? { ...una, enlaceSecundario: { texto: "Ver el a medida", destino: "aMedida" as const } } : una)),
    };
    const portada = seccion(await dibujar({ contenido }), "axsPortada");

    expect(enlacesA(portada, RUTAS.aMedida).map((enlace) => enlace.textContent)).toEqual(["Ver el a medida"]);
  });

  it("con el a medida oculto, el enlace secundario que lleva ahí pasa a /planes: ningún enlace a una página que da 404", async () => {
    const contenido = {
      ...PUBLICADO,
      secciones: sinSecciones("axsAMedida")(PUBLICADO.secciones).map((una) =>
        una.tipo === "axsPortada" ? { ...una, enlaceSecundario: { texto: "Ver el a medida", destino: "aMedida" as const } } : una,
      ),
    };
    const portada = seccion(await dibujar({ contenido }), "axsPortada");

    expect(enlacesA(portada, RUTAS.aMedida)).toEqual([]);
    expect(enlacesA(portada, RUTAS.planes).map((enlace) => enlace.textContent)).toEqual(["Ver el a medida"]);
  });

  it("no tiene más de cuatro elementos de texto (la leyenda de la imagen no cuenta)", async () => {
    const portada = seccion(await dibujar(), "axsPortada");
    const conTexto = [...portada.querySelectorAll("h1, h2, h3, p, a, span, li")].filter(
      (elemento) => elemento.closest("figure") === null && [...elemento.childNodes].some((nodo) => nodo.nodeType === 3 && nodo.textContent!.trim() !== ""),
    );

    expect(conTexto.map((elemento) => elemento.textContent)).toEqual([PORTADA.titulo, PORTADA.texto, PORTADA.textoDelBoton, PORTADA.enlaceSecundario.texto]);
  });

  it("la leyenda va en el figcaption, debajo de la imagen, leyenda desde 768 px y leyendaCelular hasta 767", async () => {
    const figura = seccion(await dibujar(), "axsPortada").querySelector("figure")!;
    const hijos = [...figura.children].map((hijo) => hijo.tagName.toLowerCase());
    const leyenda = figura.querySelector("figcaption")!;
    const deCompu = [...leyenda.children].find((parte) => parte.textContent === PORTADA.leyenda)!;
    const deCelular = [...leyenda.children].find((parte) => parte.textContent === PORTADA.leyendaCelular)!;

    expect(hijos).toEqual(["picture", "figcaption"]);
    // Tailwind: `max-[767px]:hidden` la esconde hasta 767; `min-[768px]:hidden`, desde 768.
    expect(deCompu.getAttribute("class")).toContain("max-[767px]:hidden");
    expect(deCelular.getAttribute("class")).toContain("min-[768px]:hidden");
  });

  it("la portada no usa Reveal ni opacidad inicial 0, y su imagen y su título están en el HTML del servidor", async () => {
    const fuente = readFileSync(join(RAIZ_DEL_SITIO, "components", "vidriera", "AxsPortada.tsx"), "utf8");
    const portada = seccion(await dibujar(), "axsPortada");

    // Ni importa la entrada con movimiento ni es de cliente: se dibuja entera en el servidor.
    const importaciones = fuente.split("\n").filter((linea) => /^import\b/.test(linea));
    expect(importaciones.filter((linea) => /\bReveal\b|useSeMueve|framer-motion/.test(linea))).toEqual([]);
    expect(fuente).not.toMatch(/^["']use client["']/m);
    expect(portada.outerHTML).not.toMatch(/opacity:\s*0[;"]/);
    expect(portada.querySelector("h1")?.textContent).toBe(PORTADA.titulo);
    expect(portada.querySelector("picture img")?.getAttribute("src")).toContain(pedidoDeLaFoto(PORTADA.imagenCelular!.url));
  });

  it("la portada es un <picture> con la imagen del celular hasta 767 px y el abanico desde 768, las dos fuentes salidas de getImageProps", async () => {
    const imagen = seccion(await dibujar(), "axsPortada").querySelector("picture")!;
    const fuente = imagen.querySelector("source")!;
    const img = imagen.querySelector("img")!;

    expect(imagen.querySelectorAll("source")).toHaveLength(1);
    expect(fuente.getAttribute("media")).toBe("(min-width: 768px)");
    // Las dos pasan por el optimizador de next/image, con varios anchos, y la fuente del abanico lleva su tamaño (sin salto al cambiar).
    expect(fuente.getAttribute("srcset")).toContain(pedidoDeLaFoto(PORTADA.imagen!.url));
    expect(fuente.getAttribute("srcset")?.split(",").length).toBeGreaterThan(1);
    expect([fuente.getAttribute("width"), fuente.getAttribute("height")]).toEqual(["1646", "1248"]);
    expect(img.getAttribute("srcset")).toContain(pedidoDeLaFoto(PORTADA.imagenCelular!.url));
    expect(img.getAttribute("sizes")).toBeTruthy();
    expect([img.getAttribute("width"), img.getAttribute("height")]).toEqual(["616", "1206"]);
    expect(img.getAttribute("alt")).toBe(PORTADA.imagenCelular!.textoAlternativo);
  });

  it("la <img> de la portada es la única con fetchPriority=\"high\" y no hay preload de imagen", async () => {
    const documento = await dibujar();
    const prioritarias = [...documento.querySelectorAll('img[fetchpriority="high"]')];

    expect(prioritarias).toHaveLength(1);
    expect(prioritarias[0]!.closest("section")?.id).toBe(anclaDe("axsPortada"));
    expect(prioritarias[0]!.getAttribute("loading")).not.toBe("lazy");
    expect(documento.querySelectorAll('link[rel="preload"][as="image"]')).toHaveLength(0);
    // Todas las demás se piden al acercarse.
    const otras = [...documento.querySelectorAll("img")].filter((img) => img !== prioritarias[0]);
    expect(otras.length).toBeGreaterThan(0);
    expect(otras.filter((img) => img.getAttribute("loading") !== "lazy")).toEqual([]);
  });

  it("una foto de otro cliente (dirección vacía) no se dibuja: queda la otra", async () => {
    const contenido = {
      ...PUBLICADO,
      secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsPortada" ? { ...una, imagen: { ...una.imagen!, url: "" } } : una)),
    };
    const imagen = seccion(await dibujar({ contenido }), "axsPortada").querySelector("picture")!;

    expect(imagen.querySelector("source")).toBeNull();
    expect(imagen.querySelector("img")?.getAttribute("src")).toContain(pedidoDeLaFoto(PORTADA.imagenCelular!.url));
  });
});

describe("el ancho de la página", () => {
  it("el contenido de las secciones empieza donde la cabecera: el ancho máximo incluye el mismo relleno, sin depender de box-sizing", () => {
    // La cabecera usa el mismo contenedor (D102); el relleno es el de siempre del marco.
    const cabecera = readFileSync(join(RAIZ_DEL_SITIO, "components", "CabeceraDeAxs.tsx"), "utf8");
    const relleno = "clamp(20px,5vw,56px)";
    const clases = CONTENEDOR.split(/\s+/);
    expect(cabecera).toContain("CONTENEDOR");

    expect(relleno).toBeDefined();
    // `* { box-sizing: border-box }` de globals.css (fuera de capa) le gana a una utilidad: `box-content` no haría nada.
    expect(clases).not.toContain("box-content");
    expect(clases).toEqual(expect.arrayContaining(["mx-auto", `px-[${relleno}]`, `max-w-[calc(1328px+2*${relleno})]`]));
  });
});

describe("los botones del genérico", () => {
  it("con el alta sola cerrada, los botones del genérico dicen textoDelBotonSinAlta (Foco 8)", async () => {
    for (const opciones of [
      { ...OPCIONES_DEL_ALTA, altaSolaAbierta: false },
      { ...OPCIONES_DEL_ALTA, rubros: [] },
    ]) {
      const documento = await dibujar({ opciones: { estado: 200, cuerpo: opciones } });
      const delGenerico = [direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico), ...Object.values(PEDIDOS_DE_LA_VIDRIERA.porRubro).map(direccionDelAlta)].flatMap((direccion) =>
        enlacesA(documento, direccion),
      );

      expect(delGenerico.length, JSON.stringify(opciones)).toBeGreaterThan(0);
      expect(new Set(delGenerico.map((enlace) => enlace.textContent))).toEqual(new Set([PORTADA.textoDelBotonSinAlta]));
      // El del a medida no cambia.
      expect(enlacesA(documento, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).map((enlace) => enlace.textContent)).not.toContain(PORTADA.textoDelBotonSinAlta);
    }
  });

  it("con el alta abierta, o si las opciones no llegan, cada botón dice su propio texto", async () => {
    for (const opciones of [undefined, { estado: 500, cuerpo: {} }]) {
      const documento = await dibujar({ opciones });

      expect(enlacesA(seccion(documento, "axsCierre"), direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico)).map((enlace) => enlace.textContent)).toEqual([CIERRE.textoDelBoton]);
      expect(enlacesA(documento, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro.perfumes)).map((enlace) => enlace.textContent)).toEqual([PERFUMERIAS.textoDelBoton]);
    }
  });
});

describe("el resumen de los rubros", () => {
  it("el resumen de rubros enlaza a /rubros/marca-personal y /rubros/perfumerias", async () => {
    const rubros = seccion(await dibujar(), "axsRubros");

    expect(rubros.querySelector("h2")?.textContent).toBe(RUBROS.titulo);
    for (const rubro of DEL_INICIO) {
      expect(enlacesA(rubros, rutaDelRubro(rubro.rubro)).map((enlace) => enlace.textContent), rubro.rubro).toEqual([rubro.textoDelEnlace]);
      expect(enlacesA(rubros, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro[rubro.rubro])).map((enlace) => enlace.textContent)).toEqual([rubro.textoDelBoton]);
    }
    expect(rutaDelRubro("marcaPersonal")).toBe("/rubros/marca-personal");
    expect(rutaDelRubro("perfumes")).toBe("/rubros/perfumerias");
  });

  it("cada rubro dice su nombre, su frase, sus lugares y lo que trae", async () => {
    const rubros = seccion(await dibujar(), "axsRubros");
    const texto = rubros.textContent ?? "";

    for (const rubro of DEL_INICIO) {
      expect([...rubros.querySelectorAll("h3")].map((titulo) => titulo.textContent)).toContain(rubro.nombre);
      expect(texto).toContain(rubro.frase);
      expect(texto).toContain(rubro.textoDeLugares.replace("{lugares}", String(rubro.lugares)));
      for (const cosa of rubro.loQueTrae) expect(texto).toContain(cosa);
    }
    expect(texto).not.toContain("{lugares}");
  });

  it("sin rubros abiertos los muestra sin botón ni enlace (D45)", async () => {
    const rubros = seccion(await dibujar({ opciones: { estado: 200, cuerpo: { ...OPCIONES_DEL_ALTA, rubros: [] } } }), "axsRubros");

    expect([...rubros.querySelectorAll("h3")].map((titulo) => titulo.textContent)).toEqual(RUBROS.rubros.map((rubro) => rubro.nombre));
    expect(rubros.querySelectorAll("a")).toHaveLength(0);
  });

  it("un rubro que el alta no acepta no se muestra", async () => {
    const rubros = seccion(await dibujar({ opciones: { estado: 200, cuerpo: { ...OPCIONES_DEL_ALTA, rubros: [OPCIONES_DEL_ALTA.rubros[1]] } } }), "axsRubros");

    expect([...rubros.querySelectorAll("h3")].map((titulo) => titulo.textContent)).toEqual([PERFUMERIAS.nombre]);
  });

  it("el muestrario de cada rubro tiene un botón de opción por muestra en un fieldset con textoDeLasPaletas, con la etiqueta de la paleta y sus dos colores de PALETAS, debajo de la captura", async () => {
    const rubros = seccion(await dibujar(), "axsRubros");

    for (const rubro of DEL_INICIO) {
      const articulo = [...rubros.querySelectorAll("article")].find((uno) => uno.querySelector("h3")?.textContent === rubro.nombre)!;
      const conjunto = articulo.querySelector("fieldset")!;
      const pantalla = articulo.querySelector("[data-pantalla]")!;
      const opciones = [...conjunto.querySelectorAll('input[type="radio"]')];

      expect(conjunto.querySelector("legend")?.textContent).toBe(RUBROS.textoDeLasPaletas);
      // Debajo de la captura: el marco va antes del fieldset en el documento.
      expect(pantalla.compareDocumentPosition(conjunto) & 4, rubro.rubro).toBe(4);
      expect(opciones).toHaveLength(rubro.muestras.length);
      expect(new Set(opciones.map((opcion) => opcion.getAttribute("name"))).size).toBe(1);
      expect(opciones.map((opcion) => opcion.hasAttribute("checked"))).toEqual(rubro.muestras.map((_muestra, indice) => indice === 0));
      rubro.muestras.forEach((muestra, indice) => {
        const etiqueta = opciones[indice]!.closest("label")!;
        const colores = [...etiqueta.querySelectorAll("[data-color]")].map((color) => color.getAttribute("style")?.toLowerCase());
        expect(etiqueta.textContent, muestra.paleta).toBe(ETIQUETAS_DE_PALETA[muestra.paleta]);
        expect(colores).toEqual([`background:${PALETAS[muestra.paleta]!.acento}`.toLowerCase(), `background:${PALETAS[muestra.paleta]!.fondo}`.toLowerCase()]);
      });
      // Una captura por muestra, en el mismo marco: la de la compu y, hasta 760 px, la del celular.
      const imagenes = [...pantalla.querySelectorAll("picture")];
      expect(imagenes).toHaveLength(rubro.muestras.length);
      rubro.muestras.forEach((muestra, indice) => {
        expect(imagenes[indice]!.querySelector("img")?.getAttribute("srcset"), muestra.paleta).toContain(pedidoDeLaFoto(muestra.imagen!.url));
        expect(imagenes[indice]!.querySelector("source")?.getAttribute("srcset")).toContain(pedidoDeLaFoto(muestra.imagenCelular!.url));
        expect(imagenes[indice]!.querySelector("img")?.getAttribute("alt")).toBe(muestra.imagen!.textoAlternativo);
      });
    }
  });

  it("cambia de captura sin JavaScript", async () => {
    const rubros = seccion(await dibujar(), "axsRubros");
    const muestrario = rubros.querySelector("[data-muestrario]")!;
    const opciones = [...muestrario.querySelectorAll('input[type="radio"]')].map((opcion) => opcion.getAttribute("value"));
    const capturas = [...muestrario.querySelectorAll("[data-pantalla] picture")].map((imagen) => imagen.getAttribute("data-muestra"));
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "(vidriera)", "vidriera.css"), "utf8").replace(/\s+/g, " ");
    const fuente = readFileSync(join(RAIZ_DEL_SITIO, "components", "vidriera", "MuestrarioDePaletas.tsx"), "utf8");

    // Cada botón de opción tiene su captura con el mismo número, y la hoja muestra la del botón elegido con `:has`, para cada número posible.
    expect(capturas).toEqual(opciones);
    for (let numero = 1; numero <= MAXIMO_DE_MUESTRAS_DE_UN_RUBRO; numero += 1) {
      expect(hoja, String(numero)).toContain(`[data-muestrario]:has(input[value="${numero}"]:checked) [data-pantalla] [data-muestra="${numero}"]`);
    }
    // Sin el código del navegador: el componente no es de cliente y no escucha nada.
    expect(fuente).not.toMatch(/^["']use client["']|onChange|useState/m);
    expect(rubros.querySelectorAll("script")).toHaveLength(0);
  });

  it("las capturas que no están elegidas no se leen: la hoja las oculta con visibility al terminar el fundido, y la elegida se ve enseguida (D114)", () => {
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "(vidriera)", "vidriera.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    const reglaDe = (selector: string) => new RegExp(`${selector.replace(/[[\]()*.:=+"]/g, "\\$&")}(?: ?,[^{]*)? ?\\{([^}]*)\\}`).exec(hoja)?.[1] ?? "";

    // Toda captura arranca oculta para el lector de pantalla; la primera (sin elegir) y la del botón elegido, visibles.
    expect(reglaDe("[data-muestrario] [data-pantalla] [data-muestra]")).toMatch(/visibility: hidden/);
    expect(reglaDe('[data-muestrario] [data-pantalla] [data-muestra="1"]')).toMatch(/visibility: visible/);
    expect(reglaDe("[data-muestrario]:has(input:checked) [data-pantalla] [data-muestra]")).toMatch(/visibility: hidden/);
    expect(reglaDe('[data-muestrario]:has(input[value="1"]:checked) [data-pantalla] [data-muestra="1"]')).toMatch(/visibility: visible/);
    // Con movimiento, la que se va se oculta recién al terminar su fundido (260 ms) y la que llega se ve desde el principio del suyo.
    expect(hoja).toMatch(/transition-property: opacity, visibility/);
    expect(hoja).toMatch(/transition-delay: 0s, 260ms/);
  });

  it("con prefers-reduced-motion el cambio de captura es inmediato: ninguna transición del muestrario queda fuera del bloque de quien no pidió menos movimiento (M4)", () => {
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "(vidriera)", "vidriera.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    const inicio = hoja.indexOf("@media (prefers-reduced-motion: no-preference) {");
    expect(inicio).toBeGreaterThan(-1);
    // El bloque del medio se cierra con su llave: cuenta las llaves desde la de apertura.
    let profundidad = 0;
    let fin = hoja.indexOf("{", inicio);
    for (; fin < hoja.length; fin += 1) {
      if (hoja[fin] === "{") profundidad += 1;
      if (hoja[fin] === "}" && --profundidad === 0) break;
    }
    const conMovimiento = hoja.slice(inicio, fin + 1);
    const sinMovimiento = hoja.slice(0, inicio) + hoja.slice(fin + 1);

    // Con movimiento, el fundido de opacidad y la demora de visibility están dentro del bloque; fuera de él, ninguna regla del muestrario anima.
    expect(conMovimiento).toMatch(/\[data-muestra\] \{[^}]*transition-property: opacity, visibility/);
    expect(sinMovimiento).not.toMatch(/\[data-muestra[^{]*\{[^}]*transition/);
    // Sin transición, las dos propiedades cambian de golpe: la elegida se ve y las demás salen del árbol de accesibilidad en el mismo instante.
    expect(sinMovimiento).toContain("[data-muestrario] [data-pantalla] [data-muestra] { opacity: 0; visibility: hidden; }");
  });

  it("con una sola muestra no hay botones", async () => {
    const contenido = {
      ...PUBLICADO,
      secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsRubros" ? { ...una, rubros: una.rubros.map((rubro) => ({ ...rubro, muestras: rubro.muestras.slice(0, 1) })) } : una)),
    };
    const rubros = seccion(await dibujar({ contenido }), "axsRubros");

    expect(rubros.querySelectorAll("fieldset, input")).toHaveLength(0);
    expect(rubros.querySelectorAll("[data-pantalla] picture")).toHaveLength(DEL_INICIO.length);
  });

  it("la aclaración de un ejemplo inventado va debajo del muestrario", async () => {
    const rubros = seccion(await dibujar(), "axsRubros");

    for (const rubro of DEL_INICIO) {
      const aclaracion = rubro.ejemplos[0]!.aclaracion!;
      const parrafo = [...rubros.querySelectorAll("p")].find((uno) => uno.textContent === aclaracion);
      expect(parrafo, rubro.rubro).toBeDefined();
      expect(parrafo!.closest("[data-muestrario]")).not.toBeNull();
    }
  });
});

describe("el panel", () => {
  it("las capturas del panel no tienen el mismo tamaño (D47)", async () => {
    const panel = seccion(await dibujar(), "axsPanel");
    const figuras = [...panel.querySelectorAll("figure")];
    const tamanos = figuras.map((figura) => figura.querySelector("img")?.getAttribute("sizes"));

    expect(panel.querySelector("h2")?.textContent).toBe(PANEL.titulo);
    expect(figuras).toHaveLength(PANEL.capturas.length);
    // La primera grande; las otras, más chicas y juntas en su columna.
    expect(new Set(tamanos.slice(1)).size).toBe(1);
    expect(tamanos[0]).not.toBe(tamanos[1]);
    expect(figuras[0]!.parentElement).not.toBe(figuras[1]!.parentElement);
    expect(figuras[1]!.parentElement).toBe(figuras[2]!.parentElement);
    PANEL.capturas.forEach((captura, indice) => {
      expect(figuras[indice]!.querySelector("figcaption")?.textContent).toBe(`${captura.titulo}${captura.texto}`);
      expect(figuras[indice]!.querySelector("img")?.getAttribute("alt")).toBe(captura.imagen!.textoAlternativo);
    });
  });
});

describe("el resumen de los planes", () => {
  it("el resumen de planes muestra el mensual de cada plan con enPesos", async () => {
    const planes = seccion(await dibujar(), "axsPlanes");
    const texto = planes.textContent ?? "";

    expect(planes.querySelector("h2")?.textContent).toBe(PLANES.titulo);
    for (const plan of PRECIOS.planes) {
      expect(texto, plan.clave).toContain(enPesos(plan.mensual));
      expect([...planes.querySelectorAll("h3")].map((titulo) => titulo.textContent)).toContain(plan.nombre);
    }
    expect(enPesos(29900)).toBe("$\u00a029.900");
    expect(texto).toContain(PLANES.textos.porMes);
    expect(texto).not.toContain(PLANES.textos.sinPrecios);
    expect(enlacesA(planes, RUTAS.planes).map((enlace) => enlace.textContent)).toEqual([PLANES.textoDelEnlace]);
    expect(enlacesA(planes, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico)).map((enlace) => enlace.textContent)).toEqual([PLANES.planes[0]!.textoDelBoton]);
    expect(enlacesA(planes, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).map((enlace) => enlace.textContent)).toEqual([PLANES.planes[1]!.textoDelBoton]);
  });

  it("los dos planes van en la misma caja, con la misma altura; el genérico se destaca por su precio y su botón lleno (D99)", async () => {
    const planes = seccion(await dibujar(), "axsPlanes");
    const [generico, aMedida] = [...planes.querySelectorAll("article")];

    expect(generico!.className).toBe(aMedida!.className);
    expect(generico!.className.split(/\s+/)).toEqual(expect.arrayContaining(["bg-[var(--superficie)]", "h-full", "flex", "flex-col"]));
    for (const articulo of [generico!, aMedida!]) expect(articulo.lastElementChild?.className.split(/\s+/)).toContain("mt-auto");
    expect(generico!.querySelector("[data-boton-al-alta]")?.getAttribute("style")).toContain("background:var(--acento-texto)");
    expect(aMedida!.querySelector("[data-boton-al-alta]")?.getAttribute("style")).toContain("border:1px solid var(--boton-secundario-borde)");
  });

  it("sin precios muestra textos.sinPrecios y ningún número", async () => {
    for (const precios of [{ estado: 500, cuerpo: {} }, { estado: 200, cuerpo: { moneda: "ARS" } }]) {
      const planes = seccion(await dibujar({ precios }), "axsPlanes");
      olvidarLosPrecios();

      expect(planes.textContent, JSON.stringify(precios)).toContain(PLANES.textos.sinPrecios);
      // Ningún número fuera de la garantía, que dice el plazo de la ley aunque no lleguen los precios (D3 del cierre).
      planes.querySelector("[data-garantia]")?.remove();
      expect(planes.textContent).not.toMatch(/\d/);
      // Los botones al alta siguen: el alta cotiza con la lista vigente.
      expect(enlacesA(planes, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico))).toHaveLength(1);
      expect(enlacesA(planes, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida))).toHaveLength(1);
    }
  });

  it("como en la maqueta: el genérico con su anual y el ahorro; el a medida con «Desde» y el pago del diseño (D92)", async () => {
    const planes = seccion(await dibujar(), "axsPlanes");
    const [generico, aMedida] = [...planes.querySelectorAll("article")].map((articulo) => articulo.textContent ?? "");

    expect(generico).toContain(`${enPesos(287040)} ${PLANES.textos.porAno}`);
    expect(generico).toContain("pagando el año, 20\u00a0% menos");
    expect(generico).not.toContain(PLANES.textos.desde);
    expect(generico).not.toContain(PLANES.textos.sinPagoInicial);
    expect(aMedida).toContain(`${PLANES.textos.desde} ${enPesos(49900)} ${PLANES.textos.porMes}`);
    expect(aMedida).toContain(`Y el diseño, ${enPesos(300000)}, en hasta 3 cuotas.`);
    // El a medida va más callado, como en la maqueta: sin la línea del anual.
    expect(aMedida).not.toContain(PLANES.textos.porAno);
  });

  it("con descuentoAnual 0 el resumen no dice el ahorro, y con cuotas 1 dice de contado", async () => {
    const lista = { ...PRECIOS, descuentoAnual: 0, planes: PRECIOS.planes.map((plan) => ({ ...plan, cuotasDelPagoInicial: 1 })) };
    const planes = seccion(await dibujar({ precios: { estado: 200, cuerpo: lista } }), "axsPlanes");

    // En las cajas de los planes: la garantía de debajo dice «al menos» el plazo de la ley.
    for (const articulo of planes.querySelectorAll("article")) expect(articulo.textContent).not.toContain("menos");
    expect(planes.textContent).toContain(`Y el diseño, ${enPesos(300000)}, de contado.`);
    expect(planes.textContent).not.toContain("1 cuotas");
  });

  it("la garantía va debajo de los planes con el plazo de cobros en {plazo} y su enlace al botón de arrepentimiento (D3 del cierre)", async () => {
    const planes = seccion(await dibujar({ precios: { estado: 200, cuerpo: { ...PRECIOS, diasDeArrepentimiento: 15 } } }), "axsPlanes");
    const garantia = planes.querySelector("[data-garantia]");

    expect(garantia?.textContent).toBe(`Tenés 15 días corridos desde tu primer pago para arrepentirte, sin explicar nada.${PLANES.textos.textoDelEnlaceDeLaGarantia}`);
    expect(enlacesA(planes, RUTA_DEL_ARREPENTIMIENTO).map((enlace) => enlace.textContent)).toEqual([PLANES.textos.textoDelEnlaceDeLaGarantia]);
    // Debajo de los dos planes, no dentro de uno.
    for (const articulo of planes.querySelectorAll("article")) expect(articulo.contains(garantia)).toBe(false);
    expect(planes.textContent).not.toContain("{plazo}");
  });

  it("sin el plazo en los precios, la garantía dice el mínimo de la ley, y también sin precios: nunca un número inventado ni la marca", async () => {
    for (const precios of [{ estado: 200, cuerpo: PRECIOS }, { estado: 500, cuerpo: {} }]) {
      const planes = seccion(await dibujar({ precios }), "axsPlanes");
      olvidarLosPrecios();

      expect(planes.querySelector("[data-garantia]")?.textContent, String(precios.estado)).toContain(
        `Tenés ${TEXTOS_DEL_SITIO.formularioDeArrepentimiento.plazoSinDato} desde tu primer pago`,
      );
      expect(planes.textContent).not.toContain("{plazo}");
    }
  });

  it("sin el texto de su enlace, la garantía va sola; vacía, no se dibuja: una vidriera cargada antes del campo queda como antes", async () => {
    const sinEnlace = conPlanes({ textos: { ...PLANES.textos, textoDelEnlaceDeLaGarantia: null } });
    const planes = seccion(await dibujar({ contenido: sinEnlace }), "axsPlanes");
    expect(planes.querySelector("[data-garantia]")?.textContent).toContain("para arrepentirte");
    expect(enlacesA(planes, RUTA_DEL_ARREPENTIMIENTO)).toEqual([]);

    const deAntes = seccion(await dibujar({ contenido: comoAntesDeLosTextosDeLaMaqueta(PUBLICADO) }), "axsPlanes");
    expect(deAntes.querySelector("[data-garantia]")).toBeNull();
    expect(enlacesA(deAntes, RUTA_DEL_ARREPENTIMIENTO)).toEqual([]);
    expect(deAntes.textContent).not.toContain("arrepentirte");
  });

  it("el resumen no escribe ningún texto del código: la garantía es la del CMS, no la del formulario de arrepentimiento", async () => {
    const T = TEXTOS_DEL_SITIO.formularioDeArrepentimiento;
    const planes = seccion(await dibujar({ precios: { estado: 200, cuerpo: { ...PRECIOS, diasDeArrepentimiento: 15 } } }), "axsPlanes");

    expect(planes.querySelector("[data-aviso-del-arrepentimiento]")).toBeNull();
    expect(planes.textContent).not.toContain(T.plazo.split("{plazo}")[1]!);
  });

  it("un plan que la lista no trae se dibuja con sinPrecios, y el otro con su mensual", async () => {
    const soloElGenerico = { ...PRECIOS, planes: PRECIOS.planes.filter((plan) => plan.clave === "generico") };
    const planes = seccion(await dibujar({ precios: { estado: 200, cuerpo: soloElGenerico } }), "axsPlanes");

    expect(planes.textContent).toContain(enPesos(29900));
    expect(planes.textContent).not.toContain(enPesos(49900));
    expect(planes.textContent).toContain(PLANES.textos.sinPrecios);
  });
});

describe("el resumen del a medida", () => {
  it("dice su título, su texto y su plazo, lleva al alta del a medida y a /a-medida, con sus ejemplos y la aclaración del inventado", async () => {
    const aMedida = seccion(await dibujar(), "axsAMedida");
    const texto = aMedida.textContent ?? "";

    expect(aMedida.querySelector("h2")?.textContent).toBe(A_MEDIDA.titulo);
    expect(texto).toContain(A_MEDIDA.texto);
    expect(texto).toContain(A_MEDIDA.plazo);
    expect(enlacesA(aMedida, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).map((enlace) => enlace.textContent)).toEqual([A_MEDIDA.textoDelBoton]);
    expect(enlacesA(aMedida, RUTAS.aMedida).map((enlace) => enlace.textContent)).toEqual([A_MEDIDA.textoDelEnlace]);
    const figuras = [...aMedida.querySelectorAll("figure")];
    expect(figuras).toHaveLength(A_MEDIDA.ejemplos.length);
    A_MEDIDA.ejemplos.forEach((ejemplo, indice) => {
      const leyenda = figuras[indice]!.querySelector("figcaption")?.textContent ?? "";
      expect(leyenda).toContain(ejemplo.nombre);
      if (ejemplo.inventado) expect(leyenda).toContain(ejemplo.aclaracion!);
      expect(figuras[indice]!.querySelector("img")?.getAttribute("alt")).toBe(ejemplo.imagen!.textoAlternativo);
    });
  });
});

describe("el cierre", () => {
  it("el cierre va sobre --superficie, lleva al genérico y su secundario a aMedida (D38)", async () => {
    const cierre = seccion(await dibujar(), "axsCierre");

    expect(cierre.getAttribute("class")).toContain("bg-[var(--superficie)]");
    expect(cierre.querySelector("h2")?.textContent).toBe(CIERRE.titulo);
    expect(cierre.textContent).toContain(CIERRE.texto);
    expect(enlacesA(cierre, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico)).map((enlace) => enlace.textContent)).toEqual([CIERRE.textoDelBoton]);
    expect(enlacesA(cierre, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).map((enlace) => enlace.textContent)).toEqual([CIERRE.textoDelSecundario]);
  });
});

describe("la Organization del inicio", () => {
  it("el inicio lleva la Organization en un script ld+json, escapada", async () => {
    const contenido = { ...PUBLICADO, ajustes: { ...PUBLICADO.ajustes, pie: { ...PUBLICADO.ajustes.pie, descripcion: "Sitios </script><script>alert(1)</script>" } } };
    const documento = await dibujar({ contenido });
    const scripts = [...documento.querySelectorAll('script[type="application/ld+json"]')];

    expect(scripts).toHaveLength(1);
    expect(scripts[0]!.innerHTML).not.toContain("</script");
    expect(JSON.parse(scripts[0]!.textContent ?? "")).toMatchObject({ "@type": "Organization", name: "Axs", description: "Sitios </script><script>alert(1)</script>" });
  });
});

describe("generateMetadata del inicio", () => {
  const IMAGEN = fotoDelCms("compartir.png", 1200, 630);
  const CON_IMAGEN = { ...PUBLICADO, ajustes: { ...PUBLICADO.ajustes, seo: { ...PUBLICADO.ajustes.seo, imagen: IMAGEN } } };

  async function metadatos(contenido: unknown = CON_IMAGEN): Promise<Metadata> {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido } });
    return (await pagina()).generateMetadata();
  }

  it("generateMetadata del inicio da el título, la descripción, la imagen para compartir y la canónica de su seo, con URL_DEL_SITIO_DE_AXS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: CON_IMAGEN.ajustes.seo.titulo });
    expect(datos.description).toBe(CON_IMAGEN.ajustes.seo.descripcion);
    expect(datos.alternates).toEqual({ canonical: RUTAS.inicio });
    expect(String(datos.metadataBase)).toBe("https://axs.com.ar/");
    expect(datos.openGraph).toMatchObject({ url: "https://axs.com.ar/", images: [{ url: IMAGEN.url, width: 1200, height: 630 }] });
    expect(datos.robots).toEqual({ index: false, follow: false });
  });

  it("sin URL_DEL_SITIO_DE_AXS, sin canónica ni imagen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: CON_IMAGEN.ajustes.seo.titulo });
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
});
