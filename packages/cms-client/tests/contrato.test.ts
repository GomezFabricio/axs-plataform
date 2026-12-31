import { describe, expect, it } from "vitest";
import {
  AjustesSchema,
  ContenidoDeSitioSchema,
  ETIQUETAS_DE_LOS_FILTROS,
  ICONOS,
  PrecioSchema,
  ProductoSchema,
  SeccionDeCatalogoSchema,
  SeccionDePortadaSchema,
  SeccionSchema,
  TEXTOS_DE_PARTIDA_DE_LA_PASARELA,
  TEXTOS_DE_PARTIDA_DE_LA_PORTADA,
  TIPOS_DE_SECCION,
  VARIANTES,
  esSlugDeSubdominio,
  PLANTILLAS,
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
  TIPOS_CON_FIXTURE_DE_MARCA_PERSONAL,
} from "../src/fixtures/marcaPersonal";
import {
  contenidoDeAcosta,
  PRODUCTOS_DE_DEMOSTRACION,
  TIPOS_CON_FIXTURE_DE_PERFUMES,
  seccionesDeMuestraDePerfumes,
  seccionesMaximasDePerfumes,
  seccionesMinimasDePerfumes,
  seccionesSinFotosDePerfumes,
} from "../src/fixtures/perfumes";
import {
  PRODUCTOS_DE_DECANTS,
  TIPOS_CON_FIXTURE_DE_DECANTS,
  seccionesDeMuestraDeDecants,
  seccionesMaximasDeDecants,
  contenidoDeDecants,
  seccionesMinimasDeDecants,
  seccionesSinFotosDeDecants,
} from "../src/fixtures/decants";
import * as fixtures from "../src/fixtures";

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

