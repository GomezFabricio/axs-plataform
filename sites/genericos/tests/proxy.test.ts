import { NextRequest } from "next/server";
import { getRewrittenUrl, isRewrite, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * El proxy de la aplicación genérica (DP5, foco 1 del plan): reescribe cada pedido a `/s/<slug><ruta>` con el slug que sale
 * del host, y nada más. Se lo llama directo con un `NextRequest` de prueba. Lee `DOMINIO_DE_SITIOS` y `MUESTRARIO` al
 * arrancar, así que cada caso importa el módulo de nuevo con las variables que necesita.
 */

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function proxyCon(variables: { DOMINIO_DE_SITIOS?: string; MUESTRARIO?: string } = {}) {
  vi.resetModules();
  vi.stubEnv("DOMINIO_DE_SITIOS", variables.DOMINIO_DE_SITIOS ?? "localhost");
  vi.stubEnv("MUESTRARIO", variables.MUESTRARIO ?? "");
  return import("@/proxy");
}

function pedido(direccion: string): NextRequest {
  const url = new URL(direccion);
  return new NextRequest(url, { headers: { host: url.host } });
}

/** A dónde mandó el proxy el pedido: el camino reescrito con su consulta, o `null` si lo dejó seguir como venía. */
async function destino(direccion: string, variables?: Parameters<typeof proxyCon>[0]): Promise<string | null> {
  const { proxy } = await proxyCon(variables);
  const respuesta = proxy(pedido(direccion));
  if (!isRewrite(respuesta)) return null;
  const reescrita = new URL(getRewrittenUrl(respuesta) ?? "");
  return `${reescrita.pathname}${reescrita.search}`;
}

/** El camino al que el proxy manda lo que no es de ningún sitio: no existe, así responde `global-not-found.tsx`. */
async function rutaSinSitio(): Promise<string> {
  return (await proxyCon()).RUTA_SIN_SITIO;
}

describe("el proxy de la aplicación genérica", () => {
  it("el host da el sitio: cada pedido va a la ruta interna de su slug, con su consulta", async () => {
    expect(await destino("http://ana.localhost:3102/")).toBe("/s/ana");
    expect(await destino("http://ana.localhost:3102/?utm=feria")).toBe("/s/ana?utm=feria");
    expect(await destino("http://beto.localhost:3102/vista-previa?token=t")).toBe("/s/beto/vista-previa?token=t");
  });

  it("una ruta que empieza con /s/ no se sirve", async () => {
    const sinSitio = await rutaSinSitio();

    expect(await destino("http://beto.localhost:3102/s/ana")).toBe(sinSitio);
    expect(await destino("http://beto.localhost:3102/s/beto")).toBe(sinSitio);
    expect(await destino("http://localhost:3102/s/ana")).toBe(sinSitio);
    expect(sinSitio.startsWith("/s/")).toBe(false);
  });

  it("la ruta pedida no cambia el sitio", async () => {
    expect(await destino("http://beto.localhost:3102/ana")).toBe("/s/beto/ana");
    expect(await destino("http://beto.localhost:3102/?slug=ana")).toBe("/s/beto?slug=ana");
  });

  it("un host sin slug no llega a ningún sitio", async () => {
    const sinSitio = await rutaSinSitio();

    expect(await destino("http://localhost:3102/")).toBe(sinSitio);
    expect(await destino("http://www.localhost:3102/")).toBe(sinSitio);
    expect(await destino("http://otro.ejemplo.com/")).toBe(sinSitio);
    expect(await destino("http://x.y.localhost:3102/")).toBe(sinSitio);
  });

  it("el muestrario solo con MUESTRARIO=1 y sin slug", async () => {
    const sinSitio = await rutaSinSitio();
    const consulta = "?tipo=faq&variante=acordeon";

    // Sin slug y con la variable, el pedido sigue como vino (la página es `app/(muestrario)/muestrario`).
    expect(await destino(`http://localhost:3102/muestrario${consulta}`, { MUESTRARIO: "1" })).toBeNull();
    // Sin la variable, o con otro valor, no hay muestrario.
    expect(await destino(`http://localhost:3102/muestrario${consulta}`)).toBe(sinSitio);
    expect(await destino(`http://localhost:3102/muestrario${consulta}`, { MUESTRARIO: "true" })).toBe(sinSitio);
    // Con slug, `/muestrario` es una ruta más del sitio, que no tiene muestrario.
    expect(await destino(`http://ana.localhost:3102/muestrario${consulta}`, { MUESTRARIO: "1" })).toBe(`/s/ana/muestrario${consulta}`);
    // Sin slug y con la variable, el resto sigue sin ser de nadie.
    expect(await destino("http://localhost:3102/", { MUESTRARIO: "1" })).toBe(sinSitio);
    expect(await destino("http://localhost:3102/muestrario-falso", { MUESTRARIO: "1" })).toBe(sinSitio);
  });

  it("sin DOMINIO_DE_SITIOS ningún host llega a un sitio", async () => {
    const { proxy, RUTA_SIN_SITIO } = await proxyCon({ DOMINIO_DE_SITIOS: "" });
    for (const direccion of ["http://ana.localhost:3102/", "http://localhost:3102/", "http://ana/"]) {
      expect(getRewrittenUrl(proxy(pedido(direccion)))).toMatch(new RegExp(`${RUTA_SIN_SITIO}$`));
    }
    // El muestrario no depende del dominio: es del host sin slug.
    const conMuestrario = await proxyCon({ DOMINIO_DE_SITIOS: "", MUESTRARIO: "1" });
    expect(isRewrite(conMuestrario.proxy(pedido("http://localhost:3102/muestrario")))).toBe(false);
  });

  it("/robots.txt y /sitemap.xml se reescriben al slug del host", async () => {
    const { config } = await proxyCon();

    expect(await destino("http://ana.localhost:3102/robots.txt")).toBe("/s/ana/robots.txt");
    expect(await destino("http://ana.localhost:3102/sitemap.xml")).toBe("/s/ana/sitemap.xml");
    expect(unstable_doesMiddlewareMatch({ config, url: "/robots.txt" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/sitemap.xml" })).toBe(true);
  });

  it("una foto del muestrario no pasa por el proxy", async () => {
    const { config } = await proxyCon();

    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario/foto-1.png" })).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario/perfumes/acqua.webp" })).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, url: "/_next/static/chunks/pagina.js" })).toBe(false);
    // Todo lo demás pasa: la portada, el muestrario y cualquier otra ruta, aunque termine en una extensión.
    expect(unstable_doesMiddlewareMatch({ config, url: "/" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/s/ana" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/favicon.ico" })).toBe(true);
  });
});

