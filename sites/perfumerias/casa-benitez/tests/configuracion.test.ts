import { describe, expect, it } from "vitest";
import configuracion from "../next.config";

/**
 * Lo que la configuración de Next le dice al navegador del material de lujo (D66 y D67). El producto estrella suelta los cuadros que
 * salen de su ventana y los vuelve a pedir al volver a esa zona: con caché, el navegador los saca de la suya y no los descarga otra
 * vez. Cada dirección del manifiesto lleva la versión de su contenido (`?v=`, `armarManifiesto.mjs`), así que un archivo que se
 * rehace tiene otra dirección y la caché puede durar un año sin servir uno viejo.
 */

async function cabecerasDe(ruta: string): Promise<Record<string, string>> {
  const reglas = (await configuracion.headers?.()) ?? [];
  const regla = reglas.find((candidata) => new RegExp(`^${candidata.source.replace(":ruta*", ".*")}$`).test(ruta));
  return Object.fromEntries((regla?.headers ?? []).map(({ key, value }) => [key, value]));
}

describe("la caché del material de lujo", () => {
  it("los cuadros, los videos y los pósters de /lujo/ se guardan un año y no se vuelven a pedir", async () => {
    for (const ruta of ["/lujo/lapacho-secuencia/grande/001.webp", "/lujo/lapacho/giro-1080.mp4", "/lujo/lapacho/poster-720.webp"]) {
      expect((await cabecerasDe(ruta))["Cache-Control"], ruta).toBe("public, max-age=31536000, immutable");
    }
  });

  it("nada más del sitio cambia de caché: la página y la vista previa siguen como las deja Next", async () => {
    for (const ruta of ["/", "/vista-previa", "/vista-previa/en-vivo", "/lujos"]) {
      expect(await cabecerasDe(ruta), ruta).toEqual({});
    }
  });

  it("el servidor no escribe en la terminal la dirección de la vista previa, que lleva el token", () => {
    const ignorados = configuracion.logging === false ? [] : (configuracion.logging?.incomingRequests as { ignore: RegExp[] } | undefined)?.ignore ?? [];

    expect(ignorados.some((patron) => patron.test("/vista-previa?token=abc"))).toBe(true);
    expect(ignorados.some((patron) => patron.test("/"))).toBe(false);
  });
});
