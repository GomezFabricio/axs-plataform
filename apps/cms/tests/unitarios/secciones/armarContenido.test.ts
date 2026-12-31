import { afterEach, describe, expect, it, vi } from "vitest";
import { ContenidoDeSitioSchema, SeccionDeCatalogoSchema, TEXTOS_DE_DATOS_DE_PERFUME, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { armarContenidoDeSitio, direccionPublicaDelSitio, urlDelSitioDe, urlDelSitioDeLaClienta } from "@/secciones/contrato/armarContenido";
import { aAccion, aBotonOpcional, aMedioDePrueba, aMedioDto, aMedioOpcional, aVideoDto } from "@/secciones/contrato/comunes";
import { aContratoCatalogo } from "@/secciones/bloques/catalogo";
import { aContratoDestacados } from "@/secciones/bloques/destacados";
import { aProducto, productosDelContexto, productosElegidos, productosEnPromocion } from "@/secciones/contrato/productos";
import { documentoDeSabrinaPoblado } from "../../soporte/documentoDeSabrina";

/**
 * El armado del contenido público a partir de un documento de `sitios`, sin la base: lo que un documento
 * guardado y poblado da, y lo que no puede salir de él. El documento de prueba lleva campos privados de más
 * (el cliente, las fechas, el estado, cómo se llama cada archivo en disco).
 */

const AHORA = new Date("2026-12-17T12:00:00Z");
const ID_DE_LA_CLIENTA = 987654;
const CONTEXTO = { ahora: AHORA, vistaPrevia: false };
const CONTEXTO_DE_ARMADO = { ...CONTEXTO, clientaId: ID_DE_LA_CLIENTA };
const OTRA_CLIENTA = 123456;

function clienta(datos: Partial<Clienta> = {}): Clienta {
  return {
    id: ID_DE_LA_CLIENTA,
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

  it("el texto del enlace de los reels llega, y sin cargar sale vacío", () => {
    const conTexto = sitio((d) => {
      unaSeccion(d, "sabrinaReels")["textoDelEnlace"] = "Mirá el reel";
    });
    const sinTexto = sitio((d) => {
      unaSeccion(d, "sabrinaReels")["textoDelEnlace"] = null;
    });

    expect(armar(conTexto).secciones.find((s) => s.tipo === "sabrinaReels")).toMatchObject({ textoDelEnlace: "Mirá el reel" });
    expect(armar(sinTexto).secciones.find((s) => s.tipo === "sabrinaReels")).toMatchObject({ textoDelEnlace: "" });
    expect(ContenidoDeSitioSchema.safeParse(armar(sinTexto)).success).toBe(true);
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
      (d["seo"] as Record<string, unknown>)["imagen"] = { id: 5, url: "/api/medios/file/c.png", textoAlternativo: "Portada", clienta: ID_DE_LA_CLIENTA };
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

describe("los archivos de otro cliente", () => {
  /** Cambia de dueño a todo archivo poblado del documento que cumpla `esDe`. */
  function conArchivosDe(duenio: unknown, esDe: (archivo: Record<string, unknown>) => boolean): Sitio {
    const mover = (valor: unknown): void => {
      if (Array.isArray(valor)) valor.forEach(mover);
      else if (typeof valor === "object" && valor !== null) {
        const objeto = valor as Record<string, unknown>;
        if (typeof objeto["url"] === "string" && "filename" in objeto && esDe(objeto)) objeto["clienta"] = duenio;
        Object.values(objeto).forEach(mover);
      }
    };
    return sitio((d) => mover(d));
  }

  it("una foto cuyo dueño no es el cliente del sitio sale como un archivo ausente, y el contenido sigue siendo válido", () => {
    const doc = sitio((d) => {
      const portada = unaSeccion(d, "sabrinaHero");
      (portada["escenas"] as Array<{ imagen: Record<string, unknown> }>)[0]!.imagen["clienta"] = OTRA_CLIENTA;
    });

    const portada = armar(doc).secciones.find((s) => s.tipo === "sabrinaHero");

    expect(portada).toMatchObject({ escenas: [{ imagen: { url: "", textoAlternativo: "" } }, { imagen: { url: "/assets/hero-2.png" } }, { imagen: { url: "/assets/hero-3.png" } }] });
    expect(ContenidoDeSitioSchema.safeParse(armar(doc)).success).toBe(true);
  });

  it("un video de otro cliente sale con la url vacía, y la foto al compartir ajena es nula", () => {
    const doc = sitio((d) => {
      const reels = unaSeccion(d, "sabrinaReels")["reels"] as Array<Record<string, Record<string, unknown>>>;
      reels[0]!["video"]!["clienta"] = OTRA_CLIENTA;
      d["seo"] = { ...(d["seo"] as object), imagen: { id: 5, url: "/api/medios/file/c.png", textoAlternativo: "Portada", filename: "c.png", clienta: OTRA_CLIENTA } };
    });

    const contenido = armar(doc);

    expect(contenido.secciones.find((s) => s.tipo === "sabrinaReels")).toMatchObject({
      reels: [{ video: { url: "" } }, { video: { url: "/assets/reel-2.mp4" } }, ...Array(3).fill(expect.anything())],
    });
    expect(contenido.ajustes.seo.imagen).toBeNull();
  });

  it("si todos los archivos son de otro cliente no sale ninguna url, y sigue siendo un contenido válido", () => {
    const contenido = armar(conArchivosDe(OTRA_CLIENTA, () => true));

    expect(JSON.stringify(contenido)).not.toContain("/assets/");
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("el dueño puede venir como el id o como el cliente poblado; sin dueño, el archivo no es de nadie", () => {
    expect(armar(conArchivosDe({ id: ID_DE_LA_CLIENTA, slug: "sabrina" }, () => true))).toEqual(contenidoDeSabrina);
    expect(JSON.stringify(armar(conArchivosDe({ id: OTRA_CLIENTA }, () => true)))).not.toContain("/assets/");
    expect(JSON.stringify(armar(conArchivosDe(undefined, () => true)))).not.toContain("/assets/");
    expect(JSON.stringify(armar(conArchivosDe(null, () => true)))).not.toContain("/assets/");
  });
});

describe("urlDelSitioDe", () => {
  it("es https://<dominio>, o el dominio si ya trae https://", () => {
    expect(urlDelSitioDe("sabrinabaez.com.ar")).toBe("https://sabrinabaez.com.ar");
    expect(urlDelSitioDe("https://sabrinabaez.com.ar")).toBe("https://sabrinabaez.com.ar");
    expect(urlDelSitioDe("  sabrinabaez.com.ar ")).toBe("https://sabrinabaez.com.ar");
  });

  it("el protocolo escrito en mayúsculas se acepta igual que en minúsculas", () => {
    expect(urlDelSitioDe("HTTPS://sabrinabaez.com.ar")).toBe("https://sabrinabaez.com.ar");
    expect(urlDelSitioDe("Https://Marca.com.ar/inicio")).toBe("https://Marca.com.ar/inicio");
    expect(urlDelSitioDe("HTTP://sabrinabaez.com.ar")).toBeNull();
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

describe("urlDelSitioDeLaClienta", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const SIN_DOMINIO = { dominio: null, slug: "ana-gauna" };

  it("un sitio genérico sin dominio usa su subdominio", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    expect(urlDelSitioDeLaClienta(SIN_DOMINIO, "marcaPersonal")).toBe("https://ana-gauna.sitios.axs.test");
    expect(urlDelSitioDeLaClienta({ dominio: "", slug: "r2d2" }, "marcaPersonal")).toBe("https://r2d2.sitios.axs.test");
    expect(urlDelSitioDeLaClienta({ dominio: "   ", slug: "r2d2" }, "marcaPersonal")).toBe("https://r2d2.sitios.axs.test");
  });

  it("con dominio propio usa el dominio", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    expect(urlDelSitioDeLaClienta({ dominio: "anagauna.com.ar", slug: "ana-gauna" }, "marcaPersonal")).toBe("https://anagauna.com.ar");
    expect(urlDelSitioDeLaClienta({ dominio: "https://anagauna.com.ar", slug: "ana-gauna" }, "marcaPersonal")).toBe("https://anagauna.com.ar");
  });

  it("un dominio propio que no sirve de dirección deja el subdominio, que sí es de ese cliente", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    expect(urlDelSitioDeLaClienta({ dominio: "http://sin-candado.com", slug: "ana-gauna" }, "marcaPersonal")).toBe("https://ana-gauna.sitios.axs.test");
  });

  it("Sabrina sin dominio sigue sin dirección", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    expect(urlDelSitioDeLaClienta({ dominio: null, slug: "sabrina" }, "sabrina")).toBeNull();
    expect(urlDelSitioDeLaClienta({ dominio: "sabrinabaez.com.ar", slug: "sabrina" }, "sabrina")).toBe("https://sabrinabaez.com.ar");
  });

  it("sin la variable de entorno, sin dirección", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "");

    expect(urlDelSitioDeLaClienta(SIN_DOMINIO, "marcaPersonal")).toBeNull();
    expect(urlDelSitioDeLaClienta({ dominio: "anagauna.com.ar", slug: "ana-gauna" }, "marcaPersonal")).toBe("https://anagauna.com.ar");
  });

  it("la variable tiene que ser un nombre de host: con protocolo, camino, puerto o espacios se ignora", () => {
    for (const mal of ["https://sitios.axs.test", "sitios.axs.test/", "sitios.axs.test/ana", "sitios.axs.test:3000", "sitios axs.test", "sitios..axs.test", ".axs.test", "-sitios.axs.test", "sitios-.axs.test", "sitios.axs.test.", "usuario@sitios.axs.test"]) {
      vi.stubEnv("DOMINIO_DE_SITIOS", mal);

      expect(urlDelSitioDeLaClienta(SIN_DOMINIO, "marcaPersonal"), mal).toBeNull();
    }
  });

  it("el nombre de host se escribe en minúsculas y sin espacios en las puntas", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "  Sitios.AXS.test ");

    expect(urlDelSitioDeLaClienta(SIN_DOMINIO, "marcaPersonal")).toBe("https://ana-gauna.sitios.axs.test");
  });

  it("un slug que no es una etiqueta de dominio no arma un subdominio", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    for (const slug of ["Ana", "ana gauna", "ana.gauna", "-ana", "ana-", "a".repeat(64), "", "ana/otro", "ana@otro"]) {
      expect(urlDelSitioDeLaClienta({ dominio: null, slug }, "marcaPersonal"), slug).toBeNull();
    }
  });

  it("la dirección que arma se puede abrir con new URL y no lleva nada de más", () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    const url = new URL(urlDelSitioDeLaClienta(SIN_DOMINIO, "marcaPersonal")!);

    expect([url.protocol, url.host, url.pathname, url.search, url.hash, url.username]).toEqual(["https:", "ana-gauna.sitios.axs.test", "/", "", "", ""]);
  });
});

