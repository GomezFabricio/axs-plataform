import { describe, expect, it } from "vitest";
import {
  AjustesSchema,
  ContenidoDeSitioSchema,
  ICONOS,
  SeccionSchema,
  TIPOS_DE_SECCION,
  VARIANTES,
  type ContenidoDeSitio,
} from "../src";
import { contenidoDeSabrina } from "../src/fixtures/contenidoDeSabrina";
import { sitioSabrina } from "../src/fixtures/sabrina";

const RAYA_LARGA = String.fromCharCode(0x2014);

/** Una copia profunda del contenido de referencia, para romper una cosa por vez. */
function copia(): ContenidoDeSitio {
  return structuredClone(contenidoDeSabrina);
}

/** Todo texto del documento, a cualquier profundidad (claves de objeto no cuentan). */
function textosDe(valor: unknown, encontrados: string[] = []): string[] {
  if (typeof valor === "string") encontrados.push(valor);
  else if (Array.isArray(valor)) for (const item of valor) textosDe(item, encontrados);
  else if (typeof valor === "object" && valor !== null) {
    for (const hijo of Object.values(valor)) textosDe(hijo, encontrados);
  }
  return encontrados;
}

function seccion<T extends string>(contenido: ContenidoDeSitio, tipo: T) {
  const encontrada = contenido.secciones.find((s) => s.tipo === tipo);
  if (!encontrada) throw new Error(`El contenido de referencia no tiene «${tipo}»`);
  return encontrada as Record<string, unknown>;
}

