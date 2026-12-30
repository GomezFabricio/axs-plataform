import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, SeccionDeAxsLegales, SeccionDeAxsPortada, SeccionDeContacto } from "@axs/cms-client";
import { CLASE_DEL_BOTON_DE_ACCION, FOCO_DEL_BOTON_DE_ACCION } from "@axs/secciones/basicos";
import { PALETA_AXS_DIA, PALETA_AXS_NOCHE, type PaletaDelCatalogo } from "@axs/secciones/paletas";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BotonAlAlta } from "@/components/vidriera/BotonAlAlta";
import { MenuDeLaVidriera } from "@/components/vidriera/MenuDeLaVidriera";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS } from "@/lib/paginas";
import { rutaDelDocumento } from "@/lib/legales";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { OPCIONES_DEL_ALTA, cmsDeMentira, contenidoDeLaVidriera, documentoDe, enlacesA, sinSecciones } from "./soporte/vidriera";

/**
 * La cabecera y el pie de la vidriera: los del marco del 6 (`CabeceraDeAxs` y `PieDeAxs`) con sus huecos llenos. La cabecera lleva el
 * menú y el botón al alta con el texto de la portada (D20); el pie suma contacto y privacidad. Los enlaces fijos del 6 (el botón de
 * arrepentimiento en los dos, las condiciones del alta en el pie) no se repiten (D47).
 */

const ruta = vi.hoisted(() => ({ actual: "/" }));
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), usePathname: () => ruta.actual }));
vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }),
}));
vi.mock("@/app/globals.css", () => ({}));
vi.mock("@/app/(vidriera)/vidriera.css", () => ({}));

type Layout = { default: (props: { children: ReactNode }) => Promise<ReactElement> };

async function vidriera(contenido: ContenidoDeSitio, opciones: unknown = OPCIONES_DEL_ALTA): Promise<Document> {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido }, opciones: { estado: 200, cuerpo: opciones } });
  const modulo = (await import("@/app/(vidriera)/layout")) as Layout;
  return documentoDe(await modulo.default({ children: <p>contenido</p> }));
}

function seccion<T extends ContenidoDeSitio["secciones"][number]["tipo"]>(contenido: ContenidoDeSitio, tipo: T) {
  return contenido.secciones.find((una) => una.tipo === tipo) as Extract<ContenidoDeSitio["secciones"][number], { tipo: T }>;
}

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  ruta.actual = "/";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("la cabecera de la vidriera", () => {
  it("la cabecera tiene el nombre, el menú y el botón al alta con el texto de la portada", async () => {
    const contenido = contenidoDeLaVidriera();
    const portada: SeccionDeAxsPortada = seccion(contenido, "axsPortada");
    const cabecera = (await vidriera(contenido)).querySelector("header")!;

    expect(enlacesA(cabecera, "/")[0]?.textContent).toBe(TEXTOS_DEL_SITIO.marca);
    const menu = cabecera.querySelector("nav");
    expect(menu?.getAttribute("aria-label")).toBe(TEXTOS_DEL_SITIO.vidriera.menu);
    expect([...menu!.querySelectorAll("a")].map((enlace) => [enlace.textContent, enlace.getAttribute("href")])).toEqual([
      [seccion(contenido, "axsRubros").etiquetaDelMenu, "/#rubros"],
      [seccion(contenido, "axsPlanes").etiquetaDelMenu, RUTAS.planes],
      [seccion(contenido, "axsAMedida").etiquetaDelMenu, RUTAS.aMedida],
    ]);
    const [boton] = enlacesA(cabecera, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico));
    expect(boton?.textContent).toBe(portada.textoDelBoton);
  });

  it("con el alta sola cerrada, el botón sigue yendo al alta y dice el texto del alta cerrada", async () => {
    const contenido = contenidoDeLaVidriera();
    const cabecera = (await vidriera(contenido, { ...OPCIONES_DEL_ALTA, altaSolaAbierta: false })).querySelector("header")!;

    expect(enlacesA(cabecera, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico))[0]?.textContent).toBe(seccion(contenido, "axsPortada").textoDelBotonSinAlta);
  });

  it("sin rubros abiertos, el menú no nombra «Rubros»", async () => {
    const cabecera = (await vidriera(contenidoDeLaVidriera(), { ...OPCIONES_DEL_ALTA, rubros: [] })).querySelector("header")!;

    expect([...cabecera.querySelectorAll("nav a")].map((enlace) => enlace.getAttribute("href"))).toEqual([RUTAS.planes, RUTAS.aMedida]);
  });

  it("el menú marca la página en la que está, y solo esa", () => {
    ruta.actual = RUTAS.planes;
    const entradas = [
      { etiqueta: "Rubros", ruta: "/#rubros" },
      { etiqueta: "Planes", ruta: RUTAS.planes },
      { etiqueta: "A medida", ruta: RUTAS.aMedida },
    ];
    const documento = documentoDe(<MenuDeLaVidriera etiqueta={TEXTOS_DEL_SITIO.vidriera.menu} entradas={entradas} />);

    expect([...documento.querySelectorAll("a")].map((enlace) => enlace.getAttribute("aria-current"))).toEqual([null, "page", null]);
  });

  it("sin entradas no dibuja un menú vacío", () => {
    expect(renderToStaticMarkup(<MenuDeLaVidriera etiqueta={TEXTOS_DEL_SITIO.vidriera.menu} entradas={[]} />)).toBe("");
  });
});

