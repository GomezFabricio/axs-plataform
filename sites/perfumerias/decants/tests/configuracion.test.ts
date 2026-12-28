import { readFileSync } from "node:fs";
import type { ManifiestoDeLujo } from "@axs/secciones/lujo";
import { describe, expect, it } from "vitest";
import { reglasDeLaCacheDelMaterial } from "@/lib/lujo/cache";
import { MANIFIESTO } from "@/lib/lujo/manifiesto";
import configuracion from "../next.config";

/**
 * Lo que la configuración de Next le dice al servidor y al navegador. Copiado de `sites/perfumerias/casa-benitez/tests/configuracion.test.ts`
 * (D18, D36), con la caché del material de lujo (D66, D67 y D68): cada dirección del manifiesto lleva la versión de su contenido
 * (`?v=`), así que un archivo rehecho tiene otra dirección y la caché puede durar un año. La regla va archivo por archivo, solo para los
 * del manifiesto: una regla para toda la carpeta le pondría `immutable` también al 404 de un archivo que falta. Que cada archivo del
 * manifiesto esté en `public/lujo/` con su suma lo comprueba `verificar.mjs` antes del build. Con el cuadro de inicio opcional de la
 * pasarela (tarea 17), sus dos archivos entran en la regla; un giro (DP6 del rediseño), sus ocho.
 */

const MANIFIESTO_DE_PRUEBA: ManifiestoDeLujo = {
  "botella-uno": {
    tipo: "pasarela",
    poster: { grande: "botella-uno/poster-1440.webp?v=aaaaaaaaaaaa", chico: "botella-uno/poster-720.webp?v=bbbbbbbbbbbb" },
    inicio: { grande: "botella-uno/inicio-1440.webp?v=cccccccccccc", chico: "botella-uno/inicio-720.webp?v=dddddddddddd" },
    entrada: { grande: "botella-uno/entrada-1080.mp4?v=1", chico: "botella-uno/entrada-720.mp4?v=2" },
    giro: { grande: "botella-uno/giro-1080.mp4?v=3", chico: "botella-uno/giro-720.mp4?v=4" },
    salida: { grande: "botella-uno/salida-1080.mp4?v=5", chico: "botella-uno/salida-720.mp4?v=6" },
  },
  "botella-dos": {
    tipo: "pasarela",
    poster: { grande: "botella-dos/poster-1440.webp?v=7", chico: "botella-dos/poster-720.webp?v=8" },
    entrada: { grande: "botella-dos/entrada-1080.mp4?v=9", chico: "botella-dos/entrada-720.mp4?v=10" },
    giro: { grande: "botella-dos/giro-1080.mp4?v=11", chico: "botella-dos/giro-720.mp4?v=12" },
    salida: { grande: "botella-dos/salida-1080.mp4?v=13", chico: "botella-dos/salida-720.mp4?v=14" },
  },
  // Un giro (DP6 del rediseño): los dos cuadros quietos y el bucle en dos tamaños y dos formatos.
  "botella-tres": {
    tipo: "giro",
    inicio: { grande: "botella-tres/inicio-1080.webp?v=15", chico: "botella-tres/inicio-720.webp?v=16" },
    final: { grande: "botella-tres/final-1080.webp?v=17", chico: "botella-tres/final-720.webp?v=18" },
    bucle: {
      grande: { mp4: "botella-tres/bucle-1080.mp4?v=19", webm: "botella-tres/bucle-1080.webm?v=20" },
      chico: { mp4: "botella-tres/bucle-720.mp4?v=21", webm: "botella-tres/bucle-720.webm?v=22" },
    },
  },
};

type Regla = { source: string; headers: Array<{ key: string; value: string }> };

/** Las cabeceras que una lista de reglas le pone a una dirección (con la misma forma de `source` que usa la configuración). */
function cabecerasDe(reglas: readonly Regla[], ruta: string): Record<string, string> {
  const regla = reglas.find((candidata) => candidata.source === ruta);
  return Object.fromEntries((regla?.headers ?? []).map(({ key, value }) => [key, value]));
}