describe("contrato de sitios", () => {
  it("el contenido de referencia cumple el contrato", () => {
    const resultado = ContenidoDeSitioSchema.safeParse(contenidoDeSabrina);
    expect(resultado.success, JSON.stringify(resultado.error?.issues)).toBe(true);
  });

  it("un sitio sin dominio tiene la URL nula, y la URL no puede faltar", () => {
    const contenido = copia();
    expect(contenido.ajustes.urlDelSitio).toBe("https://sabrinabaez.com.ar");
    contenido.ajustes.urlDelSitio = null;
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);

    const { urlDelSitio: _urlDelSitio, ...sinUrl } = contenido.ajustes;
    expect(AjustesSchema.safeParse(sinUrl).success).toBe(false);
  });

  it("la URL del sitio es una dirección https:// que new URL puede leer, o nula", () => {
    for (const url of ["http://sabrinabaez.com.ar", "javascript:alert(1)", "sabrinabaez.com.ar", "https://", "https://mi sitio.com", ""]) {
      const contenido = copia();
      contenido.ajustes.urlDelSitio = url;
      expect(() => ContenidoDeSitioSchema.parse(contenido), url).toThrow();
    }
    const contenido = copia();
    contenido.ajustes.urlDelSitio = "https://otra-marca.com.ar/inicio";
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("las preguntas aceptan la variante abierta, con el mismo contenido que la plegada", () => {
    expect(VARIANTES.faq).toContain("abierta");
    const contenido = copia();
    seccion(contenido, "faq")["variante"] = "abierta";
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("«también organizo» acepta cualquier ícono de la lista y ninguno de fuera", () => {
    for (const icono of [ICONOS[0], ICONOS[Math.floor(ICONOS.length / 2)], ICONOS.at(-1)]) {
      const contenido = copia();
      const actividades = seccion(contenido, "sabrinaExperiencias")["tambienOrganizo"] as Array<Record<string, unknown>>;
      actividades[0]!["icono"] = icono;
      expect(ContenidoDeSitioSchema.safeParse(contenido).success, String(icono)).toBe(true);
    }

    const contenido = copia();
    const actividades = seccion(contenido, "sabrinaExperiencias")["tambienOrganizo"] as Array<Record<string, unknown>>;
    actividades[0]!["icono"] = "unicornio";
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("el contenido de referencia trae las 12 secciones de Sabrina, visibles, con su tipo como id", () => {
    expect(contenidoDeSabrina.secciones.map((s) => s.tipo)).toEqual([
      "sabrinaHero",
      "sobreMi",
      "proposito",
      "sabrinaPilares",
      "sabrinaReels",
      "sabrinaPack",
      "comoTrabajo",
      "sabrinaExperiencias",
      "testimonios",
      "marcas",
      "faq",
      "contacto",
    ]);
    expect(contenidoDeSabrina.secciones.map((s) => s.id)).toEqual(contenidoDeSabrina.secciones.map((s) => s.tipo));
    expect(contenidoDeSabrina.slug).toBe("sabrina");
  });

  it("el esquema de sección conoce todos los tipos del catálogo y de Sabrina", () => {
    const tiposDelEsquema = SeccionSchema.options.map((opcion) => opcion.shape.tipo.value);
    expect([...tiposDelEsquema].sort()).toEqual([...TIPOS_DE_SECCION].sort());
  });

  it("una variante desconocida falla en el borde", () => {
    const contenido = copia();
    seccion(contenido, "faq")["variante"] = "carrusel";
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("un tipo desconocido falla en el borde", () => {
    const contenido = copia();
    seccion(contenido, "faq")["tipo"] = "galeriaDeCatas";
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("un ícono fuera de la lista falla en el borde", () => {
    const contenido = copia();
    seccion(contenido, "proposito")["icono"] = "unicornio";
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("una paleta o un estilo fuera del catálogo fallan en el borde", () => {
    const conPaleta = copia();
    (conPaleta.ajustes as Record<string, unknown>)["paleta"] = "verdeMenta";
    expect(() => ContenidoDeSitioSchema.parse(conPaleta)).toThrow();

    const conEstilo = copia();
    (conEstilo.ajustes as Record<string, unknown>)["estiloDeAnimacion"] = "frenetico";
    expect(() => ContenidoDeSitioSchema.parse(conEstilo)).toThrow();
  });

  it("una acción de enlace que no es https:// falla", () => {
    for (const url of ["javascript:alert(1)", "http://x", "https://", ""]) {
      const contenido = copia();
      const reels = seccion(contenido, "sabrinaReels")["reels"] as Array<Record<string, unknown>>;
      reels[0]!["accion"] = { tipo: "enlace", url };
      expect(() => ContenidoDeSitioSchema.parse(contenido), url).toThrow();
    }
  });

  it("una acción de enlace https:// válida pasa", () => {
    const contenido = copia();
    const reels = seccion(contenido, "sabrinaReels")["reels"] as Array<Record<string, unknown>>;
    reels[0]!["accion"] = { tipo: "enlace", url: "https://instagram.com/otra" };
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("un reel puede no tener acción", () => {
    const contenido = copia();
    const reels = seccion(contenido, "sabrinaReels")["reels"] as Array<Record<string, unknown>>;
    reels[0]!["accion"] = null;
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("una acción cuyo destino no es un tipo de sección falla", () => {
    const contenido = copia();
    contenido.ajustes.cabecera.boton.accion = { tipo: "seccion", destino: "noExiste" } as never;
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("una acción de un tipo desconocido falla", () => {
    const contenido = copia();
    contenido.ajustes.cabecera.boton.accion = { tipo: "telefono", numero: "1" } as never;
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("un enlace del pie que no es https:// falla", () => {
    for (const url of ["javascript:alert(1)", "http://x"]) {
      const contenido = copia();
      contenido.ajustes.pie.enlaces[0]!.url = url;
      expect(() => ContenidoDeSitioSchema.parse(contenido), url).toThrow();
    }
  });

  it("un enlace del pie con un ícono fuera de la lista falla", () => {
    const contenido = copia();
    contenido.ajustes.pie.enlaces[0]!.icono = "unicornio" as never;
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("el pie puede no tener enlaces", () => {
    const contenido = copia();
    contenido.ajustes.pie.enlaces = [];
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("el botón flotante solo admite WhatsApp", () => {
    const contenido = copia();
    (contenido.ajustes.botonFlotante as Record<string, unknown>)["accion"] = { tipo: "enlace", url: "https://x.com" };
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
    contenido.ajustes.botonFlotante.accion = { tipo: "whatsapp", mensaje: "Hola" };
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
  });

  it("la portada necesita al menos una escena", () => {
    const contenido = copia();
    seccion(contenido, "sabrinaHero")["escenas"] = [];
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("la bandera es nula o lleva texto y una acción nula o válida", () => {
    const contenido = copia();
    expect(contenido.ajustes.bandera).toBeNull();
    contenido.ajustes.bandera = { texto: "Envío gratis hasta el viernes", accion: null };
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
    contenido.ajustes.bandera = { texto: "Pack", accion: { tipo: "seccion", destino: "sabrinaPack" } };
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
    contenido.ajustes.bandera = { texto: "Pack", accion: { tipo: "enlace", url: "http://x" } };
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("el pack acepta un botón o ninguno, y un pilar solo los tres lugares", () => {
    const contenido = copia();
    const pack = seccion(contenido, "sabrinaPack");
    expect(pack["boton"]).toBeNull();
    pack["boton"] = { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: null } };
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);

    const pilares = seccion(contenido, "sabrinaPilares")["pilares"] as Array<Record<string, unknown>>;
    pilares[0]!["lugar"] = "gigante";
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("los avisos son opcionales", () => {
    const contenido = copia();
    expect(ContenidoDeSitioSchema.safeParse({ ...contenido, avisos: ["Falta la foto"] }).success).toBe(true);
    expect(ContenidoDeSitioSchema.safeParse({ ...contenido, avisos: [1] }).success).toBe(false);
  });

  it("los ajustes exigen todos sus campos", () => {
    for (const campo of Object.keys(contenidoDeSabrina.ajustes)) {
      const ajustes = { ...contenidoDeSabrina.ajustes } as Record<string, unknown>;
      delete ajustes[campo];
      expect(AjustesSchema.safeParse(ajustes).success, campo).toBe(false);
    }
  });

  it("los textos de referencia no tienen em-dash", () => {
    const textos = textosDe(contenidoDeSabrina);
    expect(textos.length).toBeGreaterThan(100);
    for (const texto of textos) expect(texto.includes(RAYA_LARGA), texto).toBe(false);
  });

  it("el contenido de referencia tiene los mismos textos que el viejo", () => {
    // Se descartan los que ya no viajan: las redes sueltas de `config` (D36) y los dos colores,
    // que pasan a la paleta.
    const { instagram, tiktok, acento, acentoSuave, ...configQueSobrevive } = sitioSabrina.config;
    void [instagram, tiktok, acento, acentoSuave];
    const viejos = textosDe({ ...sitioSabrina, config: configQueSobrevive });
    const nuevos = new Set(textosDe(contenidoDeSabrina));
    const faltan = viejos.filter((texto) => !nuevos.has(texto));
    expect(faltan).toEqual([]);
  });

  it("los textos que hoy escribe el sitio están en el contenido de referencia", () => {
    const nuevos = textosDe(contenidoDeSabrina);
    for (const texto of [
      "Charlemos",
      "También organizo",
      "Tu nombre",
      "WhatsApp o email",
      "Contame un poco",
      "Enviar mensaje",
      "Gracias, te leo pronto",
      "Sabrina Báez · Creadora de comunidad en Formosa",
      "Formosa",
      "AR",
    ]) {
      expect(nuevos, texto).toContain(texto);
    }
  });
});