/** Los textos a reemplazar de una plantilla (los marcados con `reemplazar`), sin los marcadores puestos. */
function textosAReemplazarDe(valor: unknown, encontrados: string[] = []): string[] {
  if (typeof valor !== "object" || valor === null) return encontrados;
  if (!Array.isArray(valor) && typeof (valor as { aReemplazar?: unknown }).aReemplazar === "string") {
    encontrados.push((valor as { aReemplazar: string }).aReemplazar);
    return encontrados;
  }
  for (const hijo of Object.values(valor)) textosAReemplazarDe(hijo, encontrados);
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

  it("un contenido de antes de los moldes (sin el logo de la cabecera ni los textos de precios) se lee con sus valores vacíos", () => {
    // P12 de la revisión final: un sitio con contenido en caché de antes del despliegue respondía 500. El molde sí es obligatorio:
    // no hay uno que valga por omisión, y por eso el CMS se despliega primero (README de la aplicación genérica, «Despliegue»).
    const contenido = copia() as unknown as { ajustes: Record<string, unknown> & { cabecera: Record<string, unknown> } };
    delete contenido.ajustes["textosDePrecios"];
    delete contenido.ajustes.cabecera["logo"];

    const leido = ContenidoDeSitioSchema.parse(contenido);
    expect(leido.ajustes.cabecera.logo).toBeNull();
    expect(leido.ajustes.textosDePrecios).toEqual({ desde: "", aConsultar: "", promocionHasta: "" });
    const { molde: _molde, ...sinMolde } = copia().ajustes;
    expect(AjustesSchema.safeParse(sinMolde).success).toBe(false);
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

  it("las advertencias son opcionales y son una lista de textos, aparte de los avisos", () => {
    const contenido = copia();
    expect(ContenidoDeSitioSchema.parse(contenido).advertencias).toBeUndefined();
    expect(ContenidoDeSitioSchema.parse({ ...contenido, advertencias: ["Sin suscripción"] }).advertencias).toEqual(["Sin suscripción"]);
    expect(ContenidoDeSitioSchema.safeParse({ ...contenido, advertencias: [1] }).success).toBe(false);
  });

  it("los avisos son opcionales", () => {
    const contenido = copia();
    expect(ContenidoDeSitioSchema.safeParse({ ...contenido, avisos: ["Falta la foto"] }).success).toBe(true);
    expect(ContenidoDeSitioSchema.safeParse({ ...contenido, avisos: [1] }).success).toBe(false);
  });

  it("los ajustes exigen todos sus campos, menos los textos de precios y de fotos, que sin el campo quedan vacíos (P12)", () => {
    for (const campo of Object.keys(contenidoDeSabrina.ajustes).filter((campo) => campo !== "textosDePrecios" && campo !== "textosDeFotos")) {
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
      expect(Object.keys(coleccion).sort(), nombre).toEqual([...TIPOS_CON_FIXTURE_DE_MARCA_PERSONAL].sort());
      for (const tipo of TIPOS_CON_FIXTURE_DE_MARCA_PERSONAL) {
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

  it("los enlaces traen siempre la foto de la variante conFoto: un medio o nada (DP13)", () => {
    const enlaces = structuredClone(seccionesDeMuestra.enlaces);
    expect(enlaces.imagen).toBeNull();
    const imagen = { url: "/muestrario/foto-1.png", textoAlternativo: "Una foto" };
    expect(SeccionSchema.safeParse({ ...enlaces, variante: "conFoto", imagen }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...enlaces, variante: "conFoto", imagen: null }).success, "silueta de la vista previa").toBe(true);
    expect(SeccionSchema.safeParse({ ...enlaces, imagen: "foto.png" }).success).toBe(false);
    const { imagen: _imagen, ...sinLaClave } = enlaces;
    expect(SeccionSchema.safeParse(sinLaClave).success, "sin la clave").toBe(false);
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

describe("las secciones de productos del molde de perfumes", () => {
  const COLECCIONES = {
    seccionesDeMuestraDePerfumes,
    seccionesMinimasDePerfumes,
    seccionesMaximasDePerfumes,
    seccionesSinFotosDePerfumes,
  };

  it("cada sección cumple su esquema con muestra, mínimo, máximo y sin fotos", () => {
    expect([...TIPOS_CON_FIXTURE_DE_PERFUMES]).toEqual([
      "catalogo",
      "destacados",
      "promociones",
      "local",
      "portada",
      "sobreMi",
      "galeria",
      "testimonios",
      "comoTrabajo",
      "marcas",
      "proposito",
      "faq",
      "contacto",
      "enlaces",
    ]);
    for (const [nombre, coleccion] of Object.entries(COLECCIONES)) {
      expect(Object.keys(coleccion).sort(), nombre).toEqual([...TIPOS_CON_FIXTURE_DE_PERFUMES].sort());
      for (const tipo of TIPOS_CON_FIXTURE_DE_PERFUMES) {
        const seccion = coleccion[tipo];
        expect(seccion.tipo, `${nombre}.${tipo}`).toBe(tipo);
        const resultado = SeccionSchema.safeParse(seccion);
        expect(resultado.success, `${nombre}.${tipo}: ${JSON.stringify(resultado.error?.issues)}`).toBe(true);
      }
    }
  });

  it("los fixtures de perfumes salen del barril con su sufijo, sin pisar los de marca personal", () => {
    expect(fixtures.seccionesDeMuestra).toBe(seccionesDeMuestra);
    expect(fixtures.seccionesDeMuestraDePerfumes).toBe(seccionesDeMuestraDePerfumes);
    expect(fixtures.seccionesMinimasDePerfumes).toBe(seccionesMinimasDePerfumes);
    expect(fixtures.seccionesMaximasDePerfumes).toBe(seccionesMaximasDePerfumes);
    expect(fixtures.seccionesSinFotosDePerfumes).toBe(seccionesSinFotosDePerfumes);
    expect(fixtures.PRODUCTOS_DE_DEMOSTRACION).toBe(PRODUCTOS_DE_DEMOSTRACION);
  });

  it("sin fotos, la foto de cada producto y la del local son nulas", () => {
    const sinFotos = seccionesSinFotosDePerfumes;
    const productos = [...sinFotos.catalogo.productos, ...sinFotos.destacados.productos, ...sinFotos.promociones.productos];
    expect(productos.length).toBeGreaterThan(0);
    for (const producto of productos) expect(producto.imagen, producto.nombre).toBeNull();
    expect(sinFotos.local.imagen).toBeNull();
  });

  it("un producto lleva su género y su familia con la etiqueta, y de una a seis presentaciones", () => {
    const producto = structuredClone(seccionesDeMuestraDePerfumes.catalogo.productos[0]!);
    expect(ProductoSchema.safeParse(producto).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, genero: { clave: "otro", etiqueta: "Otro" } }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, familia: "floral" }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, presentaciones: [] }).success).toBe(false);
    const presentacion = producto.presentaciones[0]!;
    expect(ProductoSchema.safeParse({ ...producto, presentaciones: Array(7).fill(presentacion) }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, imagen: null }).success).toBe(true);
  });

  it("un producto trae siempre las claves de decants, y el género y la familia pueden ser nulos", () => {
    const producto = structuredClone(seccionesDeMuestraDePerfumes.catalogo.productos[0]!);
    expect(producto.notasSimples).toEqual([]);
    expect(producto.paraCuando).toEqual({ momentos: [], estaciones: [], frase: null });
    expect(producto.numeroDeBotella).toBeNull();
    expect(producto.imagenIlustrativa).toBe(false);
    expect(producto.imagenDePrueba).toBeNull();
    expect(producto.imagenDelDecant).toBeNull();
    expect(producto.imagenDelDecantIlustrativa).toBe(false);

    expect(ProductoSchema.safeParse({ ...producto, genero: null, familia: null }).success).toBe(true);
    // Siempre presentes: sin la clave, el contrato la rechaza.
    for (const clave of ["notasSimples", "paraCuando", "numeroDeBotella", "imagenIlustrativa", "imagenDePrueba", "imagenDelDecant", "imagenDelDecantIlustrativa"] as const) {
      const sinLaClave: Record<string, unknown> = { ...producto };
      delete sinLaClave[clave];
      expect(ProductoSchema.safeParse(sinLaClave).success, clave).toBe(false);
    }
  });

  it("las notas simples son hasta tres, las claves de para cuándo son las del vocabulario y la foto de prueba es un medio o nada", () => {
    const producto = structuredClone(seccionesDeMuestraDePerfumes.catalogo.productos[0]!);
    expect(ProductoSchema.safeParse({ ...producto, notasSimples: ["ciruela", "cacao", "vainilla"] }).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, notasSimples: ["ciruela", "cacao", "vainilla", "ámbar"] }).success).toBe(false);
    const paraCuando = {
      momentos: [{ clave: "dia", etiqueta: "Día" }],
      estaciones: [{ clave: "otono", etiqueta: "Otoño" }],
      frase: "Día · oficina",
    };
    expect(ProductoSchema.safeParse({ ...producto, paraCuando }).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, paraCuando: { ...paraCuando, momentos: [{ clave: "tarde", etiqueta: "Tarde" }] } }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, paraCuando: { ...paraCuando, estaciones: [{ clave: "otoño", etiqueta: "Otoño" }] } }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, numeroDeBotella: "B07" }).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, imagenDePrueba: { url: "/p.webp", textoAlternativo: "El decant junto a la botella" } }).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, imagenDePrueba: "/p.webp" }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, imagenIlustrativa: "si" }).success).toBe(false);
  });

  it("un producto trae siempre su ancla, no vacía, y las de los de demostración son únicas", () => {
    const producto = structuredClone(seccionesDeMuestraDePerfumes.catalogo.productos[0]!);
    expect(ProductoSchema.safeParse(producto).success).toBe(true);
    expect(producto.ancla).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const { ancla: _ancla, ...sinAncla } = producto;
    expect(ProductoSchema.safeParse(sinAncla).success, "sin la clave").toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, ancla: "" }).success, "vacía").toBe(false);
    const anclas = seccionesDeMuestraDePerfumes.catalogo.productos.map((entregado) => entregado.ancla);
    expect(new Set(anclas).size).toBe(anclas.length);
    expect(anclas.length).toBe(PRODUCTOS_DE_DEMOSTRACION.length);
  });

  it("la foto del decant es un medio o nada, y su marca es un booleano", () => {
    const producto = structuredClone(seccionesDeMuestraDePerfumes.catalogo.productos[0]!);
    expect(ProductoSchema.safeParse({ ...producto, imagenDelDecant: { url: "/d.webp", textoAlternativo: "El decant solo" }, imagenDelDecantIlustrativa: true }).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, imagenDelDecant: null, imagenDelDecantIlustrativa: false }).success).toBe(true);
    expect(ProductoSchema.safeParse({ ...producto, imagenDelDecant: "/d.webp" }).success).toBe(false);
    expect(ProductoSchema.safeParse({ ...producto, imagenDelDecantIlustrativa: "si" }).success).toBe(false);
  });

  it("la portada trae siempre el énfasis, el giro y sus tres textos (sin leyenda), nulos o de partida en una portada común", () => {
    const portada = structuredClone(seccionesDeMuestra.portada);
    expect(portada.enfasis).toBeNull();
    expect(portada.giro).toBeNull();
    expect(portada.textos).toEqual({ pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" });
    expect(Object.keys(SeccionDePortadaSchema.shape.textos.shape).sort()).toEqual(["pausar", "seguir", "verElGiro"]);
    expect(TEXTOS_DE_PARTIDA_DE_LA_PORTADA).toEqual(portada.textos);

    expect(SeccionSchema.safeParse(portada).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...portada, enfasis: "Formosa" }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...portada, giro: { producto: seccionesDeMuestraDePerfumes.catalogo.productos[0], material: "clave" } }).success).toBe(true);
    // Siempre presentes: sin la clave, el contrato la rechaza; el giro lleva el producto entero y su material.
    for (const clave of ["enfasis", "giro", "textos"] as const) {
      const sinLaClave: Record<string, unknown> = { ...portada };
      delete sinLaClave[clave];
      expect(SeccionSchema.safeParse(sinLaClave).success, clave).toBe(false);
    }
    expect(SeccionSchema.safeParse({ ...portada, giro: { producto: null, material: "clave" } }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...portada, giro: { producto: seccionesDeMuestraDePerfumes.catalogo.productos[0] } }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...portada, textos: { pausar: "Pausar", seguir: "Seguir" } }).success).toBe(false);
  });

  it("el catálogo trae siempre los grupos de sus filtros y el mínimo, y de uno a tres grupos de los cinco", () => {
    const catalogo = structuredClone(seccionesDeMuestraDePerfumes.catalogo);
    expect(catalogo.gruposDeFiltros).toEqual(["genero", "familia"]);
    expect(catalogo.minimoParaFiltros).toBe(9);

    for (const grupos of [["casa"], ["momento", "estacion", "casa"], ["genero", "familia", "casa"]]) {
      expect(SeccionSchema.safeParse({ ...catalogo, gruposDeFiltros: grupos }).success, grupos.join()).toBe(true);
    }
    for (const grupos of [[], ["genero", "familia", "casa", "momento"], ["color"]]) {
      expect(SeccionSchema.safeParse({ ...catalogo, gruposDeFiltros: grupos }).success, grupos.join()).toBe(false);
    }
    for (const clave of ["gruposDeFiltros", "minimoParaFiltros"] as const) {
      const sinLaClave: Record<string, unknown> = { ...catalogo };
      delete sinLaClave[clave];
      expect(SeccionSchema.safeParse(sinLaClave).success, clave).toBe(false);
    }
    expect(SeccionSchema.safeParse({ ...catalogo, minimoParaFiltros: 1 }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...catalogo, minimoParaFiltros: 6 }).success).toBe(true);
  });

  it("el catálogo trae los tres textos nuevos, y el de las fotos ilustrativas está en los ajustes y sin el campo queda vacío", () => {
    const catalogo = structuredClone(seccionesDeMuestraDePerfumes.catalogo);
    expect(catalogo.textos.paraCuando).toBe("Para cuándo");
    expect(catalogo.textos.botella).toBe("Botella {numero}");
    expect(catalogo.textos.prueba).toBe("El decant junto a la botella de la que sale.");
    for (const clave of ["paraCuando", "botella", "prueba"] as const) {
      const textos: Record<string, unknown> = { ...catalogo.textos };
      delete textos[clave];
      expect(SeccionSchema.safeParse({ ...catalogo, textos }).success, clave).toBe(false);
    }

    expect(contenidoDeSabrina.ajustes.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    expect(contenidoDeAcosta.ajustes.textosDeFotos).toEqual({
      ilustrativa: "Imagen ilustrativa",
      ilustrativaDetalle: "Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.",
    });
    const sinElCampo: Record<string, unknown> = { ...contenidoDeAcosta.ajustes };
    delete sinElCampo["textosDeFotos"];
    expect(AjustesSchema.parse(sinElCampo).textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    expect(AjustesSchema.safeParse({ ...contenidoDeAcosta.ajustes, textosDeFotos: { ilustrativa: "Ilustrativa" } }).success).toBe(false);
  });

  it("el catálogo trae siempre la ayuda: nula o con su título, su texto y su botón, y a medias no pasa (DP13)", () => {
    const catalogo = structuredClone(seccionesDeMuestraDePerfumes.catalogo);
    expect(catalogo.ayuda).toBeNull();
    const ayuda = { titulo: "¿No sabés por cuál empezar?", texto: "Contanos para cuándo lo querés.", boton: "Escribinos" };
    expect(SeccionSchema.safeParse({ ...catalogo, ayuda }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...catalogo, ayuda: { titulo: ayuda.titulo, texto: ayuda.texto } }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...catalogo, ayuda: { ...ayuda, boton: null } }).success).toBe(false);
    const { ayuda: _ayuda, ...sinLaClave } = catalogo;
    expect(SeccionSchema.safeParse(sinLaClave).success, "sin la clave").toBe(false);
  });

  it("el catálogo trae los trece textos de la vitrina con el de partida, y sin alguno no pasa; la fuente y la leyenda pueden ir vacías (DP13)", () => {
    const catalogo = structuredClone(seccionesDeMuestraDePerfumes.catalogo);
    const nuevos = ["verLaFicha", "presentacion", "piramide", "botellaEnUso", "salidaCuando", "corazonCuando", "fondoCuando", "fuenteDeLaPiramide", "botellaAyuda", "mensajeQueSeAbre", "etiquetaLeyenda", "contador", "contadorDeUno"] as const;
    expect(nuevos.map((clave) => catalogo.textos[clave])).toEqual([
      "Ver la ficha",
      "Presentación",
      "Pirámide olfativa",
      "Botella en uso",
      "lo primero que olés",
      "cuando se asienta",
      "lo que queda en la piel",
      "Pirámide según Fragrantica.",
      "Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.",
      "Se abre WhatsApp con este mensaje:",
      "Así va el número en la etiqueta de tu decant.",
      "Se ven {n} perfumes",
      "Se ve 1 perfume",
    ]);
    for (const clave of nuevos) {
      const textos: Record<string, unknown> = { ...catalogo.textos };
      delete textos[clave];
      expect(SeccionSchema.safeParse({ ...catalogo, textos }).success, clave).toBe(false);
    }
    expect(SeccionSchema.safeParse({ ...catalogo, textos: { ...catalogo.textos, fuenteDeLaPiramide: "", etiquetaLeyenda: "" } }).success).toBe(true);
  });

  it("unas promociones sin productos cumplen el contrato: la sección no se dibuja, no se cae", () => {
    expect(SeccionSchema.safeParse({ ...structuredClone(seccionesDeMuestraDePerfumes.promociones), productos: [] }).success).toBe(true);
  });

  it("los textos del catálogo (con los tres de decants) y de los destacados traen el de cerrar la ficha; los de las promociones, el de consultar", () => {
    expect(Object.keys(seccionesDeMuestraDePerfumes.catalogo.textos).sort()).toEqual(
      [
        "botella", "botellaAyuda", "botellaEnUso", "cerrar", "consultar", "contador", "contadorDeUno", "corazon", "corazonCuando", "etiquetaLeyenda", "fondo", "fondoCuando",
        "fuenteDeLaPiramide", "mensajeQueSeAbre", "paraCuando", "piramide", "presentacion", "prueba", "salida", "salidaCuando",
        "sinResultados", "todos", "verLaFicha", "verMas",
      ],
    );
    expect(Object.keys(seccionesDeMuestraDePerfumes.destacados.textos).sort()).toEqual(["cerrar", "consultar", "corazon", "fondo", "salida"]);
    expect(Object.keys(seccionesDeMuestraDePerfumes.promociones.textos)).toEqual(["consultar"]);
  });

  it("los productos de demostración son los 18 de la sección 11 del diseño, con sus precios", () => {
    const resumen = PRODUCTOS_DE_DEMOSTRACION.map((producto) => [
      producto.nombre,
      producto.casa,
      producto.genero.clave,
      producto.familia.clave,
      producto.presentaciones.map(({ etiqueta, precio }) => [etiqueta, precio.monto, precio.promocional, precio.promocionHasta]),
    ]);
    expect(resumen).toEqual([
      ["Ámbar Zarqa", "Dar Al Rimal", "unisex", "oriental", [["100 ml", 82400, null, null], ["Decant 10 ml", 10900, null, null]]],
      ["Midad Noir", "Dar Al Rimal", "masculino", "amaderada", [["100 ml", 89900, 76400, "2027-01-31"], ["Decant 10 ml", 11700, null, null]]],
      ["Ward Saffron", "Dar Al Rimal", "femenino", "oriental", [["100 ml", 79300, null, null]]],
      ["Oud Sahili", "Dar Al Rimal", "unisex", "amaderada", [["100 ml", 96400, null, null], ["Decant 5 ml", 6200, null, null]]],
      ["Sahra Blanc", "Dar Al Rimal", "femenino", "floral", [["100 ml", 74900, null, null]]],
      ["Bakhoor Rouge", "Dar Al Rimal", "unisex", "gourmand", [["100 ml", 91800, null, null], ["Decant 10 ml", 12300, null, null]]],
      ["Velarde 17", "Velarde", "unisex", "citrica", [["50 ml", 58700, null, null], ["100 ml", 87300, null, null]]],
      ["Patio de Azahar", "Velarde", "femenino", "floral", [["50 ml", 61200, null, null], ["100 ml", 92600, null, null]]],
      ["Tabaco Criollo", "Velarde", "masculino", "gourmand", [["100 ml", 94100, null, null]]],
      ["Brisa de Junio", "Velarde", "masculino", "acuatica", [["100 ml", 83500, 71900, null]]],
      ["Flor de Mburucuyá", "Velarde", "femenino", "frutal", [["50 ml", 57400, null, null]]],
      ["Lapacho", "Atelier Pirané", "femenino", "floral", [["50 ml", 112500, null, null]]],
      ["Monte Adentro", "Atelier Pirané", "unisex", "amaderada", [["50 ml", 118900, null, null]]],
      ["Estero", "Atelier Pirané", "unisex", "aromatica", [["50 ml", 109700, null, null]]],
      ["Algarrobo", "Atelier Pirané", "unisex", "chipre", [["50 ml", 115200, null, null]]],
      ["Nordeste Fresh", "Nordeste", "masculino", "citrica", [["100 ml", 24600, null, null]]],
      ["Nordeste Rosé", "Nordeste", "femenino", "frutal", [["100 ml", 26300, 21900, "2027-02-15"]]],
      ["Nordeste Sport", "Nordeste", "masculino", "aromatica", [["100 ml", 23900, null, null]]],
    ]);
  });

  it("cada producto de demostración tiene un slug único que es una etiqueta de subdominio", () => {
    // `fotoDeProducto` vuelve a la foto de prueba en silencio si el slug no es una etiqueta: uno con tilde nunca tomaría la
    // foto fija del producto (M2, D42).
    const slugs = PRODUCTOS_DE_DEMOSTRACION.map((producto) => producto.slug);
    expect(slugs).toHaveLength(18);
    for (const slug of slugs) expect(esSlugDeSubdominio(slug), slug).toBe(true);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(PRODUCTOS_DE_DEMOSTRACION.find((producto) => producto.nombre === "Nordeste Rosé")?.slug).toBe("nordeste-rose");
  });

  it("cada producto de demostración tiene notas y descripción", () => {
    for (const producto of PRODUCTOS_DE_DEMOSTRACION) {
      expect(producto.descripcion, producto.nombre).toBeTruthy();
      expect([producto.notas.salida, producto.notas.corazon, producto.notas.fondo].every(Boolean), producto.nombre).toBe(true);
    }
  });

  it("las promociones de muestra son las de los productos con una promoción, y los destacados, hasta cuatro", () => {
    const enPromocion = PRODUCTOS_DE_DEMOSTRACION.filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null)).map(
      (producto) => producto.nombre,
    );
    expect(seccionesDeMuestraDePerfumes.promociones.productos.map((producto) => producto.nombre)).toEqual(enPromocion);
    expect(seccionesMaximasDePerfumes.destacados.productos).toHaveLength(4);
    expect(seccionesMaximasDePerfumes.promociones.productos).toHaveLength(8);
    for (const producto of seccionesMaximasDePerfumes.promociones.productos) {
      expect(producto.presentaciones.some(({ precio }) => precio.promocional !== null), producto.nombre).toBe(true);
    }
  });

  it("el sitio de muestra de perfumes cumple el contrato, con el molde de perfumes, su paleta y sus seis secciones", () => {
    const resultado = ContenidoDeSitioSchema.safeParse(contenidoDeAcosta);
    expect(resultado.success, JSON.stringify(resultado.error?.issues)).toBe(true);
    expect(contenidoDeAcosta.slug).toBe("perfumeria-acosta");
    expect(esSlugDeSubdominio(contenidoDeAcosta.slug)).toBe(true);
    expect(contenidoDeAcosta.ajustes.nombre).toBe("Perfumería Acosta");
    expect(contenidoDeAcosta.ajustes.molde).toBe("perfumes");
    expect(contenidoDeAcosta.ajustes.paleta).toBe("azahar");
    expect(contenidoDeAcosta.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "destacados", "catalogo", "promociones", "local", "contacto"]);
    // Dice que es una muestra (D22): la nota del pie, ningún enlace a una red y una dirección sin número.
    expect(contenidoDeAcosta.ajustes.pie.nota).toBe("Sitio de muestra de Axs. Perfumería Acosta es una perfumería inventada.");
    expect(contenidoDeAcosta.ajustes.pie.enlaces).toEqual([]);
    expect(contenidoDeAcosta.ajustes.datosDeContacto.ubicacion).toBe("Centro de Formosa");
    expect(contenidoDeAcosta.ajustes.datosDeContacto.whatsapp).not.toBe(contenidoDeRocio.ajustes.datosDeContacto.whatsapp);
  });

  it("ningún texto de Acosta repite un texto a reemplazar de una plantilla", () => {
    // Acosta se publica con su `generacion` y la regla del texto de ejemplo lo mira (D42, M9): un texto de la plantilla que se
    // colara en el fixture haría fallar la carga. Mira toda plantilla que exista, así la de perfumes (tarea 5) entra sola.
    const generacion = { nombre: contenidoDeAcosta.ajustes.nombre, marca: contenidoDeAcosta.ajustes.pie.nombre };
    const deAcosta = new Set(textosDe([contenidoDeAcosta]).map((texto) => texto.trim()));
    const plantillas = Object.values(PLANTILLAS);
    expect(plantillas.length).toBeGreaterThan(0);
    const repetidos = plantillas.flatMap((plantilla) =>
      textosAReemplazarDe(plantilla!)
        .map((texto) => texto.replace(/\{nombre\}/g, generacion.nombre).replace(/\{marca\}/g, generacion.marca).trim())
        .filter((texto) => deAcosta.has(texto)),
    );
    expect(repetidos).toEqual([]);
    // El detector ve uno: el primer texto a reemplazar de marca personal, puesto en Acosta, aparece.
    const deEjemplo = textosAReemplazarDe(PLANTILLAS.marcaPersonal!)[0]!.replace(/\{nombre\}/g, generacion.nombre).replace(/\{marca\}/g, generacion.marca);
    const conUnoDeEjemplo = new Set(textosDe([{ ...contenidoDeAcosta, otro: deEjemplo }]));
    expect(conUnoDeEjemplo.has(deEjemplo)).toBe(true);
  });

  it("los fixtures de perfumes no tienen em-dash", () => {
    const textos = textosDe([COLECCIONES, PRODUCTOS_DE_DEMOSTRACION, contenidoDeAcosta]);
    expect(textos.length).toBeGreaterThan(100);
    for (const texto of textos) expect(texto.includes(RAYA_LARGA), texto).toBe(false);
  });
});

