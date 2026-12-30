import { PLANTILLA_AXS, aplicarPlantilla, type ContenidoDeSitio, type SeccionDeAxsLujo } from "@axs/cms-client";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { RUTA_DE_DOCUMENTO, rutaDelDocumento } from "@/lib/legales";
import { RUTAS } from "@/lib/paginas";
import { RUTA_DE_RUBRO, rutaDelRubro } from "@/lib/rubros";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe, fotoDelCms } from "./soporte/vidriera";

/**
 * La estructura de cada página de la vidriera (sección 18 del diseño): un solo `h1`, `<main>`, `<nav>`, `<header>` y `<footer>`, el
 * enlace «Saltar al contenido» como lo primero que se enfoca (y lleva a algo que existe), y toda imagen con su texto alternativo. Cada
 * página se dibuja dentro de su layout raíz, como la sirve Next, con el contenido de partida y sus fotos. El 404 del 6 queda fuera: no
 * tiene salto ni `h1`, y es de la revisión final del 6 (D56, punto 11).
 */

vi.mock("next/font/google", () => ({ Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }) }));
// Las hojas de estilos las procesa PostCSS (Tailwind) dentro de Next: acá no hacen falta.
vi.mock("@/app/globals.css", () => ({}));
vi.mock("@/app/(vidriera)/vidriera.css", () => ({}));

type Layout = { default: (props: { children: ReactNode }) => ReactElement | Promise<ReactElement> };
/** Los parámetros de las rutas con segmento: cada página lee el suyo. */
type Parametros = { rubro: string; documento: string };
type Pagina = { default: (props: { params: Promise<Parametros> }) => Promise<ReactElement | null> };

/** `axsLujo` a la vista, con su giro, su póster y la captura de la sección quieta (la plantilla la deja oculta, D63). */
function conElLujo(contenido: ContenidoDeSitio): ContenidoDeSitio {
  const dePlantilla = aplicarPlantilla(PLANTILLA_AXS, { nombre: "Axs", marca: "Axs" }).secciones.find((seccion) => seccion.tipo === "axsLujo");
  if (dePlantilla?.tipo !== "axsLujo") throw new Error("La plantilla no trae axsLujo.");
  const { visible: _visible, ...resto } = dePlantilla;
  const lujo: SeccionDeAxsLujo = {
    ...resto,
    id: "id-axsLujo",
    video: { url: `${ORIGEN_DEL_CMS}/api/videos/file/lujo-giro.mp4` },
    poster: fotoDelCms("lujo-poster.webp", 1080, 1440),
    captura: { imagen: fotoDelCms("decants-giros-quieta.jpg", 1440, 900), leyenda: "La sección quieta de Decants." },
  };
  return { ...contenido, secciones: [...contenido.secciones, lujo] };
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());

type Cargar<T> = () => Promise<T>;
type Caso = { nombre: string; layout: Cargar<Layout>; pagina: Cargar<Pagina>; params?: Partial<Parametros>; contenido?: ContenidoDeSitio };

const DE_LA_VIDRIERA = () => import("@/app/(vidriera)/layout") as Promise<Layout>;

