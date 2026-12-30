import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { leerOpcionesDelAlta, leerVidriera, tieneArchivo } from "@/lib/contenido";
import { leerPrecios } from "@/lib/precios";
import { OPCIONES_DEL_ALTA, PRECIOS, RAIZ_DEL_SITIO, cmsDeMentira, contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * Las tres lecturas de la vidriera (secciones 10 y 16 del diseño, D56): el contenido, los precios y las opciones del alta. Los precios y
 * las opciones son de ayuda: si fallan, la vidriera se dibuja igual, sin un monto inventado y con el alta tomada como abierta. El
 * contenido no: sin él no hay página, salvo que el CMS diga que el sitio no está disponible.
 */

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("leerPrecios", () => {
  it("da los precios del CMS", async () => {
    cmsDeMentira({ precios: { estado: 200, cuerpo: PRECIOS } });

    await expect(leerPrecios()).resolves.toEqual(PRECIOS);
  });

  it("leerPrecios da null si obtenerPrecios lanza", async () => {
    cmsDeMentira({ precios: { estado: 500, cuerpo: {} } });
    await expect(leerPrecios()).resolves.toBeNull();

    olvidarLosPrecios();
    cmsDeMentira({ precios: "falla" });
    await expect(leerPrecios()).resolves.toBeNull();
  });

  it("leerPrecios da null si la forma no es la del esquema", async () => {
    cmsDeMentira({ precios: { estado: 200, cuerpo: { ...PRECIOS, planes: [{ clave: "generico", mensual: "29900" }] } } });

    await expect(leerPrecios()).resolves.toBeNull();
  });

  it("el error queda en el registro del servidor, sin el detalle", async () => {
    cmsDeMentira({ precios: { estado: 500, cuerpo: {} } });
    await leerPrecios();

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(vi.mocked(console.error).mock.calls[0]).toHaveLength(1);
  });
});

describe("los textos de precio, aparte de la lectura", () => {
  it("lib/textosDePrecio.ts no importa nada del servidor: ni Next, ni React, ni el CMS, ni la lectura de los precios (D93)", () => {
    const fuente = readFileSync(join(RAIZ_DEL_SITIO, "lib", "textosDePrecio.ts"), "utf8");
    const importados = [...fuente.matchAll(/^import .* from "([^"]+)";$/gm)].map(([, modulo]) => modulo);

    // Solo tipos del contrato y las dos ayudas puras que llenan un texto con un dato.
    expect(importados).toEqual(["@axs/cms-client", "./alta/formato", "./marcas"]);
    expect(fuente).toMatch(/^import type \{[^}]+\} from "@axs\/cms-client";$/m);
  });
});

describe("leerOpcionesDelAlta", () => {
  it("pasa los rubros de { clave, etiqueta } a sus claves", async () => {
    cmsDeMentira({ opciones: { estado: 200, cuerpo: { ...OPCIONES_DEL_ALTA, altaSolaAbierta: false } } });

    await expect(leerOpcionesDelAlta()).resolves.toEqual({ altaSolaAbierta: false, rubros: ["marcaPersonal", "perfumes"] });
  });

  it("leerOpcionesDelAlta da null si falla", async () => {
    cmsDeMentira({ opciones: { estado: 503, cuerpo: {} } });
    await expect(leerOpcionesDelAlta()).resolves.toBeNull();

    olvidarLasOpciones();
    cmsDeMentira({ opciones: { estado: 200, cuerpo: { altaSolaAbierta: "sí" } } });
    await expect(leerOpcionesDelAlta()).resolves.toBeNull();
  });
});

describe("leerVidriera", () => {
  it("da el contenido publicado del sitio de Axs", async () => {
    const contenido = contenidoDeLaVidriera();
    const pedidas = cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido } });

    await expect(leerVidriera()).resolves.toEqual({ estado: "encontrado", contenido });
    expect(pedidas).toEqual(["http://localhost:3101/api/sitios/sitio-de-axs/contenido"]);
  });

  it("con el sitio noDisponible da el mensaje del CMS", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." } } });

    await expect(leerVidriera()).resolves.toEqual({ estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });
  });

  it("cualquier otra falla no se disfraza: se lanza", async () => {
    cmsDeMentira({ contenido: { estado: 500, cuerpo: {} } });

    await expect(leerVidriera()).rejects.toThrow();
  });
});

describe("tieneArchivo", () => {
  it("una foto sin dirección (la de otro cliente en lo publicado) cuenta como ausente", () => {
    expect(tieneArchivo(null)).toBe(false);
    expect(tieneArchivo({ url: "", textoAlternativo: "" })).toBe(false);
    expect(tieneArchivo({ url: "   ", textoAlternativo: "Una foto" })).toBe(false);
    expect(tieneArchivo({ url: "https://cms.axs.example/api/medios/file/portada.png", textoAlternativo: "Una foto" })).toBe(true);
  });
});
