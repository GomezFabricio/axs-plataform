import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contenidoDeCostanera } from "@axs/cms-client/fixtures";
import { DIR_PUBLIC_GENERICOS } from "@/seed/muestra";

/**
 * «Vení a probártelo» de Tienda Costanera, la muestra de comercios, lleva una foto real de licencia libre (D28 del molde de comercios),
 * y no una de las seis de prueba del muestrario (`/muestrario/foto-<n>.png`), que son degradés lisos y se ven como un bloque de color.
 */

function imagenDelLocal(): string {
  const local = contenidoDeCostanera.secciones.find((seccion) => seccion.tipo === "local");
  if (local?.tipo !== "local" || !local.imagen) throw new Error("Tienda Costanera no tiene foto en «Vení a probártelo».");
  return local.imagen.url;
}

describe("«Vení a probártelo» de Tienda Costanera", () => {
  it("no usa una de las fotos de prueba del muestrario", () => {
    expect(imagenDelLocal()).not.toMatch(/^\/muestrario\/foto-\d+\.png$/);
  });

  it("usa una foto de la carpeta de comercios que está en la aplicación genérica", () => {
    const url = imagenDelLocal();
    expect(url).toMatch(/^\/muestrario\/comercios\/secciones\/[a-z0-9-]+\.webp$/);
    expect(existsSync(path.join(DIR_PUBLIC_GENERICOS, url))).toBe(true);
  });
});
