import { NextRequest, NextResponse } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config, proxy } from "../proxy";
import { politicaDeContenidoDelAlta } from "@/lib/alta/politica";

/**
 * Copiado y adaptado de las pruebas del proxy de `sites/perfumerias/decants/tests/vistaEnVivo.test.tsx` (D23, D57): el `proxy.ts` del 6 suma la
 * vista previa (D46, D56). Un solo `proxy` decide por la ruta: `/vista-previa/en-vivo` la enmarca solo el panel, el resto de la vista
 * previa no la enmarca nadie, y `/alta/**` sigue con la política del alta tal como estaba (`tests/alta/politica.test.ts`). Las páginas de
 * la vidriera no pasan por él: son estáticas y se guardan en una caché.
 */

const PANEL = "https://panel.prueba.test";
const BASE_DE_LOS_SITIOS = "https://{slug}.axs.example";

beforeEach(() => {
  vi.stubEnv("URL_DEL_PANEL", PANEL);
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", BASE_DE_LOS_SITIOS);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function pedido(ruta: string, cookies: Record<string, string> = {}): NextRequest {
  const cookie = Object.entries(cookies)
    .map(([nombre, valor]) => `${nombre}=${valor}`)
    .join("; ");
  return new NextRequest(new URL(ruta, "http://localhost:3106"), cookie === "" ? {} : { headers: { cookie } });
}

/** Lo que el proxy le pone a toda respuesta de la vista previa que no es la vista al costado (D71 de marca personal, como decants). */
const NADIE_LA_ENMARCA = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

/** Las cookies de una vista previa abierta: la del token y la del modo borrador de Next. */
const CON_LA_VISTA_PREVIA_ABIERTA = { "vista-previa": "un.token", __prerender_bypass: "x" };

describe("el proxy de la vista previa", () => {
  it("el proxy pone frame-ancestors del panel solo en /vista-previa/en-vivo", () => {
    const enVivo = proxy(pedido("/vista-previa/en-vivo?token=a.b")).headers;
    expect(enVivo.get("Content-Security-Policy")).toBe(`frame-ancestors ${PANEL}`);
    // El token va en la dirección: no se guarda en ningún intermediario ni se cuenta de dónde viene el pedido que sigue.
    expect(enVivo.get("Cache-Control")).toBe("private, no-store");
    expect(enVivo.get("Referrer-Policy")).toBe("no-referrer");
    expect(enVivo.get("X-Frame-Options")).toBeNull();

    for (const ruta of ["/vista-previa", "/vista-previa?token=a.b", "/vista-previa/borrador", "/vista-previa/cerrar", "/vista-previa/no-disponible", "/vista-previa/en-vivo/contenido", "/vista-previa/en-vivo/otra"]) {
      const encabezados = proxy(pedido(ruta, CON_LA_VISTA_PREVIA_ABIERTA)).headers;
      for (const [nombre, valor] of Object.entries(NADIE_LA_ENMARCA)) expect(encabezados.get(nombre), `${ruta} ${nombre}`).toBe(valor);
      expect(encabezados.get("Content-Security-Policy"), ruta).not.toContain(PANEL);
    }
  });

  it("sin panel configurado, o con uno que no vale, no la enmarca nadie: nunca un `*` ni una dirección con más que el origen", () => {
    for (const valor of ["", "*", "https://panel.prueba.test; script-src *", "http://panel.prueba.test", "https://usuario:clave@panel.prueba.test"]) {
      vi.stubEnv("URL_DEL_PANEL", valor);
      expect(proxy(pedido("/vista-previa/en-vivo?token=a.b")).headers.get("Content-Security-Policy"), valor).toBe("frame-ancestors 'none'");
    }
  });

  it("lee el panel en el momento del pedido, no al construir", () => {
    vi.stubEnv("URL_DEL_PANEL", "https://otro-panel.prueba.test/admin");

    expect(proxy(pedido("/vista-previa/en-vivo?token=a.b")).headers.get("Content-Security-Policy")).toBe("frame-ancestors https://otro-panel.prueba.test");
  });
});

describe("el proxy de /alta/** después de sumar la vista previa", () => {
  /** Lo que respondía el proxy del 6 para `/alta/**`: `NextResponse.next()` con la política del alta, nada más. */
  function comoAntes(): [string, string][] {
    const respuesta = NextResponse.next();
    respuesta.headers.set("Content-Security-Policy", politicaDeContenidoDelAlta(BASE_DE_LOS_SITIOS));
    return [...respuesta.headers.entries()];
  }

  it("una respuesta de /alta/x sigue con la política de politicaDeContenidoDelAlta después de sumar la vista previa", () => {
    for (const ruta of ["/alta", "/alta/x", "/alta/" + "A".repeat(43), "/alta/condiciones", "/alta/abrir/clave", "/alta/vista-previa/en-vivo"]) {
      for (const cookies of [{}, CON_LA_VISTA_PREVIA_ABIERTA]) {
        const respuesta = proxy(pedido(ruta, cookies));
        expect(respuesta.headers.get("Content-Security-Policy"), ruta).toBe(politicaDeContenidoDelAlta(BASE_DE_LOS_SITIOS));
        expect(respuesta.headers.get("Content-Security-Policy"), ruta).toBe("frame-ancestors 'none'; frame-src https://*.axs.example");
        // Ni un encabezado más ni uno menos que antes: la rama del alta no cambió.
        expect([...respuesta.headers.entries()], ruta).toEqual(comoAntes());
      }
    }
  });
});

describe("dónde corre el proxy", () => {
  const corre = (url: string, cookies?: Record<string, string>) => unstable_doesMiddlewareMatch({ config, url, ...(cookies === undefined ? {} : { cookies }) });

  it("corre en /alta y en /vista-previa, y debajo de cada una", () => {
    expect(config.matcher).toEqual(["/alta/:path*", "/vista-previa/:path*"]);
    for (const url of ["/alta", "/alta/x", "/alta/condiciones", "/vista-previa", "/vista-previa/en-vivo", "/vista-previa/en-vivo/contenido", "/vista-previa/borrador", "/vista-previa/cerrar", "/vista-previa/no-disponible"]) {
      expect(corre(url), url).toBe(true);
    }
  });

  it("una página de la vidriera no pasa por el proxy, tampoco con una vista previa abierta", () => {
    for (const url of ["/", "/planes", "/a-medida", "/contacto", "/rubros/marca-personal", "/rubros/perfumeria", "/legales/privacidad", "/legales/arrepentimiento", "/sitemap.xml", "/robots.txt", "/vista-previa-otra", "/altas"]) {
      expect(corre(url), url).toBe(false);
      expect(corre(url, CON_LA_VISTA_PREVIA_ABIERTA), `${url} con la vista previa abierta`).toBe(false);
    }
  });
});
