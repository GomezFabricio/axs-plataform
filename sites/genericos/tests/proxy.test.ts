import { NextRequest } from "next/server";
import { getRewrittenUrl, isRewrite, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { COOKIE_DE_VISTA_PREVIA, COOKIE_DEL_MODO_BORRADOR } from "@/lib/cookiesDeLaVistaPrevia";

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

  it("el host elige el sitio y ningún encabezado reenviado lo cambia (`X-Forwarded-Host`, `Forwarded`, `X-Original-Host`)", async () => {
    const { proxy, RUTA_SIN_SITIO } = await proxyCon();
    const reescrita = (cabeceras: Record<string, string>, host = "beto.localhost:3102") =>
      getRewrittenUrl(proxy(new NextRequest(new URL("http://beto.localhost:3102/"), { headers: { host, ...cabeceras } })));

    // El sitio es el del `Host`, aunque un encabezado reenviado diga otro (un proxy inverso mal puesto, o alguien que lo manda a mano).
    expect(new URL(reescrita({ "x-forwarded-host": "ana.localhost:3102" })!).pathname).toBe("/s/beto");
    expect(new URL(reescrita({ forwarded: "host=ana.localhost:3102" })!).pathname).toBe("/s/beto");
    expect(new URL(reescrita({ "x-original-host": "ana.localhost:3102", "x-forwarded-server": "ana.localhost" })!).pathname).toBe("/s/beto");
    // Y uno reenviado tampoco le da un sitio a un host que no lo tiene.
    expect(new URL(reescrita({ "x-forwarded-host": "ana.localhost:3102" }, "localhost:3102")!).pathname).toBe(RUTA_SIN_SITIO);
    expect(new URL(reescrita({ "x-forwarded-host": "ana.localhost:3102" }, "www.localhost:3102")!).pathname).toBe(RUTA_SIN_SITIO);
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

  it("una foto de la muestra de Rocío (marca personal) no pasa por el proxy, y solo la de esa carpeta", async () => {
    const { config } = await proxyCon();

    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario/marca-personal/rocio-portada.webp" })).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario/marca-personal" })).toBe(true);
  });

  it("una foto de los productos de muestra de comercios no pasa por el proxy", async () => {
    const { config } = await proxyCon();

    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario/comercios/remera-gris-claro.webp" })).toBe(false);
    // Solo esa carpeta: el muestrario sigue pasando por el proxy.
    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/muestrario/comercios" })).toBe(true);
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
    for (const cookies of [`${COOKIE_DE_VISTA_PREVIA}=el-token`, `${COOKIE_DEL_MODO_BORRADOR}=abc`, `otra=1; ${COOKIE_DE_VISTA_PREVIA}=el-token`]) {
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

/**
 * La vista al costado del editor (tarea 9b, foco 6): es la única página de la vista previa que enmarca alguien, y solo el panel.
 * El proxy lo decide por el pedido y no por `next.config.ts`, porque `URL_DEL_PANEL` se lee al arrancar. Todo lo demás de
 * `/vista-previa`, incluida la ruta de contenido que esa página llama, sigue sin enmarcarlo nadie.
 */
describe("la vista al costado del editor", () => {
  const PANEL = "https://panel.prueba.test";
  const EN_VIVO = "http://ana.localhost:3102/vista-previa/en-vivo?token=a.b";

  async function respuestaA(direccion: string, cookies = "") {
    const { proxy } = await proxyCon();
    const url = new URL(direccion);
    return proxy(new NextRequest(url, { headers: { host: url.host, ...(cookies === "" ? {} : { cookie: cookies }) } }));
  }

  it("la vista al costado solo la enmarca el panel (`frame-ancestors` con `URL_DEL_PANEL`) y no lleva `X-Frame-Options`", async () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);

    const respuesta = await respuestaA(EN_VIVO);

    expect(respuesta.headers.get("content-security-policy")).toBe(`frame-ancestors ${PANEL}`);
    // `X-Frame-Options: DENY` le ganaría a `frame-ancestors` en los navegadores que lo respetan y el panel no podría enmarcarla.
    expect(respuesta.headers.get("x-frame-options")).toBeNull();
  });

  it("sin panel configurado no la enmarca nadie", async () => {
    vi.stubEnv("URL_DEL_PANEL", "");

    const respuesta = await respuestaA(EN_VIVO);

    expect(respuesta.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
    expect(respuesta.headers.get("x-frame-options")).toBe("DENY");
  });

  it("un panel que no vale tampoco: nunca un `*` ni una dirección con más que el origen", async () => {
    for (const valor of ["*", "https://panel.prueba.test; script-src *", "http://panel.prueba.test", "https://usuario:clave@panel.prueba.test"]) {
      vi.stubEnv("URL_DEL_PANEL", valor);

      const respuesta = await respuestaA(EN_VIVO);

      expect(respuesta.headers.get("content-security-policy"), valor).toBe("frame-ancestors 'none'");
    }
  });

  it("el panel de desarrollo (`http://localhost:3101`) también sirve", async () => {
    vi.stubEnv("URL_DEL_PANEL", "http://localhost:3101");

    expect((await respuestaA(EN_VIVO)).headers.get("content-security-policy")).toBe("frame-ancestors http://localhost:3101");
  });

  it("no se guarda en ningún intermediario y no cuenta de dónde viene (el token va en la dirección)", async () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);

    const respuesta = await respuestaA(EN_VIVO);

    expect(respuesta.headers.get("cache-control")).toBe("private, no-store");
    expect(respuesta.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("con la cookie de otra vista previa abierta en el navegador, el panel sigue siendo el único que la enmarca", async () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);

    const respuesta = await respuestaA(EN_VIVO, `${COOKIE_DE_VISTA_PREVIA}=el-token; ${COOKIE_DEL_MODO_BORRADOR}=abc`);

    expect(respuesta.headers.get("content-security-policy")).toBe(`frame-ancestors ${PANEL}`);
    expect(respuesta.headers.get("x-frame-options")).toBeNull();
  });

  it("la excepción es solo de esa dirección: lo demás de /vista-previa no lo enmarca nadie, tampoco el panel", async () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);

    for (const direccion of [
      "http://ana.localhost:3102/vista-previa/en-vivo/contenido",
      "http://ana.localhost:3102/vista-previa/en-vivo/",
      "http://ana.localhost:3102/vista-previa/en-vivo/otra",
      "http://ana.localhost:3102/vista-previa",
      "http://ana.localhost:3102/vista-previa/cerrar",
      "http://ana.localhost:3102/vista-previa/no-disponible",
      "http://ana.localhost:3102/vista-previa/en-vivo-falsa",
    ]) {
      const respuesta = await respuestaA(direccion);

      expect(respuesta.headers.get("content-security-policy"), direccion).toBe("frame-ancestors 'none'");
      expect(respuesta.headers.get("x-frame-options"), direccion).toBe("DENY");
    }
  });

  it("no le abre a otro sitio lo que no es suyo: va a la ruta interna del slug del host, y la ruta interna pedida a mano se rechaza", async () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);

    expect(await destino(EN_VIVO)).toBe("/s/ana/vista-previa/en-vivo?token=a.b");
    expect(await destino("http://ana.localhost:3102/vista-previa/en-vivo/contenido")).toBe("/s/ana/vista-previa/en-vivo/contenido");
    const sinSitio = await rutaSinSitio();
    expect(await destino("http://ana.localhost:3102/s/beto/vista-previa/en-vivo?token=a.b")).toBe(sinSitio);
    expect(await destino("http://ana.localhost:3102/s/beto/vista-previa/en-vivo/contenido")).toBe(sinSitio);
  });

  it("en un host sin sitio no hay vista al costado ni encabezados: es el 404", async () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);

    const respuesta = await respuestaA("http://localhost:3102/vista-previa/en-vivo?token=a.b");

    expect(respuesta.headers.get("content-security-policy")).toBeNull();
    expect(await destino("http://localhost:3102/vista-previa/en-vivo?token=a.b")).toBe(await rutaSinSitio());
  });
});

