import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, SeccionDeAxsLegales, SeccionDeAxsPortada, SeccionDeContacto } from "@axs/cms-client";
import {
  CLASE_DEL_BOTON_DE_ACCION,
  ESTILO_BASE_DEL_BOTON_DE_ACCION,
  FOCO_DEL_BOTON_DE_ACCION,
  VARIANTES_DEL_BOTON_DE_ACCION,
} from "@axs/secciones/basicos";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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
import { EnlaceComoBoton } from "@/components/vidriera/EnlaceComoBoton";
import { PieDeAxs } from "@/components/PieDeAxs";
import { CONTENEDOR, GRILLA } from "@/components/vidriera/clases";
import { OPCIONES_DEL_ALTA, RAIZ_DEL_SITIO, cmsDeMentira, contenidoDeLaVidriera, documentoDe, enlacesA, sinSecciones } from "./soporte/vidriera";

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

  it("el botón lleno va al final de la cabecera, después del de arrepentimiento, como en la maqueta", async () => {
    const cabecera = (await vidriera(contenidoDeLaVidriera())).querySelector("header")!;
    const enlaces = [...cabecera.querySelectorAll("a")];
    const arrepentimiento = enlaces.findIndex((enlace) => enlace.getAttribute("href") === RUTA_DEL_ARREPENTIMIENTO);
    const alAlta = enlaces.findIndex((enlace) => enlace.hasAttribute("data-boton-al-alta"));

    expect(arrepentimiento).toBeGreaterThan(-1);
    expect(alAlta).toBe(enlaces.length - 1);
    expect(alAlta).toBeGreaterThan(arrepentimiento);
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

/** Si un elemento lleva todas las clases de una constante de `clases.ts`. */
function lleva(elemento: Element | null | undefined, clases: string): boolean {
  const propias = new Set(elemento?.className.split(/\s+/) ?? []);
  return clases.split(/\s+/).every((clase) => propias.has(clase));
}

describe("la cabecera y el pie en pantallas anchas", () => {
  it("su contenido sigue la columna de las secciones: el mismo ancho máximo y el mismo relleno, centrado (D102)", async () => {
    const documento = await vidriera(contenidoDeLaVidriera());

    expect(lleva(documento.querySelector("header > div"), CONTENEDOR)).toBe(true);
    expect(lleva(documento.querySelector("footer > div"), CONTENEDOR)).toBe(true);
  });
});

describe("el pie de la vidriera", () => {
  it("la marca y las dos listas van sobre la grilla de la página, cada lista en su columna y un enlace debajo del otro (D102)", async () => {
    const pie = (await vidriera(contenidoDeLaVidriera())).querySelector("footer")!;
    const interior = pie.firstElementChild!;
    const [sitio, legales] = [...pie.querySelectorAll("nav")];

    expect(lleva(interior, GRILLA)).toBe(true);
    expect(sitio?.getAttribute("aria-label")).toBe(TEXTOS_DEL_SITIO.vidriera.enlacesDelPie);
    expect(legales?.getAttribute("aria-label")).toBe(TEXTOS_DEL_SITIO.enlacesLegales);
    // La lista de la vidriera arranca en la columna angosta de las secciones; la de los legales, al lado.
    expect(sitio!.closest(".col-start-9")).not.toBeNull();
    expect(legales!.className.split(/\s+/)).toContain("col-start-11");
    // Listas verticales: ningún enlace queda solo en un renglón de una fila que se parte.
    for (const lista of pie.querySelectorAll("ul")) expect(lista.className.split(/\s+/)).not.toContain("flex-wrap");
  });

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

  it("el pie dice el lema y la nota del pie del CMS, como la maqueta: el lema debajo de la marca y la nota en su propia fila, al final (D114)", async () => {
    const contenido = contenidoDeLaVidriera();
    const pie = (await vidriera(contenido)).querySelector("footer")!;
    const { descripcion, nota } = contenido.ajustes.pie;
    const lema = pie.querySelector("[data-lema]");
    const fila = pie.querySelector("[data-nota]");

    expect(descripcion.length).toBeGreaterThan(0);
    expect(nota.length).toBeGreaterThan(0);
    expect(lema?.textContent).toBe(descripcion);
    expect(fila?.textContent).toBe(nota);
    // La nota va después de las dos listas, en una fila que ocupa el ancho entero de la grilla.
    const listas = [...pie.querySelectorAll("nav")];
    expect(listas.at(-1)!.compareDocumentPosition(fila!) & 4).toBe(4);
    expect(fila!.className.split(/\s+/)).toContain("col-span-full");
  });

  it("un lema o una nota vacíos no dejan un párrafo vacío, y el pie del marco (sin el CMS) no los inventa", async () => {
    const contenido = contenidoDeLaVidriera();
    const sinTextos = { ...contenido, ajustes: { ...contenido.ajustes, pie: { ...contenido.ajustes.pie, descripcion: " ", nota: "" } } };
    const pie = (await vidriera(sinTextos)).querySelector("footer")!;
    const delMarco = documentoDe(<PieDeAxs />).querySelector("footer")!;

    for (const uno of [pie, delMarco]) {
      expect(uno.querySelector("[data-lema]")).toBeNull();
      expect(uno.querySelector("[data-nota]")).toBeNull();
    }
    expect(enlacesA(delMarco, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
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
    expect([...documento.querySelectorAll("style")].map((estilo) => estilo.textContent)).toContain(FOCO_DEL_BOTON_DE_ACCION);
  });

  it("todo botón del sitio tiene la misma forma, la de --radio-boton, que en Axs es el rectángulo de 6 px de la maqueta (D100)", () => {
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "globals.css"), "utf8");
    const documento = documentoDe(
      <>
        <BotonAlAlta texto="Armá tu sitio" pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />
        <BotonAlAlta texto="Quiero uno a medida" pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} variante="secundario" />
        <EnlaceComoBoton texto="Ver planes y precios" href={RUTAS.planes} variante="secundario" />
      </>,
    );

    expect(hoja).toMatch(/:root\s*\{[^}]*--radio-boton:\s*var\(--radio-sm\);/);
    for (const enlace of documento.querySelectorAll("a")) {
      expect(enlace.getAttribute("style"), enlace.textContent!).toContain("border-radius:var(--radio-boton)");
      expect(enlace.getAttribute("style"), enlace.textContent!).not.toContain("--radio-pill");
    }
  });

  it("el botón lleno no lleva la sombra del acento debajo (D100)", () => {
    const documento = documentoDe(<BotonAlAlta texto="Armá tu sitio" pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />);
    const estilo = documento.querySelector("a")?.getAttribute("style") ?? "";

    expect(estilo).not.toContain("--sombra-acento");
    expect(estilo).toContain("box-shadow:none");
  });

  it("el lleno y el secundario miden lo mismo, 48 px como en la maqueta: el lleno lleva un borde transparente del ancho del secundario (D115)", () => {
    const documento = documentoDe(
      <>
        <BotonAlAlta texto="Armá el tuyo" pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />
        <BotonAlAlta texto="Quiero uno a medida" pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} variante="secundario" />
      </>,
    );
    const [lleno = "", secundario = ""] = [...documento.querySelectorAll("a")].map((enlace) => enlace.getAttribute("style") ?? "");
    /** El alto que da el estilo en línea: el relleno de arriba y de abajo, el borde y un renglón (15 px por 1,3), o el mínimo. */
    const alto = (estilo: string) => {
      const [arriba] = /padding:(\d+)px/.exec(estilo)!.slice(1).map(Number) as [number];
      const borde = /border:(\d+)px/.exec(estilo)?.[1];
      const minimo = Number(/min-height:(\d+)px/.exec(estilo)?.[1] ?? 0);
      return Math.max(minimo, 2 * arriba + 2 * Number(borde ?? 0) + 15 * 1.3);
    };

    expect(lleno).toContain("border:1px solid transparent");
    expect(secundario).toContain("border:1px solid var(--boton-secundario-borde)");
    expect(alto(lleno)).toBe(48);
    expect(alto(secundario)).toBe(48);
  });

  it("el botón del paquete sigue igual para los otros sitios: la píldora, la sombra del acento, su relleno y el lleno sin borde", () => {
    expect(ESTILO_BASE_DEL_BOTON_DE_ACCION.borderRadius).toBe("var(--radio-pill, 999px)");
    expect(ESTILO_BASE_DEL_BOTON_DE_ACCION.padding).toBe("15px 26px");
    expect(VARIANTES_DEL_BOTON_DE_ACCION.principal.boxShadow).toBe("var(--sombra-acento)");
    expect(VARIANTES_DEL_BOTON_DE_ACCION.principal.border).toBeUndefined();
    expect(VARIANTES_DEL_BOTON_DE_ACCION.secundario.padding).toBe("15px 22px");
  });

  it("el botón de la página de error de todo el sitio tiene la misma forma", () => {
    const fuente = readFileSync(join(RAIZ_DEL_SITIO, "app", "global-error.tsx"), "utf8");

    expect(fuente).not.toContain("--radio-pill");
    expect(fuente).toContain('borderRadius: "var(--radio-boton, 6px)"');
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
