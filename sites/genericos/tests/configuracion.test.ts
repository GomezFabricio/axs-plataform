import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

/**
 * Lo que la configuración de Next le cierra a la aplicación genérica antes de servir borradores (tarea 9).
 */

describe("el optimizador de imágenes", () => {
  it("está apagado: ningún componente usa next/image y /_next/image responde en todos los hosts", () => {
    // Las fotos del CMS llegan con su dirección completa y las del muestrario se sirven tal cual: el optimizador no hace falta, y
    // encendido pide una imagen de cualquier lado (`localPatterns` ausente deja pasar todo `public/`) desde el host de un cliente.
    expect(nextConfig.images?.unoptimized).toBe(true);
  });
});

describe("el registro de pedidos del servidor de desarrollo", () => {
  const ignora = (direccion: string): boolean => {
    const incomingRequests = nextConfig.logging === false ? undefined : nextConfig.logging?.incomingRequests;
    if (incomingRequests === undefined || incomingRequests === true) return false;
    if (incomingRequests === false) return true;
    return (incomingRequests.ignore ?? []).some((patron) => patron.test(direccion));
  };

  it("no escribe el token: lo que empieza con /vista-previa no se registra, con su query string", () => {
    expect(ignora("/vista-previa?token=abc.def")).toBe(true);
    expect(ignora("/vista-previa/cerrar")).toBe(true);
    expect(ignora("/vista-previa/no-disponible")).toBe(true);
  });

  it("no escribe el token de la vista del alta: /vista-previa/alta?token=... tampoco se registra (proyecto 6, tarea 15)", () => {
    expect(ignora("/vista-previa/alta?token=abc.def")).toBe(true);
    expect(ignora("/vista-previa/alta")).toBe(true);
  });

  it("el resto de los pedidos sigue registrándose", () => {
    expect(ignora("/")).toBe(false);
    expect(ignora("/robots.txt")).toBe(false);
    expect(ignora("/?origen=vista-previa")).toBe(false);
  });
});