/**
 * La vista del alta (proyecto 6, tarea 15, foco 1): el borrador de un alta sin pagar nunca es público. Solo la enmarca el sitio de
 * Axs (`URL_DEL_SITIO_DE_AXS`), no se guarda en ningún intermediario, no se indexa y no cuenta de dónde viene el pedido que sigue (la
 * dirección lleva el token). Es el proxy y no `next.config.ts`: la variable se lee en cada pedido, no al construir.
 */
describe("la vista del alta", () => {
  const AXS = "https://axs.prueba.test";
  const DEL_ALTA = "http://ana.localhost:3102/vista-previa/alta?token=a.b";

  async function respuestaA(direccion: string) {
    const { proxy } = await proxyCon();
    const url = new URL(direccion);
    return proxy(new NextRequest(url, { headers: { host: url.host } }));
  }

  it("solo la enmarca el sitio de Axs (`frame-ancestors` con `URL_DEL_SITIO_DE_AXS`) y no lleva `X-Frame-Options`", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);

    const respuesta = await respuestaA(DEL_ALTA);

    expect(respuesta.headers.get("content-security-policy")).toBe(`frame-ancestors ${AXS}`);
    // `X-Frame-Options: DENY` le ganaría a `frame-ancestors` en los navegadores que lo respetan y el sitio de Axs no podría enmarcarla.
    expect(respuesta.headers.get("x-frame-options")).toBeNull();
  });

  it("sin la variable, `frame-ancestors 'none'`: no la enmarca nadie", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");

    const respuesta = await respuestaA(DEL_ALTA);

    expect(respuesta.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
    expect(respuesta.headers.get("x-frame-options")).toBe("DENY");
    expect(respuesta.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("una variable que no vale tampoco: nunca un `*` ni una dirección con más que el origen", async () => {
    for (const valor of ["*", "https://axs.prueba.test; script-src *", "http://axs.prueba.test", "https://usuario:clave@axs.prueba.test"]) {
      vi.stubEnv("URL_DEL_SITIO_DE_AXS", valor);

      expect((await respuestaA(DEL_ALTA)).headers.get("content-security-policy"), valor).toBe("frame-ancestors 'none'");
    }
  });

  it("el panel no la enmarca, y el sitio de Axs no enmarca la vista al costado del editor", async () => {
    vi.stubEnv("URL_DEL_PANEL", "https://panel.prueba.test");
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    expect((await respuestaA(DEL_ALTA)).headers.get("content-security-policy")).toBe("frame-ancestors 'none'");

    vi.stubEnv("URL_DEL_PANEL", "");
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);
    expect((await respuestaA("http://ana.localhost:3102/vista-previa/en-vivo?token=a.b")).headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
  });

  it("no se guarda en ningún intermediario, no se indexa y no cuenta de dónde viene (el token va en la dirección)", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);

    const respuesta = await respuestaA(DEL_ALTA);

    expect(respuesta.headers.get("cache-control")).toBe("private, no-store");
    expect(respuesta.headers.get("referrer-policy")).toBe("no-referrer");
    expect(respuesta.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("la excepción es solo de esa dirección: lo demás de /vista-previa no lo enmarca el sitio de Axs", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);

    for (const direccion of [
      "http://ana.localhost:3102/vista-previa/alta/",
      "http://ana.localhost:3102/vista-previa/alta/otra",
      "http://ana.localhost:3102/vista-previa/alta-falsa",
      "http://ana.localhost:3102/vista-previa",
      "http://ana.localhost:3102/vista-previa/cerrar",
      "http://ana.localhost:3102/vista-previa/no-disponible",
    ]) {
      const respuesta = await respuestaA(direccion);

      expect(respuesta.headers.get("content-security-policy"), direccion).toBe("frame-ancestors 'none'");
      expect(respuesta.headers.get("x-frame-options"), direccion).toBe("DENY");
    }
  });

  it("va a la ruta interna del slug del host (el token de otro host no cambia el sitio) y la ruta interna pedida a mano se rechaza", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);

    expect(await destino(DEL_ALTA)).toBe("/s/ana/vista-previa/alta?token=a.b");
    expect(await destino("http://beto.localhost:3102/vista-previa/alta?token=a.b&slug=ana")).toBe("/s/beto/vista-previa/alta?token=a.b&slug=ana");
    expect(await destino("http://ana.localhost:3102/s/beto/vista-previa/alta?token=a.b")).toBe(await rutaSinSitio());
  });

  it("en un host sin sitio no hay vista del alta ni encabezados: es el 404", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);

    const respuesta = await respuestaA("http://localhost:3102/vista-previa/alta?token=a.b");

    expect(respuesta.headers.get("content-security-policy")).toBeNull();
    expect(await destino("http://localhost:3102/vista-previa/alta?token=a.b")).toBe(await rutaSinSitio());
  });
});

