import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contenidoDeCostanera } from "@axs/cms-client/fixtures";
import { DIR_PUBLIC_GENERICOS } from "@/seed/muestra";

/**
 * La portada de Tienda Costanera, la muestra de comercios, lleva una foto real de licencia libre (D27 del molde de comercios), y no
 * una de las seis de prueba del muestrario (`/muestrario/foto-<n>.png`), que son degradés lisos y se ven como un bloque de color.
 */

function imagenDeLaPortada(): string {
  const portada = contenidoDeCostanera.secciones.find((seccion) => seccion.tipo === "portada");
  if (portada?.tipo !== "portada" || !portada.imagen) throw new Error("Tienda Costanera no tiene foto en la portada.");
  return portada.imagen.url;
}

describe("la portada de Tienda Costanera", () => {
  it("no usa una de las fotos de prueba del muestrario", () => {
    expect(imagenDeLaPortada()).not.toMatch(/^\/muestrario\/foto-\d+\.png$/);
  });

  it("usa una foto de la carpeta de comercios que está en la aplicación genérica", () => {
    const url = imagenDeLaPortada();
    expect(url).toMatch(/^\/muestrario\/comercios\/secciones\/[a-z0-9-]+\.webp$/);
    expect(existsSync(path.join(DIR_PUBLIC_GENERICOS, url))).toBe(true);
  });
});
