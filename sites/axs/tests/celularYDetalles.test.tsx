import type { ReactElement } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { MuestraDeUnRubro } from "@axs/cms-client";
import { PALETA_AXS_DIA, PALETA_AXS_NOCHE } from "@axs/secciones/paletas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GRUPO_DE_BOTONES } from "@/components/vidriera/clases";
import { MuestrarioDePaletas } from "@/components/vidriera/MuestrarioDePaletas";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { RUTA_DE_RUBRO } from "@/lib/rubros";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe, fotoDelCms } from "./soporte/vidriera";

/**
 * Los detalles del pase de diseño (D102) que se ven sobre todo en el celular: los botones de un mismo grupo con el mismo ancho, la imagen de
 * la portada al ancho del texto, el recorte del muestrario en un corte natural y los dos colores de cada paleta a la vista en Día y en Noche.
 */

const PUBLICADO = conFotos(contenidoDeLaVidriera());

function responder() {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: PUBLICADO }, precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
}

async function dibujarElInicio(): Promise<Document> {
  responder();
  const modulo = (await import("@/app/(vidriera)/page")) as { default: () => Promise<ReactElement | null> };
  return documentoDe((await modulo.default())!);
}

async function dibujarElRubro(ruta: string): Promise<Document> {
  responder();
  const modulo = (await import("@/app/(vidriera)/rubros/[rubro]/page")) as { default: (props: { params: Promise<{ rubro: string }> }) => Promise<ReactElement | null> };
  return documentoDe((await modulo.default({ params: Promise.resolve({ rubro: ruta }) }))!);
}

function clases(elemento: Element | null | undefined): string[] {
  return elemento?.className.split(/\s+/) ?? [];
}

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

describe("los botones de un mismo grupo", () => {
  it("en el celular van uno debajo del otro y con el mismo ancho, en la portada y en la página del rubro", async () => {
    const portada = (await dibujarElInicio()).getElementById(anclaDe("axsPortada"))!;
    const rubro = await dibujarElRubro(RUTA_DE_RUBRO.marcaPersonal);

    expect(GRUPO_DE_BOTONES.split(/\s+/)).toEqual(expect.arrayContaining(["max-[760px]:flex-col", "max-[760px]:items-stretch"]));
    for (const grupo of [portada.querySelector("[data-boton-al-alta]")!.parentElement!, rubro.querySelector("[data-boton-al-alta]")!.parentElement!]) {
      expect(clases(grupo)).toEqual(expect.arrayContaining(GRUPO_DE_BOTONES.split(/\s+/)));
      expect(grupo.querySelectorAll("a")).toHaveLength(2);
    }
  });

  it("el texto de un botón que ocupa la fila entera va centrado", async () => {
    const portada = (await dibujarElInicio()).getElementById(anclaDe("axsPortada"))!;

    for (const boton of portada.querySelectorAll("a")) expect(boton.getAttribute("style"), boton.textContent!).toContain("justify-content:center");
  });
});

describe("la portada en el celular", () => {
  it("la imagen ocupa la columna entera, como el texto, y pide la foto a ese ancho", async () => {
    const portada = (await dibujarElInicio()).getElementById(anclaDe("axsPortada"))!;
    const figura = portada.querySelector("figure")!;

    expect(figura.className).not.toMatch(/max-\[760px\]:max-w-\[300px\]/);
    expect(portada.querySelector("img")?.getAttribute("sizes")).toBe("(max-width: 760px) 100vw, 720px");
  });
});

describe("el muestrario de paletas", () => {
  const MUESTRAS: MuestraDeUnRubro[] = [
    { paleta: "lapacho", imagen: fotoDelCms("lapacho-1440.jpg", 1440, 900), imagenCelular: fotoDelCms("lapacho-390.jpg", 390, 844) },
    { paleta: "noche", imagen: fotoDelCms("noche-1440.jpg", 1440, 900), imagenCelular: fotoDelCms("noche-390.jpg", 390, 844) },
  ];

  it("en el celular el marco corta debajo del texto de la portada de muestra, no por la mitad de su título", () => {
    const documento = documentoDe(<MuestrarioDePaletas nombre="m" leyenda="Paletas" muestras={MUESTRAS} aclaraciones={[]} tamano="50vw" />);
    const pantalla = documento.querySelector("[data-pantalla]")!;

    expect(clases(pantalla)).toContain("max-[760px]:aspect-[390/740]");
    expect(clases(pantalla)).not.toContain("max-[760px]:aspect-[390/600]");
  });

  it("los dos colores de cada paleta se ven en Día y en Noche: el anillo de cada punto contrasta 3:1 con la superficie", () => {
    const documento = documentoDe(<MuestrarioDePaletas nombre="m" leyenda="Paletas" muestras={MUESTRAS} aclaraciones={[]} tamano="50vw" />);
    const puntos = [...documento.querySelectorAll("[data-color]")];

    expect(puntos).toHaveLength(MUESTRAS.length * 2);
    for (const punto of puntos) expect(punto.className).toContain("0_0_0_2.5px_var(--texto-tenue)");
    for (const paleta of [PALETA_AXS_DIA, PALETA_AXS_NOCHE]) expect(contraste(paleta.textoTenue, paleta.superficie)).toBeGreaterThanOrEqual(3);
  });
});
