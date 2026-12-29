import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import {
  EjemploSchema,
  FAMILIAS,
  MARCAS_DE_AXS,
  MOLDE_AXS,
  SeccionDeAxsAMedidaSchema,
  SeccionDeAxsCierreSchema,
  SeccionDeAxsLujoSchema,
  SeccionDeAxsPanelSchema,
  SeccionDeAxsPortadaSchema,
  SeccionSchema,
  TIPOS_DE_AXS,
  TIPOS_DE_SECCION,
  VARIANTES,
  esVarianteDe,
} from "../src";

/**
 * Las cinco exclusivas del sitio de Axs que tienen bloque desde la tarea 3 (portada, panel, a medida, lujo y cierre) y el ejemplo
 * que comparten: lo que el contrato acepta y lo que rechaza. Las otras tres (rubros, planes y legales) entran en la tarea 4.
 */

const DE_ESTA_TAREA = ["axsPortada", "axsPanel", "axsAMedida", "axsLujo", "axsCierre"] as const;

const FOTO = { url: "https://cms.axs.test/media/foto.jpg", textoAlternativo: "Un sitio de muestra", ancho: 1440, alto: 900 };

const SEO = { titulo: "Sitios a medida", descripcion: "Un sitio con diseño propio.", imagen: null };

const EJEMPLO = { nombre: "Decants", imagen: FOTO, inventado: true, aclaracion: "Sitio a medida en preparación.", enlace: null };

const PORTADA = {
  id: "p1",
  tipo: "axsPortada",
  variante: "muestrario",
  titulo: "Elegís cómo se ve.",
  texto: "Sitios para marcas personales y perfumerías de Formosa.",
  imagen: FOTO,
  imagenCelular: FOTO,
  leyenda: "Son sitios de muestra.",
  leyendaCelular: "Es un sitio de muestra.",
  textoDelBoton: "Armá tu sitio",
  textoDelBotonSinAlta: "Escribinos y lo armamos",
  enlaceSecundario: { texto: "Ver planes y precios", destino: "planes" },
};

const PANEL = {
  id: "p2",
  tipo: "axsPanel",
  variante: "celulares",
  titulo: "Lo cambiás vos",
  texto: "Un texto, una foto, la paleta.",
  capturas: [
    { imagen: FOTO, titulo: "Un texto", texto: "Tocás y escribís." },
    { imagen: FOTO, titulo: "Una foto", texto: "Elegís otra." },
  ],
};

const A_MEDIDA = {
  id: "p3",
  tipo: "axsAMedida",
  variante: "encargo",
  titulo: "Un sitio hecho para vos",
  texto: "Diseño propio.",
  etiquetaDelMenu: "A medida",
  seo: SEO,
  imagen: FOTO,
  puntos: [
    { titulo: "Uno", texto: "Primero." },
    { titulo: "Dos", texto: "Segundo." },
    { titulo: "Tres", texto: "Tercero." },
  ],
  ejemplos: [EJEMPLO],
  plazo: "Lo entregamos en 15 días desde que nos mandás tu material.",
  textoDelBoton: "Quiero el mío",
  textoDelEnlace: "Ver el plan a medida",
};

const LUJO = {
  id: "p4",
  tipo: "axsLujo",
  variante: "grabacion",
  titulo: "Una sección que se mueve",
  texto: "El giro de un producto.",
  video: { url: "https://cms.axs.test/media/giro.mp4" },
  poster: FOTO,
  textoDelPrecio: "Se suma por {monto} cada una.",
  enlaceALaDemo: { texto: "Ver la sección en Decants", url: "https://decants.example" },
  nota: "Se cotizan aparte del diseño.",
  textoDelBoton: "Ver la grabación",
  detalleDelVideo: "10 s, sin sonido",
  captura: { imagen: FOTO, leyenda: "La misma sección, quieta, en el sitio." },
};

const CIERRE = {
  id: "p5",
  tipo: "axsCierre",
  variante: "llamado",
  titulo: "Armá tu sitio hoy",
  texto: "Sin permanencia.",
  textoDelBoton: "Armá tu sitio",
  textoDelSecundario: "Hablemos del a medida",
};

const SECCIONES = { axsPortada: PORTADA, axsPanel: PANEL, axsAMedida: A_MEDIDA, axsLujo: LUJO, axsCierre: CIERRE } as const;