/**
 * La vista previa (tarea 9, foco 2): nunca se enmarca desde otro origen, no se guarda en ningún intermediario y no cuenta de dónde
 * viene el pedido que sigue. Va para lo que empieza con `/vista-previa` y para todo pedido que ya trae la cookie de una vista
 * previa abierta (la portada que muestra el borrador). Es el proxy y no `next.config.ts`: este se calcula al construir.
 */
describe("la vista previa en una pestaña", () => {
  async function respuestaA(direccion: string, cookies = "") {
    const { proxy } = await proxyCon();
    const url = new URL(direccion);
    return proxy(new NextRequest(url, { headers: { host: url.host, ...(cookies === "" ? {} : { cookie: cookies }) } }));
  }

  it("las páginas y rutas de /vista-previa no las enmarca nadie", async () => {
    for (const direccion of ["http://ana.localhost:3102/vista-previa?token=t", "http://ana.localhost:3102/vista-previa/cerrar", "http://ana.localhost:3102/vista-previa/no-disponible"]) {
      const respuesta = await respuestaA(direccion);

      expect(respuesta.headers.get("content-security-policy"), direccion).toBe("frame-ancestors 'none'");
      expect(respuesta.headers.get("x-frame-options"), direccion).toBe("DENY");
    }
  });

  it("la portada con el borrador abierto (con la cookie de la vista previa o la del modo borrador de Next) tampoco", async () => {
    for (const cookies of ["vista-previa=el-token", "__prerender_bypass=abc", "otra=1; vista-previa=el-token"]) {
      const respuesta = await respuestaA("http://ana.localhost:3102/", cookies);

      expect(respuesta.headers.get("content-security-policy"), cookies).toBe("frame-ancestors 'none'");
      expect(respuesta.headers.get("x-frame-options"), cookies).toBe("DENY");
    }
  });

  it("no se guarda en ninguna caché ni cuenta de dónde viene el pedido que sigue", async () => {
    const respuesta = await respuestaA("http://ana.localhost:3102/vista-previa?token=t");

    expect(respuesta.headers.get("cache-control")).toBe("private, no-store");
    expect(respuesta.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("sigue siendo la ruta del slug del host, con su token", async () => {
    expect(isRewrite(await respuestaA("http://ana.localhost:3102/vista-previa?token=t"))).toBe(true);
    expect(await destino("http://ana.localhost:3102/vista-previa?token=t")).toBe("/s/ana/vista-previa?token=t");
  });

  it("la portada pública y las demás rutas no llevan esos encabezados", async () => {
    for (const direccion of ["http://ana.localhost:3102/", "http://ana.localhost:3102/robots.txt", "http://ana.localhost:3102/vista-previa-falsa"]) {
      const respuesta = await respuestaA(direccion, "analitica=1");

      expect(respuesta.headers.get("content-security-policy"), direccion).toBeNull();
      expect(respuesta.headers.get("x-frame-options"), direccion).toBeNull();
      expect(respuesta.headers.get("cache-control"), direccion).toBeNull();
    }
  });

  it("un pedido sin sitio (el 404) no cambia: ni encabezados ni otra ruta", async () => {
    const respuesta = await respuestaA("http://localhost:3102/vista-previa?token=t");

    expect(respuesta.headers.get("content-security-policy")).toBeNull();
    expect(await destino("http://localhost:3102/vista-previa?token=t")).toBe(await rutaSinSitio());
  });
});
