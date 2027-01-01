import { describe, expect, it } from "vitest";
import {
  CLAVES_DE_DOCUMENTO_LEGAL,
  CLAVES_DE_MOLDE,
  CLAVES_DE_MOLDE_GENERICO,
  CLAVES_DE_PALETA,
  ETIQUETAS_DE_AXS,
  ETIQUETAS_DE_PALETA,
  FAMILIAS,
  FAMILIAS_DE_AXS,
  MARCAS_DE_AXS,
  MARCAS_DE_LOS_DOCUMENTOS_LEGALES,
  MOLDE_AXS,
  MOLDES,
  RubroDeAxsSchema,
  TIPOS_DE_AXS,
  TIPOS_DE_LUJO,
  TIPOS_DE_SECCION,
  VAN_AL_INICIO,
  VARIANTES,
  VARIANTES_DE_AXS,
  anclaDe,
  armarMolde,
  esMoldeGenerico,
  esMoldeVigente,
  esTipoExclusivo,
  esVarianteDe,
  type TipoDeSeccion,
} from "../src/catalogo";
import {
  MARCAS_DE_AXS as MARCAS_POR_LA_ENTRADA_LIVIANA,
  TIPOS_DE_AXS as TIPOS_POR_LA_ENTRADA_LIVIANA,
  VAN_AL_INICIO as VAN_AL_INICIO_POR_LA_ENTRADA_LIVIANA,
} from "../src/catalogo/claves";

const RAYA_LARGA = String.fromCharCode(0x2014);

/** Las marcas que DP5 permite en algún campo de la vidriera. */
const MARCAS_POSIBLES = ["{monto}", "{cuotas}", "{porcentaje}", "{fecha}", "{lugares}", "{plazo}"];

