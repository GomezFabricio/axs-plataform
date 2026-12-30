import type { MetadataRoute } from "next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, cmsDeMentira, conFotos, contenidoDeLaVidriera, sinSecciones } from "./soporte/vidriera";

/**
 * El mapa del sitio de la vidriera (tarea 12, sección 16 del diseño, D44 y D50): las páginas que existen, con la dirección de
 * `URL_DEL_SITIO_DE_AXS`, solo si se puede indexar. La copia de prueba también tiene la dirección: sin `INDEXAR_SITIO_DE_AXS=1`, vacío.
 */

type Mapa = { default: () => Promise<MetadataRoute.Sitemap>; dynamic?: string };

async function mapa(): Promise<Mapa> {
  return (await import("@/app/sitemap")) as Mapa;
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());

async function direcciones(respuestas: { contenido?: unknown; opciones?: unknown } = {}): Promise<string[]> {
  cmsDeMentira({ contenido: { estado: 200, cuerpo: respuestas.contenido ?? PUBLICADO }, opciones: { estado: 200, cuerpo: respuestas.opciones ?? OPCIONES_DEL_ALTA } });
  return (await (await mapa()).default()).map(({ url }) => url);
}

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", ORIGEN_DEL_CMS);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("el mapa del sitio", () => {
  it("el mapa del sitio, con URL_DEL_SITIO_DE_AXS, tiene el inicio, planes, a medida, contacto, un rubro por cada uno con página, privacidad, arrepentimiento y /alta, con direcciones completas", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");

    expect(await direcciones()).toEqual([
      "https://axs.com.ar/",
      "https://axs.com.ar/planes",
      "https://axs.com.ar/a-medida",
      "https://axs.com.ar/contacto",
      "https://axs.com.ar/rubros/marca-personal",
      "https://axs.com.ar/rubros/perfumerias",
      "https://axs.com.ar/legales/privacidad",
      "https://axs.com.ar/legales/arrepentimiento",
      // La puerta del alta; sus páginas internas no (`noindex`, del 6).
      "https://axs.com.ar/alta",
    ]);
  });

  it("sin la señal o sin la dirección está vacío, y no le pide nada al CMS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "");
    const pedidas = cmsDeMentira({ contenido: { estado: 200, cuerpo: PUBLICADO } });
    expect(await (await mapa()).default()).toEqual([]);

    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    expect(await (await mapa()).default()).toEqual([]);

    // Una dirección que no es la del sitio (http://, con camino) tampoco vale (DP9).
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar/vidriera");
    expect(await (await mapa()).default()).toEqual([]);
    expect(pedidas).toEqual([]);
  });

  it("sin la sección del a medida o del contacto, sus páginas no están; los rubros, solo los que tienen página", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const lista = await direcciones({
      contenido: { ...PUBLICADO, secciones: sinSecciones("axsAMedida", "contacto")(PUBLICADO.secciones) },
      opciones: { ...OPCIONES_DEL_ALTA, rubros: OPCIONES_DEL_ALTA.rubros.filter(({ clave }) => clave === "perfumes") },
    });

    expect(lista).not.toContain("https://axs.com.ar/a-medida");
    expect(lista).not.toContain("https://axs.com.ar/contacto");
    expect(lista.filter((url) => url.includes("/rubros/"))).toEqual(["https://axs.com.ar/rubros/perfumerias"]);
  });

  it("sin ningún rubro abierto, ningún rubro (D45); el resto sigue", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const lista = await direcciones({ opciones: { ...OPCIONES_DEL_ALTA, rubros: [] } });

    expect(lista.filter((url) => url.includes("/rubros/"))).toEqual([]);
    expect(lista).toContain("https://axs.com.ar/planes");
  });

  it("sin el documento de privacidad, no lo lista; el arrepentimiento, siempre (es del marco)", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const sinPrivacidad = {
      ...PUBLICADO,
      secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsLegales" ? { ...una, documentos: una.documentos.filter(({ documento }) => documento !== "privacidad") } : una)),
    };
    const lista = await direcciones({ contenido: sinPrivacidad });

    expect(lista).not.toContain("https://axs.com.ar/legales/privacidad");
    expect(lista).toContain("https://axs.com.ar/legales/arrepentimiento");
  });

  it("con el sitio noDisponible está vacío", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");

    expect(await direcciones({ contenido: { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." } })).toEqual([]);
  });

  it("se arma en cada pedido: la señal y la dirección son las del servidor que corre, no las del build (D50)", async () => {
    expect((await mapa()).dynamic).toBe("force-dynamic");
  });
});
