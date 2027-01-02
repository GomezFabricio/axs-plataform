import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  contenidoDeAcosta,
  contenidoDeRocio,
  PRODUCTOS_DE_DEMOSTRACION,
  seccionesDeMuestra,
  seccionesDeMuestraDePerfumes,
  TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES,
} from "@axs/cms-client/fixtures";
import { DIR_PUBLIC_GENERICOS } from "@/seed/muestra";

/**
 * Los datos de partida de Rocío Villalba (marca personal) y de Perfumería Acosta (perfumes), las muestras que toma la vidriera de Axs,
 * llevan fotos reales de licencia libre (D7 del cierre del sitio de Axs), y no las seis de prueba del muestrario
 * (`/muestrario/foto-<n>.png`), que son degradés lisos y se ven como un bloque de color.
 */

interface FotoDeLosDatos {
  url: string;
  textoAlternativo: string;
}

/** Cada foto (objeto con `url` y `textoAlternativo`) que hay adentro de un valor, a cualquier profundidad. */
function fotosDe(valor: unknown, acumulado: FotoDeLosDatos[] = []): FotoDeLosDatos[] {
  if (Array.isArray(valor)) valor.forEach((elemento) => fotosDe(elemento, acumulado));
  else if (valor !== null && typeof valor === "object") {
    const candidato = valor as Record<string, unknown>;
    if (typeof candidato["url"] === "string" && typeof candidato["textoAlternativo"] === "string" && candidato["url"].startsWith("/muestrario/")) {
      acumulado.push({ url: candidato["url"], textoAlternativo: candidato["textoAlternativo"] });
    } else Object.values(candidato).forEach((elemento) => fotosDe(elemento, acumulado));
  }
  return acumulado;
}

const CARPETA_DE_ROCIO = path.join(DIR_PUBLIC_GENERICOS, "muestrario", "marca-personal");
const CARPETA_DE_ACOSTA = path.join(DIR_PUBLIC_GENERICOS, "muestrario", "perfumes");
const FUENTES = readFileSync(path.join(DIR_PUBLIC_GENERICOS, "muestrario", "FUENTES.md"), "utf8");

const SITIOS = [
  { sitio: "Rocío Villalba", fotos: [...fotosDe(contenidoDeRocio), ...fotosDe(seccionesDeMuestra)], carpetas: [CARPETA_DE_ROCIO] },
  {
    sitio: "Perfumería Acosta",
    fotos: [...fotosDe(contenidoDeAcosta), ...fotosDe(seccionesDeMuestraDePerfumes)],
    carpetas: [CARPETA_DE_ACOSTA, path.join(CARPETA_DE_ACOSTA, "secciones")],
  },
];

describe.each(SITIOS)("las fotos de $sitio", ({ fotos, carpetas }) => {
  it("tiene fotos en sus datos de partida, y ninguna es una de prueba del muestrario", () => {
    expect(fotos.length).toBeGreaterThan(0);
    for (const { url } of fotos) expect(url).not.toMatch(/^\/muestrario\/foto-\d+\.png$/);
  });

  it("cada una es un archivo WebP de la aplicación genérica, de hasta 1200 píxeles de ancho, y su texto alternativo la describe", async () => {
    for (const { url, textoAlternativo } of fotos) {
      const archivo = path.join(DIR_PUBLIC_GENERICOS, url);
      expect(existsSync(archivo), url).toBe(true);
      const { format, width: ancho = 0 } = await sharp(archivo).metadata();
      expect(format, url).toBe("webp");
      expect(ancho, `${url} mide ${ancho} de ancho`).toBeLessThanOrEqual(1200);
      expect(ancho, `${url} mide ${ancho} de ancho`).toBeGreaterThanOrEqual(1100);
      expect(textoAlternativo.trim().length, url).toBeGreaterThan(10);
    }
  });

  it("no sobra ninguna foto en sus carpetas, y cada una tiene su fila en FUENTES.md", () => {
    const enLaCarpeta = carpetas.flatMap((carpeta) => readdirSync(carpeta).filter((nombre) => nombre.endsWith(".webp")).map((nombre) => path.join(carpeta, nombre)));
    const usadas = new Set(fotos.map(({ url }) => path.join(DIR_PUBLIC_GENERICOS, url)));
    expect([...enLaCarpeta].sort()).toEqual([...usadas].sort());
    for (const archivo of enLaCarpeta) expect(FUENTES, path.basename(archivo)).toContain(`\`${path.basename(archivo)}\``);
  });
});

interface FotoConLeyenda {
  imagen: { url: string } | null;
  leyenda: string | null;
}

describe("las leyendas de las galerías describen su foto", () => {
  const leyendaDe = (fotos: readonly FotoConLeyenda[], nombre: string) => fotos.find(({ imagen }) => imagen?.url.includes(nombre))?.leyenda ?? null;

  it("en Acosta, solo la foto de los decants habla de decants y ninguna nombra un envío que no se ve", () => {
    const fotos = seccionesDeMuestraDePerfumes.galeria.fotos;
    expect(leyendaDe(fotos, "galeria-decants")).toMatch(/decant/i);
    for (const { imagen, leyenda } of fotos) {
      if (!imagen?.url.includes("galeria-decants")) expect(leyenda ?? "", imagen?.url).not.toMatch(/decant|env[ií]o|mandar|Clorinda/i);
    }
  });

  it("en Rocío, la leyenda de un paisaje no lo ubica en un lugar que no es (colinas y alameda)", () => {
    const fotos = seccionesDeMuestra.galeria.fotos;
    for (const nombre of ["galeria-atardecer-rio", "galeria-camino-palmares"]) expect(leyendaDe(fotos, nombre) ?? "", nombre).not.toMatch(/Clorinda|Lomitas|Ruta \d+|Costanera/);
  });
});

describe("las fotos de los productos de Perfumería Acosta", () => {
  it("cada producto de demostración apunta a la foto de su slug, con un texto alternativo propio que describe la foto", () => {
    const catalogo = seccionesDeMuestraDePerfumes.catalogo.productos;
    expect(catalogo).toHaveLength(PRODUCTOS_DE_DEMOSTRACION.length);
    for (const [posicion, producto] of PRODUCTOS_DE_DEMOSTRACION.entries()) {
      const imagen = catalogo[posicion]!.imagen!;
      expect(imagen.url).toBe(`/muestrario/perfumes/${producto.slug}.webp`);
      expect(imagen.textoAlternativo).toBe(TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES[producto.slug]);
    }
    expect(Object.keys(TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES).sort()).toEqual(PRODUCTOS_DE_DEMOSTRACION.map(({ slug }) => slug).sort());
  });

  it("el texto alternativo no dice que la foto es del frasco del producto: las fotos son ilustrativas", () => {
    for (const texto of Object.values(TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES)) expect(texto).not.toMatch(/ de (Dar Al Rimal|Velarde|Atelier Pirané|Nordeste)/);
  });
});