describe("las secciones de lujo (diseño del molde de perfumerías, secciones 8 y 9)", () => {
  const producto = seccionesDeMuestraDePerfumes.catalogo.productos[0]!;
  const CONSULTA = { accion: { tipo: "whatsapp" as const, mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };

  function pasarela(): Record<string, unknown> {
    return {
      id: "pasarela",
      tipo: "pasarelaDeProductos",
      variante: "escenario",
      titulo: "Los cinco que más se llevan",
      nota: null,
      bajada: null,
      diapositivas: [
        { producto, material: "ambar-zarqa" },
        { producto, material: "lapacho" },
      ],
      ...CONSULTA,
      textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA },
    };
  }

  function estrella(): Record<string, unknown> {
    return {
      id: "estrella",
      tipo: "productoEstrella",
      variante: "secuencia",
      titulo: "Lapacho, de Atelier Pirané",
      producto,
      material: "lapacho-secuencia",
      momentos: [
        { titulo: "Salida de pimienta rosa", texto: "Lo primero que se siente al abrir el frasco." },
        { titulo: "Corazón de flor de lapacho", texto: "La flor rosada de agosto, con peonía." },
      ],
      boton: { texto: "Consultar", accion: { tipo: "whatsapp", mensaje: null } },
    };
  }

  it("una pasarela trae cada diapositiva con su producto armado y su clave de material, y los textos de sus controles", () => {
    const resultado = SeccionSchema.safeParse(pasarela());
    expect(resultado.success, JSON.stringify(resultado.error?.issues)).toBe(true);
    // El título es opcional (diseño, sección 8.1).
    expect(SeccionSchema.safeParse({ ...pasarela(), titulo: null }).success).toBe(true);
    // Los `aria-label` de anterior y siguiente vienen de `textos` (D50): sin ellos no pasa.
    expect(SeccionSchema.safeParse({ ...pasarela(), textos: { consultar: "Consultar" } }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...pasarela(), diapositivas: [{ producto, material: 3 }] }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...pasarela(), diapositivas: [{ producto: { id: 1 }, material: "lapacho" }] }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...pasarela(), variante: "secuencia" }).success).toBe(false);
  });

  it("la nota de la pasarela llega siempre, con texto o nula: una pasarela sin la clave no pasa (el sitio no pregunta si existe)", () => {
    expect(SeccionSchema.safeParse({ ...pasarela(), nota: "Video real, acelerado." }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...pasarela(), nota: null }).success).toBe(true);
    const { nota: _nota, ...sinLaClave } = pasarela();
    expect(SeccionSchema.safeParse(sinLaClave).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...pasarela(), nota: 3 }).success).toBe(false);
  });

  it("la pasarela de giros trae siempre la bajada (nula si no hay) y sus cinco textos con el de partida, y sin alguno no pasa (DP13)", () => {
    const giros: Record<string, unknown> = { ...pasarela(), variante: "giros" };
    expect(SeccionSchema.safeParse(giros).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...giros, bajada: "Cinco del catálogo, con sus notas a la vista." }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...giros, bajada: 3 }).success).toBe(false);
    const { bajada: _bajada, ...sinLaBajada } = giros;
    expect(SeccionSchema.safeParse(sinLaBajada).success, "sin la bajada").toBe(false);
    expect(TEXTOS_DE_PARTIDA_DE_LA_PASARELA).toEqual({
      pausar: "Pausar el giro",
      seguir: "Seguir el giro",
      verElGiro: "Ver el giro",
      verLaFicha: "Ver la ficha",
      indice: "Perfumes de esta sección",
    });
    for (const clave of Object.keys(TEXTOS_DE_PARTIDA_DE_LA_PASARELA)) {
      const textos: Record<string, unknown> = { ...(giros["textos"] as Record<string, unknown>) };
      delete textos[clave];
      expect(SeccionSchema.safeParse({ ...giros, textos }).success, clave).toBe(false);
    }
  });

  it("un producto estrella trae su producto, su material, sus momentos y su botón; sin producto que mostrar, el producto llega nulo", () => {
    const resultado = SeccionSchema.safeParse(estrella());
    expect(resultado.success, JSON.stringify(resultado.error?.issues)).toBe(true);
    expect(SeccionSchema.safeParse({ ...estrella(), producto: null }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...estrella(), momentos: [{ titulo: "Salida" }] }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...estrella(), boton: null }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...estrella(), variante: "escenario" }).success).toBe(false);
  });
});

