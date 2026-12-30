import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy, config } from "../../proxy";
import { politicaDeContenidoDelAlta } from "@/lib/alta/politica";

/**
 * Lo que `/alta/**` le deja cargar al navegador (tarea 16): el único marco que dibuja es el de la vista previa, que sirve la aplicación
 * genérica desde un subdominio de los sitios. `frame-src` nombra solo ese dominio (nunca `*` ni `https:`), y `frame-ancestors 'none'`
 * sigue: ninguna otra página enmarca el pago (D59). Se arma en cada pedido, no al construir: `headers()` de la configuración queda fijo
 * en el build y la variable es del despliegue.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("politicaDeContenidoDelAlta", () => {
  it("frame-src es el dominio de los sitios, con un comodín solo para el subdominio, y frame-ancestors 'none'", () => {
    expect(politicaDeContenidoDelAlta("https://{slug}.axs.example")).toBe("frame-ancestors 'none'; frame-src https://*.axs.example");
  });

  it("en desarrollo (http, localhost y puerto) conserva el esquema y el puerto", () => {
    expect(politicaDeContenidoDelAlta("http://{slug}.localhost:3102")).toBe("frame-ancestors 'none'; frame-src http://*.localhost:3102");
  });

  it("sin la variable, o con una que no sirve, no se enmarca nada: frame-src 'none'", () => {
    const ninguno = "frame-ancestors 'none'; frame-src 'none'";
    for (const base of [
      undefined,
      "",
      "https://axs.example",
      "https://sitios.axs.example/{slug}",
      "https://www.{slug}.axs.example",
      "http://{slug}.axs.example",
      "https://usuario:clave@{slug}.axs.example",
      "https://{slug}.axs.example/?x=1",
      "https://{slug}.axs.example/#x",
      "no es una dirección {slug}",
      "https://{slug};script-src *.axs.example",
    ]) {
      expect(politicaDeContenidoDelAlta(base), String(base)).toBe(ninguno);
    }
  });

  it("nunca lleva un comodín que no sea el del subdominio ni un esquema suelto", () => {
    const politica = politicaDeContenidoDelAlta("https://{slug}.axs.example");

    expect(politica).not.toMatch(/\bhttps:(?!\/\/)/);
    expect(politica).not.toMatch(/frame-src[^;]*\s\*(\s|;|$)/);
    expect(politica).not.toContain("*.*");
  });
});

describe("el proxy de /alta/**", () => {
  function pedido(ruta: string): NextRequest {
    return new NextRequest(new URL(ruta, "http://localhost:3106"));
  }

  it("pone la política en cada respuesta, leyendo la variable en el momento del pedido", () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "https://{slug}.axs.example");
    expect(proxy(pedido("/alta/" + "A".repeat(43))).headers.get("Content-Security-Policy")).toBe("frame-ancestors 'none'; frame-src https://*.axs.example");

    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "https://{slug}.otros.example");
    expect(proxy(pedido("/alta")).headers.get("Content-Security-Policy")).toBe("frame-ancestors 'none'; frame-src https://*.otros.example");

    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "");
    expect(proxy(pedido("/alta/condiciones")).headers.get("Content-Security-Policy")).toBe("frame-ancestors 'none'; frame-src 'none'");
  });

  it("solo corre en /alta y debajo de ella", () => {
    expect(config.matcher).toEqual(["/alta/:path*", "/vista-previa/:path*"]);
  });
});
