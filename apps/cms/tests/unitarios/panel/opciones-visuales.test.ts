import { readFileSync } from "node:fs";
import path from "node:path";
import { ETIQUETAS_DE_PALETA, ICONOS, MOLDES, type ClaveMolde } from "@axs/cms-client";
import { PALETAS } from "@axs/secciones/paletas";
import { describe, expect, it } from "vitest";
import { buscarIconos, iconosParaElegir, paletasParaElegir } from "@/panel/campos/opcionesVisuales";
import { conLasPaletasDelMolde } from "../../soporte/moldeSinTipo";

/**
 * Lo que el panel ofrece para elegir viéndolo (tarea 17b): las paletas del molde del sitio con sus muestras, y los
 * íconos de la lista con su glifo de Phosphor y su nombre. Es solo presentación: las reglas 1 y 7 siguen en el
 * servidor (tarea 6).
 */

const DIR_CMS = path.resolve(import.meta.dirname, "../../..");
const PHOSPHOR = path.join(DIR_CMS, "node_modules/@phosphor-icons/web");

const claves = (molde: ClaveMolde | null | undefined): string[] => paletasParaElegir(molde).map((opcion) => opcion.clave);

describe("las paletas para elegir", () => {
  it("ofrece solo las paletas del molde del sitio, en su orden", async () => {
    expect(claves("sabrina")).toEqual([...MOLDES.sabrina.paletas]);

    await conLasPaletasDelMolde(["sabrinaAlternativa"], () => {
      expect(claves("sabrina")).toEqual(["sabrinaAlternativa"]);
    });
    await conLasPaletasDelMolde(["sabrinaAlternativa", "sabrinaRosa"], () => {
      expect(claves("sabrina")).toEqual(["sabrinaAlternativa", "sabrinaRosa"]);
    });
  });

  it("sin molde no ofrece ninguna", () => {
    expect(claves(null)).toEqual([]);
    expect(claves(undefined)).toEqual([]);
    expect(claves("otroMolde" as ClaveMolde)).toEqual([]);
  });

  it("cada paleta ofrecida tiene sus tres muestras y su etiqueta", () => {
    const opciones = paletasParaElegir("sabrina");

    expect(opciones.length).toBeGreaterThan(0);
    for (const opcion of opciones) {
      const paleta = PALETAS[opcion.clave];
      expect(paleta, opcion.clave).toBeDefined();
      expect(opcion.etiqueta).toBe(ETIQUETAS_DE_PALETA[opcion.clave]);
      expect(opcion.muestras).toEqual([paleta!.acento, paleta!.acentoSuave, paleta!.fondo]);
    }
  });
});

describe("los íconos para elegir", () => {
  it("ofrece cada ícono de la lista, en su orden, con su clase de Phosphor y un nombre propio", () => {
    const opciones = iconosParaElegir();

    expect(opciones.map((opcion) => opcion.nombre)).toEqual([...ICONOS]);
    for (const opcion of opciones) {
      expect(opcion.clase).toBe(`ph ph-${opcion.nombre}`);
      expect(opcion.etiqueta.trim(), opcion.nombre).not.toBe("");
    }
    expect(new Set(opciones.map((opcion) => opcion.etiqueta)).size).toBe(opciones.length);
  });

  it("cada ícono de la lista existe en @phosphor-icons/web 2.1.2", () => {
    const version = (JSON.parse(readFileSync(path.join(PHOSPHOR, "package.json"), "utf8")) as { version: string }).version;
    const hoja = readFileSync(path.join(PHOSPHOR, "src/regular/style.css"), "utf8");

    expect(version).toBe("2.1.2");
    const faltan = iconosParaElegir().filter((opcion) => !hoja.includes(`.${opcion.clase.split(" ").join(".")}:before`));
    expect(faltan.map((opcion) => opcion.nombre)).toEqual([]);
  });

  it("el buscador encuentra por el nombre que se ve, sin mirar tildes ni mayúsculas", () => {
    const opciones = iconosParaElegir();
    const nombres = (busqueda: string): string[] => buscarIconos(opciones, busqueda).map((opcion) => opcion.nombre);

    expect(nombres("camara")).toEqual(["camera", "video-camera"]);
    expect(nombres("  CORAZÓN ")).toEqual(["hand-heart", "heart", "heart-straight"]);
    expect(nombres("instagram")).toEqual(["instagram-logo"]);
  });

  it("el buscador también encuentra por la clave de Phosphor, y sin texto muestra todos", () => {
    const opciones = iconosParaElegir();

    expect(buscarIconos(opciones, "storefront").map((opcion) => opcion.nombre)).toEqual(["storefront"]);
    expect(buscarIconos(opciones, "")).toEqual(opciones);
    expect(buscarIconos(opciones, "   ")).toEqual(opciones);
    expect(buscarIconos(opciones, "zzzz")).toEqual([]);
  });
});