/** Cada página de la vidriera, con la dirección que la sirve. */
const PAGINAS: Caso[] = [
  { nombre: RUTAS.inicio, layout: DE_LA_VIDRIERA, pagina: () => import("@/app/(vidriera)/page") as Promise<Pagina> },
  { nombre: RUTAS.planes, layout: DE_LA_VIDRIERA, pagina: () => import("@/app/(vidriera)/planes/page") as Promise<Pagina> },
  ...(["marcaPersonal", "perfumes"] as const).map((rubro) => ({
    nombre: rutaDelRubro(rubro),
    layout: DE_LA_VIDRIERA,
    pagina: () => import("@/app/(vidriera)/rubros/[rubro]/page") as Promise<Pagina>,
    params: { rubro: RUTA_DE_RUBRO[rubro] },
  })),
  { nombre: RUTAS.aMedida, layout: DE_LA_VIDRIERA, pagina: () => import("@/app/(vidriera)/a-medida/page") as Promise<Pagina> },
  {
    nombre: `${RUTAS.aMedida} con el lujo`,
    layout: DE_LA_VIDRIERA,
    pagina: () => import("@/app/(vidriera)/a-medida/page") as Promise<Pagina>,
    contenido: conElLujo(PUBLICADO),
  },
  { nombre: RUTAS.contacto, layout: DE_LA_VIDRIERA, pagina: () => import("@/app/(vidriera)/contacto/page") as Promise<Pagina> },
  {
    nombre: rutaDelDocumento("privacidad"),
    layout: DE_LA_VIDRIERA,
    pagina: () => import("@/app/(vidriera)/legales/[documento]/page") as Promise<Pagina>,
    params: { documento: RUTA_DE_DOCUMENTO.privacidad },
  },
  // El botón de arrepentimiento vive en el grupo del marco (tarea 12b), con su layout.
  {
    nombre: RUTA_DEL_ARREPENTIMIENTO,
    layout: () => import("@/app/(marco)/layout") as Promise<Layout>,
    pagina: () => import("@/app/(marco)/legales/arrepentimiento/page") as Promise<Pagina>,
  },
];

/** La página dentro de su layout, con lo que responde el CMS de mentira. */
async function dibujar({ layout, pagina, params = {}, contenido = PUBLICADO }: Caso): Promise<Document> {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido }, precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
  const hijos = await (await pagina()).default({ params: Promise.resolve(params as Parametros) });
  if (hijos === null) throw new Error("La página no dibujó nada.");
  return documentoDe(await (await layout()).default({ children: hijos }));
}

/** Lo que se puede enfocar con el tabulador, en el orden del documento. */
const ENFOCABLES = "a[href], button:not([disabled]), input:not([type='hidden']):not([disabled]), select, textarea, summary, video[controls], iframe, [tabindex]:not([tabindex='-1'])";

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("la estructura de cada página de la vidriera", () => {
  it.each(PAGINAS)("$nombre tiene un h1, main, nav, header, footer y el enlace «Saltar al contenido» como primer enfocable", async (caso) => {
    const documento = await dibujar(caso);

    expect(documento.querySelectorAll("h1")).toHaveLength(1);
    expect(documento.querySelectorAll("main")).toHaveLength(1);
    expect(documento.querySelector("header"), "header").not.toBeNull();
    expect(documento.querySelector("nav"), "nav").not.toBeNull();
    expect(documento.querySelector("footer"), "footer").not.toBeNull();
    const primero = documento.querySelector(ENFOCABLES);
    expect(primero?.textContent).toBe(TEXTOS_DEL_SITIO.saltarAlContenido);
    const destino = primero?.getAttribute("href") ?? "";
    expect(destino.startsWith("#")).toBe(true);
    expect(documento.getElementById(destino.slice(1)), `el salto lleva a ${destino}`).not.toBeNull();
  });

  it.each(PAGINAS)("$nombre: toda imagen tiene texto alternativo", async (caso) => {
    const documento = await dibujar(caso);
    const imagenes = [...documento.querySelectorAll("img")];
    const sinTexto = imagenes.filter((imagen) => (imagen.getAttribute("alt") ?? "").trim() === "").map((imagen) => imagen.getAttribute("src"));

    expect(sinTexto).toEqual([]);
  });

  it("hay imágenes que mirar: el inicio, los rubros y el a medida las dibujan", async () => {
    for (const caso of PAGINAS.filter(({ nombre }) => [RUTAS.inicio, rutaDelRubro("perfumes"), RUTAS.aMedida].includes(nombre))) {
      expect((await dibujar(caso)).querySelectorAll("img").length, caso.nombre).toBeGreaterThan(0);
    }
  });
});