describe("las tres exclusivas del sitio de decants (sección 8 del diseño)", () => {
  const COLECCIONES = {
    seccionesDeMuestraDeDecants,
    seccionesMinimasDeDecants,
    seccionesMaximasDeDecants,
    seccionesSinFotosDeDecants,
  };

  function validar(seccion: unknown) {
    const resultado = SeccionSchema.safeParse(seccion);
    return { ok: resultado.success, detalle: JSON.stringify(resultado.error?.issues) };
  }

  /** La sección de muestra de ese tipo, copiada, para romper una regla por vez. */
  function copiaDe<T extends (typeof TIPOS_CON_FIXTURE_DE_DECANTS)[number]>(tipo: T): Record<string, unknown> {
    return structuredClone(seccionesDeMuestraDeDecants[tipo]) as unknown as Record<string, unknown>;
  }

  it("cada sección cumple su esquema con muestra, mínimo, máximo y sin fotos", () => {
    expect([...TIPOS_CON_FIXTURE_DE_DECANTS]).toEqual(["decantsQueEs", "decantsComoPedir", "decantsCombos"]);
    for (const [nombre, coleccion] of Object.entries(COLECCIONES)) {
      expect(Object.keys(coleccion).sort(), nombre).toEqual([...TIPOS_CON_FIXTURE_DE_DECANTS].sort());
      for (const tipo of TIPOS_CON_FIXTURE_DE_DECANTS) {
        const seccion = coleccion[tipo];
        expect(seccion.tipo, `${nombre}.${tipo}`).toBe(tipo);
        const { ok, detalle } = validar(seccion);
        expect(ok, `${nombre}.${tipo}: ${detalle}`).toBe(true);
      }
    }
  });

  it("los fixtures de decants salen del barril sin pisar los de los otros moldes", () => {
    expect(fixtures.seccionesDeMuestraDeDecants).toBe(seccionesDeMuestraDeDecants);
    expect(fixtures.seccionesMinimasDeDecants).toBe(seccionesMinimasDeDecants);
    expect(fixtures.seccionesMaximasDeDecants).toBe(seccionesMaximasDeDecants);
    expect(fixtures.seccionesSinFotosDeDecants).toBe(seccionesSinFotosDeDecants);
    expect(fixtures.PRODUCTOS_DE_DECANTS).toBe(PRODUCTOS_DE_DECANTS);
    expect(fixtures.seccionesDeMuestraDePerfumes).toBe(seccionesDeMuestraDePerfumes);
  });

  it("«Qué es un decant» lleva foto en fotoYExplicacion y llega sin ella en definicion; la foto puede faltar (silueta) y el botón es opcional", () => {
    const seccion = copiaDe("decantsQueEs");
    expect(validar(seccion).ok).toBe(true);
    expect(validar({ ...seccion, imagen: null }).ok).toBe(true);
    expect(validar({ ...seccion, variante: "definicion", imagen: null, leyenda: null, boton: null, frasco: null }).ok).toBe(true);
    expect(validar({ ...seccion, boton: null }).ok).toBe(true);
    expect(validar({ ...seccion, variante: "pasos" }).ok).toBe(false);
    // La explicación y el título no pueden faltar.
    const { explicacion: _explicacion, ...sinExplicacion } = seccion;
    expect(validar(sinExplicacion).ok).toBe(false);
  });

  it("«Qué es un decant» trae siempre sus medidas, de ninguna a tres, cada una con su cifra y su rótulo (DP13)", () => {
    const seccion = copiaDe("decantsQueEs");
    const medidas = seccion["medidas"] as Array<Record<string, string>>;
    expect(medidas).toEqual([
      { cifra: "5 ml", rotulo: "unas 60 atomizaciones" },
      { cifra: "10 ml", rotulo: "unas 120 atomizaciones" },
      { cifra: "100 ml", rotulo: "Frasco cerrado" },
    ]);
    expect(validar({ ...seccion, medidas: [] }).ok).toBe(true);
    expect(validar({ ...seccion, medidas: [...medidas, medidas[0]] }).ok, "cuatro medidas").toBe(false);
    expect(validar({ ...seccion, medidas: [{ cifra: "5 ml" }] }).ok, "sin rótulo").toBe(false);
    const { medidas: _medidas, ...sinLasMedidas } = seccion;
    expect(validar(sinLasMedidas).ok, "sin la clave").toBe(false);
  });

  it("«Cómo pedir» lleva exactamente tres pasos, los rótulos de sus dos filas en textos y los datos de pago y zona opcionales", () => {
    const seccion = copiaDe("decantsComoPedir");
    const pasos = seccion["pasos"] as Array<Record<string, string>>;
    expect(validar(seccion).ok).toBe(true);
    expect(validar({ ...seccion, pasos: pasos.slice(0, 2) }).ok).toBe(false);
    expect(validar({ ...seccion, pasos: [...pasos, pasos[0]] }).ok).toBe(false);
    expect(validar({ ...seccion, mediosDePago: null, zonaDeEntrega: null }).ok).toBe(true);
    // Ningún texto escrito en el componente: los rótulos viajan en `textos`.
    expect(validar({ ...seccion, textos: { mediosDePago: "Cómo se paga" } }).ok).toBe(false);
    expect(validar({ ...seccion, boton: null }).ok).toBe(true);
  });

  it("«Combos» lleva de uno a cuatro combos de exactamente tres perfumes armados, y la lista puede llegar vacía", () => {
    const seccion = copiaDe("decantsCombos");
    const combos = seccion["combos"] as Array<Record<string, unknown>>;
    const perfumes = combos[0]!["productos"] as unknown[];
    expect(validar(seccion).ok).toBe(true);
    // Sin ningún combo que entregar la sección llega vacía y no se dibuja: no se cae.
    expect(validar({ ...seccion, combos: [] }).ok).toBe(true);
    expect(validar({ ...seccion, combos: [{ ...combos[0], productos: perfumes.slice(0, 2) }] }).ok).toBe(false);
    expect(validar({ ...seccion, combos: [{ ...combos[0], productos: [...perfumes, perfumes[0]] }] }).ok).toBe(false);
    expect(validar({ ...seccion, combos: [1, 2, 3, 4, 5].map(() => combos[0]) }).ok).toBe(false);
    // Un perfume del combo es un producto armado como el del catálogo.
    expect(validar({ ...seccion, combos: [{ ...combos[0], productos: [{ id: 1 }, perfumes[1], perfumes[2]] }] }).ok).toBe(false);
    // El precio puede ser «a consultar» y la foto del combo, ninguna.
    expect(validar({ ...seccion, combos: [{ ...combos[0], precio: { monto: null, desde: false, promocional: null, promocionHasta: null }, imagen: null }] }).ok).toBe(true);
    // El mensaje y los textos de la consulta viajan con la sección.
    const { mensajeDeConsulta: _mensaje, ...sinMensaje } = seccion;
    expect(validar(sinMensaje).ok).toBe(false);
    expect(validar({ ...seccion, textos: {} }).ok).toBe(false);
  });

  it("sin fotos, ninguna foto de las exclusivas ni de los perfumes de un combo existe", () => {
    expect(seccionesSinFotosDeDecants.decantsQueEs.imagen).toBeNull();
    for (const combo of seccionesSinFotosDeDecants.decantsCombos.combos) {
      expect(combo.imagen).toBeNull();
      for (const perfume of combo.productos) expect(perfume.imagen).toBeNull();
    }
  });

  it("los diez perfumes de prueba son inventados, con slug único, y llevan notas simples, para cuándo y presentaciones con y sin monto", () => {
    expect(PRODUCTOS_DE_DECANTS).toHaveLength(10);
    expect(new Set(PRODUCTOS_DE_DECANTS.map((producto) => producto.slug)).size).toBe(10);
    for (const producto of PRODUCTOS_DE_DECANTS) {
      expect(producto.slug, producto.nombre).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(producto.notasSimples.length, producto.nombre).toBeGreaterThan(0);
      expect(producto.paraCuando.momentos.length, producto.nombre).toBeGreaterThan(0);
      expect(producto.presentaciones.map((presentacion) => presentacion.etiqueta).slice(0, 2), producto.nombre).toEqual(["decant de 5 ml", "decant de 10 ml"]);
    }
    const montos = PRODUCTOS_DE_DECANTS.flatMap((producto) => producto.presentaciones.map((presentacion) => presentacion.precio.monto));
    expect(montos.some((monto) => monto === null)).toBe(true);
    expect(montos.some((monto) => monto !== null)).toBe(true);
    expect(PRODUCTOS_DE_DECANTS.filter((producto) => producto.numeroDeBotella !== null)).toEqual([]);
    expect(PRODUCTOS_DE_DECANTS.some((producto) => producto.presentaciones.some((presentacion) => presentacion.etiqueta === "frasco de 100 ml"))).toBe(true);
    // Casas inventadas: ninguna de las que existen y que Fabricio nombró en el brief.
    for (const producto of PRODUCTOS_DE_DECANTS) expect(producto.casa, producto.nombre).not.toMatch(/lattafa|armaf|afnan|haramain|rasasi/i);
  });

  it("todo combo de muestra, mínimo y máximo lleva solo perfumes con precio: con D22 en todo el sitio, uno sin precio no se entregaría", () => {
    for (const [nombre, coleccion] of Object.entries(COLECCIONES)) {
      for (const combo of coleccion.decantsCombos.combos) {
        for (const perfume of combo.productos) {
          expect(perfume.presentaciones.length, `${nombre}: ${combo.nombre}: ${perfume.nombre}`).toBeGreaterThan(0);
          for (const { precio } of perfume.presentaciones) expect(precio.monto, `${nombre}: ${combo.nombre}: ${perfume.nombre}`).not.toBeNull();
        }
      }
    }
  });

  it("los fixtures de decants no tienen em-dash", () => {
    const textos = textosDe([COLECCIONES, PRODUCTOS_DE_DECANTS, contenidoDeDecants]);
    expect(textos.length).toBeGreaterThan(100);
    for (const texto of textos) expect(texto.includes(RAYA_LARGA), texto).toBe(false);
  });
});

