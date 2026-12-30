import type { ReactElement } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, SeccionDeAxsAMedida, SeccionDeAxsPanel } from "@axs/cms-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FotoDeLaVidriera } from "@/components/vidriera/FotoDeLaVidriera";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, cmsDeMentira, conFotos, contenidoDeLaVidriera, documentoDe, fotoDelCms } from "./soporte/vidriera";

/**
 * Las capturas del panel y del a medida (D97, D98, la crítica de Fabricio: «cuadros mas pequenos, otros mas grandes en la misma fila»): en
 * cada fila las capturas empiezan y terminan a la misma altura, las chicas con la misma proporción, y en el celular ninguna queda angosta
 * y pegada a un costado ni tan chica que no se lea.
 */

const PUBLICADO = conFotos(contenidoDeLaVidriera());

function laSeccion<T extends ContenidoDeSitio["secciones"][number]["tipo"]>(contenido: ContenidoDeSitio, tipo: T) {
  return contenido.secciones.find((una) => una.tipo === tipo) as Extract<ContenidoDeSitio["secciones"][number], { tipo: T }>;
}

const PANEL: SeccionDeAxsPanel = laSeccion(PUBLICADO, "axsPanel");
const A_MEDIDA: SeccionDeAxsAMedida = laSeccion(PUBLICADO, "axsAMedida");

function conPanel(capturas: SeccionDeAxsPanel["capturas"]): ContenidoDeSitio {
  return { ...PUBLICADO, secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsPanel" ? { ...una, capturas } : una)) };
}

async function dibujarElInicio(contenido: ContenidoDeSitio = PUBLICADO): Promise<Document> {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido }, precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });
  const modulo = (await import("@/app/(vidriera)/page")) as { default: () => Promise<ReactElement | null> };
  return documentoDe((await modulo.default())!);
}

function clases(elemento: Element | null | undefined): string[] {
  return elemento?.className.split(/\s+/) ?? [];
}