describe("las claves del sitio de Axs", () => {
  it("las ocho exclusivas son las de DP2, en ese orden, con las etiquetas de DP3", () => {
    expect(TIPOS_DE_AXS).toEqual(["axsPortada", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "axsLujo", "axsCierre", "axsLegales"]);
    expect(ETIQUETAS_DE_AXS).toEqual({
      axsPortada: "Portada",
      axsRubros: "Rubros",
      axsPanel: "El panel",
      axsPlanes: "Planes",
      axsAMedida: "A medida",
      axsLujo: "Lujo",
      axsCierre: "Cierre",
      axsLegales: "Legales",
    });
  });

  it("cada exclusiva tiene una sola variante y su familia, las de DP2 (la de los legales, la familia nueva `documento`)", () => {
    expect(VARIANTES_DE_AXS).toEqual({
      axsPortada: ["muestrario"],
      axsRubros: ["filas"],
      axsPanel: ["celulares"],
      axsPlanes: ["dosPlanes"],
      axsAMedida: ["encargo"],
      axsLujo: ["grabacion"],
      axsCierre: ["llamado"],
      axsLegales: ["documento"],
    });
    expect(FAMILIAS_DE_AXS).toEqual({
      axsPortada: { muestrario: "portada" },
      axsRubros: { filas: "imagenYTexto" },
      axsPanel: { celulares: "imagenYTexto" },
      axsPlanes: { dosPlanes: "ofertas" },
      axsAMedida: { encargo: "imagenYTexto" },
      axsLujo: { grabacion: "video" },
      axsCierre: { llamado: "frase" },
      axsLegales: { documento: "documento" },
    });
  });

  it("las ocho exclusivas están en TIPOS_DE_SECCION, con su variante y su familia, en el orden de DP2 y antes de las de lujo", () => {
    for (const tipo of TIPOS_DE_AXS) {
      expect(TIPOS_DE_SECCION as readonly string[], tipo).toContain(tipo);
      expect(Object.hasOwn(VARIANTES, tipo), tipo).toBe(true);
      expect(Object.hasOwn(FAMILIAS, tipo), tipo).toBe(true);
    }
    const lugar = TIPOS_DE_SECCION.indexOf(TIPOS_DE_AXS[0]);
    expect(TIPOS_DE_SECCION.slice(lugar, lugar + TIPOS_DE_AXS.length)).toEqual([...TIPOS_DE_AXS]);
    expect(TIPOS_DE_SECCION.slice(lugar + TIPOS_DE_AXS.length)).toEqual([...TIPOS_DE_LUJO]);
  });

  it("también salen por la entrada liviana de claves, sin Zod: las lee el panel", () => {
    expect(TIPOS_POR_LA_ENTRADA_LIVIANA).toBe(TIPOS_DE_AXS);
    expect(MARCAS_POR_LA_ENTRADA_LIVIANA).toBe(MARCAS_DE_AXS);
    expect(VAN_AL_INICIO_POR_LA_ENTRADA_LIVIANA).toBe(VAN_AL_INICIO);
  });

  it("el inicio dibuja las nueve secciones de la sección 6 del diseño, en ese orden, y todas son del molde axs", () => {
    expect(VAN_AL_INICIO).toEqual(["axsPortada", "proposito", "comoTrabajo", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "testimonios", "axsCierre"]);
    for (const tipo of VAN_AL_INICIO) expect(Object.hasOwn(MOLDE_AXS.tipos, tipo), tipo).toBe(true);
    // El lujo, las preguntas, el contacto y los legales tienen su página: no van al inicio.
    for (const tipo of ["axsLujo", "faq", "contacto", "axsLegales"] as const) expect(VAN_AL_INICIO, tipo).not.toContain(tipo);
  });

  it("los documentos legales son la privacidad y el arrepentimiento: las condiciones son del alta", () => {
    expect(CLAVES_DE_DOCUMENTO_LEGAL).toEqual(["privacidad", "arrepentimiento"]);
  });

  it("en los documentos legales, solo el del arrepentimiento admite una marca, {plazo}: la privacidad no la llena (D112)", () => {
    expect(MARCAS_DE_LOS_DOCUMENTOS_LEGALES).toEqual({ privacidad: [], arrepentimiento: ["{plazo}"] });
    expect(Object.keys(MARCAS_DE_LOS_DOCUMENTOS_LEGALES)).toEqual([...CLAVES_DE_DOCUMENTO_LEGAL]);
    // El camino de los apartados no está en MARCAS_DE_AXS: ahí valdría para los dos documentos.
    expect(Object.keys(MARCAS_DE_AXS)).not.toContain("axsLegales.documentos.apartados.texto");
  });

  it("las marcas de MARCAS_DE_AXS son de la lista de DP5, cada campo con las suyas", () => {
    expect(MARCAS_DE_AXS).toEqual({
      "axsRubros.rubros.textoDeLugares": ["{lugares}"],
      "axsPlanes.textos.ahorroAnual": ["{porcentaje}"],
      "axsPlanes.textos.conPagoInicial": ["{monto}", "{cuotas}"],
      "axsPlanes.textos.pagoInicialDeContado": ["{monto}"],
      "axsPlanes.textos.cambioDePrecios": ["{fecha}"],
      "axsPlanes.textos.garantia": ["{plazo}"],
      "axsLujo.textoDelPrecio": ["{monto}"],
    });
    for (const [campo, marcas] of Object.entries(MARCAS_DE_AXS)) {
      expect(marcas.length, campo).toBeGreaterThan(0);
      for (const marca of marcas) expect(MARCAS_POSIBLES, `${campo}: ${marca}`).toContain(marca);
      expect(new Set(marcas).size, campo).toBe(marcas.length);
    }
  });

  it("las claves del molde y de las paletas son las dos nuevas, al final de su lista (después del molde, solo el de comercios)", () => {
    expect(CLAVES_DE_MOLDE.slice(-2)).toEqual(["axs", "comercios"]);
    expect(CLAVES_DE_PALETA.slice(-2)).toEqual(["axsDia", "axsNoche"]);
    expect([ETIQUETAS_DE_PALETA.axsDia, ETIQUETAS_DE_PALETA.axsNoche]).toEqual(["Día", "Noche"]);
  });

  it("el ancla de una exclusiva de Axs es su clave sin el prefijo del molde", () => {
    expect(TIPOS_DE_AXS.map((tipo) => anclaDe(tipo as unknown as TipoDeSeccion))).toEqual([
      "portada", "rubros", "panel", "planes", "aMedida", "lujo", "cierre", "legales",
    ]);
  });

  it("ninguna clave ni etiqueta lleva raya larga", () => {
    const textos = [...TIPOS_DE_AXS, ...Object.values(ETIQUETAS_DE_AXS), ...Object.keys(MARCAS_DE_AXS), ETIQUETAS_DE_PALETA.axsDia, ETIQUETAS_DE_PALETA.axsNoche];
    for (const texto of textos) expect(texto.includes(RAYA_LARGA), texto).toBe(false);
  });
});

