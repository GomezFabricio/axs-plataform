import { describe, expect, it } from "vitest";
import {
  CLAVES_DE_ESTILO,
  CLAVES_DE_MOLDE,
  CLAVES_DE_MOLDE_GENERICO,
  CLAVES_DE_MOLDE_QUITADAS,
  CLAVES_DE_PALETA,
  ESTACIONES,
  ETIQUETAS_DE_ESTACION,
  ETIQUETAS_DE_ESTILO,
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ETIQUETAS_DE_LOS_FILTROS,
  ETIQUETAS_DE_MOMENTO,
  ETIQUETAS_DE_PALETA,
  ETIQUETAS_DE_TIPO,
  FAMILIAS,
  FAMILIAS_OLFATIVAS,
  FORMATO_DE_NUMERO_DE_BOTELLA,
  GENEROS,
  GRUPOS_DE_FILTROS,
  ICONOS,
  MAXIMO_DE_NOTAS_SIMPLES,
  MINIMO_PARA_FILTROS,
  MOLDES,
  MATERIAL_DE_LUJO_DECANTS,
  MOLDE_COMERCIOS,
  MOLDE_DECANTS,
  MOLDE_MARCA_PERSONAL,
  MOLDE_PERFUMES,
  MOLDE_SABRINA,
  MOMENTOS,
  REDES,
  SLUGS_RESERVADOS,
  TIPOS_DE_CATALOGO,
  TIPOS_DE_DECANTS,
  TIPOS_DE_LUJO,
  TIPOS_DE_SABRINA,
  TIPOS_DE_SECCION,
  TEXTOS_DE_DATOS_DE_PERFUME,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  VARIANTES,
  VARIANTES_DE_LUJO,
  anclaDe,
  anclaDeProducto,
  anclasDeProductos,
  armarMolde,
  claveDeComparacion,
  elMoldeTieneDatosDePerfume,
  esMoldeGenerico,
  esMoldeVigente,
  esSlugReservado,
  esTipoDeLujo,
  esTipoExclusivo,
  esVarianteDe,
  normalizarNumeroDeBotella,
  vocabularioDeProducto,
  type Molde,
  type TipoDeSeccion,
} from "../src/catalogo";
import { esPaletaOscura, type PaletaDelAlta } from "../src/alta/claves";
import { ProductoSchema } from "../src/contrato";
import { contenidoDeSabrina } from "../src/fixtures/contenidoDeSabrina";
import { seccionesDeMuestraDePerfumes } from "../src/fixtures/perfumes";

const RAYA_LARGA = String.fromCharCode(0x2014);

/**
 * Las palabras de perfume que un sitio de comercios no dice (diseño del molde de comercios, 5.3). Copia de la original, en
 * `apps/cms/tests/soporte/palabrasDePerfume.ts`: este paquete no depende de `apps/cms`.
 */
const PALABRAS_DE_PERFUME = /perfum|fragan|olfat|decant|#perfume\//i;

/** Los 16 tipos que ofrece hoy el molde de Sabrina: no ofrece `portada` ni `propuestas` (diseño, sección 12). */
const TIPOS_DE_SABRINA_HOY: readonly TipoDeSeccion[] = [
  "faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito",
  "galeria", "contenidos", "cifras", "enlaces",
  "sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels",
];

/** Los seis tipos de catálogo que suma el molde de marca personal, en su orden. */
const TIPOS_NUEVOS = ["portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos"] as const;

/**
 * Las variantes que suma el rediseño de los sitios (DP1 del rediseño). Van al final de su lista, así la primera, la de partida de
 * cada sección, no cambia. Solo las lista el molde de decants (tarea 5): Sabrina, marca personal y perfumes ofrecen las variantes
 * de siempre.
 */
const VARIANTES_DEL_REDISENO = {
  portada: ["giro"],
  catalogo: ["vitrina"],
  enlaces: ["conFoto"],
  pasarelaDeProductos: ["giros"],
} as const satisfies Partial<Record<TipoDeSeccion, readonly string[]>>;

/** Las variantes del catálogo de un tipo que no son nuevas del rediseño: las que ofrece un molde que lista todas las de hoy. */
function variantesDeHoy(tipo: TipoDeSeccion): string[] {
  const nuevas = (VARIANTES_DEL_REDISENO as Partial<Record<TipoDeSeccion, readonly string[]>>)[tipo] ?? [];
  return VARIANTES[tipo].filter((variante) => !(nuevas as readonly string[]).includes(variante));
}

/** Las listas de variantes de los moldes que el rediseño no toca: Sabrina, marca personal y perfumes (el de decants las suma). */
const TIPOS_DE_LOS_MOLDES_DE_HOY = {
  sabrina: {
    sabrinaHero: ["escenas"], sobreMi: ["fotoAlCostado"], proposito: ["frase"], sabrinaPilares: ["mosaico"], sabrinaReels: ["pasarela"],
    sabrinaPack: ["destacado"], comoTrabajo: ["pasos"], sabrinaExperiencias: ["galeria"], testimonios: ["destacadoYLista"], marcas: ["franja"],
    galeria: ["mosaico", "tira"], contenidos: ["tira", "cuadricula"], cifras: ["franja", "destacada"], enlaces: ["lista", "columnas"],
    faq: ["acordeon", "abierta"], contacto: ["formulario"],
  },
  marcaPersonal: {
    portada: ["retratoAlCostado", "fotoCompleta"], sobreMi: ["fotoAlCostado"], galeria: ["mosaico", "tira"], cifras: ["franja", "destacada"],
    faq: ["acordeon", "abierta"], testimonios: ["destacadoYLista"], contacto: ["formulario"], marcas: ["franja"], comoTrabajo: ["pasos"],
    proposito: ["frase"], enlaces: ["lista", "columnas"], propuestas: ["destacadaYLista", "filas"], contenidos: ["tira", "cuadricula"],
  },
  perfumes: {
    portada: ["retratoAlCostado", "fotoCompleta"], sobreMi: ["fotoAlCostado"], galeria: ["mosaico", "tira"], testimonios: ["destacadoYLista"],
    comoTrabajo: ["pasos"], marcas: ["franja"], proposito: ["frase"], faq: ["acordeon", "abierta"], contacto: ["formulario"],
    catalogo: ["grilla", "lista"], destacados: ["protagonista", "tira"], promociones: ["precios", "vitrina"], local: ["fotoYDatos", "datos"],
    enlaces: ["lista", "columnas"],
  },
} as const;

/** Lo que el rediseño le suma al molde de decants (tarea 5, G2 del preflight): la vitrina va primera, y `escenario` se queda (D10). */
const TIPOS_DEL_MOLDE_DE_DECANTS = {
  portada: ["retratoAlCostado", "fotoCompleta", "giro"],
  decantsQueEs: ["fotoYExplicacion", "definicion"],
  pasarelaDeProductos: ["giros", "escenario"],
  catalogo: ["vitrina", "grilla", "lista"],
  productoEstrella: ["secuencia"],
  decantsCombos: ["porOcasion"],
  decantsComoPedir: ["pasos"],
  promociones: ["precios", "vitrina"],
  faq: ["acordeon", "abierta"],
  testimonios: ["destacadoYLista"],
  enlaces: ["lista", "columnas", "conFoto"],
} as const;

/** Una copia editable del molde de Sabrina, para romper una regla por vez. */
function moldeCon(cambios: Partial<Molde>): Molde {
  return { ...MOLDE_SABRINA, ...cambios };
}

/** Todo valor de una propiedad `icono`, a cualquier profundidad. */
function iconosDe(valor: unknown, encontrados: string[] = []): string[] {
  if (Array.isArray(valor)) {
    for (const item of valor) iconosDe(item, encontrados);
  } else if (typeof valor === "object" && valor !== null) {
    for (const [clave, hijo] of Object.entries(valor)) {
      if (clave === "icono" && typeof hijo === "string") encontrados.push(hijo);
      else iconosDe(hijo, encontrados);
    }
  }
  return encontrados;
}

