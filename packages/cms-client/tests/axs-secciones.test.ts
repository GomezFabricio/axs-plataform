import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import {
  CLAVES_DE_DOCUMENTO_LEGAL,
  CLAVES_DE_MOLDE_GENERICO,
  CLAVES_DE_PLAN,
  EjemploSchema,
  FAMILIAS,
  MARCAS_DE_AXS,
  MAXIMO_DE_CAPTURAS_DEL_PANEL,
  MOLDE_AXS,
  SeccionDeAxsAMedidaSchema,
  SeccionDeAxsCierreSchema,
  SeccionDeAxsLegalesSchema,
  SeccionDeAxsLujoSchema,
  SeccionDeAxsPanelSchema,
  SeccionDeAxsPlanesSchema,
  SeccionDeAxsPortadaSchema,
  SeccionDeAxsRubrosSchema,
  SeccionSchema,
  TIPOS_DE_AXS,
  TIPOS_DE_SECCION,
  VARIANTES,
  esVarianteDe,
} from "../src";

/**
 * Las exclusivas del sitio de Axs y el ejemplo que comparten: lo que el contrato acepta y lo que rechaza. Las cinco primeras (portada,
 * panel, a medida, lujo y cierre) son de la tarea 3; rubros, planes y legales, de la 4.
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
  texto: "Sitios para marcas personales y comercios de Formosa.",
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

/** El cierre de una página (D3): el de `/planes` o el de `/a-medida`. */
const CIERRE_DE_PAGINA = {
  titulo: "Miralo antes de pagar.",
  texto: "El alta te muestra tu sitio con tu nombre.",
  textoDelBoton: "Armá tu sitio",
  textoDelSecundario: "Prefiero hablar con alguien",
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
  });

  it("el molde axs las lista con su variante, la portada es obligatoria y va primera", () => {
    for (const tipo of DE_ESTA_TAREA) expect(Object.hasOwn(MOLDE_AXS.tipos, tipo), tipo).toBe(true);
    expect(MOLDE_AXS.obligatorias).toContain("axsPortada");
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

  it("el panel trae hasta tres capturas, una grande y dos chicas: con cuatro se rechaza con su mensaje en castellano (D116)", () => {
    const captura = PANEL.capturas[0]!;
    expect(MAXIMO_DE_CAPTURAS_DEL_PANEL).toBe(3);
    expect(SeccionSchema.safeParse({ ...PANEL, capturas: [captura, captura, captura] }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...PANEL, capturas: [captura, captura, captura, captura] }).success).toBe(false);
    const rechazo = SeccionDeAxsPanelSchema.safeParse({ ...PANEL, capturas: [captura, captura, captura, captura] });
    expect(rechazo.success).toBe(false);
    expect(rechazo.error?.issues.map((problema) => [problema.path.join("."), problema.message])).toEqual([
      ["capturas", "El panel lleva hasta 3 capturas: una grande y dos chicas."],
    ]);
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

  it("a medida puede traer el cierre de su página (D3): sin él se lee nulo, y con él lleva sus cuatro textos", () => {
    expect(SeccionDeAxsAMedidaSchema.parse(A_MEDIDA).cierre).toBeNull();
    expect(SeccionDeAxsAMedidaSchema.parse({ ...A_MEDIDA, cierre: null }).cierre).toBeNull();
    expect(SeccionDeAxsAMedidaSchema.parse({ ...A_MEDIDA, cierre: CIERRE_DE_PAGINA }).cierre).toEqual(CIERRE_DE_PAGINA);
    for (const campo of Object.keys(CIERRE_DE_PAGINA)) {
      const { [campo]: _quitado, ...sin } = CIERRE_DE_PAGINA as Record<string, string>;
      expect(SeccionSchema.safeParse({ ...A_MEDIDA, cierre: sin }).success, campo).toBe(false);
    }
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

const MUESTRA = { paleta: "lapacho", imagen: FOTO, imagenCelular: FOTO };

const RUBRO = {
  rubro: "marcaPersonal",
  nombre: "Marca personal",
  frase: "Tu nombre, tu trabajo y tus redes en un solo lugar.",
  muestras: [MUESTRA, { ...MUESTRA, paleta: "laguna" }],
  lugares: 5,
  textoDeLugares: "Hasta {lugares} secciones a la vez, y sumás más cuando quieras.",
  loQueTrae: ["Portada con tu foto", "Tus redes", "Preguntas frecuentes"],
  ejemplos: [EJEMPLO],
  textoDelBoton: "Armá tu sitio de marca personal",
  textoDelBotonAMedida: "Quiero uno a medida",
  textoDelEnlace: "Ver marca personal",
  seo: SEO,
};

const RUBROS = {
  id: "p6",
  tipo: "axsRubros",
  variante: "filas",
  titulo: "Elegí tu rubro",
  texto: "Dos moldes ya diseñados.",
  etiquetaDelMenu: "Rubros",
  textoDeLasPaletas: "Paletas",
  rubros: [RUBRO, { ...RUBRO, rubro: "perfumes", nombre: "Perfumerías", muestras: [{ ...MUESTRA, paleta: "azahar" }], lugares: 6 }],
};

const PLANES = {
  id: "p7",
  tipo: "axsPlanes",
  variante: "dosPlanes",
  titulo: "Los planes",
  texto: "Sin permanencia.",
  etiquetaDelMenu: "Planes",
  seo: SEO,
  planes: [
    { plan: "generico", incluye: ["Un sitio de tu rubro", "Tu panel", "Soporte por mensaje"], textoDelBoton: "Armá tu sitio" },
    { plan: "aMedida", incluye: ["Diseño propio", "Tu panel", "Soporte por mensaje"], textoDelBoton: "Quiero el mío" },
  ],
  extras: { titulo: "Si querés más", texto: "Se suman cuando los necesites." },
  textos: {
    porMes: "por mes",
    porAno: "por año",
    desde: "Desde",
    ahorroAnual: "Pagando por año ahorrás un {porcentaje} %.",
    conPagoInicial: "Pago inicial de {monto}, en hasta {cuotas} cuotas.",
    pagoInicialDeContado: "Pago inicial de {monto}, de contado.",
    sinPagoInicial: "Sin pago inicial.",
    cambioDePrecios: "Desde el {fecha} cambian los precios.",
    sinPrecios: "Escribinos y te pasamos los precios.",
  },
  textoDelEnlace: "Ver los planes",
};

const LEGALES = {
  id: "p8",
  tipo: "axsLegales",
  variante: "documento",
  documentos: [
    { documento: "privacidad", titulo: "Política de privacidad", actualizadoEl: "2027-01-10", apartados: [{ titulo: "Qué datos guardamos", texto: "Tu nombre y tu correo.\n\nNada más." }] },
    { documento: "arrepentimiento", titulo: "Botón de arrepentimiento", actualizadoEl: "2027-01-10", apartados: [{ titulo: null, texto: "Tenés diez días." }] },
  ],
};

const DE_LA_TAREA_4 = { axsRubros: RUBROS, axsPlanes: PLANES, axsLegales: LEGALES } as const;

describe("rubros, planes y legales en el contrato (tarea 4)", () => {
  it("entran a TIPOS_DE_SECCION, a las variantes y a las familias, y SeccionSchema acepta su contenido de referencia", () => {
    for (const [tipo, seccion] of Object.entries(DE_LA_TAREA_4)) {
      expect(TIPOS_DE_SECCION as readonly string[], tipo).toContain(tipo);
      const resultado = SeccionSchema.safeParse(seccion);
      expect(resultado.success, `${tipo}: ${JSON.stringify(resultado.error?.issues)}`).toBe(true);
    }
    expect(SeccionDeAxsRubrosSchema.safeParse(RUBROS).success).toBe(true);
    expect(SeccionDeAxsPlanesSchema.safeParse(PLANES).success).toBe(true);
    expect(SeccionDeAxsLegalesSchema.safeParse(LEGALES).success).toBe(true);
    expect(FAMILIAS.axsLegales).toEqual({ documento: "documento" });
    expect(FAMILIAS.axsPlanes).toEqual({ dosPlanes: "ofertas" });
  });

  it("una variante desconocida de cada una falla", () => {
    for (const [tipo, seccion] of Object.entries(DE_LA_TAREA_4)) expect(SeccionSchema.safeParse({ ...seccion, variante: "carrusel" }).success, tipo).toBe(false);
  });

  it("los rubros son de CLAVES_DE_MOLDE_GENERICO: una clave de un molde a medida o inventada falla", () => {
    for (const clave of CLAVES_DE_MOLDE_GENERICO) expect(SeccionSchema.safeParse({ ...RUBROS, rubros: [{ ...RUBRO, rubro: clave }] }).success, clave).toBe(true);
    for (const clave of ["decants", "axs", "sabrina", "Perfumerias", ""]) {
      expect(SeccionSchema.safeParse({ ...RUBROS, rubros: [{ ...RUBRO, rubro: clave }] }).success, clave).toBe(false);
    }
  });

  it("cada rubro trae sus lugares, y el contrato los pide: sin ellos o con uno que no es un entero desde 0 falla", () => {
    const { lugares: _quitado, ...sin } = RUBRO;
    expect(SeccionSchema.safeParse({ ...RUBROS, rubros: [sin] }).success).toBe(false);
    for (const lugares of [-1, 1.5, "5", null]) expect(SeccionSchema.safeParse({ ...RUBROS, rubros: [{ ...RUBRO, lugares }] }).success, String(lugares)).toBe(false);
    expect(SeccionSchema.safeParse({ ...RUBROS, rubros: [{ ...RUBRO, lugares: 0 }] }).success).toBe(true);
  });

  it("un rubro lleva hasta cuatro muestras, hasta ocho cosas que trae y hasta tres ejemplos; las muestras y las fotos pueden ser nulas en la vista previa", () => {
    const con = (cambios: Record<string, unknown>) => SeccionSchema.safeParse({ ...RUBROS, rubros: [{ ...RUBRO, ...cambios }] }).success;
    expect(con({ muestras: Array(4).fill(MUESTRA) })).toBe(true);
    expect(con({ muestras: Array(5).fill(MUESTRA) })).toBe(false);
    expect(con({ loQueTrae: Array(8).fill("Algo") })).toBe(true);
    expect(con({ loQueTrae: Array(9).fill("Algo") })).toBe(false);
    expect(con({ ejemplos: [EJEMPLO, EJEMPLO, EJEMPLO] })).toBe(true);
    expect(con({ ejemplos: [EJEMPLO, EJEMPLO, EJEMPLO, EJEMPLO] })).toBe(false);
    expect(con({ muestras: [{ paleta: "lapacho", imagen: null, imagenCelular: null }] })).toBe(true);
    expect(con({ muestras: [{ ...MUESTRA, paleta: "no-existe" }] })).toBe(false);
  });

  it("la ruta de la página de un rubro no viaja en el contrato", () => {
    const resultado = SeccionDeAxsRubrosSchema.parse({ ...RUBROS, rubros: [{ ...RUBRO, ruta: "/rubros/marca-personal" }] });
    expect(Object.keys(resultado.rubros[0]!)).not.toContain("ruta");
  });

  it("no hay más rubros que moldes genéricos, ni más de dos planes, ni más de dos documentos legales", () => {
    expect(SeccionSchema.safeParse({ ...RUBROS, rubros: Array(CLAVES_DE_MOLDE_GENERICO.length + 1).fill(RUBRO) }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...PLANES, planes: [...PLANES.planes, PLANES.planes[0]] }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...LEGALES, documentos: [...LEGALES.documentos, LEGALES.documentos[0]] }).success).toBe(false);
  });

  it("cada plan es de CLAVES_DE_PLAN, incluye hasta seis cosas y los nueve textos de precio son obligatorios", () => {
    for (const plan of CLAVES_DE_PLAN) expect(SeccionSchema.safeParse({ ...PLANES, planes: [{ ...PLANES.planes[0], plan }] }).success, plan).toBe(true);
    expect(SeccionSchema.safeParse({ ...PLANES, planes: [{ ...PLANES.planes[0], plan: "gratis" }] }).success).toBe(false);
    expect(SeccionSchema.safeParse({ ...PLANES, planes: [{ ...PLANES.planes[0], incluye: Array(6).fill("Algo") }] }).success).toBe(true);
    expect(SeccionSchema.safeParse({ ...PLANES, planes: [{ ...PLANES.planes[0], incluye: Array(7).fill("Algo") }] }).success).toBe(false);
    expect(Object.keys(PLANES.textos)).toHaveLength(9);
    for (const texto of Object.keys(PLANES.textos)) {
      const { [texto]: _quitado, ...sin } = PLANES.textos as Record<string, string>;
      expect(SeccionSchema.safeParse({ ...PLANES, textos: sin }).success, texto).toBe(false);
    }
    const { extras: _extras, ...sinExtras } = PLANES;
    expect(SeccionSchema.safeParse(sinExtras).success).toBe(false);
  });

  it("la garantía, su enlace y la nota de los extras son textos opcionales (D3): sin ellos se leen nulos, y con ellos llegan tal cual", () => {
    const sin = SeccionDeAxsPlanesSchema.parse(PLANES);
    expect(sin.textos).toMatchObject({ garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null });
    const nuevos = { garantia: "Tenés {plazo} para arrepentirte.", textoDelEnlaceDeLaGarantia: "Cómo arrepentirte", notaDeLosExtras: "una sola vez" };
    expect(SeccionDeAxsPlanesSchema.parse({ ...PLANES, textos: { ...PLANES.textos, ...nuevos } }).textos).toMatchObject(nuevos);
    expect(SeccionDeAxsPlanesSchema.parse({ ...PLANES, textos: { ...PLANES.textos, garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null } }).textos.garantia).toBeNull();
  });

  it("los planes pueden traer el cierre de /planes (D3): sin él se lee nulo, y con él lleva sus cuatro textos", () => {
    expect(SeccionDeAxsPlanesSchema.parse(PLANES).cierre).toBeNull();
    expect(SeccionDeAxsPlanesSchema.parse({ ...PLANES, cierre: CIERRE_DE_PAGINA }).cierre).toEqual(CIERRE_DE_PAGINA);
    for (const campo of Object.keys(CIERRE_DE_PAGINA)) {
      const { [campo]: _quitado, ...sin } = CIERRE_DE_PAGINA as Record<string, string>;
      expect(SeccionSchema.safeParse({ ...PLANES, cierre: sin }).success, campo).toBe(false);
    }
  });

  it("cada documento legal es de CLAVES_DE_DOCUMENTO_LEGAL, trae su fecha como AAAA-MM-DD y hasta 30 apartados con el título opcional", () => {
    const documento = LEGALES.documentos[0]!;
    const con = (cambios: Record<string, unknown>) => SeccionSchema.safeParse({ ...LEGALES, documentos: [{ ...documento, ...cambios }] }).success;
    for (const clave of CLAVES_DE_DOCUMENTO_LEGAL) expect(con({ documento: clave }), clave).toBe(true);
    for (const clave of ["terminos", "condiciones", ""]) expect(con({ documento: clave }), clave).toBe(false);
    expect(con({ actualizadoEl: "2027-01-10" })).toBe(true);
    for (const fecha of ["10/01/2027", "2027-13-40", "enero de 2027", "", null]) expect(con({ actualizadoEl: fecha }), String(fecha)).toBe(false);
    expect(con({ apartados: Array(30).fill({ titulo: null, texto: "Texto." }) })).toBe(true);
    expect(con({ apartados: Array(31).fill({ titulo: null, texto: "Texto." }) })).toBe(false);
    expect(con({ apartados: [{ titulo: "Con título", texto: "Texto." }, { titulo: null, texto: "Sin título." }] })).toBe(true);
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

/** El esquema sin sus envoltorios de nulo, opcional o valor por defecto: un texto opcional sigue siendo un texto. */
function sinEnvoltorios(esquema: ZodType): ZodType {
  let actual = esquema;
  for (let forma = actual as unknown as FormaDeZod; ["nullable", "optional", "default"].includes(forma.def.type) && forma.def.innerType; forma = actual as unknown as FormaDeZod) {
    actual = forma.def.innerType;
  }
  return actual;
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
      else if (forma.def.type === "nullable" || forma.def.type === "optional" || forma.def.type === "default") sinEnvolver = forma.def.innerType;
      else break;
    }
    const campos: Record<string, ZodType> | undefined = (sinEnvolver as unknown as FormaDeZod | undefined)?.shape;
    actual = campos && Object.hasOwn(campos, segmento) ? campos[segmento] : undefined;
    if (actual === undefined) return undefined;
  }
  return actual;
}

describe("las marcas de DP5 (m6 del preflight)", () => {
  it("cada camino de MARCAS_DE_AXS existe en el esquema de su sección y es un texto", () => {
    const caminos = Object.keys(MARCAS_DE_AXS);
    expect(caminos).toHaveLength(7);
    for (const camino of caminos) {
      const [tipo, ...campo] = camino.split(".") as [string, ...string[]];
      expect((TIPOS_DE_AXS as readonly string[]).includes(tipo), camino).toBe(true);
      const opcion = SeccionSchema.options.find((candidata) => candidata.shape.tipo.value === tipo);
      expect(opcion, `${tipo} no está en SeccionSchema`).toBeDefined();
      const hoja = esquemaDel(opcion!, campo);
      expect(hoja, `${camino} no existe en el esquema de ${tipo}`).toBeDefined();
      expect((sinEnvoltorios(hoja!) as unknown as { def: { type: string } }).def.type, camino).toBe("string");
    }
  });

  it("el recorrido de caminos no da por bueno un campo que no está", () => {
    const lujo = SeccionSchema.options.find((candidata) => candidata.shape.tipo.value === "axsLujo")!;
    expect(esquemaDel(lujo, ["textoDelPrecio"])).toBeDefined();
    expect(esquemaDel(lujo, ["precio"])).toBeUndefined();
    expect(esquemaDel(lujo, ["captura", "leyenda"])).toBeDefined();
    expect(esquemaDel(lujo, ["captura", "inexistente"])).toBeUndefined();
  });
});