describe("las cinco exclusivas de Axs de la tarea 3 en el contrato", () => {
  it("entran a TIPOS_DE_SECCION, a las variantes y a las familias, con la variante de DP2", () => {
    for (const tipo of DE_ESTA_TAREA) {
      expect(TIPOS_DE_SECCION as readonly string[], tipo).toContain(tipo);
      expect(Object.hasOwn(VARIANTES, tipo), tipo).toBe(true);
      expect(Object.hasOwn(FAMILIAS, tipo), tipo).toBe(true);
    }
    expect(VARIANTES.axsPortada).toEqual(["muestrario"]);
    expect(FAMILIAS.axsLujo).toEqual({ grabacion: "video" });
    // Las tres que faltan siguen afuera hasta la tarea 4.
    for (const tipo of ["axsRubros", "axsPlanes", "axsLegales"]) expect(TIPOS_DE_SECCION as readonly string[], tipo).not.toContain(tipo);
  });

  it("el molde axs las lista con su variante, la portada es obligatoria y va primera", () => {
    for (const tipo of DE_ESTA_TAREA) expect(Object.hasOwn(MOLDE_AXS.tipos, tipo), tipo).toBe(true);
    expect(MOLDE_AXS.obligatorias).toEqual(["axsPortada"]);
    expect(MOLDE_AXS.alPrincipio).toEqual(["axsPortada"]);
    for (const tipo of DE_ESTA_TAREA) expect(esVarianteDe(tipo, VARIANTES[tipo][0]), tipo).toBe(true);
  });

  it("SeccionSchema conoce cada una y acepta su contenido de referencia", () => {
    for (const tipo of DE_ESTA_TAREA) {
      const resultado = SeccionSchema.safeParse(SECCIONES[tipo]);
      expect(resultado.success, `${tipo}: ${JSON.stringify(resultado.error?.issues)}`).toBe(true);
    }
    expect(SeccionDeAxsPortadaSchema.safeParse(PORTADA).success).toBe(true);
    expect(SeccionDeAxsPanelSchema.safeParse(PANEL).success).toBe(true);
    expect(SeccionDeAxsAMedidaSchema.safeParse(A_MEDIDA).success).toBe(true);
    expect(SeccionDeAxsLujoSchema.safeParse(LUJO).success).toBe(true);
    expect(SeccionDeAxsCierreSchema.safeParse(CIERRE).success).toBe(true);
  });

  it("una variante desconocida de cada una falla", () => {
    for (const tipo of DE_ESTA_TAREA) expect(SeccionSchema.safeParse({ ...SECCIONES[tipo], variante: "carrusel" }).success, tipo).toBe(false);
  });

  it("la portada lleva las dos imágenes y las dos leyendas; en la vista previa una imagen puede ser nula", () => {
    expect(SeccionSchema.safeParse({ ...PORTADA, imagen: null, imagenCelular: null }).success).toBe(true);
    for (const campo of ["imagen", "imagenCelular", "leyenda", "leyendaCelular", "textoDelBoton", "textoDelBotonSinAlta", "enlaceSecundario"]) {
      const { [campo]: _quitado, ...sin } = PORTADA as Record<string, unknown>;
      expect(SeccionSchema.safeParse(sin).success, campo).toBe(false);
    }
  });

  it("el enlace secundario de la portada solo va a los planes o al a medida", () => {
    for (const destino of ["planes", "aMedida"]) {
      expect(SeccionSchema.safeParse({ ...PORTADA, enlaceSecundario: { texto: "Ver", destino } }).success, destino).toBe(true);
    }
    for (const destino of ["contacto", "inicio", "https://otro.example", ""]) {
      expect(SeccionSchema.safeParse({ ...PORTADA, enlaceSecundario: { texto: "Ver", destino } }).success, destino).toBe(false);
    }
  });

  it("el panel trae hasta cuatro capturas", () => {
    const captura = PANEL.capturas[0]!;
    expect(SeccionSchema.safeParse({ ...PANEL, capturas: [captura, captura, captura, captura] }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...PANEL, capturas: [captura, captura, captura, captura, captura] }).success).toBe(false);
  });

  it("a medida trae el seo de su página, hasta cinco puntos y hasta dos ejemplos", () => {
    const punto = A_MEDIDA.puntos[0]!;
    expect(SeccionSchema.safeParse({ ...A_MEDIDA, puntos: Array(5).fill(punto) }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...A_MEDIDA, puntos: Array(6).fill(punto) }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...A_MEDIDA, ejemplos: [EJEMPLO, EJEMPLO] }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...A_MEDIDA, ejemplos: [EJEMPLO, EJEMPLO, EJEMPLO] }).success).toBe(false);
    const { seo: _seo, ...sinSeo } = A_MEDIDA;
    expect(SeccionSchema.safeParse(sinSeo).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...A_MEDIDA, seo: { ...SEO, imagen: FOTO } }).success).toBe(true);
  });

  it("el lujo lleva el video, el póster y los textos del botón; el enlace a la demo y la captura son opcionales", () => {
    expect(SeccionSchema.safeParse({ ...LUJO, enlaceALaDemo: null, captura: null }).success).toBe(true);
    for (const campo of ["video", "poster", "textoDelPrecio", "nota", "textoDelBoton", "detalleDelVideo"]) {
      const { [campo]: _quitado, ...sin } = LUJO as Record<string, unknown>;
      expect(SeccionSchema.safeParse(sin).success, campo).toBe(false);
    }
  });

  it("el enlace a la demo del lujo es una dirección https://", () => {
    for (const url of ["http://decants.example", "javascript:alert(1)", "decants.example", ""]) {
      expect(SeccionSchema.safeParse({ ...LUJO, enlaceALaDemo: { texto: "Ver", url } }).success, url).toBe(false);
    }
  });

  it("el cierre trae el botón del genérico y el secundario", () => {
    expect(SeccionSchema.safeParse(CIERRE).success).toBe(true);
    const { textoDelSecundario: _quitado, ...sin } = CIERRE;
    expect(SeccionSchema.safeParse(sin).success).toBe(false);
  });
});