describe("la configuración de Next", () => {
  it("construye un servidor autocontenido para la imagen y transpila los paquetes del monorepo", () => {
    expect(configuracion.output).toBe("standalone");
    expect(configuracion.transpilePackages).toEqual(expect.arrayContaining(["@axs/cms-client", "@axs/secciones"]));
  });

  it("cada archivo del manifiesto se guarda un año y no se vuelve a pedir, con el cuadro de inicio si lo tiene", () => {
    const reglas = reglasDeLaCacheDelMaterial(MANIFIESTO_DE_PRUEBA);

    // La primera: póster, cuadro de inicio y tres tramos, cada uno en dos tamaños (10). La segunda, sin cuadro de inicio (8). El giro,
    // sus ocho archivos (8).
    expect(reglas).toHaveLength(26);
    for (const ruta of ["/lujo/botella-uno/giro-1080.mp4", "/lujo/botella-uno/poster-720.webp", "/lujo/botella-uno/inicio-1440.webp", "/lujo/botella-uno/inicio-720.webp"]) {
      expect(cabecerasDe(reglas, ruta)["Cache-Control"], ruta).toBe("public, max-age=31536000, immutable");
    }
    // Sin cuadro de inicio, no hay regla para uno.
    expect(cabecerasDe(reglas, "/lujo/botella-dos/inicio-720.webp")).toEqual({});
  });

  it("los ocho archivos de un giro llevan la caché de un año: los dos cuadros y el bucle en dos tamaños y dos formatos", () => {
    const reglas = reglasDeLaCacheDelMaterial(MANIFIESTO_DE_PRUEBA);
    const delGiro = reglas.map(({ source }) => source).filter((ruta) => ruta.startsWith("/lujo/botella-tres/"));

    expect(delGiro).toEqual([
      "/lujo/botella-tres/bucle-1080.mp4",
      "/lujo/botella-tres/bucle-1080.webm",
      "/lujo/botella-tres/bucle-720.mp4",
      "/lujo/botella-tres/bucle-720.webm",
      "/lujo/botella-tres/final-1080.webp",
      "/lujo/botella-tres/final-720.webp",
      "/lujo/botella-tres/inicio-1080.webp",
      "/lujo/botella-tres/inicio-720.webp",
    ]);
    for (const ruta of delGiro) expect(cabecerasDe(reglas, ruta)["Cache-Control"], ruta).toBe("public, max-age=31536000, immutable");
  });

  it("un archivo que el manifiesto no tiene (un 404) no lleva la caché de un año", () => {
    const reglas = reglasDeLaCacheDelMaterial(MANIFIESTO_DE_PRUEBA);

    expect(cabecerasDe(reglas, "/lujo/no-existe.webp")).toEqual({});
    expect(reglas.some((regla) => regla.source.includes(":") || regla.source.includes("*"))).toBe(false);
  });

  it("la configuración usa las reglas del manifiesto del sitio: una por archivo del material", async () => {
    expect(configuracion.headers).toBeTypeOf("function");
    const reglas = await configuracion.headers?.();
    expect(reglas).toEqual(reglasDeLaCacheDelMaterial(MANIFIESTO));
    // Una por cada archivo de `material.sha256`: los cinco giros de la tarea 16 del rediseño, de ocho archivos cada uno.
    const archivos = readFileSync(new URL("../lib/lujo/material.sha256", import.meta.url), "utf8").split("\n").filter(Boolean);
    expect(archivos).toHaveLength(40);
    expect(reglas).toHaveLength(archivos.length);
  });

  it("el 404 propio del sitio está encendido (dos layouts raíz y ninguno común)", () => {
    expect(configuracion.experimental?.globalNotFound).toBe(true);
  });

  it("el servidor no escribe en la terminal la dirección de la vista previa, que lleva el token", () => {
    const ignorados = configuracion.logging === false ? [] : (configuracion.logging?.incomingRequests as { ignore: RegExp[] } | undefined)?.ignore ?? [];

    expect(ignorados.some((patron) => patron.test("/vista-previa?token=abc"))).toBe(true);
    expect(ignorados.some((patron) => patron.test("/"))).toBe(false);
  });
});

describe("el optimizador de imágenes", () => {
  it("está apagado, como en la aplicación genérica (D73, S10 de la revisión final): ningún componente usa next/image", () => {
    // Encendido, `/_next/image` pide una imagen de cualquier lado desde el host del sitio, también con un borrador abierto. Apagado, las
    // fotos del fabricante (D35) llegan por su dirección completa desde el CMS y ninguna vive en `public/`.
    expect(configuracion.images?.unoptimized).toBe(true);
  });
});
