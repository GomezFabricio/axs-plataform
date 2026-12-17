import { describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import type { Clienta, Sitio } from "@/payload-types";
import { armarContenidoDeSitio, direccionPublicaDelSitio, urlDelSitioDe } from "@/secciones/contrato/armarContenido";
import { aAccion, aBotonOpcional, aMedioDto, aMedioOpcional, aVideoDto } from "@/secciones/contrato/comunes";
import { documentoDeSabrinaPoblado } from "../../soporte/documentoDeSabrina";

/**
 * El armado del contenido público a partir de un documento de `sitios`, sin la base: lo que un documento
 * guardado y poblado da, y lo que no puede salir de él. El documento de prueba lleva campos privados de más
 * (el cliente, las fechas, el estado, cómo se llama cada archivo en disco).
 */

const AHORA = new Date("2026-12-17T12:00:00Z");
const CONTEXTO = { ahora: AHORA, vistaPrevia: false };

function clienta(datos: Partial<Clienta> = {}): Clienta {
  return {
    id: 987654,
    nombre: "Privado",
    slug: "sabrina",
    dominio: "sabrinabaez.com.ar",
    estaActiva: true,
    updatedAt: "2026-01-02T03:04:05.000Z",
    createdAt: "2026-01-02T03:04:05.000Z",
    ...datos,
  } as Clienta;
}

/** El documento de Sabrina como lo da Payload, con un cambio. */
function sitio(cambio: (doc: Record<string, unknown> & { secciones: Array<Record<string, unknown>> }) => void = () => undefined): Sitio {
  const doc = documentoDeSabrinaPoblado();
  cambio(doc);
  return doc as unknown as Sitio;
}

function armar(doc: Sitio, datosDeClienta: Partial<Clienta> = {}): ContenidoDeSitio {
  return armarContenidoDeSitio(doc, clienta(datosDeClienta), CONTEXTO);
}

function unaSeccion(doc: { secciones: Array<Record<string, unknown>> }, tipo: string): Record<string, unknown> {
  const seccion = doc.secciones.find((s) => s["blockType"] === tipo);
  if (!seccion) throw new Error(`El documento de prueba no tiene una sección ${tipo}`);
  return seccion;
}

describe("armarContenidoDeSitio", () => {
  it("un documento guardado da el contenido de referencia, igual al que acepta el contrato", () => {
    const contenido = armar(sitio());

    expect(contenido).toEqual(contenidoDeSabrina);
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("no lleva ningún campo fuera del contrato: es igual a su propia validación", () => {
    // El esquema descarta lo que no conoce: si el armado dejara pasar un campo privado, dejaría de ser igual.
    const contenido = armar(sitio());

    expect(contenido).toEqual(ContenidoDeSitioSchema.parse(contenido));
  });

  it("ningún dato privado del documento, del cliente ni de los archivos llega al contenido", () => {
    const texto = JSON.stringify(armar(sitio()));

    for (const privado of ["privado", "987654", "createdAt", "updatedAt", "_status", "blockType", "blockName", "filename", "mimeType", "filesize"]) {
      expect(texto, privado).not.toContain(privado);
    }
  });

  it("solo trae las secciones visibles, en el orden guardado", () => {
    const doc = sitio((d) => {
      d.secciones[indice(d, "proposito")]!["visible"] = false;
      d.secciones[indice(d, "marcas")]!["visible"] = null;
      d.secciones[indice(d, "faq")]!["visible"] = undefined;
      d.secciones.reverse();
    });

    const tipos = armar(doc).secciones.map((s) => s.tipo);

    expect(tipos).toEqual(
      contenidoDeSabrina.secciones
        .map((s) => s.tipo)
        .filter((tipo) => !["proposito", "marcas", "faq"].includes(tipo))
        .reverse(),
    );
  });

  it("una sección oculta con datos que el contrato rechazaría no impide armar el contenido", () => {
    // Lo oculto no se publica: las reglas lo dejan sin juzgar y el contrato nunca lo ve.
    const doc = sitio((d) => {
      const portada = unaSeccion(d, "sabrinaHero");
      portada["visible"] = false;
      portada["escenas"] = [];
      portada["botonPrincipal"] = null;
      const reels = unaSeccion(d, "sabrinaReels");
      reels["visible"] = false;
      reels["reels"] = [{ titulo: "Sin archivos", video: null, imagen: null }];
    });

    const contenido = armar(doc);

    expect(contenido.secciones.map((s) => s.tipo)).not.toContain("sabrinaHero");
    expect(contenido.secciones.map((s) => s.tipo)).not.toContain("sabrinaReels");
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("una sección visible que el contrato rechaza se nota: el contenido deja de cumplirlo", () => {
    const doc = sitio((d) => {
      unaSeccion(d, "sabrinaHero")["escenas"] = [];
    });

    expect(ContenidoDeSitioSchema.safeParse(armar(doc)).success).toBe(false);
  });

  it("un tipo de sección que el catálogo no conoce se deja afuera", () => {
    const doc = sitio((d) => {
      d.secciones.push({ blockType: "galeriaDeCatas", visible: true });
    });

    expect(armar(doc).secciones).toHaveLength(contenidoDeSabrina.secciones.length);
  });

  it("la variante abierta de las preguntas llega como está guardada", () => {
    const doc = sitio((d) => {
      unaSeccion(d, "faq")["variante"] = "abierta";
    });

    const faq = armar(doc).secciones.find((s) => s.tipo === "faq");

    expect(faq).toMatchObject({ tipo: "faq", variante: "abierta" });
    expect(ContenidoDeSitioSchema.safeParse(armar(doc)).success).toBe(true);
  });

  it("el id de cada sección es el que le puso Payload, o su tipo si no lo tiene", () => {
    const doc = sitio((d) => {
      unaSeccion(d, "faq")["id"] = "66a1b2c3";
    });

    const ids = armar(doc).secciones.map((s) => [s.tipo, s.id]);

    expect(ids).toContainEqual(["faq", "66a1b2c3"]);
    expect(ids).toContainEqual(["marcas", "marcas"]);
  });

  it("lo que quedó vacío en el panel llega como nulo y no como texto vacío", () => {
    const doc = sitio((d) => {
      (d["seo"] as Record<string, unknown>)["descripcionAlCompartir"] = "";
      (d["botonFlotante"] as { accion: Record<string, unknown> }).accion["mensaje"] = "";
      unaSeccion(d, "sabrinaPilares")["pilares"] = [
        { icono: "heart", titulo: "Uno", descripcion: "Uno", nota: "", lugar: "compacto" },
      ];
      unaSeccion(d, "sabrinaPack")["boton"] = { texto: "", accion: { tipo: null } };
    });

    const contenido = armar(doc);

    expect(contenido.ajustes.seo.descripcionAlCompartir).toBeNull();
    expect(contenido.ajustes.botonFlotante.accion.mensaje).toBeNull();
    expect(contenido.secciones.find((s) => s.tipo === "sabrinaPilares")).toMatchObject({ pilares: [{ nota: null }] });
    expect(contenido.secciones.find((s) => s.tipo === "sabrinaPack")).toMatchObject({ boton: null });
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("un reel sin descripción ni enlace, y una sección de reels sin título, llegan con textos vacíos", () => {
    const doc = sitio((d) => {
      const reels = unaSeccion(d, "sabrinaReels");
      reels["titulo"] = null;
      reels["copete"] = null;
      reels["reels"] = (reels["reels"] as Array<Record<string, unknown>>).slice(0, 1).map((reel) => ({
        ...reel,
        descripcion: null,
        accion: { tipo: null, url: null },
      }));
    });

    const reels = armar(doc).secciones.find((s) => s.tipo === "sabrinaReels");

    expect(reels).toMatchObject({ titulo: "", copete: "", reels: [{ descripcion: "", accion: null }] });
    expect(ContenidoDeSitioSchema.safeParse(armar(doc)).success).toBe(true);
  });

  it("el botón del pack llega cuando está completo", () => {
    const doc = sitio((d) => {
      unaSeccion(d, "sabrinaPack")["boton"] = { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: "Hola" } };
    });

    expect(armar(doc).secciones.find((s) => s.tipo === "sabrinaPack")).toMatchObject({
      boton: { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: "Hola" } },
    });
  });

  it("la foto al compartir llega con su archivo, y un tema de ajustes con la bandera vencida no la muestra", () => {
    const doc = sitio((d) => {
      (d["seo"] as Record<string, unknown>)["imagen"] = { id: 5, url: "/api/medios/file/c.png", textoAlternativo: "Portada" };
      d["bandera"] = { texto: "Se terminó", venceEl: "2026-12-16T12:00:00.000Z" };
    });

    const { ajustes } = armar(doc);

    expect(ajustes.seo.imagen).toEqual({ url: "/api/medios/file/c.png", textoAlternativo: "Portada" });
    expect(ajustes.bandera).toBeNull();
  });
});

function indice(doc: { secciones: Array<Record<string, unknown>> }, tipo: string): number {
  return doc.secciones.findIndex((s) => s["blockType"] === tipo);
}

describe("urlDelSitioDe", () => {
  it("es https://<dominio>, o el dominio si ya trae https://", () => {
    expect(urlDelSitioDe("sabrinabaez.com.ar")).toBe("https://sabrinabaez.com.ar");
    expect(urlDelSitioDe("https://sabrinabaez.com.ar")).toBe("https://sabrinabaez.com.ar");
    expect(urlDelSitioDe("  sabrinabaez.com.ar ")).toBe("https://sabrinabaez.com.ar");
  });

  it("sin dominio es nula", () => {
    for (const dominio of [null, "", "   "]) expect(urlDelSitioDe(dominio), String(dominio)).toBeNull();
  });

  it("lo que no es una dirección https:// que el navegador pueda leer es nulo", () => {
    for (const dominio of ["http://sabrinabaez.com.ar", "mi sitio.com", "https://", "javascript:alert(1)"]) {
      expect(urlDelSitioDe(dominio), dominio).toBeNull();
    }
  });

  it("la que llega al contenido siempre se puede abrir con new URL", () => {
    for (const dominio of ["sabrinabaez.com.ar", "una-marca.ar/inicio", "https://otra.com"]) {
      const url = urlDelSitioDe(dominio);
      expect(url, dominio).not.toBeNull();
      expect(() => new URL(url!)).not.toThrow();
    }
  });

  it("direccionPublicaDelSitio sigue dando lo mismo que antes del cambio de lugar", () => {
    expect(direccionPublicaDelSitio("sabrinabaez.com")).toBe("https://sabrinabaez.com");
    expect(direccionPublicaDelSitio("http://sabrinabaez.com")).toBe("http://sabrinabaez.com");
    expect(direccionPublicaDelSitio(null)).toBeNull();
  });
});

describe("los ayudantes de forma", () => {
  it("una foto sin poblar sale con url y texto vacíos, y sin medidas si no las tiene", () => {
    expect(aMedioDto(7)).toEqual({ url: "", textoAlternativo: "" });
    expect(aMedioDto({ url: "/a.png", textoAlternativo: "A", width: 0, height: null })).toEqual({ url: "/a.png", textoAlternativo: "A" });
    expect(aMedioDto({ url: "/a.png", textoAlternativo: "A", width: 800, height: 600 })).toEqual({
      url: "/a.png",
      textoAlternativo: "A",
      ancho: 800,
      alto: 600,
    });
  });

  it("una foto opcional sin archivo es nula", () => {
    for (const vacio of [null, undefined, 7]) expect(aMedioOpcional(vacio), String(vacio)).toBeNull();
    expect(aMedioOpcional({ url: "/a.png", textoAlternativo: "A" })).toEqual({ url: "/a.png", textoAlternativo: "A" });
  });

  it("un video solo lleva su url", () => {
    expect(aVideoDto({ url: "/v.mp4", filename: "v.mp4", clienta: 1 })).toEqual({ url: "/v.mp4" });
    expect(aVideoDto(null)).toEqual({ url: "" });
  });

  it("una acción incompleta es nula", () => {
    expect(aAccion(undefined)).toBeNull();
    expect(aAccion({ tipo: "enlace", url: "" })).toBeNull();
    expect(aAccion({ tipo: "seccion", destino: null })).toBeNull();
    expect(aAccion({ tipo: "seccion", destino: "noExiste" })).toBeNull();
    expect(aAccion({ tipo: "telefono" })).toBeNull();
  });

  it("cada acción completa lleva solo los datos de su tipo", () => {
    expect(aAccion({ tipo: "whatsapp", mensaje: "Hola", url: "https://x.com", destino: "faq" })).toEqual({ tipo: "whatsapp", mensaje: "Hola" });
    expect(aAccion({ tipo: "enlace", mensaje: "Hola", url: "https://x.com", destino: "faq" })).toEqual({ tipo: "enlace", url: "https://x.com" });
    expect(aAccion({ tipo: "seccion", mensaje: "Hola", url: "https://x.com", destino: "faq" })).toEqual({ tipo: "seccion", destino: "faq" });
  });

  it("un botón opcional a medias es nulo", () => {
    expect(aBotonOpcional({ texto: "Quiero", accion: { tipo: null } })).toBeNull();
    expect(aBotonOpcional({ texto: "", accion: { tipo: "whatsapp" } })).toBeNull();
    expect(aBotonOpcional({ texto: "Quiero", accion: { tipo: "whatsapp" } })).toEqual({ texto: "Quiero", accion: { tipo: "whatsapp", mensaje: null } });
  });
});
