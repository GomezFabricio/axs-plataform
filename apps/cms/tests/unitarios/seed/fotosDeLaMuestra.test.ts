import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fotoDeProducto } from "@/seed/muestra";

/**
 * Las fotos de los productos de un sitio de muestra (las del molde de perfumes, proyecto 4b): Fabricio las genera aparte y
 * las deja en `sites/genericos/public/muestrario/perfumes/<slug>.webp`. Hasta que estén, la carga usa la foto de prueba
 * del muestrario: el sitio de muestra se carga igual, con o sin las fotos reales.
 */

let carpeta: string;

beforeAll(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "fotos-de-la-muestra-"));
  await mkdir(path.join(carpeta, "muestrario", "perfumes"), { recursive: true });
  await writeFile(path.join(carpeta, "muestrario", "perfumes", "acqua-del-norte.webp"), "");
});

afterAll(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

describe("fotoDeProducto", () => {
  it("toma la foto del producto si está en la carpeta", () => {
    expect(fotoDeProducto("acqua-del-norte", "/muestrario/foto-3.png", carpeta)).toBe("/muestrario/perfumes/acqua-del-norte.webp");
  });

  it("sin la foto del producto usa la de prueba", () => {
    expect(fotoDeProducto("palo-santo", "/muestrario/foto-3.png", carpeta)).toBe("/muestrario/foto-3.png");
  });

  it("un slug que podría salir de la carpeta usa la de prueba", () => {
    expect(fotoDeProducto("../perfumes/acqua-del-norte", "/muestrario/foto-3.png", carpeta)).toBe("/muestrario/foto-3.png");
    expect(fotoDeProducto("", "/muestrario/foto-3.png", carpeta)).toBe("/muestrario/foto-3.png");
  });
});
