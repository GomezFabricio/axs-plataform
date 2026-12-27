import { describe, expect, it } from "vitest";
import configuracion from "../next.config";

/**
 * Lo que la configuración de Next le dice al servidor y al navegador. Copiado de `sites/perfumerias/casa-benitez/tests/configuracion.test.ts`
 * (D18, D36), sin la caché del material de lujo: entra con él en la tarea 17.
 */

describe("la configuración de Next", () => {
  it("construye un servidor autocontenido para la imagen y transpila los paquetes del monorepo", () => {
    expect(configuracion.output).toBe("standalone");
    expect(configuracion.transpilePackages).toEqual(expect.arrayContaining(["@axs/cms-client", "@axs/secciones"]));
  });

  it("no pone ninguna regla de caché del material de lujo: el sitio todavía no tiene material (tarea 17)", async () => {
    expect(configuracion.headers).toBeUndefined();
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