describe("catálogo de claves", () => {
  it("cada tipo tiene variantes, familia por variante y etiqueta", () => {
    for (const tipo of TIPOS_DE_SECCION) {
      const variantes = VARIANTES[tipo] as readonly string[];
      expect(variantes.length, tipo).toBeGreaterThan(0);
      const familias = FAMILIAS[tipo] as Record<string, string>;
      expect(Object.keys(familias).sort(), tipo).toEqual([...variantes].sort());
      for (const variante of variantes) expect(familias[variante], `${tipo}.${variante}`).toBeTruthy();
      expect(ETIQUETAS_DE_TIPO[tipo], tipo).toBeTruthy();
    }
  });

  it("los tipos son los de catálogo, después las exclusivas de Sabrina, las de decants, las de Axs y al final las de lujo, sin repetir", () => {
    expect(TIPOS_DE_SECCION).toEqual([
      ...TIPOS_DE_CATALOGO,
      ...TIPOS_DE_SABRINA,
      ...TIPOS_DE_DECANTS,
      "axsPortada",
      "axsRubros",
      "axsPanel",
      "axsPlanes",
      "axsAMedida",
      "axsLujo",
      "axsCierre",
      "axsLegales",
      ...TIPOS_DE_LUJO,
    ]);
    expect(TIPOS_DE_DECANTS).toEqual(["decantsQueEs", "decantsComoPedir", "decantsCombos"]);
    expect(TIPOS_DE_LUJO).toEqual(["pasarelaDeProductos", "productoEstrella"]);
    expect(new Set(TIPOS_DE_SECCION).size).toBe(TIPOS_DE_SECCION.length);
    expect(TIPOS_DE_CATALOGO).toEqual([
      "faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito",
      "portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos",
      "catalogo", "destacados", "promociones", "local",
    ]);
    expect(TIPOS_DE_SABRINA).toEqual(["sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels"]);
  });

  it("las variantes son las de DP1", () => {
    expect(VARIANTES).toEqual({
      faq: ["acordeon", "abierta"],
      testimonios: ["destacadoYLista"],
      sobreMi: ["fotoAlCostado"],
      contacto: ["formulario"],
      marcas: ["franja"],
      comoTrabajo: ["pasos"],
      proposito: ["frase"],
      portada: ["retratoAlCostado", "fotoCompleta", "giro"],
      galeria: ["mosaico", "tira"],
      enlaces: ["lista", "columnas", "conFoto"],
      cifras: ["franja", "destacada"],
      propuestas: ["destacadaYLista", "filas"],
      contenidos: ["tira", "cuadricula"],
      catalogo: ["grilla", "lista", "vitrina"],
      destacados: ["protagonista", "tira"],
      promociones: ["precios", "vitrina"],
      local: ["fotoYDatos", "datos"],
      sabrinaHero: ["escenas"],
      sabrinaPilares: ["mosaico"],
      sabrinaExperiencias: ["galeria"],
      sabrinaPack: ["destacado"],
      sabrinaReels: ["pasarela"],
      decantsQueEs: ["fotoYExplicacion", "definicion"],
      decantsComoPedir: ["pasos"],
      decantsCombos: ["porOcasion"],
      axsPortada: ["muestrario"],
      axsRubros: ["filas"],
      axsPanel: ["celulares"],
      axsPlanes: ["dosPlanes"],
      axsAMedida: ["encargo"],
      axsLujo: ["grabacion"],
      axsCierre: ["llamado"],
      axsLegales: ["documento"],
      pasarelaDeProductos: ["escenario", "giros"],
      productoEstrella: ["secuencia"],
    });
  });

  it("las familias son las del diseño de cada variante", () => {
    expect(FAMILIAS).toEqual({
      faq: { acordeon: "preguntas", abierta: "preguntas" },
      testimonios: { destacadoYLista: "citas" },
      sobreMi: { fotoAlCostado: "imagenYTexto" },
      contacto: { formulario: "formulario" },
      marcas: { franja: "franja" },
      comoTrabajo: { pasos: "pasos" },
      proposito: { frase: "frase" },
      portada: { retratoAlCostado: "portada", fotoCompleta: "portada", giro: "portada" },
      galeria: { mosaico: "galeria", tira: "tira" },
      enlaces: { lista: "enlaces", columnas: "enlaces", conFoto: "enlaces" },
      cifras: { franja: "cifras", destacada: "cifras" },
      propuestas: { destacadaYLista: "ofertas", filas: "ofertas" },
      contenidos: { tira: "tira", cuadricula: "galeria" },
      catalogo: { grilla: "productos", lista: "listaDePrecios", vitrina: "productos" },
      destacados: { protagonista: "imagenYTexto", tira: "tira" },
      promociones: { precios: "listaDePrecios", vitrina: "galeria" },
      local: { fotoYDatos: "imagenYTexto", datos: "datos" },
      sabrinaHero: { escenas: "portada" },
      sabrinaPilares: { mosaico: "mosaico" },
      sabrinaExperiencias: { galeria: "galeria" },
      sabrinaPack: { destacado: "imagenYTexto" },
      sabrinaReels: { pasarela: "video" },
      decantsQueEs: { fotoYExplicacion: "imagenYTexto", definicion: "frase" },
      decantsComoPedir: { pasos: "pasos" },
      decantsCombos: { porOcasion: "ofertas" },
      axsPortada: { muestrario: "portada" },
      axsRubros: { filas: "imagenYTexto" },
      axsPanel: { celulares: "imagenYTexto" },
      axsPlanes: { dosPlanes: "ofertas" },
      axsAMedida: { encargo: "imagenYTexto" },
      axsLujo: { grabacion: "video" },
      axsCierre: { llamado: "frase" },
      axsLegales: { documento: "documento" },
      pasarelaDeProductos: { escenario: "escenario", giros: "escenario" },
      productoEstrella: { secuencia: "escenario" },
    });
  });

  it("las variantes y familias nuevas son las de DP1 y DP2", () => {
    const nuevas = Object.fromEntries(TIPOS_NUEVOS.map((tipo) => [tipo, [VARIANTES[tipo], FAMILIAS[tipo]]]));
    expect(nuevas).toEqual({
      portada: [["retratoAlCostado", "fotoCompleta", "giro"], { retratoAlCostado: "portada", fotoCompleta: "portada", giro: "portada" }],
      galeria: [["mosaico", "tira"], { mosaico: "galeria", tira: "tira" }],
      enlaces: [["lista", "columnas", "conFoto"], { lista: "enlaces", columnas: "enlaces", conFoto: "enlaces" }],
      cifras: [["franja", "destacada"], { franja: "cifras", destacada: "cifras" }],
      propuestas: [["destacadaYLista", "filas"], { destacadaYLista: "ofertas", filas: "ofertas" }],
      contenidos: [["tira", "cuadricula"], { tira: "tira", cuadricula: "galeria" }],
    });
    expect(Object.fromEntries(TIPOS_NUEVOS.map((tipo) => [tipo, ETIQUETAS_DE_TIPO[tipo]]))).toEqual({
      portada: "Portada",
      galeria: "Galería",
      enlaces: "Enlaces",
      cifras: "Cifras",
      propuestas: "Propuestas",
      contenidos: "Contenidos",
    });
  });

  it("las cuatro secciones de productos tienen sus etiquetas y sus familias nuevas (DP1 y DP2 del molde de perfumerías)", () => {
    expect(Object.fromEntries(["catalogo", "destacados", "promociones", "local"].map((tipo) => [tipo, ETIQUETAS_DE_TIPO[tipo as TipoDeSeccion]]))).toEqual({
      catalogo: "Catálogo",
      destacados: "Destacados",
      promociones: "Promociones",
      local: "Local",
    });
    // Ninguna es exclusiva: son de catálogo y cualquier molde las puede ofrecer.
    for (const tipo of ["catalogo", "destacados", "promociones", "local"] as const) expect(esTipoExclusivo(tipo), tipo).toBe(false);
  });

  it("esTipoExclusivo distingue las de catálogo de las de un sitio", () => {
    for (const tipo of TIPOS_DE_CATALOGO) expect(esTipoExclusivo(tipo), tipo).toBe(false);
    for (const tipo of TIPOS_DE_SABRINA) expect(esTipoExclusivo(tipo), tipo).toBe(true);
    for (const tipo of TIPOS_DE_DECANTS) expect(esTipoExclusivo(tipo), tipo).toBe(true);
  });

  it("las tres exclusivas de decants tienen su etiqueta, su variante y su familia, y ningún molde genérico las puede listar (DP1 del sitio de decants)", () => {
    expect(Object.fromEntries(TIPOS_DE_DECANTS.map((tipo) => [tipo, ETIQUETAS_DE_TIPO[tipo]]))).toEqual({
      decantsQueEs: "Qué es un decant",
      decantsComoPedir: "Cómo pedir",
      decantsCombos: "Combos",
    });
    expect(VARIANTES.decantsQueEs).toEqual(["fotoYExplicacion", "definicion"]);
    expect([FAMILIAS.decantsQueEs.fotoYExplicacion, FAMILIAS.decantsQueEs.definicion]).toEqual(["imagenYTexto", "frase"]);
    expect(FAMILIAS.decantsComoPedir.pasos).toBe("pasos");
    expect(FAMILIAS.decantsCombos.porOcasion).toBe("ofertas");
    // Un molde genérico no puede listar ninguna: son exclusivas del sitio de decants.
    for (const tipo of TIPOS_DE_DECANTS) {
      expect(() => armarMolde({ ...MOLDE_MARCA_PERSONAL, tipos: { ...MOLDE_MARCA_PERSONAL.tipos, [tipo]: VARIANTES[tipo] } as Molde["tipos"] })).toThrow(
        /molde genérico no puede usar la sección exclusiva/,
      );
    }
  });

  it("las dos de lujo tienen su etiqueta, su variante y la familia escenario, y no son de catálogo (diseño del molde de perfumerías, sección 8)", () => {
    expect(ETIQUETAS_DE_TIPO.pasarelaDeProductos).toBe("Pasarela de productos");
    expect(ETIQUETAS_DE_TIPO.productoEstrella).toBe("Producto estrella");
    for (const tipo of TIPOS_DE_LUJO) {
      expect(TIPOS_DE_CATALOGO as readonly string[], tipo).not.toContain(tipo);
      expect(esTipoExclusivo(tipo), tipo).toBe(true);
      expect(ETIQUETAS_DE_TIPO[tipo], tipo).not.toContain(RAYA_LARGA);
    }
  });

  it("esTipoDeLujo reconoce solo las dos de lujo", () => {
    for (const tipo of TIPOS_DE_LUJO) expect(esTipoDeLujo(tipo), tipo).toBe(true);
    for (const tipo of [...TIPOS_DE_CATALOGO, ...TIPOS_DE_SABRINA]) expect(esTipoDeLujo(tipo), tipo).toBe(false);
    for (const otro of [undefined, null, "", "pasarela", "toString", 3]) expect(esTipoDeLujo(otro), String(otro)).toBe(false);
  });

  it("esVarianteDe distingue las variantes de un tipo", () => {
    expect(esVarianteDe("faq", "abierta")).toBe(true);
    expect(esVarianteDe("faq", "mosaico")).toBe(false);
    expect(esVarianteDe("sabrinaPilares", "mosaico")).toBe(true);
    expect(esVarianteDe("sabrinaPilares", "")).toBe(false);
  });

  it("esVarianteDe es falso con un tipo que no existe y con claves heredadas", () => {
    expect(esVarianteDe("noExiste" as TipoDeSeccion, "acordeon")).toBe(false);
    expect(esVarianteDe("toString" as TipoDeSeccion, "length")).toBe(false);
  });

  it("anclaDe quita el prefijo del molde", () => {
    expect(anclaDe("sabrinaPilares")).toBe("pilares");
    expect(anclaDe("sabrinaReels")).toBe("reels");
    expect(anclaDe("sabrinaHero")).toBe("hero");
    expect(anclaDe("contacto")).toBe("contacto");
    expect(anclaDe("faq")).toBe("faq");
    expect(anclaDe("comoTrabajo")).toBe("comoTrabajo");
  });

  it("los anclas de hoy no cambian", () => {
    expect([anclaDe("sabrinaPilares"), anclaDe("contacto"), anclaDe("sabrinaReels")]).toEqual(["pilares", "contacto", "reels"]);
  });

  it("todo ícono que usa hoy el contenido de Sabrina está en la lista", () => {
    const usados = iconosDe(contenidoDeSabrina);
    expect(usados.length).toBeGreaterThan(0);
    for (const icono of usados) expect(ICONOS, icono).toContain(icono);
  });

  it("la lista de íconos tiene los genéricos de enlaces y los logos de las redes, sin repetir y en orden", () => {
    for (const icono of [
      "link", "globe", "envelope-simple", "instagram-logo", "tiktok-logo", "facebook-logo", "youtube-logo",
      "whatsapp-logo", "linkedin-logo", "x-logo", "spotify-logo", "pinterest-logo",
    ]) {
      expect(ICONOS, icono).toContain(icono);
    }
    expect(new Set(ICONOS).size).toBe(ICONOS.length);
    expect([...ICONOS]).toEqual([...ICONOS].sort());
    for (const icono of ICONOS) expect(icono, icono).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("la lista suma los íconos que eligen las secciones nuevas", () => {
    for (const icono of [
      "calendar-blank", "chart-line-up", "eye", "play", "shopping-bag",
      "instagram-logo", "tiktok-logo", "youtube-logo", "spotify-logo", "facebook-logo", "link", "storefront",
      "microphone", "camera", "map-pin", "envelope-simple", "image",
    ]) {
      expect(ICONOS, icono).toContain(icono);
    }
    // Los que solo dibujan los componentes no se eligen (D49).
    for (const fijo of ["user", "caret-left", "caret-right", "arrow-up-right", "warning-circle"]) expect(ICONOS, fijo).not.toContain(fijo);
    expect(ICONOS).toHaveLength(54);
  });

  it("las redes de una pieza de contenidos son las del diseño", () => {
    expect(REDES).toEqual(["instagram", "tiktok", "youtube", "otra"]);
  });

  it("los slugs reservados se reconocen sin importar mayúsculas", () => {
    expect(SLUGS_RESERVADOS).toEqual(["www", "api", "cms", "panel", "admin", "app", "axs", "mail", "static", "vista-previa", "s", "muestrario"]);
    for (const slug of ["WWW", "Panel", "vista-previa", "S", "muestrario", "Admin"]) expect(esSlugReservado(slug), slug).toBe(true);
    for (const slug of ["rocio-villalba", "sabrina", "ss", "www2", "panel-de-ana", ""]) expect(esSlugReservado(slug), slug).toBe(false);
  });

  it("las paletas y los estilos reservados están desde el principio, con su etiqueta", () => {
    expect(CLAVES_DE_PALETA).toEqual([
      "sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud", "casaBenitezPiedra", "casaBenitezNoche",
      "sabrinaCacao", "decantsBotella", "decantsNoche", "axsDia", "axsNoche",
    ]);
    // Las dos de Casa Benítez siguen en la base, sin uso (D4 del rediseño): conservan su etiqueta para una fila vieja.
    expect([ETIQUETAS_DE_PALETA.casaBenitezPiedra, ETIQUETAS_DE_PALETA.casaBenitezNoche]).toEqual(["Piedra", "Noche"]);
    expect(ETIQUETAS_DE_PALETA.sabrinaCacao).toBe("Cacao");
    expect([ETIQUETAS_DE_PALETA.decantsBotella, ETIQUETAS_DE_PALETA.decantsNoche]).toEqual(["Botella", "Noche"]);
    expect([ETIQUETAS_DE_PALETA.axsDia, ETIQUETAS_DE_PALETA.axsNoche]).toEqual(["Día", "Noche"]);
    expect(CLAVES_DE_ESTILO).toEqual(["suave", "sin-animacion"]);
    for (const clave of CLAVES_DE_PALETA) expect(ETIQUETAS_DE_PALETA[clave], clave).toBeTruthy();
    for (const clave of CLAVES_DE_ESTILO) expect(ETIQUETAS_DE_ESTILO[clave], clave).toBeTruthy();
  });

  it("ninguna etiqueta tiene em-dash", () => {
    const etiquetas = [
      ...Object.values(ETIQUETAS_DE_TIPO),
      ...Object.values(ETIQUETAS_DE_PALETA),
      ...Object.values(ETIQUETAS_DE_ESTILO),
    ];
    expect(etiquetas.length).toBeGreaterThan(0);
    for (const etiqueta of etiquetas) expect(etiqueta).not.toContain(RAYA_LARGA);
  });

  it("ninguna etiqueta nueva tiene em-dash", () => {
    const nuevas = [
      ...TIPOS_NUEVOS.map((tipo) => ETIQUETAS_DE_TIPO[tipo]),
      ETIQUETAS_DE_PALETA.lapacho,
      ETIQUETAS_DE_PALETA.banado,
      ETIQUETAS_DE_PALETA.laguna,
      ETIQUETAS_DE_PALETA.noche,
      ETIQUETAS_DE_PALETA.azahar,
      ETIQUETAS_DE_PALETA.iris,
      ETIQUETAS_DE_PALETA.oud,
    ];
    expect([ETIQUETAS_DE_PALETA.lapacho, ETIQUETAS_DE_PALETA.banado, ETIQUETAS_DE_PALETA.laguna, ETIQUETAS_DE_PALETA.noche]).toEqual([
      "Lapacho",
      "Bañado",
      "Laguna",
      "Noche",
    ]);
    expect([ETIQUETAS_DE_PALETA.azahar, ETIQUETAS_DE_PALETA.iris, ETIQUETAS_DE_PALETA.oud]).toEqual(["Azahar", "Iris", "Oud"]);
    for (const etiqueta of nuevas) expect(etiqueta, etiqueta).not.toContain(RAYA_LARGA);
  });

  it("la etiqueta de sobreMi es Presentación", () => {
    // Una etiqueta de bloque es una por tipo y vale para todos los moldes: «Sobre mí» no le sirve a un negocio (D11).
    expect(ETIQUETAS_DE_TIPO.sobreMi).toBe("Presentación");
  });

  it("ninguna etiqueta dice «clienta»", () => {
    const etiquetas = [
      ...Object.values(ETIQUETAS_DE_TIPO),
      ...Object.values(ETIQUETAS_DE_PALETA),
      ...Object.values(ETIQUETAS_DE_ESTILO),
    ];
    for (const etiqueta of etiquetas) expect(etiqueta).not.toMatch(/clienta/i);
  });
});

describe("moldes", () => {
  it("armarMolde acepta los tres campos nuevos: ofreceLogo, generoYFamiliaOpcionales y un mínimo de filtros entero de 2 o más", () => {
    const molde = armarMolde(moldeCon({ ofreceLogo: true, generoYFamiliaOpcionales: true, minimoParaFiltros: 6 }));
    expect(molde.ofreceLogo).toBe(true);
    expect(molde.generoYFamiliaOpcionales).toBe(true);
    expect(molde.minimoParaFiltros).toBe(6);
    expect(armarMolde(moldeCon({ minimoParaFiltros: 2 })).minimoParaFiltros).toBe(2);
  });

  it("armarMolde acepta ocultaSinPrecioEnTodoElSitio (D22 para todo el sitio) y lo deja como está", () => {
    expect(armarMolde(moldeCon({ ocultaSinPrecioEnTodoElSitio: true })).ocultaSinPrecioEnTodoElSitio).toBe(true);
    expect(armarMolde(moldeCon({})).ocultaSinPrecioEnTodoElSitio).toBeUndefined();
  });

  it("armarMolde rechaza un mínimo de filtros que no es entero de 2 o más", () => {
    for (const invalido of [1, 0, -3, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => armarMolde(moldeCon({ minimoParaFiltros: invalido })), String(invalido)).toThrow(/minimoParaFiltros/);
    }
  });

  it("solo el molde de decants declara los campos nuevos: Acosta, Rocío y Sabrina siguen como estaban", () => {
    // Comercios declara solo el género y la familia opcionales, como decants (diseño del molde de comercios, 5.1).
    expect(MOLDE_COMERCIOS.generoYFamiliaOpcionales).toBe(true);
    for (const molde of Object.values(MOLDES).filter((candidato) => candidato.clave !== "decants")) {
      if (molde.clave === "comercios") {
        expect([molde.ocultaSinPrecioEnTodoElSitio, molde.ofreceLogo, molde.minimoParaFiltros]).toEqual([undefined, undefined, undefined]);
        continue;
      }
      expect(molde.ocultaSinPrecioEnTodoElSitio, molde.clave).toBeUndefined();
      expect(molde.ofreceLogo, molde.clave).toBeUndefined();
      expect(molde.generoYFamiliaOpcionales, molde.clave).toBeUndefined();
      expect(molde.minimoParaFiltros, molde.clave).toBeUndefined();
    }
  });

  it("armarMolde falla con una obligatoria que no está entre sus tipos", () => {
    const sinPack = { ...MOLDE_SABRINA.tipos };
    delete sinPack.sabrinaPack;
    expect(() => armarMolde(moldeCon({ tipos: sinPack, obligatorias: ["sabrinaHero", "sabrinaPack"] }))).toThrow(
      /obligatoria «sabrinaPack» no está entre los tipos/,
    );
  });

  it("armarMolde falla con un tipo de alPrincipio que no está entre sus tipos", () => {
    const sinHero = { ...MOLDE_SABRINA.tipos };
    delete sinHero.sabrinaHero;
    expect(() => armarMolde(moldeCon({ tipos: sinHero, obligatorias: [], alPrincipio: ["sabrinaHero"], minimoDeVisibles: 4 }))).toThrow(
      /alPrincipio «sabrinaHero» no está entre los tipos/,
    );
  });

  it("armarMolde falla con una variante que el catálogo no tiene", () => {
    const tipos = { ...MOLDE_SABRINA.tipos, faq: ["acordeon", "inventada"] } as unknown as Molde["tipos"];
    expect(() => armarMolde(moldeCon({ tipos }))).toThrow(/variante «inventada» de «faq» no está en el catálogo/);
  });

  it("armarMolde falla con un tipo que el catálogo no tiene", () => {
    const tipos = { ...MOLDE_SABRINA.tipos, inventado: ["a"] } as unknown as Molde["tipos"];
    expect(() => armarMolde(moldeCon({ tipos }))).toThrow(/tipo «inventado» no está en el catálogo/);
  });

  it("armarMolde falla con un mínimo menor que la cantidad de obligatorias", () => {
    expect(() => armarMolde(moldeCon({ obligatorias: ["sabrinaHero", "sabrinaPack"], minimoDeVisibles: 1 }))).toThrow(
      /mínimo de visibles \(1\) es menor que la cantidad de obligatorias \(2\)/,
    );
  });

  it("un molde con un tipo sin variantes no se arma", () => {
    const tipos = { ...MOLDE_SABRINA.tipos, faq: [] };
    expect(() => armarMolde(moldeCon({ tipos }))).toThrow("Molde «sabrina»: el tipo «faq» no tiene variantes.");
  });

  it("con una obligatoria repetida tampoco", () => {
    expect(() => armarMolde(moldeCon({ obligatorias: ["sabrinaHero", "sabrinaHero"] }))).toThrow(
      "Molde «sabrina»: la obligatoria «sabrinaHero» está repetida.",
    );
  });

  it("con alPrincipio repetido tampoco", () => {
    expect(() => armarMolde(moldeCon({ alPrincipio: ["sabrinaHero", "sobreMi", "sabrinaHero"] }))).toThrow(
      "Molde «sabrina»: el tipo de alPrincipio «sabrinaHero» está repetido.",
    );
  });

  it("con un mínimo mayor que sus tipos tampoco", () => {
    const cantidad = Object.keys(MOLDE_SABRINA.tipos).length;
    expect(() => armarMolde(moldeCon({ minimoDeVisibles: cantidad + 1 }))).toThrow(
      `Molde «sabrina»: el mínimo de visibles (${cantidad + 1}) es mayor que la cantidad de tipos (${cantidad}).`,
    );
    // Igual a la cantidad de tipos sí se arma: el sitio muestra todo.
    expect(() => armarMolde(moldeCon({ minimoDeVisibles: cantidad }))).not.toThrow();
  });

  it("armarMolde falla sin paletas", () => {
    expect(() => armarMolde(moldeCon({ paletas: [] }))).toThrow(/necesita al menos una paleta/);
  });

  it("armarMolde falla sin estilos", () => {
    expect(() => armarMolde(moldeCon({ estilos: [] }))).toThrow(/necesita al menos un estilo de animación/);
  });

  it("armarMolde devuelve el molde cuando es válido", () => {
    expect(armarMolde(MOLDE_SABRINA)).toBe(MOLDE_SABRINA);
  });

  it("el molde de Sabrina es el del diseño", () => {
    expect(MOLDE_SABRINA.clave).toBe("sabrina");
    expect(MOLDE_SABRINA.obligatorias).toEqual(["sabrinaHero"]);
    expect(MOLDE_SABRINA.alPrincipio).toEqual(["sabrinaHero"]);
    expect(MOLDE_SABRINA.minimoDeVisibles).toBe(4);
    // La Rosa sigue primera: es la de su sitio publicado. Cacao es la oscura (D86).
    expect(MOLDE_SABRINA.paletas).toEqual(["sabrinaRosa", "sabrinaAlternativa", "sabrinaCacao"]);
    expect(MOLDE_SABRINA.estilos).toEqual(["suave", "sin-animacion"]);
    expect(Object.keys(MOLDE_SABRINA.tipos).sort()).toEqual([...TIPOS_DE_SABRINA_HOY].sort());
    // Ofrece todas las variantes del catálogo de sus tipos que no son nuevas del rediseño (desde la tarea 17, también las preguntas
    // abiertas), y la primera es la que su sitio usa hoy.
    for (const tipo of TIPOS_DE_SABRINA_HOY) {
      const variantes = MOLDE_SABRINA.tipos[tipo] as readonly string[];
      expect(variantes, tipo).toEqual(variantesDeHoy(tipo));
    }
    expect(MOLDE_SABRINA.tipos.faq).toEqual(["acordeon", "abierta"]);
  });

  it("el molde de Sabrina ofrece galería, contenidos, cifras y enlaces, con todas sus variantes", () => {
    expect(MOLDE_SABRINA.tipos.galeria).toEqual(["mosaico", "tira"]);
    expect(MOLDE_SABRINA.tipos.contenidos).toEqual(["tira", "cuadricula"]);
    expect(MOLDE_SABRINA.tipos.cifras).toEqual(["franja", "destacada"]);
    expect(MOLDE_SABRINA.tipos.enlaces).toEqual(["lista", "columnas"]);
  });

  it("los moldes se buscan por clave", () => {
    expect(MOLDES.sabrina).toBe(MOLDE_SABRINA);
    expect(MOLDES.marcaPersonal).toBe(MOLDE_MARCA_PERSONAL);
    expect(MOLDES.perfumes).toBe(MOLDE_PERFUMES);
    expect(MOLDES.decants).toBe(MOLDE_DECANTS);
    expect(MOLDES.comercios).toBe(MOLDE_COMERCIOS);
  });

  it("la base acepta el molde de Casa Benítez, que se quitó, pero no tiene molde (D1 y D4 del rediseño)", () => {
    // El valor sigue en el tipo enumerado de la base: las migraciones no se editan.
    expect(CLAVES_DE_MOLDE).toEqual(["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants", "axs", "comercios"]);
    expect(CLAVES_DE_MOLDE_QUITADAS).toEqual(["casaBenitez"]);
    expect(Object.keys(MOLDES)).toEqual(["sabrina", "marcaPersonal", "perfumes", "decants", "axs", "comercios"]);
    expect(Object.hasOwn(MOLDES, "casaBenitez")).toBe(false);
    expect(CLAVES_DE_MOLDE.filter((clave) => esMoldeVigente(clave))).toEqual(Object.keys(MOLDES));
    for (const valor of ["casaBenitez", "otro", 3, null]) expect(esMoldeVigente(valor), String(valor)).toBe(false);
  });

  it("un molde genérico no puede listar una exclusiva", () => {
    const conExclusiva: Molde = { ...MOLDE_MARCA_PERSONAL, tipos: { ...MOLDE_MARCA_PERSONAL.tipos, sabrinaPilares: ["mosaico"] } };
    expect(() => armarMolde(conExclusiva)).toThrow(
      "Molde «marcaPersonal»: un molde genérico no puede usar la sección exclusiva «sabrinaPilares».",
    );
    // Uno a medida sí: el de Sabrina lista sus exclusivas, también `sabrinaPilares`.
    expect(MOLDE_SABRINA.tipos.sabrinaPilares).toEqual(["mosaico"]);
    expect(() => armarMolde(MOLDE_SABRINA)).not.toThrow();
  });

  it("el plan del molde coincide con la lista de moldes genéricos", () => {
    // Comercios va al final, en el orden de los tipos enumerados de la base (DP9 del molde de comercios).
    expect(CLAVES_DE_MOLDE_GENERICO).toEqual(["marcaPersonal", "perfumes", "comercios"]);
    for (const clave of Object.keys(MOLDES) as Array<keyof typeof MOLDES>) {
      expect(MOLDES[clave].plan, clave).toBe((CLAVES_DE_MOLDE_GENERICO as readonly string[]).includes(clave) ? "generico" : "aMedida");
    }
    expect(() => armarMolde({ ...MOLDE_MARCA_PERSONAL, plan: "aMedida" })).toThrow(
      "Molde «marcaPersonal»: el plan no coincide con CLAVES_DE_MOLDE_GENERICO.",
    );
    expect(() => armarMolde(moldeCon({ plan: "generico" }))).toThrow("Molde «sabrina»: el plan no coincide con CLAVES_DE_MOLDE_GENERICO.");
  });

  it("el molde de Sabrina es a medida", () => {
    expect(MOLDE_SABRINA.plan).toBe("aMedida");
    expect(esMoldeGenerico("sabrina")).toBe(false);
  });

  it("el de marca personal es genérico", () => {
    expect(MOLDE_MARCA_PERSONAL.plan).toBe("generico");
    expect(esMoldeGenerico("marcaPersonal")).toBe(true);
    for (const otro of [undefined, null, "", "otro", "toString", 3]) expect(esMoldeGenerico(otro), String(otro)).toBe(false);
  });

  it("el molde de marca personal queda con los 13 tipos, el parámetro de lugares admite hasta 13, y tiene la portada obligatoria y primera, sus cuatro paletas y mínimo 3", () => {
    expect(MOLDE_MARCA_PERSONAL.clave).toBe("marcaPersonal");
    expect(MOLDE_MARCA_PERSONAL.tipos).toEqual({
      portada: ["retratoAlCostado", "fotoCompleta"],
      sobreMi: ["fotoAlCostado"],
      galeria: ["mosaico", "tira"],
      cifras: ["franja", "destacada"],
      faq: ["acordeon", "abierta"],
      testimonios: ["destacadoYLista"],
      contacto: ["formulario"],
      marcas: ["franja"],
      comoTrabajo: ["pasos"],
      proposito: ["frase"],
      enlaces: ["lista", "columnas"],
      propuestas: ["destacadaYLista", "filas"],
      contenidos: ["tira", "cuadricula"],
    });
    // Los trece tipos del diseño (sección 3), cada uno con todas sus variantes: el tope del parámetro de lugares es esa cantidad
    // (`topesDeLugares`, `globals/Parametros.ts`).
    expect(Object.keys(MOLDE_MARCA_PERSONAL.tipos)).toHaveLength(13);
    for (const tipo of Object.keys(MOLDE_MARCA_PERSONAL.tipos) as TipoDeSeccion[]) expect(MOLDE_MARCA_PERSONAL.tipos[tipo], tipo).toEqual(variantesDeHoy(tipo));
    expect(MOLDE_MARCA_PERSONAL.paletas).toEqual(["lapacho", "banado", "laguna", "noche"]);
    expect(MOLDE_MARCA_PERSONAL.estilos).toEqual(["suave", "sin-animacion"]);
    expect(MOLDE_MARCA_PERSONAL.obligatorias).toEqual(["portada"]);
    expect(MOLDE_MARCA_PERSONAL.alPrincipio).toEqual(["portada"]);
    expect(MOLDE_MARCA_PERSONAL.minimoDeVisibles).toBe(3);
    expect(armarMolde(MOLDE_MARCA_PERSONAL)).toBe(MOLDE_MARCA_PERSONAL);
  });

  it("el molde de perfumes es genérico", () => {
    expect(MOLDE_PERFUMES.plan).toBe("generico");
    expect(esMoldeGenerico("perfumes")).toBe(true);
    expect(() => armarMolde({ ...MOLDE_PERFUMES, plan: "aMedida" })).toThrow("Molde «perfumes»: el plan no coincide con CLAVES_DE_MOLDE_GENERICO.");
  });

  it("el molde de perfumes queda con 14 tipos y el parámetro admite hasta 14: suma los enlaces y lleva azahar, iris y oud, portada primera y mínimo 3", () => {
    // Los nueve del catálogo que le sirven a una perfumería y ya tenían componente (D10), el catálogo de la tarea 8, los
    // destacados y las promociones de la 9, el local de la 10 y los enlaces de la 7. El tope del parámetro de lugares es la
    // cantidad de tipos del molde (`topesDeLugares`, `globals/Parametros.ts`): 14.
    expect(MOLDE_PERFUMES.clave).toBe("perfumes");
    expect(MOLDE_PERFUMES.tipos).toEqual({
      portada: ["retratoAlCostado", "fotoCompleta"],
      sobreMi: ["fotoAlCostado"],
      galeria: ["mosaico", "tira"],
      testimonios: ["destacadoYLista"],
      comoTrabajo: ["pasos"],
      marcas: ["franja"],
      proposito: ["frase"],
      faq: ["acordeon", "abierta"],
      contacto: ["formulario"],
      catalogo: ["grilla", "lista"],
      destacados: ["protagonista", "tira"],
      promociones: ["precios", "vitrina"],
      local: ["fotoYDatos", "datos"],
      enlaces: ["lista", "columnas"],
    });
    expect(Object.keys(MOLDE_PERFUMES.tipos)).toHaveLength(14);
    for (const tipo of Object.keys(MOLDE_PERFUMES.tipos) as TipoDeSeccion[]) {
      expect(MOLDE_PERFUMES.tipos[tipo], tipo).toEqual(variantesDeHoy(tipo));
    }
    expect(MOLDE_PERFUMES.paletas).toEqual(["azahar", "iris", "oud"]);
    expect(MOLDE_PERFUMES.estilos).toEqual(["suave", "sin-animacion"]);
    expect(MOLDE_PERFUMES.obligatorias).toEqual(["portada"]);
    expect(MOLDE_PERFUMES.alPrincipio).toEqual(["portada"]);
    expect(MOLDE_PERFUMES.minimoDeVisibles).toBe(3);
    expect(armarMolde(MOLDE_PERFUMES)).toBe(MOLDE_PERFUMES);
  });

  it("el molde de comercios tiene las secciones, el orden y las obligatorias del de perfumes", () => {
    expect(MOLDE_COMERCIOS.clave).toBe("comercios");
    expect(MOLDE_COMERCIOS.plan).toBe("generico");
    expect(esMoldeGenerico("comercios")).toBe(true);
    expect(MOLDE_COMERCIOS.tipos).toEqual(MOLDE_PERFUMES.tipos);
    expect(Object.keys(MOLDE_COMERCIOS.tipos)).toEqual(Object.keys(MOLDE_PERFUMES.tipos));
    expect(MOLDE_COMERCIOS.estilos).toEqual(MOLDE_PERFUMES.estilos);
    expect(MOLDE_COMERCIOS.obligatorias).toEqual(MOLDE_PERFUMES.obligatorias);
    expect(MOLDE_COMERCIOS.alPrincipio).toEqual(MOLDE_PERFUMES.alPrincipio);
    expect(MOLDE_COMERCIOS.minimoDeVisibles).toBe(3);
    expect(MOLDE_COMERCIOS.generoYFamiliaOpcionales).toBe(true);
    expect(MOLDE_COMERCIOS.productoSinDatosDePerfume).toBe(true);
    expect(armarMolde(MOLDE_COMERCIOS)).toBe(MOLDE_COMERCIOS);
  });

  it("el molde de comercios ofrece Lapacho, Bañado, Laguna y Noche, y Noche es la oscura", () => {
    expect(MOLDE_COMERCIOS.paletas).toEqual(["lapacho", "banado", "laguna", "noche"]);
    expect(MOLDE_COMERCIOS.paletas.map((paleta) => ETIQUETAS_DE_PALETA[paleta])).toEqual(["Lapacho", "Bañado", "Laguna", "Noche"]);
    expect(MOLDE_COMERCIOS.paletas.filter((paleta) => esPaletaOscura(paleta as PaletaDelAlta))).toEqual(["noche"]);
  });

  it("solo comercios no tiene datos de perfume", () => {
    expect(elMoldeTieneDatosDePerfume("comercios")).toBe(false);
    for (const clave of ["perfumes", "decants", "marcaPersonal", undefined, "casaBenitez"]) {
      expect(elMoldeTieneDatosDePerfume(clave), String(clave)).toBe(true);
    }
    // Ningún otro molde declara la bandera: la lista vive en los moldes.
    expect(Object.values(MOLDES).filter((molde) => molde.productoSinDatosDePerfume === true).map((molde) => molde.clave)).toEqual(["comercios"]);
    for (const otro of [null, "", "otro", "toString", 3]) expect(elMoldeTieneDatosDePerfume(otro), String(otro)).toBe(true);
  });

  it("un molde genérico no puede usar una sección de lujo", () => {
    // Las secciones de lujo son solo del plan a medida (CLAUDE.md; `docs/anti-ia-principios.md`, sección 5). El mensaje dice
    // «de lujo» y no «exclusiva»: `armarMolde` mira el lujo antes que las exclusivas.
    for (const tipo of TIPOS_DE_LUJO) {
      const variantes = { pasarelaDeProductos: ["escenario"], productoEstrella: ["secuencia"] }[tipo];
      const conLujo = {
        ...MOLDE_PERFUMES,
        tipos: { ...MOLDE_PERFUMES.tipos, [tipo]: variantes },
        material: MATERIAL_DE_LUJO_DECANTS,
      } as Molde;
      expect(() => armarMolde(conLujo), tipo).toThrow(`Molde «perfumes»: un molde genérico no puede usar la sección de lujo «${tipo}».`);
    }
  });

  it("uno a medida sí", () => {
    expect(MOLDE_DECANTS.plan).toBe("aMedida");
    expect(MOLDE_DECANTS.tipos.pasarelaDeProductos).toEqual(["giros", "escenario"]);
    expect(MOLDE_DECANTS.tipos.productoEstrella).toEqual(["secuencia"]);
    expect(armarMolde(MOLDE_DECANTS)).toBe(MOLDE_DECANTS);
  });

  it("ningún molde genérico lista una sección de lujo ni trae material", () => {
    for (const clave of CLAVES_DE_MOLDE_GENERICO) {
      expect(Object.keys(MOLDES[clave].tipos).filter((tipo) => esTipoDeLujo(tipo)), clave).toEqual([]);
      expect(MOLDES[clave].material, clave).toBeUndefined();
    }
  });

  it("un molde que lista una sección de lujo sin su material no se arma", () => {
    // La portada con giro es la primera del molde y pide su material antes que las de lujo: se le deja el suyo para probar las otras.
    const soloElDeLaPortada = { ...MOLDE_DECANTS, material: { portada: MATERIAL_DE_LUJO_DECANTS.portada } };
    expect(() => armarMolde(soloElDeLaPortada)).toThrow("Molde «decants»: la sección de lujo «pasarelaDeProductos» no tiene material.");
    const { material: _material, ...sinMaterial } = MOLDE_DECANTS;
    expect(() => armarMolde(sinMaterial)).toThrow("Molde «decants»: la variante de lujo «giro» de «portada» no tiene material de portada.");
    const sinElDeLaEstrella = {
      ...MOLDE_DECANTS,
      material: { portada: MATERIAL_DE_LUJO_DECANTS.portada, pasarelaDeProductos: MATERIAL_DE_LUJO_DECANTS.pasarelaDeProductos },
    };
    expect(() => armarMolde(sinElDeLaEstrella)).toThrow("Molde «decants»: la sección de lujo «productoEstrella» no tiene material.");
    const conListaVacia = { ...MOLDE_DECANTS, material: { ...MATERIAL_DE_LUJO_DECANTS, productoEstrella: [] } };
    expect(() => armarMolde(conListaVacia)).toThrow("Molde «decants»: la sección de lujo «productoEstrella» no tiene material.");
  });

  it("el material es de las secciones de lujo que el molde lista, sin repetir claves", () => {
    const deMas = { ...MOLDE_SABRINA, material: { pasarelaDeProductos: ["zahir-noir"] } };
    expect(() => armarMolde(deMas)).toThrow("Molde «sabrina»: tiene material de «pasarelaDeProductos», que no lista.");
    const repetida = { ...MOLDE_DECANTS, material: { ...MATERIAL_DE_LUJO_DECANTS, productoEstrella: ["afnan-9pm"] } };
    expect(() => armarMolde(repetida)).toThrow("Molde «decants»: la clave de material «afnan-9pm» está repetida.");
  });

  it("el molde decants es a medida, con sus tipos y las dos de lujo, portada y qué es un decant primeras y obligatorias, y mínimo 4", () => {
    expect(MOLDE_DECANTS.clave).toBe("decants");
    expect(MOLDE_DECANTS.plan).toBe("aMedida");
    expect(Object.keys(MOLDE_DECANTS.tipos)).toEqual([
      "portada", "decantsQueEs", "pasarelaDeProductos", "catalogo", "productoEstrella", "decantsCombos", "decantsComoPedir", "promociones",
      "faq", "testimonios", "enlaces",
    ]);
    // Cada tipo con todas sus variantes, las nuevas del rediseño incluidas, en el orden del molde (que no es el de `VARIANTES`).
    for (const tipo of Object.keys(MOLDE_DECANTS.tipos) as TipoDeSeccion[]) {
      expect([...MOLDE_DECANTS.tipos[tipo]!].sort(), tipo).toEqual([...VARIANTES[tipo]].sort());
    }
    expect(MOLDE_DECANTS.paletas).toEqual(["decantsBotella", "decantsNoche"]);
    expect(MOLDE_DECANTS.estilos).toEqual(["suave", "sin-animacion"]);
    expect(MOLDE_DECANTS.obligatorias).toEqual(["portada", "decantsQueEs"]);
    expect(MOLDE_DECANTS.alPrincipio).toEqual(["portada", "decantsQueEs"]);
    expect(MOLDE_DECANTS.minimoDeVisibles).toBe(4);
    expect(MOLDE_DECANTS.material).toBe(MATERIAL_DE_LUJO_DECANTS);
  });

  it("el molde de decants ofrece la portada con giro, la vitrina, los giros y los enlaces con foto, y la vitrina va primera (G2)", () => {
    expect(MOLDE_DECANTS.tipos).toEqual(TIPOS_DEL_MOLDE_DE_DECANTS);
    // La primera del molde es la de partida de un sitio nuevo: decants arranca en la vitrina y el resto de los moldes, como siempre.
    expect(MOLDE_DECANTS.tipos.catalogo?.[0]).toBe("vitrina");
    expect(MOLDES.perfumes.tipos.catalogo?.[0]).toBe("grilla");
    // `VARIANTES` no se reordena (el panel toma de ahí la variante por defecto de cada bloque y la de Acosta es «Grilla»).
    expect(VARIANTES.catalogo[0]).toBe("grilla");
  });

  it("el molde decants conserva «Escenario» junto a «Giros» (G7, D10)", () => {
    expect(MOLDE_DECANTS.tipos.pasarelaDeProductos).toEqual(["giros", "escenario"]);
    expect(MOLDE_DECANTS.tipos.productoEstrella).toEqual(["secuencia"]);
  });

  it("el molde decants ofrece las dos secciones de lujo y el giro de la portada con su material (D4 del rediseño, DP18)", () => {
    expect(MATERIAL_DE_LUJO_DECANTS).toEqual({
      portada: ["al-haramain-amber-oud-gold-edition"],
      pasarelaDeProductos: ["afnan-9pm", "rasasi-hawas-ice", "armaf-club-de-nuit-intense-man", "lattafa-asad-bourbon", "al-haramain-amber-oud-gold-edition"],
      productoEstrella: ["zahir-noir-secuencia"],
    });
    // La portada con giro comparte clave con el quinto tramo de la pasarela (G3, D9): es el único par que puede repetirse.
    expect(MATERIAL_DE_LUJO_DECANTS.pasarelaDeProductos).toContain(MATERIAL_DE_LUJO_DECANTS.portada[0]);
    expect(armarMolde(MOLDE_DECANTS)).toBe(MOLDE_DECANTS);
  });

  it("el menú de la cabecera de decants lleva a tres secciones del molde, en este orden (DP2)", () => {
    expect(MOLDE_DECANTS.menuDeLaCabecera).toEqual(["catalogo", "decantsComoPedir", "faq"]);
    for (const tipo of MOLDE_DECANTS.menuDeLaCabecera!) expect(Object.keys(MOLDE_DECANTS.tipos), tipo).toContain(tipo);
  });

  it("el molde decants no lista marcas, destacados, local, contacto ni sobre mí", () => {
    for (const tipo of ["marcas", "destacados", "local", "contacto", "sobreMi"] as const) {
      expect(Object.keys(MOLDE_DECANTS.tipos), tipo).not.toContain(tipo);
    }
  });

  it("el molde decants lista las tres exclusivas de decants y ninguna de Sabrina", () => {
    for (const tipo of TIPOS_DE_DECANTS) expect(Object.keys(MOLDE_DECANTS.tipos), tipo).toContain(tipo);
    for (const tipo of TIPOS_DE_SABRINA) expect(Object.keys(MOLDE_DECANTS.tipos), tipo).not.toContain(tipo);
  });

  it("el molde decants oculta lo que no tiene precio en todo el sitio (D22)", () => {
    expect(MOLDE_DECANTS.ocultaSinPrecioEnTodoElSitio).toBe(true);
  });

  it("el molde decants ofrece el logo (sección 14)", () => {
    expect(MOLDE_DECANTS.ofreceLogo).toBe(true);
  });

  it("el molde decants deja el género y la familia olfativa opcionales (D36)", () => {
    expect(MOLDE_DECANTS.generoYFamiliaOpcionales).toBe(true);
  });

  it("el molde decants muestra los filtros desde 6 productos (D36)", () => {
    expect(MOLDE_DECANTS.minimoParaFiltros).toBe(6);
    expect(MOLDE_DECANTS.minimoParaFiltros).toBeLessThan(MINIMO_PARA_FILTROS);
  });

  it("el ancla de cada exclusiva de decants quita el prefijo del molde", () => {
    expect([anclaDe("decantsQueEs"), anclaDe("decantsComoPedir"), anclaDe("decantsCombos")]).toEqual(["queEs", "comoPedir", "combos"]);
  });

  it("el orden de partida del molde decants no junta tres secciones de la misma familia", () => {
    // Visibles, en este orden, al nacer (sección 7 del diseño): portada, qué es, catálogo, cómo pedir, preguntas y enlaces.
    const orden: TipoDeSeccion[] = ["portada", "decantsQueEs", "catalogo", "decantsComoPedir", "faq", "enlaces"];
    const familias = orden.map((tipo) => {
      const variantes = MOLDE_DECANTS.tipos[tipo] as readonly string[];
      return (FAMILIAS[tipo] as Record<string, string>)[variantes[0] as string];
    });
    for (let i = 2; i < familias.length; i += 1) {
      expect(familias[i] === familias[i - 1] && familias[i] === familias[i - 2], `${orden[i - 2]}, ${orden[i - 1]}, ${orden[i]}`).toBe(false);
    }
  });

  it("el orden de hoy de Sabrina no junta tres secciones de la misma familia", () => {
    const orden: TipoDeSeccion[] = [
      "sabrinaHero", "sobreMi", "proposito", "sabrinaPilares", "sabrinaReels", "sabrinaPack",
      "comoTrabajo", "sabrinaExperiencias", "testimonios", "marcas", "faq", "contacto",
    ];
    // Su sitio publicado no usa las cuatro secciones de catálogo que su molde sumó después: el orden es el de las doce de hoy.
    const sumadas: readonly TipoDeSeccion[] = ["galeria", "contenidos", "cifras", "enlaces"];
    expect([...orden].sort()).toEqual(TIPOS_DE_SABRINA_HOY.filter((tipo) => !sumadas.includes(tipo)).sort());
    const familias = orden.map((tipo) => {
      const variantes = MOLDE_SABRINA.tipos[tipo] as readonly string[];
      return (FAMILIAS[tipo] as Record<string, string>)[variantes[0] as string];
    });
    for (let i = 2; i < familias.length; i += 1) {
      expect(familias[i] === familias[i - 1] && familias[i] === familias[i - 2], `${orden[i - 2]}, ${orden[i - 1]}, ${orden[i]}`).toBe(false);
    }
  });
});

describe("las variantes del rediseño de los sitios (DP1 y DP2)", () => {
  /** El molde de decants con otro material: la base para romper una regla por vez (ya ofrece la portada en giro). */
  function decantsConGiro(material: NonNullable<Molde["material"]> = MATERIAL_DE_LUJO_DECANTS): Molde {
    return { ...MOLDE_DECANTS, material };
  }

  it("cada variante nueva va al final de su lista y tiene su familia, así la de partida de cada tipo no cambia", () => {
    expect(VARIANTES.portada.at(-1)).toBe("giro");
    expect(VARIANTES.catalogo.at(-1)).toBe("vitrina");
    expect(VARIANTES.enlaces.at(-1)).toBe("conFoto");
    expect(VARIANTES.pasarelaDeProductos.at(-1)).toBe("giros");
    // La primera de cada lista es la que usa por defecto el panel y la de partida de los sitios que ya existen.
    expect(VARIANTES.portada[0]).toBe("retratoAlCostado");
    expect(VARIANTES.catalogo[0]).toBe("grilla");
    expect(VARIANTES.enlaces[0]).toBe("lista");
    expect(VARIANTES.pasarelaDeProductos[0]).toBe("escenario");
    expect(FAMILIAS.portada.giro).toBe("portada");
    expect(FAMILIAS.catalogo.vitrina).toBe("productos");
    expect(FAMILIAS.enlaces.conFoto).toBe("enlaces");
    expect(FAMILIAS.pasarelaDeProductos.giros).toBe("escenario");
    for (const [tipo, nuevas] of Object.entries(VARIANTES_DEL_REDISENO)) {
      for (const variante of nuevas) expect(esVarianteDe(tipo as TipoDeSeccion, variante), `${tipo}.${variante}`).toBe(true);
    }
  });

  it("la portada con giro es la única variante de lujo de un tipo de catálogo", () => {
    expect(VARIANTES_DE_LUJO).toEqual({ portada: ["giro"] });
    expect(esTipoDeLujo("portada")).toBe(false);
  });

  it("ningún molde fuera del de decants y del de Axs cambia sus variantes", () => {
    const losDeHoy = Object.entries(MOLDES).filter(([clave]) => clave !== "decants" && clave !== "axs");
    // Comercios ofrece las mismas que perfumes (diseño del molde de comercios, 5.1).
    expect(Object.fromEntries(losDeHoy.map(([clave, molde]) => [clave, molde.tipos]))).toEqual({
      ...TIPOS_DE_LOS_MOLDES_DE_HOY,
      comercios: TIPOS_DE_LOS_MOLDES_DE_HOY.perfumes,
    });
    for (const [, molde] of losDeHoy) {
      for (const [tipo, variantes] of Object.entries(molde.tipos)) {
        for (const nueva of (VARIANTES_DEL_REDISENO as Partial<Record<string, readonly string[]>>)[tipo] ?? []) {
          expect(variantes, `${molde.clave}.${tipo}`).not.toContain(nueva);
        }
      }
      expect(molde.menuDeLaCabecera, molde.clave).toBeUndefined();
      expect(molde.material?.portada, molde.clave).toBeUndefined();
    }
  });

  it("armarMolde rechaza un molde genérico con la portada en giro", () => {
    const conGiro = { ...MOLDE_PERFUMES, tipos: { ...MOLDE_PERFUMES.tipos, portada: ["retratoAlCostado", "fotoCompleta", "giro"] } } as Molde;

    expect(() => armarMolde(conGiro)).toThrow("Molde «perfumes»: un molde genérico no puede usar la variante de lujo «giro» de «portada».");
    // Tampoco con el material puesto: el genérico no tiene lujo.
    expect(() => armarMolde({ ...conGiro, material: { portada: ["al-haramain-amber-oud-gold-edition"] } })).toThrow(
      "Molde «perfumes»: un molde genérico no puede usar la variante de lujo «giro» de «portada».",
    );
  });

  it("armarMolde rechaza un molde a medida con la portada en giro sin material de portada", () => {
    const { portada: _portada, ...sinElDeLaPortada } = MATERIAL_DE_LUJO_DECANTS;
    const sinMaterial = decantsConGiro(sinElDeLaPortada);

    expect(() => armarMolde(sinMaterial)).toThrow("Molde «decants»: la variante de lujo «giro» de «portada» no tiene material de portada.");
    expect(() => armarMolde(decantsConGiro({ ...MATERIAL_DE_LUJO_DECANTS, portada: [] }))).toThrow(
      "Molde «decants»: la variante de lujo «giro» de «portada» no tiene material de portada.",
    );
  });

  it("armarMolde acepta un molde a medida con la portada en giro y su material", () => {
    const molde = decantsConGiro();

    expect(armarMolde(molde)).toBe(molde);
  });

  it("el material de la portada es de un molde que lista la portada", () => {
    const sinPortada = { ...MOLDE_SABRINA, material: { portada: ["al-haramain-amber-oud-gold-edition"] } };

    expect(() => armarMolde(sinPortada)).toThrow("Molde «sabrina»: tiene material de «portada», que no lista.");
  });

  it("armarMolde rechaza un menuDeLaCabecera con un tipo que el molde no ofrece", () => {
    expect(() => armarMolde({ ...MOLDE_DECANTS, menuDeLaCabecera: ["catalogo", "marcas"] })).toThrow(
      "Molde «decants»: el tipo del menú de la cabecera «marcas» no está entre los tipos del molde.",
    );
  });

  it("armarMolde rechaza un menuDeLaCabecera con un tipo repetido", () => {
    expect(() => armarMolde({ ...MOLDE_DECANTS, menuDeLaCabecera: ["catalogo", "faq", "catalogo"] })).toThrow(
      "Molde «decants»: el tipo del menú de la cabecera «catalogo» está repetido.",
    );
  });

  it("armarMolde acepta un menuDeLaCabecera de tipos del molde, y lo deja como está", () => {
    const molde = { ...MOLDE_DECANTS, menuDeLaCabecera: ["catalogo", "decantsComoPedir", "faq"] } as Molde;

    expect(armarMolde(molde)).toBe(molde);
    expect(molde.menuDeLaCabecera).toEqual(["catalogo", "decantsComoPedir", "faq"]);
  });

  it("una clave de material puede repetirse solo entre la portada y la pasarela de productos (D9)", () => {
    const clave = "al-haramain-amber-oud-gold-edition";
    const pasarela = [...MATERIAL_DE_LUJO_DECANTS.pasarelaDeProductos];

    // El par permitido, en cualquier orden de las dos listas.
    const delPar = decantsConGiro({ ...MATERIAL_DE_LUJO_DECANTS, portada: [clave], pasarelaDeProductos: pasarela });
    expect(armarMolde(delPar)).toBe(delPar);
    const alReves = decantsConGiro({ portada: [clave], pasarelaDeProductos: pasarela, productoEstrella: MATERIAL_DE_LUJO_DECANTS.productoEstrella });
    expect(armarMolde(alReves)).toBe(alReves);
  });

  it("ninguna otra repetición de una clave de material se acepta", () => {
    const clave = "al-haramain-amber-oud-gold-edition";
    const pasarela = [...MATERIAL_DE_LUJO_DECANTS.pasarelaDeProductos];
    const repetida = (otra: string) => `Molde «decants»: la clave de material «${otra}» está repetida.`;

    // La portada con la estrella.
    expect(() => armarMolde(decantsConGiro({ ...MATERIAL_DE_LUJO_DECANTS, portada: ["zahir-noir-secuencia"] }))).toThrow(repetida("zahir-noir-secuencia"));
    // Las tres juntas: el par permitido no se extiende a la estrella.
    expect(() =>
      armarMolde(decantsConGiro({ portada: [clave], pasarelaDeProductos: pasarela, productoEstrella: [clave] })),
    ).toThrow(repetida(clave));
    // La pasarela con la estrella sigue prohibida, como antes.
    expect(() => armarMolde(decantsConGiro({ ...MATERIAL_DE_LUJO_DECANTS, portada: [clave], productoEstrella: ["afnan-9pm"] }))).toThrow(repetida("afnan-9pm"));
    // Dos veces dentro de una misma lista.
    expect(() => armarMolde(decantsConGiro({ ...MATERIAL_DE_LUJO_DECANTS, portada: [clave, clave] }))).toThrow(repetida(clave));
    expect(() =>
      armarMolde(decantsConGiro({ portada: [clave], pasarelaDeProductos: [...pasarela, clave], productoEstrella: MATERIAL_DE_LUJO_DECANTS.productoEstrella })),
    ).toThrow(repetida(clave));
  });
});

describe("vocabulario de producto", () => {
  it("los géneros y las familias olfativas son los del diseño", () => {
    expect(GENEROS).toEqual(["femenino", "masculino", "unisex"]);
    expect(FAMILIAS_OLFATIVAS).toEqual([
      "floral", "frutal", "citrica", "amaderada", "oriental", "gourmand", "aromatica", "acuatica", "chipre",
    ]);
  });

  it("cada género y familia tiene etiqueta sin em-dash", () => {
    for (const genero of GENEROS) expect(ETIQUETAS_DE_GENERO[genero], genero).toBeTruthy();
    for (const familia of FAMILIAS_OLFATIVAS) expect(ETIQUETAS_DE_FAMILIA_OLFATIVA[familia], familia).toBeTruthy();
    expect(Object.keys(ETIQUETAS_DE_GENERO)).toEqual([...GENEROS]);
    expect(Object.keys(ETIQUETAS_DE_FAMILIA_OLFATIVA)).toEqual([...FAMILIAS_OLFATIVAS]);
    expect(ETIQUETAS_DE_GENERO).toEqual({ femenino: "Femenino", masculino: "Masculino", unisex: "Unisex" });
    expect(ETIQUETAS_DE_FAMILIA_OLFATIVA).toEqual({
      floral: "Floral",
      frutal: "Frutal",
      citrica: "Cítrica",
      amaderada: "Amaderada",
      oriental: "Oriental",
      gourmand: "Gourmand",
      aromatica: "Aromática",
      acuatica: "Acuática",
      chipre: "Chipre",
    });
    for (const etiqueta of [...Object.values(ETIQUETAS_DE_GENERO), ...Object.values(ETIQUETAS_DE_FAMILIA_OLFATIVA)]) {
      expect(etiqueta, etiqueta).not.toContain(RAYA_LARGA);
      expect(etiqueta, etiqueta).not.toMatch(/clienta/i);
    }
  });

  it("los momentos y las estaciones del diseño, cada uno con su etiqueta sin raya", () => {
    expect(MOMENTOS).toEqual(["dia", "noche"]);
    expect(ESTACIONES).toEqual(["primavera", "verano", "otono", "invierno"]);
    expect(ETIQUETAS_DE_MOMENTO).toEqual({ dia: "Día", noche: "Noche" });
    expect(ETIQUETAS_DE_ESTACION).toEqual({ primavera: "Primavera", verano: "Verano", otono: "Otoño", invierno: "Invierno" });
    for (const etiqueta of [...Object.values(ETIQUETAS_DE_MOMENTO), ...Object.values(ETIQUETAS_DE_ESTACION)]) {
      expect(etiqueta, etiqueta).not.toContain(RAYA_LARGA);
    }
  });

  it("los grupos de filtros son seis y cada uno tiene su rótulo", () => {
    // La categoría va al final, en el orden del tipo enumerado de la base (diseño del molde de comercios, 5.2).
    expect(GRUPOS_DE_FILTROS).toEqual(["genero", "familia", "casa", "momento", "estacion", "categoria"]);
    expect(ETIQUETAS_DE_LOS_FILTROS).toEqual({
      genero: "Género",
      familia: "Familia olfativa",
      casa: "Casa",
      momento: "Momento",
      estacion: "Estación",
      categoria: "Categoría",
    });
    expect(Object.keys(ETIQUETAS_DE_LOS_FILTROS)).toEqual([...GRUPOS_DE_FILTROS]);
  });

  it("los topes y el formato del número de botella son los del diseño", () => {
    expect(MAXIMO_DE_NOTAS_SIMPLES).toBe(3);
    expect(MINIMO_PARA_FILTROS).toBe(9);
    for (const valido of ["B07", "AB1", "XYZ1234", "A0"]) expect(FORMATO_DE_NUMERO_DE_BOTELLA.test(valido), valido).toBe(true);
    for (const invalido of ["b07", "B007A", "B", "07", "ABCD1", "B12345", "B 07", ""]) {
      expect(FORMATO_DE_NUMERO_DE_BOTELLA.test(invalido), invalido).toBe(false);
    }
  });

  it("claveDeComparacion iguala mayúsculas, tildes y espacios pero no la ñ ni los guiones", () => {
    const lattafa = ["Lattafa", "lattafa ", " LATTAFA", "Láttafa"].map(claveDeComparacion);
    expect(new Set(lattafa)).toEqual(new Set(["lattafa"]));
    expect(claveDeComparacion("Al Haramain")).not.toBe(claveDeComparacion("Al-Haramain"));
    expect(claveDeComparacion("Año")).not.toBe(claveDeComparacion("Ano"));
    expect(claveDeComparacion("Año")).toBe("año");
    expect(claveDeComparacion("An\u0303o"), "la ñ escrita con la tilde suelta").toBe("año");
    expect(claveDeComparacion("  Vainilla  ")).toBe(claveDeComparacion("vainilla"));
  });

  it("el vocabulario de comercios dice Marca y producto", () => {
    const vocabulario = vocabularioDeProducto("comercios");

    expect(vocabulario.prefijoDeLaFicha).toBe("#producto/");
    expect(vocabulario.reservaDelAncla).toBe("producto");
    expect(vocabulario.etiquetasDeLosFiltros).toEqual({ categoria: "Categoría", casa: "Marca" });
    expect(vocabulario.gruposDeFiltrosQueSeOfrecen).toEqual(["categoria", "casa"]);
    expect(vocabulario.gruposDeFiltrosDePartida).toEqual(["categoria", "casa"]);
    // Los de partida con el contador y la presentación de comercios, y vacíos los que solo usan datos de perfume (DP3).
    expect(vocabulario.textosDePartidaDelCatalogo).toEqual({
      paraCuando: "",
      botella: "",
      prueba: "",
      verLaFicha: "Ver la ficha",
      presentacion: "Opción",
      piramide: "",
      botellaEnUso: "",
      salidaCuando: "",
      corazonCuando: "",
      fondoCuando: "",
      fuenteDeLaPiramide: "",
      botellaAyuda: "",
      mensajeQueSeAbre: "Se abre WhatsApp con este mensaje:",
      etiquetaLeyenda: "",
      contador: "Se ven {n} productos",
      contadorDeUno: "Se ve 1 producto",
    });
    expect(Object.keys(vocabulario.textosDePartidaDelCatalogo)).toEqual(Object.keys(TEXTOS_DE_PARTIDA_DEL_CATALOGO));
  });

  it("el vocabulario de perfumes, de decants y de un molde sin datos es el de hoy", () => {
    for (const clave of ["perfumes", "decants", "marcaPersonal", undefined, "casaBenitez"]) {
      expect(vocabularioDeProducto(clave), String(clave)).toEqual({
        prefijoDeLaFicha: "#perfume/",
        reservaDelAncla: "perfume",
        etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
        gruposDeFiltrosQueSeOfrecen: ["genero", "familia", "casa", "momento", "estacion"],
        gruposDeFiltrosDePartida: ["genero", "familia"],
        textosDePartidaDelCatalogo: TEXTOS_DE_PARTIDA_DEL_CATALOGO,
      });
    }
  });

  it("los textos que solo usan datos de perfume son los de DP3", () => {
    expect(TEXTOS_DE_DATOS_DE_PERFUME).toEqual([
      "salida", "corazon", "fondo", "paraCuando", "botella", "prueba", "piramide", "botellaEnUso", "salidaCuando", "corazonCuando",
      "fondoCuando", "fuenteDeLaPiramide", "botellaAyuda", "etiquetaLeyenda",
    ]);
  });

  it("ningún texto de partida de comercios dice perfume", () => {
    for (const texto of Object.values(vocabularioDeProducto("comercios").textosDePartidaDelCatalogo)) {
      expect(texto, texto).not.toMatch(PALABRAS_DE_PERFUME);
    }
  });

  it("un producto sin categoría se lee con la categoría nula", () => {
    const [producto] = seccionesDeMuestraDePerfumes.catalogo.productos;
    const { categoria: _categoria, ...sinCategoria } = producto!;

    expect(ProductoSchema.parse(sinCategoria).categoria).toBeNull();
    expect(ProductoSchema.parse({ ...sinCategoria, categoria: "Remeras" }).categoria).toBe("Remeras");
  });

  it("normalizarNumeroDeBotella pasa a mayúsculas y quita todo espacio, y vacío da null", () => {
    expect(normalizarNumeroDeBotella("b 07")).toBe("B07");
    expect(normalizarNumeroDeBotella("  ab 1 2 ")).toBe("AB12");
    expect(normalizarNumeroDeBotella("B07")).toBe("B07");
    expect(normalizarNumeroDeBotella("")).toBeNull();
    expect(normalizarNumeroDeBotella("   ")).toBeNull();
  });
});

describe("las anclas de los perfumes (G4 y DP9 del rediseño)", () => {
  it("el ancla es «<casa> <nombre>» en minúscula, sin tildes y con guiones: las diez de decants son sus slugs", () => {
    expect(anclaDeProducto("Afnan", "9pm")).toBe("afnan-9pm");
    expect(anclaDeProducto("Al Haramain", "Amber Oud Gold Edition")).toBe("al-haramain-amber-oud-gold-edition");
    expect(anclaDeProducto("Armaf", "Club de Nuit Intense Man")).toBe("armaf-club-de-nuit-intense-man");
    expect(anclaDeProducto("Lattafa", "Khamrah Waha")).toBe("lattafa-khamrah-waha");
  });

  it("anclaDe no sirve para un perfume: deja el espacio y las mayúsculas (por eso hay un slugificador propio)", () => {
    expect(anclaDe("Afnan 9pm" as TipoDeSeccion)).toBe("Afnan 9pm");
  });

  it("quita las tildes y pasa la ñ a n", () => {
    expect(anclaDeProducto("Maison Alhambra", "Éclat d'Ambré")).toBe("maison-alhambra-eclat-d-ambre");
    expect(anclaDeProducto("Piñón", "Año Nuevo")).toBe("pinon-ano-nuevo");
    expect(anclaDeProducto("Peñaflor", "NIÑO")).toBe("penaflor-nino");
    expect(anclaDeProducto("An\u0303o", "Viejo"), "la ñ con la tilde suelta").toBe("ano-viejo");
  });

  it("cada tramo de símbolos, espacios o signos es un solo guion, y los extremos no llevan", () => {
    expect(anclaDeProducto("Dior", "J'adore (Eau)!")).toBe("dior-j-adore-eau");
    expect(anclaDeProducto("  Zahir  ", "  Noir -- N°5 ")).toBe("zahir-noir-n-5");
    expect(anclaDeProducto("¡Casa!", "...Nombre...")).toBe("casa-nombre");
  });

  it("un nombre de puros símbolos no deja el ancla vacía", () => {
    expect(anclaDeProducto("***", "???")).toBe("perfume");
  });

  it("anclasDeProductos da una por producto, con el id como clave y por id ascendente, no por el orden de la lista", () => {
    const anclas = anclasDeProductos([
      { id: 7, casa: "Afnan", nombre: "9pm" },
      { id: 3, casa: "Lattafa", nombre: "Asad Bourbon" },
    ]);
    expect([...anclas]).toEqual([
      [3, "lattafa-asad-bourbon"],
      [7, "afnan-9pm"],
    ]);
  });

  it("dos perfumes con la misma casa y el mismo nombre dan dos anclas distintas: la repetida suma su id", () => {
    const anclas = anclasDeProductos([
      { id: 4, casa: "Afnan", nombre: "9pm" },
      { id: 9, casa: "afnan", nombre: "9PM" },
      { id: 12, casa: "Afnan", nombre: "9pm" },
    ]);
    expect(anclas.get(4)).toBe("afnan-9pm");
    expect(anclas.get(9)).toBe("afnan-9pm-9");
    expect(anclas.get(12)).toBe("afnan-9pm-12");
    expect(new Set(anclas.values()).size).toBe(3);
  });

  it("el id más bajo se queda con el ancla sin sufijo, esté donde esté en la lista: la lista al revés da las mismas anclas (I1 de la ronda 1)", () => {
    const perfumes = [
      { id: 4, casa: "Afnan", nombre: "9pm" },
      { id: 9, casa: "Afnan", nombre: "9pm" },
      { id: 12, casa: "Afnan", nombre: "9pm" },
      { id: 5, casa: "Lattafa", nombre: "Asad Bourbon" },
    ];

    const derecha = anclasDeProductos(perfumes);
    const alReves = anclasDeProductos([...perfumes].reverse());

    expect(Object.fromEntries(alReves)).toEqual(Object.fromEntries(derecha));
    expect(Object.fromEntries(derecha)).toEqual({ 4: "afnan-9pm", 9: "afnan-9pm-9", 12: "afnan-9pm-12", 5: "lattafa-asad-bourbon" });
  });

  it("un perfume cuyo ancla con el id choca con la de otro sigue siendo único", () => {
    const anclas = anclasDeProductos([
      { id: 5, casa: "Afnan", nombre: "9pm" },
      { id: 6, casa: "Afnan", nombre: "9pm" },
      { id: 7, casa: "Afnan", nombre: "9pm 6" },
    ]);
    expect([...anclas.values()]).toEqual(["afnan-9pm", "afnan-9pm-6", "afnan-9pm-6-7"]);
  });

  it("sin perfumes no hay anclas", () => {
    expect(anclasDeProductos([]).size).toBe(0);
  });
});
