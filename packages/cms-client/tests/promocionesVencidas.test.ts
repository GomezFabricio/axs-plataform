import { afterEach, describe, expect, it, vi } from "vitest";
import { diaDeHoyEnArgentina, obtenerSitio, sinPromocionesVencidas, type ContenidoDeSitio } from "../src";
import { contenidoDeSabrina, seccionesDeMuestraDePerfumes } from "../src/fixtures";

/**
 * El sitio pide el contenido con una caché de 60 segundos que Next sirve vencida al primero que entra después de un rato: una
 * promoción que el CMS mandó vigente puede llegar después de su último día. El sitio la saca al dibujar, con el día de hoy en
 * Argentina (S1 de la revisión final).
 */

const promociones = seccionesDeMuestraDePerfumes.promociones;

/** Un sitio con la sección de promociones de muestra, con cada promoción venciendo ese día. */
function sitioConPromocionesHasta(dia: string): ContenidoDeSitio {
  const productos = promociones.productos.map((producto) => ({
    ...producto,
    presentaciones: producto.presentaciones.map((presentacion) =>
      presentacion.precio.promocional === null ? presentacion : { ...presentacion, precio: { ...presentacion.precio, promocionHasta: dia } },
    ),
  }));
  return { ...contenidoDeSabrina, secciones: [{ ...promociones, productos }] } as ContenidoDeSitio;
}

function preciosDe(sitio: ContenidoDeSitio) {
  return sitio.secciones.flatMap((seccion) =>
    "productos" in seccion ? seccion.productos.flatMap((producto) => producto.presentaciones.map((presentacion) => presentacion.precio)) : [],
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("las promociones vencidas", () => {
  it("el día de hoy es el de Argentina, no el del servidor", () => {
    expect(diaDeHoyEnArgentina(new Date("2026-12-22T02:30:00Z"))).toBe("2026-12-21");
    expect(diaDeHoyEnArgentina(new Date("2026-12-22T03:00:00Z"))).toBe("2026-12-22");
  });

  it("el último día la promoción todavía vale", () => {
    const sitio = sitioConPromocionesHasta("2026-12-21");
    expect(sinPromocionesVencidas(sitio, "2026-12-21")).toEqual(sitio);
  });

  it("una promoción sin vencimiento no se toca", () => {
    const sitio = sitioConPromocionesHasta("2026-12-21");
    const sinVencimiento = JSON.parse(JSON.stringify(sitio).replaceAll('"promocionHasta":"2026-12-21"', '"promocionHasta":null')) as ContenidoDeSitio;
    expect(sinPromocionesVencidas(sinVencimiento, "2030-01-01")).toEqual(sinVencimiento);
  });

  it("al día siguiente el precio queda sin promoción y el producto sale de la sección de promociones", () => {
    const sitio = sitioConPromocionesHasta("2026-12-20");
    expect(preciosDe(sitio).some((precio) => precio.promocional !== null)).toBe(true);

    const limpio = sinPromocionesVencidas(sitio, "2026-12-21");

    // La sección de promociones se llena solo con los que tienen una vigente: sin ninguna, llega vacía y no se dibuja.
    expect(limpio.secciones[0]).toMatchObject({ tipo: "promociones", productos: [] });
    // No cambia lo que recibió.
    expect(preciosDe(sitio).some((precio) => precio.promocional !== null)).toBe(true);
  });

  it("en cualquier otra sección el producto queda, con su precio sin la promoción", () => {
    const vencida = sitioConPromocionesHasta("2026-12-20");
    const conCatalogo = { ...vencida, secciones: [{ ...vencida.secciones[0]!, tipo: "catalogo" }] } as unknown as ContenidoDeSitio;

    const limpio = sinPromocionesVencidas(conCatalogo, "2026-12-21");

    expect(preciosDe(limpio).length).toBe(preciosDe(conCatalogo).length);
    expect(preciosDe(limpio).map((precio) => precio.monto)).toEqual(preciosDe(conCatalogo).map((precio) => precio.monto));
    expect(preciosDe(limpio).every((precio) => precio.promocional === null && precio.promocionHasta === null)).toBe(true);
    expect(preciosDe(conCatalogo).some((precio) => precio.promocional !== null)).toBe(true);
  });

  it("obtenerSitio la saca al leer, aunque la respuesta venga de la caché", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-21T15:00:00Z"));
    const respuesta = new Response(JSON.stringify(sitioConPromocionesHasta("2026-12-20")), { headers: { "content-type": "application/json" } });
    vi.stubGlobal("fetch", vi.fn(async () => respuesta));

    const sitio = await obtenerSitio("perfumeria", { baseUrl: "http://cms.prueba" });

    expect(sitio.secciones[0]).toMatchObject({ tipo: "promociones", productos: [] });
  });
});