describe("el pie de la vidriera", () => {
  it("en la cabecera y en el pie hay exactamente un enlace a RUTA_DEL_ARREPENTIMIENTO cada uno, los del 6", async () => {
    const documento = await vidriera(contenidoDeLaVidriera());

    expect(enlacesA(documento.querySelector("header")!, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
    expect(enlacesA(documento.querySelector("footer")!, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
    expect(enlacesA(documento, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(2);
  });

  it("el pie suma contacto y privacidad y no repite /alta/condiciones", async () => {
    const contenido = contenidoDeLaVidriera();
    const pie = (await vidriera(contenido)).querySelector("footer")!;
    const contacto: SeccionDeContacto = seccion(contenido, "contacto");
    const legales: SeccionDeAxsLegales = seccion(contenido, "axsLegales");
    const privacidad = legales.documentos.find((documento) => documento.documento === "privacidad");

    expect(enlacesA(pie, RUTAS.contacto).map((enlace) => enlace.textContent)).toEqual([contacto.titulo]);
    expect(enlacesA(pie, rutaDelDocumento("privacidad")).map((enlace) => enlace.textContent)).toEqual([privacidad?.titulo]);
    expect(enlacesA(pie, "/alta/condiciones")).toHaveLength(1);
    // El pie también repite el menú, para quien llega al final de la página.
    expect(enlacesA(pie, RUTAS.planes)).toHaveLength(1);
  });

  it("sin contacto ni legales, el pie no los nombra", async () => {
    const pie = (await vidriera(contenidoDeLaVidriera({ secciones: sinSecciones("contacto", "axsLegales") }))).querySelector("footer")!;

    expect(enlacesA(pie, RUTAS.contacto)).toEqual([]);
    expect(enlacesA(pie, rutaDelDocumento("privacidad"))).toEqual([]);
    expect(enlacesA(pie, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
  });
});

/** La luminancia relativa de un color hexadecimal de 6 dígitos (WCAG 2.1). */
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(uno: string, otro: string): number {
  const [claro, oscuro] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a) as [number, number];
  return (claro + 0.05) / (oscuro + 0.05);
}

describe("el botón al alta", () => {
  it("BotonAlAlta lleva los estilos y el foco del principal", () => {
    const documento = documentoDe(<BotonAlAlta texto="Armá tu sitio" pedido={PEDIDOS_DE_LA_VIDRIERA.porRubro.perfumes} />);
    const [enlace] = enlacesA(documento, "/alta?plan=generico&rubro=perfumes");

    expect(enlace?.textContent).toBe("Armá tu sitio");
    expect(enlace?.getAttribute("class")).toBe(CLASE_DEL_BOTON_DE_ACCION);
    expect(enlace?.getAttribute("style")).toContain("background:var(--acento-texto)");
    expect(enlace?.getAttribute("style")).toContain("color:var(--texto-sobre-acento)");
    expect(enlace?.getAttribute("style")).toContain("border-radius:var(--radio-pill, 999px)");
    expect([...documento.querySelectorAll("style")].map((estilo) => estilo.textContent)).toContain(FOCO_DEL_BOTON_DE_ACCION);
  });

  it("el secundario lleva los del secundario", () => {
    const documento = documentoDe(<BotonAlAlta texto="Quiero uno a medida" pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} variante="secundario" />);
    const [enlace] = enlacesA(documento, "/alta?plan=aMedida");

    expect(enlace?.getAttribute("style")).toContain("border:1px solid var(--boton-secundario-borde)");
    expect(enlace?.getAttribute("style")).not.toContain("--acento-texto");
  });

  it("el botón lleno y su foco se distinguen del fondo y de la superficie en las dos paletas (3:1, D38)", () => {
    const insuficientes: string[] = [];
    for (const [clave, paleta] of [
      ["axsDia", PALETA_AXS_DIA],
      ["axsNoche", PALETA_AXS_NOCHE],
    ] as Array<[string, PaletaDelCatalogo]>) {
      for (const fondo of ["fondo", "superficie", "fondoAlterno"] as const) {
        const razon = contraste(paleta.acentoTexto, paleta[fondo]);
        if (razon < 3) insuficientes.push(`${clave}: acentoTexto sobre ${fondo} da ${razon.toFixed(2)}:1`);
      }
      const texto = contraste(paleta.textoSobreAcento, paleta.acentoTexto);
      if (texto < 4.5) insuficientes.push(`${clave}: el texto del botón da ${texto.toFixed(2)}:1`);
    }

    expect(insuficientes).toEqual([]);
  });
});