describe("el ejemplo (sección 14 del diseño)", () => {
  it("acepta el ejemplo inventado con su aclaración y el real sin ella", () => {
    expect(EjemploSchema.safeParse(EJEMPLO).success).toBe(true);
    expect(EjemploSchema.safeParse({ ...EJEMPLO, inventado: false, aclaracion: null }).success).toBe(true);
  });

  it("el enlace es opcional y, si está, es una dirección https://", () => {
    expect(EjemploSchema.safeParse({ ...EJEMPLO, enlace: { texto: "Verlo", url: "https://decants.example" } }).success).toBe(true);
    for (const url of ["http://decants.example", "javascript:alert(1)", "", "decants.example"]) {
      expect(EjemploSchema.safeParse({ ...EJEMPLO, enlace: { texto: "Verlo", url } }).success, url).toBe(false);
    }
  });

  it("la imagen puede ser nula (la vista previa dibuja su silueta) y el nombre es obligatorio", () => {
    expect(EjemploSchema.safeParse({ ...EJEMPLO, imagen: null }).success).toBe(true);
    const { nombre: _quitado, ...sin } = EJEMPLO;
    expect(EjemploSchema.safeParse(sin).success).toBe(false);
  });
});

/** Lo que de un esquema de Zod 4 usa este recorrido: su tipo y lo que envuelve. */
interface FormaDeZod {
  def: { type: string; element?: ZodType; innerType?: ZodType };
  shape?: Record<string, ZodType>;
}

/** El esquema que está en `segmentos` dentro de una sección, entrando a listas y a valores nulos; `undefined` si el camino no existe. */
function esquemaDel(seccion: ZodType, segmentos: readonly string[]): ZodType | undefined {
  let actual: ZodType | undefined = seccion;
  for (const segmento of segmentos) {
    let sinEnvolver: ZodType | undefined = actual;
    // Una lista, un valor nulo o uno opcional se atraviesan: el camino de DP5 nombra el campo, no la lista que lo contiene.
    for (let i = 0; i < 4 && sinEnvolver !== undefined; i++) {
      const forma: FormaDeZod = sinEnvolver as unknown as FormaDeZod;
      if (forma.def.type === "array") sinEnvolver = forma.def.element;
      else if (forma.def.type === "nullable" || forma.def.type === "optional") sinEnvolver = forma.def.innerType;
      else break;
    }
    const campos: Record<string, ZodType> | undefined = (sinEnvolver as unknown as FormaDeZod | undefined)?.shape;
    actual = campos && Object.hasOwn(campos, segmento) ? campos[segmento] : undefined;
    if (actual === undefined) return undefined;
  }
  return actual;
}

describe("las marcas de DP5 (m6 del preflight)", () => {
  it("cada camino de MARCAS_DE_AXS que cae en una sección con esquema es un texto de ese esquema", () => {
    const quedanParaLaTarea4: string[] = [];
    for (const camino of Object.keys(MARCAS_DE_AXS)) {
      const [tipo, ...campo] = camino.split(".") as [string, ...string[]];
      expect((TIPOS_DE_AXS as readonly string[]).includes(tipo), camino).toBe(true);
      const opcion = SeccionSchema.options.find((candidata) => candidata.shape.tipo.value === tipo);
      if (opcion === undefined) {
        quedanParaLaTarea4.push(camino);
        continue;
      }
      const hoja = esquemaDel(opcion, campo);
      expect(hoja, `${camino} no existe en el esquema de ${tipo}`).toBeDefined();
      expect((hoja as unknown as { def: { type: string } }).def.type, camino).toBe("string");
    }
    // Los de las secciones que todavía no tienen esquema los comprueba la tarea 4: acá solo se dice cuáles son.
    expect(quedanParaLaTarea4.sort()).toEqual([
      "axsPlanes.textos.ahorroAnual",
      "axsPlanes.textos.cambioDePrecios",
      "axsPlanes.textos.conPagoInicial",
      "axsPlanes.textos.pagoInicialDeContado",
      "axsRubros.rubros.textoDeLugares",
    ]);
  });

  it("el recorrido de caminos no da por bueno un campo que no está", () => {
    const lujo = SeccionSchema.options.find((candidata) => candidata.shape.tipo.value === "axsLujo")!;
    expect(esquemaDel(lujo, ["textoDelPrecio"])).toBeDefined();
    expect(esquemaDel(lujo, ["precio"])).toBeUndefined();
    expect(esquemaDel(lujo, ["captura", "leyenda"])).toBeDefined();
    expect(esquemaDel(lujo, ["captura", "inexistente"])).toBeUndefined();
  });
});
