import type { ManifiestoDeLujo } from "@axs/secciones/lujo";
import { describe, expect, it } from "vitest";
import { reglasDeLaCacheDelMaterial } from "@/lib/lujo/cache";
import configuracion from "../next.config";

/**
 * Lo que la configuración de Next le dice al navegador del material de lujo (D66, D67 y D68). El producto estrella suelta los cuadros
 * que salen de su ventana y los vuelve a pedir al volver a esa zona: con caché, el navegador los saca de la suya. Cada dirección del
 * manifiesto lleva la versión de su contenido (`?v=`), así que un archivo rehecho tiene otra dirección y la caché puede durar un año.
 *
 * La regla va archivo por archivo, solo para los del manifiesto: Next pone las cabeceras de `headers()` antes de mirar si el archivo
 * existe, y una regla para toda la carpeta le ponía `immutable` también al 404 de un archivo que falta, que el navegador guardaba un
 * año con su `?v=` (comprobado con `curl -I` contra `next start`). Que cada archivo del manifiesto esté en `public/lujo/` con su suma
 * lo comprueba `verificar.mjs` antes del build.
 */

const MANIFIESTO_DE_PRUEBA: ManifiestoDeLujo = {
  lapacho: {
    tipo: "pasarela",
    poster: { grande: "lapacho/poster-1440.webp?v=aaaaaaaaaaaa", chico: "lapacho/poster-720.webp?v=bbbbbbbbbbbb" },
    entrada: { grande: "lapacho/entrada-1080.mp4?v=1", chico: "lapacho/entrada-720.mp4?v=2" },
    giro: { grande: "lapacho/giro-1080.mp4?v=3", chico: "lapacho/giro-720.mp4?v=4" },
    salida: { grande: "lapacho/salida-1080.mp4?v=5", chico: "lapacho/salida-720.mp4?v=6" },
  },
  "lapacho-secuencia": {
    tipo: "secuencia",
    poster: { grande: "lapacho-secuencia/poster-1440.webp?v=7", chico: "lapacho-secuencia/poster-720.webp?v=8" },
    cuadros: { grande: ["lapacho-secuencia/grande/001.webp?v=9"], chico: ["lapacho-secuencia/chico/001.webp?v=10"] },
  },
};

type Regla = { source: string; headers: Array<{ key: string; value: string }> };

/** Las cabeceras que una lista de reglas le pone a una dirección (con la misma forma de `source` que usa la configuración). */
function cabecerasDe(reglas: readonly Regla[], ruta: string): Record<string, string> {
  const regla = reglas.find((candidata) => candidata.source === ruta);
  return Object.fromEntries((regla?.headers ?? []).map(({ key, value }) => [key, value]));
}

describe("la caché del material de lujo", () => {
  it("cada archivo del manifiesto se guarda un año y no se vuelve a pedir", () => {
    const reglas = reglasDeLaCacheDelMaterial(MANIFIESTO_DE_PRUEBA);

    expect(reglas).toHaveLength(12);
    for (const ruta of ["/lujo/lapacho-secuencia/grande/001.webp", "/lujo/lapacho/giro-1080.mp4", "/lujo/lapacho/poster-720.webp"]) {
      expect(cabecerasDe(reglas, ruta)["Cache-Control"], ruta).toBe("public, max-age=31536000, immutable");
    }
  });

  it("un archivo que el manifiesto no tiene (un 404) no lleva la caché de un año", () => {
    const reglas = reglasDeLaCacheDelMaterial(MANIFIESTO_DE_PRUEBA);

    expect(cabecerasDe(reglas, "/lujo/no-existe.webp")).toEqual({});
    expect(reglas.some((regla) => regla.source.includes(":") || regla.source.includes("*"))).toBe(false);
  });

  it("la configuración usa las reglas del manifiesto del sitio: vacío hoy, ninguna", async () => {
    expect(await configuracion.headers?.()).toEqual([]);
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
    // Encendido, `/_next/image` pide una imagen de cualquier lado desde el host del sitio, también con un borrador abierto.
    expect(configuracion.images?.unoptimized).toBe(true);
  });
});