describe("el molde axs", () => {
  it("armarMolde acepta el molde axs", () => {
    expect(() => armarMolde(MOLDE_AXS)).not.toThrow();
    expect(armarMolde(MOLDE_AXS)).toBe(MOLDE_AXS);
  });

  it("el molde axs es a medida y no está entre los genéricos", () => {
    expect(MOLDE_AXS.clave).toBe("axs");
    expect(MOLDE_AXS.plan).toBe("aMedida");
    expect(esMoldeGenerico("axs")).toBe(false);
    expect(CLAVES_DE_MOLDE_GENERICO as readonly string[]).not.toContain("axs");
    expect(esMoldeVigente("axs")).toBe(true);
    // Un molde a medida con plan genérico no pasa: el plan sale de la clave.
    expect(() => armarMolde({ ...MOLDE_AXS, plan: "generico" })).toThrow("Molde «axs»: el plan no coincide con CLAVES_DE_MOLDE_GENERICO.");
  });

  it("MOLDES.axs es MOLDE_AXS, el último de los moldes antes del de comercios", () => {
    expect(MOLDES.axs).toBe(MOLDE_AXS);
    expect(Object.keys(MOLDES).slice(-2)).toEqual(["axs", "comercios"]);
  });

  it("el molde axs queda igual a la tabla de la sección 7 del diseño: los trece tipos, sus cuatro obligatorias y un mínimo de 6", () => {
    expect(MOLDE_AXS.tipos).toEqual({
      axsPortada: ["muestrario"],
      proposito: ["frase"],
      comoTrabajo: ["pasos"],
      axsRubros: ["filas"],
      axsPanel: ["celulares"],
      axsPlanes: ["dosPlanes"],
      axsAMedida: ["encargo"],
      testimonios: ["destacadoYLista"],
      axsCierre: ["llamado"],
      faq: ["acordeon", "abierta"],
      axsLujo: ["grabacion"],
      contacto: ["formulario"],
      axsLegales: ["documento"],
    });
    expect(Object.keys(MOLDE_AXS.tipos)).toEqual([
      "axsPortada", "proposito", "comoTrabajo", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "testimonios", "axsCierre", "faq", "axsLujo", "contacto", "axsLegales",
    ]);
    expect(MOLDE_AXS.plan).toBe("aMedida");
    expect(MOLDE_AXS.obligatorias).toEqual(["axsPortada", "axsRubros", "axsPlanes", "axsLegales"]);
    expect(MOLDE_AXS.alPrincipio).toEqual(["axsPortada"]);
    expect(MOLDE_AXS.minimoDeVisibles).toBe(6);
    for (const tipo of ["proposito", "comoTrabajo", "testimonios", "faq", "contacto"]) expect(esTipoExclusivo(tipo as TipoDeSeccion), tipo).toBe(false);
    for (const tipo of TIPOS_DE_AXS) expect(esTipoExclusivo(tipo), tipo).toBe(true);
  });

  it("ofrece las paletas axsDia y axsNoche y los dos estilos de siempre", () => {
    expect(MOLDE_AXS.paletas).toEqual(["axsDia", "axsNoche"]);
    expect(MOLDE_AXS.estilos).toEqual(["suave", "sin-animacion"]);
  });

  it("cada variante que ofrece existe en el catálogo", () => {
    for (const [tipo, variantes] of Object.entries(MOLDE_AXS.tipos)) {
      for (const variante of variantes as readonly string[]) expect(esVarianteDe(tipo as TipoDeSeccion, variante), `${tipo}.${variante}`).toBe(true);
    }
  });
});

describe("«Es un caso de» de un rubro", () => {
  const FOTO = { url: "https://cms.axs.test/media/foto.jpg", textoAlternativo: "Un sitio de muestra", ancho: 1440, alto: 900 };
  /** Un rubro como lo guardaba el CMS antes del molde de comercios: sin el campo. */
  const RUBRO_ANTIGUO = {
    rubro: "perfumes",
    nombre: "Perfumería",
    frase: "Tu catálogo, tus precios y tu WhatsApp, sin vueltas.",
    muestras: [{ paleta: "azahar", imagen: FOTO, imagenCelular: FOTO }],
    lugares: 6,
    textoDeLugares: "Hasta {lugares} secciones a la vez.",
    loQueTrae: ["Catálogo con fichas", "Promociones por fecha", "Pedido por WhatsApp"],
    ejemplos: [],
    textoDelBoton: "Armá tu perfumería",
    textoDelBotonAMedida: "Quiero uno a medida",
    textoDelEnlace: "Ver perfumerías",
    seo: { titulo: "Sitios para perfumerías", descripcion: "Un sitio con catálogo.", imagen: null },
  };

  it("un rubro sin «Es un caso de» se lee con el campo nulo", () => {
    expect(RubroDeAxsSchema.parse(RUBRO_ANTIGUO).esUnCasoDe).toBeNull();
  });

  it("un rubro que es un caso de otro lo trae con la clave de ese rubro, y una clave que no es de un molde genérico falla", () => {
    expect(RubroDeAxsSchema.parse({ ...RUBRO_ANTIGUO, esUnCasoDe: "comercios" }).esUnCasoDe).toBe("comercios");
    for (const clave of CLAVES_DE_MOLDE_GENERICO) expect(RubroDeAxsSchema.safeParse({ ...RUBRO_ANTIGUO, esUnCasoDe: clave }).success, clave).toBe(true);
    for (const clave of ["decants", "axs", "Comercios", ""]) expect(RubroDeAxsSchema.safeParse({ ...RUBRO_ANTIGUO, esUnCasoDe: clave }).success, clave).toBe(false);
  });
});
