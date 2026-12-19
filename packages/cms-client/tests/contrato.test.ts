import { describe, expect, it } from "vitest";
import {
  AjustesSchema,
  ContenidoDeSitioSchema,
  ICONOS,
  PrecioSchema,
  SeccionSchema,
  TIPOS_DE_CATALOGO,
  TIPOS_DE_SECCION,
  VARIANTES,
  type ContenidoDeSitio,
  type Seccion,
} from "../src";
import { contenidoDeSabrina } from "../src/fixtures/contenidoDeSabrina";
import {
  contenidoDeRocio,
  seccionesDeMuestra,
  seccionesMaximas,
  seccionesMinimas,
  seccionesSinFotos,
} from "../src/fixtures/marcaPersonal";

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

  it("los ajustes dicen el molde", () => {
    expect(contenidoDeSabrina.ajustes.molde).toBe("sabrina");
    expect(contenidoDeRocio.ajustes.molde).toBe("marcaPersonal");
    const contenido = copia();
    (contenido.ajustes as Record<string, unknown>)["molde"] = "moldeInventado";
    expect(() => ContenidoDeSitioSchema.parse(contenido)).toThrow();
  });

  it("el logo de la cabecera es una foto o nulo, y los textos de precios son tres textos", () => {
    expect(contenidoDeSabrina.ajustes.cabecera.logo).toBeNull();
    expect(contenidoDeSabrina.ajustes.textosDePrecios).toEqual({ desde: "", aConsultar: "", promocionHasta: "" });
    const contenido = copia();
    contenido.ajustes.cabecera.logo = { url: "/logo.png", textoAlternativo: "Rocío por el Norte" };
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(true);
    (contenido.ajustes.textosDePrecios as Record<string, unknown>)["desde"] = null;
    expect(ContenidoDeSitioSchema.safeParse(contenido).success).toBe(false);
    const sinElTextoDeLaFecha = copia();
    delete (sinElTextoDeLaFecha.ajustes.textosDePrecios as Record<string, unknown>)["promocionHasta"];
    expect(ContenidoDeSitioSchema.safeParse(sinElTextoDeLaFecha).success).toBe(false);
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

/** La sección de ese tipo en una de las colecciones de fixtures del molde, como `Seccion` para romperla. */
function deFixture(coleccion: Readonly<Record<string, Seccion>>, tipo: string): Record<string, unknown> {
  return structuredClone(coleccion[tipo]) as unknown as Record<string, unknown>;
}

describe("las secciones de catálogo del molde de marca personal", () => {
  it("cada sección nueva cumple su esquema con muestra, mínimo, máximo y sin fotos", () => {
    // Las seis nuevas y también las siete de catálogo que ya existían: el muestrario las dibuja a todas.
    const colecciones = { seccionesDeMuestra, seccionesMinimas, seccionesMaximas, seccionesSinFotos };
    for (const [nombre, coleccion] of Object.entries(colecciones)) {
      expect(Object.keys(coleccion).sort(), nombre).toEqual([...TIPOS_DE_CATALOGO].sort());
      for (const tipo of TIPOS_DE_CATALOGO) {
        const seccion = coleccion[tipo];
        expect(seccion.tipo, `${nombre}.${tipo}`).toBe(tipo);
        const resultado = SeccionSchema.safeParse(seccion);
        expect(resultado.success, `${nombre}.${tipo}: ${JSON.stringify(resultado.error?.issues)}`).toBe(true);
      }
    }
  });

  it("sin fotos, toda foto de una sección de catálogo es nula", () => {
    expect(deFixture(seccionesSinFotos, "portada")["imagen"]).toBeNull();
    expect(deFixture(seccionesSinFotos, "sobreMi")["imagen"]).toBeNull();
    for (const foto of deFixture(seccionesSinFotos, "galeria")["fotos"] as Array<Record<string, unknown>>) expect(foto["imagen"]).toBeNull();
    for (const pieza of deFixture(seccionesSinFotos, "contenidos")["piezas"] as Array<Record<string, unknown>>) expect(pieza["portada"]).toBeNull();
  });

  it("una sección de catálogo acepta una foto nula y una exclusiva no", () => {
    const sobreMi = { ...deFixture(seccionesDeMuestra, "sobreMi"), imagen: null };
    expect(SeccionSchema.safeParse(sobreMi).success).toBe(true);

    const pack = { ...(structuredClone(contenidoDeSabrina.secciones.find((s) => s.tipo === "sabrinaPack")) as Record<string, unknown>), imagen: null };
    expect(SeccionSchema.safeParse(pack).success).toBe(false);
  });

  it("una acción de contenidos solo puede ser un enlace https", () => {
    const conAccion = (accion: unknown) => {
      const contenidos = deFixture(seccionesDeMuestra, "contenidos");
      (contenidos["piezas"] as Array<Record<string, unknown>>)[0]!["accion"] = accion;
      return SeccionSchema.safeParse(contenidos).success;
    };
    expect(conAccion({ tipo: "enlace", url: "https://www.instagram.com/p/abc" })).toBe(true);
    expect(conAccion({ tipo: "enlace", url: "http://www.instagram.com/p/abc" })).toBe(false);
    expect(conAccion({ tipo: "enlace", url: "javascript:alert(1)" })).toBe(false);
    expect(conAccion({ tipo: "whatsapp", mensaje: null })).toBe(false);
    expect(conAccion({ tipo: "seccion", destino: "contacto" })).toBe(false);
    expect(conAccion(null)).toBe(false);
  });

  it("una red de contenidos es una de las cuatro", () => {
    const contenidos = deFixture(seccionesDeMuestra, "contenidos");
    (contenidos["piezas"] as Array<Record<string, unknown>>)[0]!["red"] = "otra";
    expect(SeccionSchema.safeParse(contenidos).success).toBe(true);
    (contenidos["piezas"] as Array<Record<string, unknown>>)[0]!["red"] = "twitch";
    expect(SeccionSchema.safeParse(contenidos).success).toBe(false);
  });

  it("un precio sin monto es a consultar", () => {
    const sinPromocion = { promocional: null, promocionHasta: null };
    expect(PrecioSchema.safeParse({ monto: null, desde: false, ...sinPromocion }).success).toBe(true);
    expect(PrecioSchema.safeParse({ monto: 85000, desde: true, ...sinPromocion }).success).toBe(true);
    expect(PrecioSchema.safeParse({ monto: 0, desde: false, ...sinPromocion }).success).toBe(false);
    expect(PrecioSchema.safeParse({ monto: 1.5, desde: false, ...sinPromocion }).success).toBe(false);
    expect(PrecioSchema.safeParse({ monto: -100, desde: false, ...sinPromocion }).success).toBe(false);
    expect(PrecioSchema.safeParse({ monto: null }).success).toBe(false);
    // Una propuesta puede ir sin precio.
    const propuestas = deFixture(seccionesDeMuestra, "propuestas");
    (propuestas["propuestas"] as Array<Record<string, unknown>>)[0]!["precio"] = null;
    expect(SeccionSchema.safeParse(propuestas).success).toBe(true);
  });

  it("un precio con promoción lleva el monto de promoción y el día en que vence, como AAAA-MM-DD", () => {
    const base = { monto: 85000, desde: false };
    expect(PrecioSchema.safeParse({ ...base, promocional: 68000, promocionHasta: "2027-01-31" }).success).toBe(true);
    // Sin fecha, la promoción vale hasta que el cliente la quite.
    expect(PrecioSchema.safeParse({ ...base, promocional: 68000, promocionHasta: null }).success).toBe(true);
    expect(PrecioSchema.safeParse({ ...base, promocional: 0, promocionHasta: null }).success).toBe(false);
    expect(PrecioSchema.safeParse({ ...base, promocional: 67999.5, promocionHasta: null }).success).toBe(false);
    expect(PrecioSchema.safeParse({ ...base, promocional: -5, promocionHasta: null }).success).toBe(false);
    expect(PrecioSchema.safeParse({ ...base, promocionHasta: null }).success).toBe(false);
    expect(PrecioSchema.safeParse({ ...base, promocional: null }).success).toBe(false);
    // El día es de calendario: ni un instante ni una fecha que no existe ni otro orden.
    for (const dia of ["2027-01-31T00:00:00.000Z", "2027-02-30", "31/01/2027", "2027-1-31", ""]) {
      expect(PrecioSchema.safeParse({ ...base, promocional: 68000, promocionHasta: dia }).success, dia).toBe(false);
    }
  });

  it("los enlaces pueden ir sin título", () => {
    const enlaces = { ...deFixture(seccionesDeMuestra, "enlaces"), titulo: null, bajada: null };
    expect(SeccionSchema.safeParse(enlaces).success).toBe(true);
    // El título de las propuestas y el de los contenidos, en cambio, no son opcionales.
    expect(SeccionSchema.safeParse({ ...deFixture(seccionesDeMuestra, "propuestas"), titulo: null }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...deFixture(seccionesDeMuestra, "contenidos"), titulo: null }).success).toBe(false);
  });

  it("los íconos de las secciones nuevas son de la lista; el de una cifra puede faltar", () => {
    const enlaces = deFixture(seccionesDeMuestra, "enlaces");
    (enlaces["enlaces"] as Array<Record<string, unknown>>)[0]!["icono"] = "unicornio";
    expect(SeccionSchema.safeParse(enlaces).success).toBe(false);

    const cifras = deFixture(seccionesDeMuestra, "cifras");
    (cifras["cifras"] as Array<Record<string, unknown>>)[0]!["icono"] = null;
    expect(SeccionSchema.safeParse(cifras).success).toBe(true);
  });

  it("el sitio de muestra cumple el contrato y es de marca personal", () => {
    const resultado = ContenidoDeSitioSchema.safeParse(contenidoDeRocio);
    expect(resultado.success, JSON.stringify(resultado.error?.issues)).toBe(true);
    expect(contenidoDeRocio.slug).toBe("rocio-villalba");
    expect(contenidoDeRocio.ajustes.paleta).toBe("lapacho");
    expect(contenidoDeRocio.ajustes.cabecera.logo).toBeNull();
  });

  it("los fixtures no tienen em-dash", () => {
    const textos = textosDe([seccionesDeMuestra, seccionesMinimas, seccionesMaximas, seccionesSinFotos, contenidoDeRocio]);
    expect(textos.length).toBeGreaterThan(100);
    for (const texto of textos) expect(texto.includes(RAYA_LARGA), texto).toBe(false);
  });
});
