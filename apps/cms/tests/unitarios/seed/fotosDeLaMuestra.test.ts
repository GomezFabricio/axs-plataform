import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fotoDeProducto } from "@/seed/muestra";

/**
 * Las fotos de los productos de un sitio de muestra (las del molde de perfumes, proyecto 4b): Fabricio las genera aparte y
 * las deja en `sites/genericos/public/muestrario/perfumes/<slug>.webp`. Hasta que estén, la carga usa la foto de prueba
 * del muestrario: el sitio de muestra se carga igual, con o sin las fotos reales. Las de Tienda Costanera, la muestra de comercios,
 * están en `muestrario/comercios/<slug>.webp` y son fotos reales de licencia libre (D16 y D17 del molde de comercios), no ilustrativas.
 */

let carpeta: string;

beforeAll(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "fotos-de-la-muestra-"));
  await mkdir(path.join(carpeta, "muestrario", "perfumes"), { recursive: true });
  await writeFile(path.join(carpeta, "muestrario", "perfumes", "acqua-del-norte.webp"), "");
  await mkdir(path.join(carpeta, "muestrario", "comercios"), { recursive: true });
  await writeFile(path.join(carpeta, "muestrario", "comercios", "sombrero-de-paja.webp"), "");
});

afterAll(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

describe("fotoDeProducto", () => {
  it("toma la foto del producto si está en la carpeta", () => {
    expect(fotoDeProducto("acqua-del-norte", "/muestrario/foto-3.png", carpeta).ruta).toBe("/muestrario/perfumes/acqua-del-norte.webp");
  });

  it("la foto del muestrario de perfumes es ilustrativa; la de prueba, no", () => {
    expect(fotoDeProducto("acqua-del-norte", "/muestrario/foto-3.png", carpeta).esIlustrativa).toBe(true);
    expect(fotoDeProducto("palo-santo", "/muestrario/foto-3.png", carpeta).esIlustrativa).toBe(false);
  });

  it("sin la foto del producto usa la de prueba", () => {
    expect(fotoDeProducto("palo-santo", "/muestrario/foto-3.png", carpeta).ruta).toBe("/muestrario/foto-3.png");
  });

  it("con el muestrario de comercios toma la foto de su carpeta, y no es ilustrativa: es una foto real", () => {
    expect(fotoDeProducto("sombrero-de-paja", "/muestrario/foto-3.png", carpeta, "comercios")).toEqual({ ruta: "/muestrario/comercios/sombrero-de-paja.webp", esIlustrativa: false });
  });

  it("cada muestrario busca solo en su carpeta", () => {
    expect(fotoDeProducto("sombrero-de-paja", "/muestrario/foto-3.png", carpeta).ruta).toBe("/muestrario/foto-3.png");
    expect(fotoDeProducto("acqua-del-norte", "/muestrario/foto-3.png", carpeta, "comercios").ruta).toBe("/muestrario/foto-3.png");
  });

  it("un slug que podría salir de la carpeta usa la de prueba", () => {
    for (const slug of ["../perfumes/acqua-del-norte", ""]) {
      expect(fotoDeProducto(slug, "/muestrario/foto-3.png", carpeta)).toEqual({ ruta: "/muestrario/foto-3.png", esIlustrativa: false });
      expect(fotoDeProducto(slug, "/muestrario/foto-3.png", carpeta, "comercios")).toEqual({ ruta: "/muestrario/foto-3.png", esIlustrativa: false });
    }
  });
});