describe("el nombre de las cookies de la vista previa está en un solo lugar", () => {
  it("las dos cookies son las que dice `lib/cookiesDeLaVistaPrevia`: el proxy las reconoce por esos nombres", async () => {
    expect(COOKIE_DE_VISTA_PREVIA).toBe("vista-previa");
    expect(COOKIE_DEL_MODO_BORRADOR).toBe("__prerender_bypass");
    const { proxy } = await proxyCon();
    for (const nombre of [COOKIE_DE_VISTA_PREVIA, COOKIE_DEL_MODO_BORRADOR]) {
      const respuesta = proxy(new NextRequest(new URL("http://ana.localhost:3102/"), { headers: { host: "ana.localhost:3102", cookie: `${nombre}=x` } }));
      expect(respuesta.headers.get("cache-control"), nombre).toBe("private, no-store");
    }
  });

  it("el proxy y la vista previa usan el mismo: ningún otro archivo escribe el nombre de la cookie", async () => {
    const { archivosDe } = await import("@axs/secciones/guardias");
    const { readFileSync } = await import("node:fs");
    const { relative, sep } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const raiz = fileURLToPath(new URL("..", import.meta.url));

    const escritos = [...archivosDe(`${raiz}app`, [".ts", ".tsx"]), ...archivosDe(`${raiz}lib`, [".ts", ".tsx"]), ...archivosDe(`${raiz}components`, [".ts", ".tsx"]), `${raiz}proxy.ts`]
      .filter((archivo) => /["'`](?:vista-previa|__prerender_bypass)["'`]/.test(readFileSync(archivo, "utf8")))
      .map((archivo) => relative(raiz, archivo).split(sep).join("/"));

    expect(escritos).toEqual(["lib/cookiesDeLaVistaPrevia.ts"]);
  });
});