describe("el catálogo con las etiquetas de sus filtros y la dirección de su ficha (molde de comercios, diseño 5.2)", () => {
  /** Un catálogo como lo guardaba la caché antes del molde de comercios: sin las etiquetas, sin el prefijo y sin la categoría de los productos. */
  function deAntesDelCambio(seccion: unknown): unknown {
    const { etiquetasDeLosFiltros: _etiquetas, prefijoDeLaFicha: _prefijo, productos, ...resto } = structuredClone(seccion) as Record<string, unknown> & { productos: Array<Record<string, unknown>> };
    return { ...resto, productos: productos.map(({ categoria: _categoria, ...producto }) => producto) };
  }

  /** El contenido entero como lo guardaba la caché: cada catálogo de antes del cambio. */
  function contenidoDeAntesDelCambio(contenido: ContenidoDeSitio): unknown {
    return { ...structuredClone(contenido), secciones: contenido.secciones.map((seccion) => (seccion.tipo === "catalogo" ? deAntesDelCambio(seccion) : seccion)) };
  }

  it("un catálogo sin etiquetas ni prefijo se lee con los de perfumes", () => {
    const leido = SeccionDeCatalogoSchema.parse(deAntesDelCambio(seccionesDeMuestraDePerfumes.catalogo));

    expect(leido.etiquetasDeLosFiltros).toEqual(ETIQUETAS_DE_LOS_FILTROS);
    expect(leido.prefijoDeLaFicha).toBe("#perfume/");
    expect(leido.productos.map((producto) => producto.categoria)).toEqual(leido.productos.map(() => null));
    // Lo demás, tal cual: el catálogo de antes y el de hoy se leen igual.
    expect(leido).toEqual(SeccionDeCatalogoSchema.parse(seccionesDeMuestraDePerfumes.catalogo));
    // El contenido entero de una perfumería y del sitio de decants en caché, también.
    for (const contenido of [contenidoDeAcosta, contenidoDeDecants]) {
      expect(contenido.secciones.some((seccion) => seccion.tipo === "catalogo"), contenido.slug).toBe(true);
      expect(ContenidoDeSitioSchema.parse(contenidoDeAntesDelCambio(contenido)), contenido.slug).toEqual(ContenidoDeSitioSchema.parse(contenido));
    }
  });

  it("un catálogo de comercios con Categoría y Marca se lee igual", () => {
    const comercios = {
      ...structuredClone(seccionesDeMuestraDePerfumes.catalogo),
      gruposDeFiltros: ["categoria", "casa"],
      etiquetasDeLosFiltros: { categoria: "Categoría", casa: "Marca" },
      prefijoDeLaFicha: "#producto/",
    };

    const leido = SeccionDeCatalogoSchema.parse(comercios);
    expect(leido.gruposDeFiltros).toEqual(["categoria", "casa"]);
    expect(leido.etiquetasDeLosFiltros).toEqual({ categoria: "Categoría", casa: "Marca" });
    expect(leido.prefijoDeLaFicha).toBe("#producto/");
    // Otro prefijo, una etiqueta que no es un texto o la de un grupo que no existe no pasan.
    expect(SeccionSchema.safeParse({ ...comercios, prefijoDeLaFicha: "#articulo/" }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...comercios, etiquetasDeLosFiltros: { casa: 3 } }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...comercios, etiquetasDeLosFiltros: { color: "Color" } }).success).toBe(false);
  });
});