/** El marco que recorta una captura: lo que envuelve a su `<img>`. */
function marcoDe(figura: Element): Element {
  return figura.querySelector("img")!.parentElement!;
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

describe("una captura recortada", () => {
  it("llena su marco sin deformarse, recortada desde donde se pide, y el marco guarda la proporción de la foto", () => {
    const documento = documentoDe(
      <FotoDeLaVidriera medio={fotoDelCms("panel-1.jpg", 1140, 724)} sizes="50vw" forma="paisaje" recorte={{ marco: "aspect-(--proporcion)", foco: "object-left-top" }} />,
    );
    const imagen = documento.querySelector("img")!;
    const marco = imagen.parentElement!;

    expect(clases(imagen)).toEqual(expect.arrayContaining(["object-cover", "object-left-top"]));
    expect(imagen.getAttribute("style")).toContain("position:absolute");
    expect(clases(marco)).toEqual(expect.arrayContaining(["relative", "overflow-hidden", "aspect-(--proporcion)"]));
    expect(marco.getAttribute("style")).toContain("--proporcion:1140 / 724");
  });

  it("sin el tamaño de la foto, el marco toma una proporción apaisada de respaldo", () => {
    const documento = documentoDe(
      <FotoDeLaVidriera medio={{ url: `${ORIGEN_DEL_CMS}/api/medios/file/vieja.jpg`, textoAlternativo: "Vieja" }} sizes="50vw" forma="paisaje" recorte={{ marco: "aspect-(--proporcion)", foco: "object-top" }} />,
    );

    expect(documento.querySelector("img")?.parentElement?.getAttribute("style")).toContain("--proporcion:16 / 10");
  });

  it("sin foto (la vista previa), la silueta en el mismo marco", () => {
    const documento = documentoDe(<FotoDeLaVidriera medio={null} sizes="50vw" forma="paisaje" recorte={{ marco: "aspect-[16/10]", foco: "object-top" }} />);

    expect(documento.querySelector("img")).toBeNull();
    expect(clases(documento.body.firstElementChild)).toEqual(expect.arrayContaining(["aspect-[16/10]", "overflow-hidden"]));
  });
});

describe("el panel", () => {
  it("la grande y las dos chicas empiezan y terminan a la misma altura: las chicas con la misma proporción (16:9), sin correrse hacia abajo, y la grande llena el alto de su columna", async () => {
    const panel = (await dibujarElInicio()).getElementById(anclaDe("axsPanel"))!;
    const [grande, ...chicas] = [...panel.querySelectorAll("figure")];
    const columna = chicas[0]!.parentElement!;

    expect(chicas).toHaveLength(2);
    expect(clases(columna.parentElement)).toContain("items-stretch");
    expect(columna.outerHTML).not.toMatch(/mt-\[72px\]/);
    // 16:9: con dos chicas la grande pierde menos del 10 % de su ancho y se lee casi entera (D104).
    for (const chica of chicas) expect(clases(marcoDe(chica))).toContain("aspect-[16/9]");
    expect(clases(grande)).toEqual(expect.arrayContaining(["flex", "flex-col"]));
    expect(clases(marcoDe(grande!))).toEqual(expect.arrayContaining(["flex-1", "min-h-0"]));
    // La leyenda va al pie de cada figura: las de abajo de las dos columnas cierran en la misma línea.
    for (const figura of [grande!, ...chicas]) expect(figura.lastElementChild?.tagName).toBe("FIGCAPTION");
  });

  it("en el celular la grande se recorta a su mitad izquierda, alta, para que se lea; hasta 1080 px, con su proporción", async () => {
    const panel = (await dibujarElInicio()).getElementById(anclaDe("axsPanel"))!;
    const grande = panel.querySelector("figure")!;

    expect(clases(marcoDe(grande))).toEqual(expect.arrayContaining(["max-[1080px]:aspect-(--proporcion)", "max-[760px]:aspect-[2/3]"]));
    expect(clases(grande.querySelector("img"))).toContain("object-left-top");
  });

  it("con una sola chica, la grande guarda su proporción y la chica llena su alto", async () => {
    const panel = (await dibujarElInicio(conPanel(PANEL.capturas.slice(0, 2)))).getElementById(anclaDe("axsPanel"))!;
    const [grande, chica] = [...panel.querySelectorAll("figure")];

    expect(clases(marcoDe(grande!))).toContain("aspect-(--proporcion)");
    expect(clases(marcoDe(grande!))).not.toContain("flex-1");
    expect(clases(marcoDe(chica!))).toEqual(expect.arrayContaining(["flex-1", "min-h-0"]));
  });

  it("con tres chicas las tres miden lo mismo y los cortes caen en las mismas columnas: la grande y una chica arriba, dos chicas debajo, en dos filas del mismo alto (D115)", async () => {
    const mas = { ...PANEL.capturas[2]!, titulo: "Otra", imagen: fotoDelCms("panel-extra.jpg", 625, 500) };
    // El esquema deja hasta 4 capturas (`MAXIMO_DE_CAPTURAS_DEL_PANEL`): tres chicas es el máximo que llega del CMS.
    const panel = (await dibujarElInicio(conPanel([...PANEL.capturas, mas]))).getElementById(anclaDe("axsPanel"))!;
    const [grande, ...chicas] = [...panel.querySelectorAll("figure")];
    const grilla = grande!.parentElement!;

    expect(chicas).toHaveLength(3);
    // Una sola grilla de 12 columnas con dos filas que miden lo mismo (`1fr` sin alto fijo: las dos toman el de la más alta, la de la grande).
    for (const chica of chicas) expect(chica.parentElement).toBe(grilla);
    expect(clases(grilla)).toEqual(expect.arrayContaining(["grid-cols-12", "grid-rows-[1fr_1fr]"]));
    // La grande con su proporción, en las columnas 1 a 8; las chicas de a 4: arriba en la 9, abajo en la 1 y la 5. El corte de la columna 9
    // es el mismo en las dos filas y ninguna va a media página.
    expect(clases(grande)).toEqual(expect.arrayContaining(["col-span-8", "row-start-1"]));
    expect(clases(marcoDe(grande!))).toContain("aspect-(--proporcion)");
    expect(clases(chicas[0])).toEqual(expect.arrayContaining(["col-start-9", "col-span-4", "row-start-1"]));
    expect(clases(chicas[1])).toEqual(expect.arrayContaining(["col-start-1", "col-span-4", "row-start-2"]));
    expect(clases(chicas[2])).toEqual(expect.arrayContaining(["col-start-5", "col-span-4", "row-start-2"]));
    // Las tres llenan su lugar igual: el mismo marco, que toma el alto de la fila.
    for (const chica of chicas) {
      expect(clases(chica)).not.toContain("col-span-6");
      expect(clases(marcoDe(chica))).toEqual(expect.arrayContaining(["min-h-0", "flex-1"]));
    }
    expect(new Set(chicas.map((chica) => marcoDe(chica).className)).size).toBe(1);
    for (const figura of [grande!, ...chicas]) expect(figura.lastElementChild?.tagName).toBe("FIGCAPTION");
  });

  it("sin chicas, la grande sola con su proporción", async () => {
    const panel = (await dibujarElInicio(conPanel(PANEL.capturas.slice(0, 1)))).getElementById(anclaDe("axsPanel"))!;

    expect(panel.querySelectorAll("figure")).toHaveLength(1);
    expect(clases(marcoDe(panel.querySelector("figure")!))).toContain("aspect-(--proporcion)");
  });
});

describe("el a medida", () => {
  it("los dos ejemplos tienen el mismo alto: la vertical se recorta desde arriba al alto de la apaisada y las leyendas van en una línea", async () => {
    const aMedida = (await dibujarElInicio()).getElementById(anclaDe("axsAMedida"))!;
    const [apaisada, vertical] = [...aMedida.querySelectorAll("figure")];
    const fila = apaisada!.parentElement!;

    expect(A_MEDIDA.ejemplos).toHaveLength(2);
    // Una grilla de dos filas, la de las capturas y la de las leyendas, que las dos figuras comparten.
    expect(clases(fila)).toEqual(expect.arrayContaining(["grid", "grid-rows-[auto_auto]"]));
    for (const figura of [apaisada!, vertical!]) expect(clases(figura)).toEqual(expect.arrayContaining(["row-span-2", "grid-rows-subgrid"]));
    // La apaisada da el alto; la vertical lo llena, recortada desde arriba (se ve la cabecera y la foto).
    expect(apaisada!.querySelector("img")?.getAttribute("style") ?? "").not.toContain("position:absolute");
    expect(clases(vertical!.querySelector("img"))).toEqual(expect.arrayContaining(["object-cover", "object-top"]));
    expect(vertical!.querySelector("img")?.getAttribute("style")).toContain("position:absolute");
  });

  it("en el celular ninguna queda angosta y pegada a la izquierda: las dos al ancho entero, con la misma proporción", async () => {
    const aMedida = (await dibujarElInicio()).getElementById(anclaDe("axsAMedida"))!;
    const [, vertical] = [...aMedida.querySelectorAll("figure")];

    expect(aMedida.outerHTML).not.toMatch(/w-\[62%\]/);
    expect(clases(marcoDe(vertical!))).toContain("max-[760px]:aspect-[16/10]");
  });
});