describe("los ayudantes de forma", () => {
  it("una foto sin poblar sale con url y texto vacíos, y sin medidas si no las tiene", () => {
    expect(aMedioDto(7, ID_DE_LA_CLIENTA)).toEqual({ url: "", textoAlternativo: "" });
    expect(aMedioDto({ url: "/a.png", textoAlternativo: "A", width: 0, height: null, clienta: ID_DE_LA_CLIENTA }, ID_DE_LA_CLIENTA)).toEqual({ url: "/a.png", textoAlternativo: "A" });
    expect(aMedioDto({ url: "/a.png", textoAlternativo: "A", width: 800, height: 600, clienta: ID_DE_LA_CLIENTA }, ID_DE_LA_CLIENTA)).toEqual({
      url: "/a.png",
      textoAlternativo: "A",
      ancho: 800,
      alto: 600,
    });
  });

  it("una foto opcional sin archivo es nula", () => {
    for (const vacio of [null, undefined, 7]) expect(aMedioOpcional(vacio, ID_DE_LA_CLIENTA), String(vacio)).toBeNull();
    expect(aMedioOpcional({ url: "/a.png", textoAlternativo: "A", clienta: ID_DE_LA_CLIENTA }, ID_DE_LA_CLIENTA)).toEqual({ url: "/a.png", textoAlternativo: "A" });
  });

  it("un video solo lleva su url", () => {
    expect(aVideoDto({ url: "/v.mp4", filename: "v.mp4", clienta: ID_DE_LA_CLIENTA }, ID_DE_LA_CLIENTA)).toEqual({ url: "/v.mp4" });
    expect(aVideoDto(null, ID_DE_LA_CLIENTA)).toEqual({ url: "" });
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

describe("la foto de prueba del armado (DP8)", () => {
  const foto = (cambios: Record<string, unknown> = {}) => ({ id: 5, url: "/api/medios/file/5.png", textoAlternativo: "El decant junto a la botella", clienta: ID_DE_LA_CLIENTA, ...cambios });

  it("una foto real del cliente sale con su dirección y su texto, y sin las medidas que no tiene", () => {
    expect(aMedioDePrueba(foto(), CONTEXTO_DE_ARMADO)).toEqual({ url: "/api/medios/file/5.png", textoAlternativo: "El decant junto a la botella" });
    expect(aMedioDePrueba(foto({ width: 800, height: 1000 }), CONTEXTO_DE_ARMADO)).toEqual({
      url: "/api/medios/file/5.png",
      textoAlternativo: "El decant junto a la botella",
      ancho: 800,
      alto: 1000,
    });
  });

  it("una marcada como ilustrativa no sale", () => {
    expect(aMedioDePrueba(foto({ esIlustrativa: true }), CONTEXTO_DE_ARMADO)).toBeNull();
    expect(aMedioDePrueba(foto({ esIlustrativa: false }), CONTEXTO_DE_ARMADO)).not.toBeNull();
  });

  it("una de otro cliente no sale", () => {
    expect(aMedioDePrueba(foto({ clienta: OTRA_CLIENTA }), CONTEXTO_DE_ARMADO)).toBeNull();
    expect(aMedioDePrueba(foto({ clienta: null }), CONTEXTO_DE_ARMADO)).toBeNull();
  });

  it("sin poblar, nula o sin nada, no sale: nunca una silueta, tampoco en la vista previa", () => {
    for (const vistaPrevia of [false, true]) {
      for (const imagen of [7, null, undefined]) {
        expect(aMedioDePrueba(imagen, { ...CONTEXTO_DE_ARMADO, vistaPrevia }), `${String(imagen)} ${vistaPrevia}`).toBeNull();
      }
    }
  });
});

describe("los productos del armado", () => {
  /** Un producto guardado del cliente del sitio, poblado como lo busca `productosDelSitio`, con un cambio. */
  function producto(id: number, datos: Partial<Producto> = {}): Producto {
    return {
      id,
      nombre: `Perfume ${id}`,
      casa: "Velarde",
      descripcion: null,
      genero: "unisex",
      familia: "citrica",
      notas: { salida: "Lima", corazon: null, fondo: "" },
      presentaciones: [{ etiqueta: "100 ml", precio: { monto: 87300, desde: false, promocional: null, promocionHasta: null } }],
      imagen: { id: 1000 + id, url: `/api/medios/file/${id}.png`, textoAlternativo: `Frasco ${id}`, clienta: ID_DE_LA_CLIENTA },
      activo: true,
      deEjemplo: false,
      clienta: ID_DE_LA_CLIENTA,
      updatedAt: "2026-12-01T00:00:00.000Z",
      createdAt: "2026-12-01T00:00:00.000Z",
      ...datos,
    } as Producto;
  }

  function contexto(productos: Producto[], vistaPrevia = false) {
    return { ...CONTEXTO_DE_ARMADO, vistaPrevia, productos };
  }

  const ids = (lista: ReadonlyArray<{ id: number }>) => lista.map((elemento) => elemento.id);

  it("un producto sale con su género y su familia con etiqueta, sus notas y su foto", () => {
    expect(aProducto(producto(1), contexto([]))).toEqual({
      id: 1,
      nombre: "Perfume 1",
      casa: "Velarde",
      // La categoría es de comercios: fuera de ese molde llega nula (diseño del molde de comercios, 5.2).
      categoria: null,
      descripcion: null,
      genero: { clave: "unisex", etiqueta: "Unisex" },
      familia: { clave: "citrica", etiqueta: "Cítrica" },
      notasSimples: [],
      notas: { salida: "Lima", corazon: null, fondo: null },
      paraCuando: { momentos: [], estaciones: [], frase: null },
      presentaciones: [{ etiqueta: "100 ml", precio: { monto: 87300, desde: false, promocional: null, promocionHasta: null } }],
      numeroDeBotella: null,
      imagen: { url: "/api/medios/file/1.png", textoAlternativo: "Frasco 1" },
      imagenIlustrativa: false,
      imagenDePrueba: null,
      imagenDelDecant: null,
      imagenDelDecantIlustrativa: false,
      ancla: "velarde-perfume-1",
    });
  });

  it("el ancla del producto es la que trae el contexto, calculada con todos los perfumes del cliente; sin ella, la del propio perfume", () => {
    const delContexto = { ...contexto([]), anclas: new Map([[1, "velarde-perfume-1-1"]]) };

    expect(aProducto(producto(1), delContexto)?.ancla).toBe("velarde-perfume-1-1");
    expect(aProducto(producto(2), delContexto)?.ancla, "uno que el contexto no nombra").toBe("velarde-perfume-2");
    expect(aProducto(producto(1), contexto([]))?.ancla).toBe("velarde-perfume-1");
  });

  it("un producto sin género ni familia sale con los dos nulos: el vacío y lo no guardado son lo mismo", () => {
    for (const sin of [null, undefined, ""] as const) {
      const armado = aProducto(producto(1, { genero: sin as Producto["genero"], familia: sin as Producto["familia"] }), contexto([]));

      expect([armado?.genero, armado?.familia], String(sin)).toEqual([null, null]);
    }
  });

  it("las notas simples, el número de botella y la frase salen como se guardaron, y lo vacío sale nulo", () => {
    const cargado = aProducto(
      producto(1, { notasSimples: [{ nota: "ciruela" }, { nota: "cacao" }], numeroDeBotella: "B07", paraCuando: { frase: "Día · oficina" } }),
      contexto([]),
    );
    const vacio = aProducto(producto(1, { numeroDeBotella: "", paraCuando: { frase: "" } }), contexto([]));

    expect([cargado?.notasSimples, cargado?.numeroDeBotella, cargado?.paraCuando.frase]).toEqual([["ciruela", "cacao"], "B07", "Día · oficina"]);
    expect([vacio?.numeroDeBotella, vacio?.paraCuando.frase]).toEqual([null, null]);
  });

  it("los momentos y las estaciones salen con su etiqueta, en el orden del vocabulario, sin repetir y sin lo que no es del vocabulario", () => {
    const armado = aProducto(
      producto(1, { paraCuando: { momentos: ["noche", "dia", "noche"], estaciones: ["invierno", "verano", "otoño", "otono"] as never } }),
      contexto([]),
    );

    expect(armado?.paraCuando.momentos).toEqual([
      { clave: "dia", etiqueta: "Día" },
      { clave: "noche", etiqueta: "Noche" },
    ]);
    expect(armado?.paraCuando.estaciones).toEqual([
      { clave: "verano", etiqueta: "Verano" },
      { clave: "otono", etiqueta: "Otoño" },
      { clave: "invierno", etiqueta: "Invierno" },
    ]);
  });

  it("imagenIlustrativa es verdadero solo con la foto 1 poblada, del cliente y marcada", () => {
    const foto = (cambios: Record<string, unknown>) =>
      ({ id: 77, url: "/api/medios/file/77.png", textoAlternativo: "Frasco", clienta: ID_DE_LA_CLIENTA, ...cambios }) as Producto["imagen"];

    expect(aProducto(producto(1, { imagen: foto({ esIlustrativa: true }) }), contexto([]))?.imagenIlustrativa).toBe(true);
    expect(aProducto(producto(1, { imagen: foto({ esIlustrativa: false }) }), contexto([]))?.imagenIlustrativa).toBe(false);
    expect(aProducto(producto(1, { imagen: foto({}) }), contexto([]))?.imagenIlustrativa).toBe(false);
    // Sin la foto (silueta en la vista previa) no hay nada que marcar.
    expect(aProducto(producto(1, { imagen: null, deEjemplo: true }), contexto([], true))?.imagenIlustrativa).toBe(false);
  });

  describe("la foto del decant", () => {
    const decant = (cambios: Record<string, unknown> = {}) =>
      ({ id: 88, url: "/api/medios/file/88.png", textoAlternativo: "El decant solo", clienta: ID_DE_LA_CLIENTA, ...cambios }) as Producto["imagenDelDecant"];

    it("una foto real del cliente sale con su dirección y su texto, y sin marca de ilustrativa", () => {
      const armado = aProducto(producto(1, { imagenDelDecant: decant() }), contexto([]));

      expect(armado?.imagenDelDecant).toEqual({ url: "/api/medios/file/88.png", textoAlternativo: "El decant solo" });
      expect(armado?.imagenDelDecantIlustrativa).toBe(false);
    });

    it("una marcada como ilustrativa sale, con su marca: no es la foto de prueba", () => {
      const armado = aProducto(producto(1, { imagenDelDecant: decant({ esIlustrativa: true }) }), contexto([]));

      expect(armado?.imagenDelDecant).toEqual({ url: "/api/medios/file/88.png", textoAlternativo: "El decant solo" });
      expect(armado?.imagenDelDecantIlustrativa).toBe(true);
      // Y la marca de la foto del decant no es la de la foto 1.
      expect(armado?.imagenIlustrativa).toBe(false);
    });

    it("la marca de la foto 1 no pasa a la del decant", () => {
      const armado = aProducto(producto(1, { imagen: { id: 5, url: "/1.png", textoAlternativo: "Frasco", clienta: ID_DE_LA_CLIENTA, esIlustrativa: true } as Producto["imagen"], imagenDelDecant: decant() }), contexto([]));

      expect([armado?.imagenIlustrativa, armado?.imagenDelDecantIlustrativa]).toEqual([true, false]);
    });

    it("una de otro cliente, sin poblar, nula o sin nada, no sale: nunca una silueta, tampoco en la vista previa", () => {
      for (const vistaPrevia of [false, true]) {
        for (const imagenDelDecant of [decant({ clienta: OTRA_CLIENTA }), decant({ clienta: null }), 7, null, undefined]) {
          const armado = aProducto(producto(1, { imagenDelDecant: imagenDelDecant as Producto["imagenDelDecant"] }), contexto([], vistaPrevia));

          expect([armado?.imagenDelDecant, armado?.imagenDelDecantIlustrativa], `${JSON.stringify(imagenDelDecant)} ${vistaPrevia}`).toEqual([null, false]);
        }
      }
    });

    it("una de otro cliente no marca como ilustrativa, aunque lo esté", () => {
      const armado = aProducto(producto(1, { imagenDelDecant: decant({ clienta: OTRA_CLIENTA, esIlustrativa: true }) }), contexto([]));

      expect([armado?.imagenDelDecant, armado?.imagenDelDecantIlustrativa]).toEqual([null, false]);
    });

    it("sin la foto del decant el producto sale igual: no la pide para publicarse", () => {
      expect(aProducto(producto(1), contexto([]))).not.toBeNull();
    });
  });

  it("un producto de otro cliente no sale, aunque llegue en el contexto", () => {
    expect(aProducto(producto(1, { clienta: OTRA_CLIENTA }), contexto([]))).toBeNull();
    expect(aProducto(producto(1, { clienta: null }), contexto([]))).toBeNull();
    expect(aProducto(producto(1, { clienta: OTRA_CLIENTA }), contexto([], true))).toBeNull();
  });

  it("uno inactivo no sale, tampoco en la vista previa", () => {
    expect(aProducto(producto(1, { activo: false }), contexto([]))).toBeNull();
    expect(aProducto(producto(1, { activo: false }), contexto([], true))).toBeNull();
  });

  it("en lo publicado, uno de ejemplo o sin foto no sale; en la vista previa sí, con la foto nula si falta", () => {
    expect(aProducto(producto(1, { deEjemplo: true }), contexto([]))).toBeNull();
    expect(aProducto(producto(1, { imagen: null }), contexto([]))).toBeNull();
    expect(aProducto(producto(1, { deEjemplo: true, imagen: null }), contexto([], true))?.imagen).toBeNull();
  });

  it("una foto que se mudó a otro cliente no se sirve: en lo publicado el producto no sale y en la vista previa sale con silueta", () => {
    const mudada = producto(1, { imagen: { id: 9, url: "/x.png", textoAlternativo: "Ajena", clienta: OTRA_CLIENTA } as Producto["imagen"] });

    expect(aProducto(mudada, contexto([]))).toBeNull();
    expect(aProducto(mudada, contexto([], true))?.imagen).toBeNull();
  });

  it("una promoción vencida no llega: cada precio pasa por aPrecio con el instante del armado", () => {
    const conPromocion = (promocionHasta: string) =>
      producto(1, { presentaciones: [{ etiqueta: "100 ml", precio: { monto: 89900, desde: false, promocional: 76400, promocionHasta } }] });

    expect(aProducto(conPromocion("2026-12-01T00:00:00.000Z"), contexto([]))?.presentaciones[0]?.precio).toEqual({
      monto: 89900,
      desde: false,
      promocional: null,
      promocionHasta: null,
    });
    expect(aProducto(conPromocion("2027-01-31T00:00:00.000Z"), contexto([]))?.presentaciones[0]?.precio).toEqual({
      monto: 89900,
      desde: false,
      promocional: 76400,
      promocionHasta: "2027-01-31",
    });
  });

  it("un producto que el contrato no acepta no sale y no se lleva puesto al resto", () => {
    const roto = producto(2, { presentaciones: [] });
    const desconocido = producto(3, { genero: "otro" as Producto["genero"] });

    expect(ids(productosDelContexto(contexto([producto(1), roto, desconocido, producto(4)])))).toEqual([1, 4]);
  });

  it("el catálogo trae los del contexto en su orden, sin los que no pueden salir", () => {
    const productos = [producto(3), producto(1, { activo: false }), producto(2, { clienta: OTRA_CLIENTA }), producto(5)];

    expect(ids(productosDelContexto(contexto(productos)))).toEqual([3, 5]);
    expect(ids(productosDelContexto({ ...CONTEXTO_DE_ARMADO }))).toEqual([]);
  });

  it("los destacados salen en el orden elegido, sin repetir, sin lo que no es un id ni lo que no está, y hasta el máximo", () => {
    const disponibles = contexto([producto(1), producto(2), producto(3), producto(4), producto(5)]);

    expect(ids(productosElegidos([3, 1, 3, "abc", null, 99, { id: 2 }], disponibles, 4))).toEqual([3, 1, 2]);
    expect(ids(productosElegidos([5, 4, 3, 2, 1], disponibles, 4))).toEqual([5, 4, 3, 2]);
    expect(productosElegidos(undefined, disponibles, 4)).toEqual([]);
  });

  it("las promociones son las que tienen alguna vigente, en el orden del contexto y hasta 8", () => {
    const enPromocion = (id: number, promocionHasta: string | null = null) =>
      producto(id, {
        presentaciones: [
          { etiqueta: "50 ml", precio: { monto: 58700, desde: false, promocional: null, promocionHasta: null } },
          { etiqueta: "100 ml", precio: { monto: 87300, desde: false, promocional: 79900, promocionHasta } },
        ],
      });
    const productos = [producto(1), enPromocion(2), enPromocion(3, "2026-12-16T00:00:00.000Z"), ...[4, 5, 6, 7, 8, 9, 10, 11, 12].map((id) => enPromocion(id))];

    expect(ids(productosEnPromocion(contexto(productos)))).toEqual([2, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe("el catálogo extendido del armado (tarea 5 del sitio de decants)", () => {
  const SIN_MONTO = { etiqueta: "decant de 10 ml", precio: { monto: null, desde: false, promocional: null, promocionHasta: null } };
  const CON_MONTO = { etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false, promocional: null, promocionHasta: null } };

  function producto(id: number, presentaciones: Producto["presentaciones"]): Producto {
    return {
      id,
      nombre: `Perfume ${id}`,
      casa: "Velarde",
      genero: "unisex",
      familia: "citrica",
      presentaciones,
      imagen: { id: 1000 + id, url: `/api/medios/file/${id}.png`, textoAlternativo: `Frasco ${id}`, clienta: ID_DE_LA_CLIENTA },
      activo: true,
      deEjemplo: false,
      clienta: ID_DE_LA_CLIENTA,
      updatedAt: "2026-12-01T00:00:00.000Z",
      createdAt: "2026-12-01T00:00:00.000Z",
    } as Producto;
  }

  const TEXTOS = { todos: "Todos", verMas: "Ver más", sinResultados: "Nada.", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar", paraCuando: "Para cuándo", botella: "Botella {numero}", prueba: "El decant junto a la botella." };
  /** Los de la vitrina como los guarda un catálogo (cada uno distinto del de partida, así se ve que llega el guardado). */
  const TEXTOS_DE_LA_VITRINA_GUARDADOS = {
    verLaFicha: "Ver la ficha",
    presentacion: "Opción",
    piramide: "La pirámide",
    botellaEnUso: "La botella",
    salidaCuando: "al principio",
    corazonCuando: "después",
    fondoCuando: "al final",
    fuenteDeLaPiramide: "Según la casa.",
    botellaAyuda: "El número de la etiqueta.",
    mensajeQueSeAbre: "Se abre WhatsApp con este mensaje:",
    etiquetaLeyenda: "Así va el número.",
    contador: "Se ven {n} productos",
    contadorDeUno: "Se ve 1 producto",
  };
  const BLOQUE_DE_DESTACADOS = {
    id: "d1",
    blockType: "destacados",
    variante: "protagonista",
    titulo: "Elegidos",
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola, quiero {producto}.",
    productos: [],
    textos: { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" },
  } as unknown as Parameters<typeof aContratoDestacados>[0];

  function bloque(cambio: Record<string, unknown> = {}) {
    return {
      id: "c1",
      blockType: "catalogo",
      variante: "grilla",
      titulo: "Los perfumes",
      mostrarFiltros: true,
      accion: { tipo: "whatsapp", mensaje: null },
      mensajeDeConsulta: "Hola, quiero {producto}.",
      gruposDeFiltros: ["genero", "familia"],
      presentacionesSinPrecio: "aConsultar",
      textos: TEXTOS,
      ...cambio,
    } as unknown as Parameters<typeof aContratoCatalogo>[0];
  }

  const productos = [producto(1, [CON_MONTO, SIN_MONTO]), producto(2, [SIN_MONTO]), producto(3, [CON_MONTO])];

  it("con a consultar llegan todos los productos y todas las presentaciones, la que no tiene monto con el monto nulo", () => {
    const seccion = aContratoCatalogo(bloque(), { ...CONTEXTO_DE_ARMADO, productos });

    expect(seccion.productos.map((p) => p.id)).toEqual([1, 2, 3]);
    expect(seccion.productos[0]?.presentaciones.map((p) => p.precio.monto)).toEqual([6500, null]);
    expect(seccion.productos[1]?.presentaciones.map((p) => p.precio.monto)).toEqual([null]);
  });

  it("con ocultar, la presentación sin monto no llega y el producto sin ninguna con monto tampoco", () => {
    const seccion = aContratoCatalogo(bloque({ presentacionesSinPrecio: "ocultar" }), { ...CONTEXTO_DE_ARMADO, productos });

    expect(seccion.productos.map((p) => p.id)).toEqual([1, 3]);
    expect(seccion.productos[0]?.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("sin la opción guardada, llega como a consultar: es lo de siempre", () => {
    const seccion = aContratoCatalogo(bloque({ presentacionesSinPrecio: undefined }), { ...CONTEXTO_DE_ARMADO, productos });

    expect(seccion.productos.map((p) => p.id)).toEqual([1, 2, 3]);
  });

  it("los grupos llegan como se guardaron, en su orden, y la opción de presentaciones no viaja", () => {
    const seccion = aContratoCatalogo(bloque({ gruposDeFiltros: ["momento", "casa", "familia"] }), { ...CONTEXTO_DE_ARMADO, productos });

    expect(seccion.gruposDeFiltros).toEqual(["momento", "casa", "familia"]);
    expect(seccion).not.toHaveProperty("presentacionesSinPrecio");
  });

  it("sin grupos guardados o con uno que no existe, llegan género y familia como siempre", () => {
    expect(aContratoCatalogo(bloque({ gruposDeFiltros: [] }), CONTEXTO_DE_ARMADO).gruposDeFiltros).toEqual(["genero", "familia"]);
    expect(aContratoCatalogo(bloque({ gruposDeFiltros: ["casa", "color", "casa"] }), CONTEXTO_DE_ARMADO).gruposDeFiltros).toEqual(["casa"]);
  });

  it("el mínimo de los filtros es el de siempre sin molde y el del molde cuando lo declara", () => {
    expect(aContratoCatalogo(bloque(), CONTEXTO_DE_ARMADO).minimoParaFiltros).toBe(9);
    expect(aContratoCatalogo(bloque(), { ...CONTEXTO_DE_ARMADO, molde: "perfumes" }).minimoParaFiltros).toBe(9);
  });

  it("los tres textos nuevos llegan", () => {
    const { paraCuando, botella, prueba } = aContratoCatalogo(bloque(), CONTEXTO_DE_ARMADO).textos;

    expect({ paraCuando, botella, prueba }).toEqual({ paraCuando: "Para cuándo", botella: "Botella {numero}", prueba: "El decant junto a la botella." });
  });

  describe("según el molde (molde de comercios, diseño 5.2 y DP3)", () => {
    it("el catálogo de comercios manda Categoría y Marca y el prefijo #producto/", () => {
      const comercios = { ...CONTEXTO_DE_ARMADO, molde: "comercios" as const, productos };
      const seccion = aContratoCatalogo(bloque({ gruposDeFiltros: ["categoria", "casa"] }), comercios);

      expect(seccion.etiquetasDeLosFiltros).toEqual({ categoria: "Categoría", casa: "Marca" });
      expect(seccion.prefijoDeLaFicha).toBe("#producto/");
      // Solo las de los grupos de la sección, en su orden: un grupo guardado de cuando el sitio era de perfumes no trae su rótulo.
      expect(aContratoCatalogo(bloque({ gruposDeFiltros: ["casa"] }), comercios).etiquetasDeLosFiltros).toEqual({ casa: "Marca" });
      expect(aContratoCatalogo(bloque({ gruposDeFiltros: ["genero", "casa"] }), comercios).etiquetasDeLosFiltros).toEqual({ casa: "Marca" });
      expect(SeccionDeCatalogoSchema.safeParse(seccion).success).toBe(true);
    });

    it("en comercios los textos de perfume llegan vacíos", () => {
      const comercios = { ...CONTEXTO_DE_ARMADO, molde: "comercios" as const };
      const { textos } = aContratoCatalogo(bloque({ textos: { ...TEXTOS, ...TEXTOS_DE_LA_VITRINA_GUARDADOS } }), comercios);

      for (const clave of TEXTOS_DE_DATOS_DE_PERFUME) expect(textos[clave], clave).toBe("");
      // Los demás, los guardados.
      expect({ todos: textos.todos, consultar: textos.consultar, cerrar: textos.cerrar, verLaFicha: textos.verLaFicha, contador: textos.contador }).toEqual({
        todos: "Todos",
        consultar: "Consultar",
        cerrar: "Cerrar",
        verLaFicha: "Ver la ficha",
        contador: "Se ven {n} productos",
      });
      // Los destacados abren la misma ficha: sus capas también llegan vacías.
      const destacados = aContratoDestacados(BLOQUE_DE_DESTACADOS, comercios);
      expect(destacados.textos).toEqual({ consultar: "Consultar", salida: "", corazon: "", fondo: "", cerrar: "Cerrar" });
    });

    it("el catálogo de perfumes manda lo de hoy", () => {
      for (const molde of ["perfumes", "decants", undefined] as const) {
        const contexto = { ...CONTEXTO_DE_ARMADO, molde, productos };
        const seccion = aContratoCatalogo(bloque({ gruposDeFiltros: ["genero", "familia", "casa"], textos: { ...TEXTOS, ...TEXTOS_DE_LA_VITRINA_GUARDADOS } }), contexto);

        expect(seccion.etiquetasDeLosFiltros, String(molde)).toEqual({ genero: "Género", familia: "Familia olfativa", casa: "Casa" });
        expect(seccion.prefijoDeLaFicha, String(molde)).toBe("#perfume/");
        expect(seccion.textos, String(molde)).toEqual({ ...TEXTOS, ...TEXTOS_DE_LA_VITRINA_GUARDADOS });
        expect(aContratoDestacados(BLOQUE_DE_DESTACADOS, contexto).textos, String(molde)).toEqual({ consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" });
      }
    });
  });
});
