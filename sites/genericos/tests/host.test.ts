import { describe, expect, it } from "vitest";
import { resolverSlug } from "@/lib/host";

/**
 * Qué sitio pide un host (diseño, sección 10): `<slug>.<DOMINIO_DE_SITIOS>` da el slug y cualquier otro host, ninguno. Es
 * la barrera de «un host nunca ve otro sitio» (foco 1 del plan): el proxy reescribe cada pedido al slug que sale de acá.
 */

describe("resolverSlug", () => {
  it("un subdominio del dominio de los sitios da su slug", () => {
    expect(resolverSlug("ana.localhost", "localhost")).toBe("ana");
    expect(resolverSlug("rocio-villalba.sitios.axs.com.ar", "sitios.axs.com.ar")).toBe("rocio-villalba");
  });

  it("con puerto", () => {
    expect(resolverSlug("ana.localhost:3102", "localhost")).toBe("ana");
  });

  it("en mayúsculas", () => {
    // Los navegadores mandan el host en minúsculas, pero el pedido puede llegar de cualquier lado.
    expect(resolverSlug("Ana.Ejemplo.com.ar", "ejemplo.com.ar")).toBe("ana");
    expect(resolverSlug("ana.ejemplo.com.ar", "Ejemplo.COM.ar")).toBe("ana");
  });

  it("el dominio solo, sin subdominio, no es ningún sitio", () => {
    expect(resolverSlug("localhost", "localhost")).toBeNull();
    expect(resolverSlug("localhost:3102", "localhost")).toBeNull();
    expect(resolverSlug("ejemplo.com.ar", "ejemplo.com.ar")).toBeNull();
  });

  it("dos niveles de subdominio no son un sitio", () => {
    expect(resolverSlug("x.y.ejemplo.com.ar", "ejemplo.com.ar")).toBeNull();
  });

  it("otro dominio no es un sitio, aunque termine igual", () => {
    expect(resolverSlug("ana.otro.com.ar", "ejemplo.com.ar")).toBeNull();
    expect(resolverSlug("ana.noejemplo.com.ar", "ejemplo.com.ar")).toBeNull();
    expect(resolverSlug("ana.ejemplo.com.ar.otro.net", "ejemplo.com.ar")).toBeNull();
  });

  it("www y s, reservados, no son el slug de nadie", () => {
    expect(resolverSlug("www.ejemplo.com.ar", "ejemplo.com.ar")).toBeNull();
    expect(resolverSlug("s.ejemplo.com.ar", "ejemplo.com.ar")).toBeNull();
    expect(resolverSlug("muestrario.localhost:3102", "localhost")).toBeNull();
    expect(resolverSlug("WWW.localhost", "localhost")).toBeNull();
  });

  it("un host que no es una etiqueta de subdominio no da slug", () => {
    // El slug viaja a la dirección del CMS: solo pasa lo que `clientas.slug` acepta (D52).
    expect(resolverSlug("ana_gauna.localhost", "localhost")).toBeNull();
    expect(resolverSlug("-ana.localhost", "localhost")).toBeNull();
    expect(resolverSlug("ana%2f..localhost", "localhost")).toBeNull();
    expect(resolverSlug(`${"a".repeat(64)}.localhost`, "localhost")).toBeNull();
  });

  it("un host vacío", () => {
    expect(resolverSlug(null, "localhost")).toBeNull();
    expect(resolverSlug("", "localhost")).toBeNull();
    expect(resolverSlug(".localhost", "localhost")).toBeNull();
  });

  it("sin dominio de los sitios, ningún host da slug", () => {
    expect(resolverSlug("ana.localhost", "")).toBeNull();
    expect(resolverSlug("ana", "")).toBeNull();
    expect(resolverSlug("ana.localhost", "   ")).toBeNull();
  });
});
