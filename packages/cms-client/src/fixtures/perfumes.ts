import {
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ETIQUETAS_DE_LOS_FILTROS,
  GRUPOS_DE_FILTROS_DE_PARTIDA,
  MINIMO_PARA_FILTROS,
  TEXTOS_DE_LAS_FOTOS_DE_PARTIDA,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  type FamiliaOlfativa,
  type Genero,
} from "../catalogo/productos";
import type { TipoDeCatalogo } from "../catalogo/claves";
import { anclaDeProducto, anclasDeProductos } from "../catalogo/producto";
import type { ContenidoDeSitio, Medio, Precio, Producto } from "../tipos";
import { aLargo, varios, type SeccionesDe } from "./marcaPersonal";

/**
 * Los fixtures del molde de perfumes (DP10 del molde de perfumerías): una sección de cada tipo en cuatro estados, como los de
 * marca personal, y los 18 productos de demostración de la sección 11 del diseño, que usa el sitio de muestra (Perfumería Acosta,
 * tarea 8; los compartía Casa Benítez, que se quitó). Los nombres llevan el sufijo `DePerfumes`: el barril ya exporta los de marca
 * personal con el nombre corto (D43). Crecieron tarea a tarea: la tarea 4 escribió las cuatro secciones de productos; la 8, las
 * nueve de catálogo que el molde ya ofrecía y `contenidoDeAcosta`; la 7, `enlaces`. Son los 14 tipos del molde.
 *
 * - `seccionesDeMuestraDePerfumes`: lo que escribiría una perfumería del centro de Formosa, con sus fotos.
 * - `seccionesMinimasDePerfumes`: lo mínimo que cada sección necesita para publicarse y ningún campo opcional.
 * - `seccionesMaximasDePerfumes`: cada texto en su tope (`maxLength` del bloque del CMS), cada lista en su `maxRows` y un
 *   producto con cada texto en el tope de la colección; un test del CMS lo ata (`topes-de-los-fixtures.test.ts`).
 * - `seccionesSinFotosDePerfumes`: la de muestra con cada foto nula, como la arma la vista previa cuando falta una (silueta).
 *
 * Las casas y los productos son inventados (diseño, sección 11). Las fotos de la muestra son reales, de licencia libre, por dirección
 * relativa: las de los productos en `/muestrario/perfumes/<slug>.webp` y las de las secciones en `/muestrario/perfumes/secciones/`
 * (D7 del cierre del sitio de Axs). Los datos mínimos y máximos siguen con las seis de prueba (`/muestrario/foto-<n>.png`). Los
 * textos siguen las reglas anti-IA: voseo, lugares de Formosa, sin raya larga.
 */

/**
 * Los tipos con fixture de perfumes: las cuatro secciones de productos, las nueve de catálogo que el molde ofrecía antes y los
 * enlaces de la tarea 7, escritos con voz de perfumería (D43).
 */
export const TIPOS_CON_FIXTURE_DE_PERFUMES = [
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
] as const satisfies readonly TipoDeCatalogo[];

export type SeccionesDePerfumes = SeccionesDe<(typeof TIPOS_CON_FIXTURE_DE_PERFUMES)[number]>;

/**
 * Un producto de demostración: lo que se carga en la colección de productos, en la forma del contrato y con su `slug`
 * explícito (en minúsculas, sin tildes, con guiones), con el que la carga busca su foto fija (D42). Sin id ni foto: los pone
 * quien lo carga.
 */
export interface ProductoDeDemostracion
  extends Omit<Producto, "id" | "imagen" | "genero" | "familia" | "notasSimples" | "paraCuando" | "numeroDeBotella" | "imagenIlustrativa" | "imagenDePrueba" | "imagenDelDecant" | "imagenDelDecantIlustrativa" | "ancla"> {
  slug: string;
  /** Los 18 de demostración tienen género y familia: la carga los guarda tal cual. */
  genero: NonNullable<Producto["genero"]>;
  familia: NonNullable<Producto["familia"]>;
}

/** Lo que un producto de perfumería sin nada de decants trae en el contrato: las claves llegan siempre, nulas o vacías. */
const SIN_DATOS_DE_DECANTS: Pick<Producto, "notasSimples" | "paraCuando" | "numeroDeBotella" | "imagenIlustrativa" | "imagenDePrueba" | "imagenDelDecant" | "imagenDelDecantIlustrativa"> = {
  notasSimples: [],
  paraCuando: { momentos: [], estaciones: [], frase: null },
  numeroDeBotella: null,
  imagenIlustrativa: false,
  imagenDePrueba: null,
  imagenDelDecant: null,
  imagenDelDecantIlustrativa: false,
};

/** Un precio sin promoción, o con la promoción y el día en que vence (`AAAA-MM-DD`, o `null` si no vence). */
function precio(monto: number, promocion?: { monto: number; hasta: string | null }): Precio {
  return { monto, desde: false, promocional: promocion?.monto ?? null, promocionHasta: promocion?.hasta ?? null };
}

function demostracion(
  slug: string,
  nombre: string,
  casa: string,
  genero: Genero,
  familia: FamiliaOlfativa,
  presentaciones: ReadonlyArray<[string, Precio]>,
  notas: [string, string, string],
  descripcion: string,
): ProductoDeDemostracion {
  return {
    slug,
    nombre,
    casa,
    // La categoría es de comercios: un perfume la trae nula (diseño del molde de comercios, 5.2).
    categoria: null,
    descripcion,
    genero: { clave: genero, etiqueta: ETIQUETAS_DE_GENERO[genero] },
    familia: { clave: familia, etiqueta: ETIQUETAS_DE_FAMILIA_OLFATIVA[familia] },
    notas: { salida: notas[0], corazon: notas[1], fondo: notas[2] },
    presentaciones: presentaciones.map(([etiqueta, valor]) => ({ etiqueta, precio: valor })),
  };
}

const RIMAL = "Dar Al Rimal";
const VELARDE = "Velarde";
const PIRANE = "Atelier Pirané";
const NORDESTE = "Nordeste";

/** Los 18 productos de la sección 11 del diseño, con sus precios de diciembre de 2026 y las tres promociones. */
export const PRODUCTOS_DE_DEMOSTRACION: readonly ProductoDeDemostracion[] = [
  demostracion("ambar-zarqa", "Ámbar Zarqa", RIMAL, "unisex", "oriental", [["100 ml", precio(82400)], ["Decant 10 ml", precio(10900)]],
    ["Bergamota y cardamomo", "Ámbar y rosa", "Vainilla y sándalo"], "Un ámbar cálido que dura de la mañana a la cena. En invierno es el que más sale."),
  demostracion("midad-noir", "Midad Noir", RIMAL, "masculino", "amaderada",
    [["100 ml", precio(89900, { monto: 76400, hasta: "2027-01-31" })], ["Decant 10 ml", precio(11700)]],
    ["Pimienta negra y pomelo", "Cuero y oud", "Pachulí y musgo"], "Para la noche: oscuro, seco y con mucha estela. Con dos toques alcanza."),
  demostracion("ward-saffron", "Ward Saffron", RIMAL, "femenino", "oriental", [["100 ml", precio(79300)]],
    ["Azafrán y mandarina", "Rosa turca", "Ámbar gris y almizcle"], "Rosa con azafrán, dulce sin empalagar. Es el que más se llevan para regalar."),
  demostracion("oud-sahili", "Oud Sahili", RIMAL, "unisex", "amaderada", [["100 ml", precio(96400)], ["Decant 5 ml", precio(6200)]],
    ["Incienso y limón", "Oud y lirio", "Cedro y benjuí"], "Un oud limpio, menos animal que los clásicos. Para quien recién empieza con los árabes."),
  demostracion("sahra-blanc", "Sahra Blanc", RIMAL, "femenino", "floral", [["100 ml", precio(74900)]],
    ["Pera y neroli", "Jazmín y flor de azahar", "Almizcle blanco"], "Floral blanco y liviano para el día. Aguanta bien el calor de enero."),
  demostracion("bakhoor-rouge", "Bakhoor Rouge", RIMAL, "unisex", "gourmand", [["100 ml", precio(91800)], ["Decant 10 ml", precio(12300)]],
    ["Frutos rojos y azafrán", "Praliné y rosa", "Bakhoor y vainilla"], "Dulce y ahumado a la vez, como un postre al lado de un sahumerio."),
  demostracion("velarde-17", "Velarde 17", VELARDE, "unisex", "citrica", [["50 ml", precio(58700)], ["100 ml", precio(87300)]],
    ["Lima y pomelo rosado", "Té verde y jengibre", "Vetiver"], "Cítrico de autor para la siesta de enero. Fresco las primeras horas y después queda un vetiver suave."),
  demostracion("patio-de-azahar", "Patio de Azahar", VELARDE, "femenino", "floral", [["50 ml", precio(61200)], ["100 ml", precio(92600)]],
    ["Mandarina", "Flor de azahar y magnolia", "Almizcle y guayacán"], "Un azahar de patio formoseño, con la luz de las tres de la tarde."),
  demostracion("tabaco-criollo", "Tabaco Criollo", VELARDE, "masculino", "gourmand", [["100 ml", precio(94100)]],
    ["Ron y canela", "Hoja de tabaco y miel", "Haba tonka y cedro"], "Tabaco dulce, de invierno. Va mejor de noche y con ropa de abrigo."),
  demostracion("brisa-de-junio", "Brisa de Junio", VELARDE, "masculino", "acuatica", [["100 ml", precio(83500, { monto: 71900, hasta: null })]],
    ["Notas marinas y limón", "Lavanda y salvia", "Ámbar y madera de deriva"], "Acuático y limpio, de todos los días. Sirve igual para la oficina que para salir."),
  demostracion("flor-de-mburucuya", "Flor de Mburucuyá", VELARDE, "femenino", "frutal", [["50 ml", precio(57400)]],
    ["Maracuyá y lima", "Flor de mburucuyá y jazmín", "Almizcle"], "Frutal y ácido, con la flor del mburucuyá que trepa los alambrados del barrio."),
  demostracion("lapacho", "Lapacho", PIRANE, "femenino", "floral", [["50 ml", precio(112500)]],
    ["Pimienta rosa", "Flor de lapacho y peonía", "Madera de lapacho y ámbar"], "La flor rosada que cubre Pirané en agosto, en tiradas cortas de 40 frascos."),
  demostracion("monte-adentro", "Monte Adentro", PIRANE, "unisex", "amaderada", [["50 ml", precio(118900)]],
    ["Limón y elemí", "Palo santo e incienso", "Sándalo y cuero"], "Resinoso y sereno, con el palo santo del monte formoseño adelante."),
  demostracion("estero", "Estero", PIRANE, "unisex", "aromatica", [["50 ml", precio(109700)]],
    ["Menta y hojas verdes", "Junco y salvia", "Vetiver y musgo"], "Verde y húmedo, como el Bañado La Estrella a primera hora."),
  demostracion("algarrobo", "Algarrobo", PIRANE, "unisex", "chipre", [["50 ml", precio(115200)]],
    ["Bergamota", "Rosa y algarroba tostada", "Musgo de roble y pachulí"], "Un chipre clásico con la algarroba tostada del oeste de la provincia."),
  demostracion("nordeste-fresh", "Nordeste Fresh", NORDESTE, "masculino", "citrica", [["100 ml", precio(24600)]],
    ["Limón y menta", "Lavanda", "Cedro"], "Cítrico fresco y rendidor para el uso diario."),
  demostracion("nordeste-rose", "Nordeste Rosé", NORDESTE, "femenino", "frutal", [["100 ml", precio(26300, { monto: 21900, hasta: "2027-02-15" })]],
    ["Frutilla y pera", "Rosa", "Almizcle blanco"], "Frutal y rosado, liviano para el día. De los más pedidos para regalar en los quince."),
  demostracion("nordeste-sport", "Nordeste Sport", NORDESTE, "masculino", "aromatica", [["100 ml", precio(23900)]],
    ["Pomelo y menta", "Romero y geranio", "Cedro y almizcle"], "Aromático y enérgico, para después de un partido en la costanera."),
];

/**
 * El texto alternativo de la foto real de cada producto de demostración, por su `slug` (D7 del cierre del sitio de Axs). Las fotos se
 * repartieron por color y forma y no corresponden al nombre del producto, así que cada texto dice lo que se ve y no «Frasco de {nombre}».
 */
export const TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES: Readonly<Record<string, string>> = {
  "ambar-zarqa": "Frasco de vidrio ovalado con perfume color ámbar, sobre una tela de seda clara",
  "midad-noir": "Frasco negro de tapa plateada y detalles dorados, sobre un fondo oscuro",
  "ward-saffron": "Frasco de perfume dorado sobre sábanas claras, con luz cálida",
  "oud-sahili": "Frasco de perfume con gotas de agua, apoyado en diagonal sobre una superficie color arena",
  "sahra-blanc": "Frasco de vidrio transparente con tapa negra sobre mármol claro, con otro frasco más chico delante",
  "bakhoor-rouge": "Frasco rectangular de vidrio rojo translúcido, iluminado con luz roja",
  "velarde-17": "Frasco rectangular transparente con atomizador plateado, sobre un fondo gris",
  "patio-de-azahar": "Frasco de perfume de tapa dorada sobre una losa blanca, junto a unos anillos y un cubo de madera",
  "tabaco-criollo": "Frasco cuadrado de perfume amarillo con tapa negra, sobre un fondo blanco",
  "brisa-de-junio": "Frasco negro de base plateada sobre un estante blanco, con la pared clara de fondo",
  "flor-de-mburucuya": "Frasco de vidrio violeta con pera de goma blanca, sobre un fondo violeta",
  lapacho: "Dos frascos de perfume ámbar sobre una superficie oscura, con sombras de hojas",
  "monte-adentro": "Frasquito de perfume marrón con un rayo de luz anaranjada sobre un fondo oscuro",
  estero: "Botella de vidrio marrón con una etiqueta redonda en blanco, sobre un fondo blanco",
  algarrobo: "Frasco rectangular con etiqueta en blanco entre piedras, sobre un fondo claro",
  "nordeste-fresh": "Frasco cilíndrico transparente con tapa negra, sobre una piel blanca",
  "nordeste-rose": "Frasco de vidrio transparente con su sombra larga, sobre mármol blanco",
  "nordeste-sport": "Frasco rectangular transparente con tapa negra, apoyado en diagonal sobre fondo blanco",
};

/** La foto real de un producto de demostración, `/muestrario/perfumes/<slug>.webp` (D7), con su texto alternativo propio. */
function fotoDe(producto: ProductoDeDemostracion): Medio {
  return { url: `/muestrario/perfumes/${producto.slug}.webp`, textoAlternativo: TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES[producto.slug]! };
}

/** Una foto real de una sección de la muestra de Acosta, de licencia libre (D7): `/muestrario/perfumes/secciones/<nombre>.webp`. */
function fotoDeSeccion(nombre: string, textoAlternativo: string): Medio {
  return { url: `/muestrario/perfumes/secciones/${nombre}.webp`, textoAlternativo };
}

/** Un producto de demostración armado como lo entrega el CMS: con un id (su posición desde 1) y su foto. */
function armado(producto: ProductoDeDemostracion): Producto {
  const posicion = PRODUCTOS_DE_DEMOSTRACION.indexOf(producto);
  const { slug: _slug, ...resto } = producto;
  const ancla = anclasDeProductos(PRODUCTOS_DE_DEMOSTRACION.map(({ casa, nombre }, i) => ({ id: i + 1, casa, nombre }))).get(posicion + 1)!;
  return { ...resto, ...structuredClone(SIN_DATOS_DE_DECANTS), id: posicion + 1, imagen: fotoDe(producto), ancla };
}

function porNombre(nombre: string): ProductoDeDemostracion {
  const producto = PRODUCTOS_DE_DEMOSTRACION.find((candidato) => candidato.nombre === nombre);
  if (!producto) throw new Error(`No hay un producto de demostración llamado ${nombre}`);
  return producto;
}

const TODOS = PRODUCTOS_DE_DEMOSTRACION.map(armado);
const EN_PROMOCION = PRODUCTOS_DE_DEMOSTRACION.filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null)).map(armado);

const WHATSAPP = { tipo: "whatsapp", mensaje: null } as const;
const MENSAJE_DE_CONSULTA = "Hola, ¿tienen {producto} en {presentacion}?";
const MAPA = "https://www.google.com/maps/search/?api=1&query=Plaza+San+Martin+Formosa";

/** Un enlace de ejemplo: nunca la cuenta de alguien. */
function enlace(camino: string): { tipo: "enlace"; url: string } {
  return { tipo: "enlace", url: `https://example.com/perfumeria-acosta/${camino}` };
}

/** Una de las seis fotos del muestrario. */
function foto(numero: number, textoAlternativo: string): Medio {
  return { url: `/muestrario/foto-${numero}.png`, textoAlternativo };
}

const FRASE_DE_PERFUMERIA = "Probás todo lo que quieras en el local antes de elegir y, si dudás, te llevás un decant de 10 ml para usarlo unas semanas";

const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" } as const;

export const seccionesDeMuestraDePerfumes: SeccionesDePerfumes = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: "Todos nuestros perfumes",
    bajada: "Árabes, de autor y nacionales, en frasco o en decant.",
    mostrarFiltros: true,
    gruposDeFiltros: [...GRUPOS_DE_FILTROS_DE_PARTIDA],
    // Los de siempre de un molde con datos de perfume (los que el CMS manda en perfumes y decants).
    etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
    prefijoDeLaFicha: "#perfume/",
    minimoParaFiltros: MINIMO_PARA_FILTROS,
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA, ...TEXTOS_DE_PARTIDA_DEL_CATALOGO },
    ayuda: null,
    productos: TODOS,
  },
  destacados: {
    id: "destacados",
    tipo: "destacados",
    variante: "protagonista",
    titulo: "Los más pedidos de diciembre",
    bajada: "Los cuatro que más se llevaron para las fiestas.",
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: TEXTOS_DE_LA_FICHA,
    productos: ["Lapacho", "Midad Noir", "Patio de Azahar", "Nordeste Rosé"].map((nombre) => armado(porNombre(nombre))),
  },
  promociones: {
    id: "promociones",
    tipo: "promociones",
    variante: "precios",
    titulo: "En promoción este mes",
    bajada: "Precios de contado, hasta agotar el stock de cada uno.",
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: { consultar: "Consultar" },
    productos: EN_PROMOCION,
  },
  local: {
    id: "local",
    tipo: "local",
    variante: "fotoYDatos",
    titulo: "Vení a probarlos",
    direccion: "Centro de Formosa",
    referencia: "A media cuadra de la plaza San Martín",
    horarios: [
      { dias: "Lunes a viernes", horas: "9 a 12:30 y 17 a 21" },
      { dias: "Sábados", horas: "9 a 13" },
    ],
    boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: MAPA } },
    imagen: fotoDeSeccion("local-vidriera", "Vitrina con filas de frascos de perfume iluminados con luz cálida"),
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "fotoCompleta",
    copete: "Centro de Formosa",
    titulo: "Tu perfume, en frasco o en decant",
    bajada: "Probalos en el local o pedí un decant de 10 ml por WhatsApp antes de llevarte el frasco.",
    botonPrincipal: { texto: "Consultanos", accion: WHATSAPP },
    botonSecundario: { texto: "Ver el catálogo", accion: { tipo: "seccion", destino: "catalogo" } },
    imagen: fotoDeSeccion("portada-hero", "Interior de una perfumería con estantes de vidrio iluminados y frascos ordenados"),
    enfasis: null,
    giro: null,
    textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: "La perfumería",
    titulo: "Una perfumería de barrio con perfumes de medio mundo",
    parrafos: [
      "Abrimos en 2009 con veinte frascos y una mesa para probarlos. Hoy tenemos más de cien perfumes entre árabes, de autor y nacionales.",
      "Probás todo lo que quieras antes de elegir, y si dudás, te llevás un decant.",
    ],
    imagen: fotoDeSeccion("sobre-mi-mostrador", "Mostrador y estantes de madera con probadores y frascos, con el fondo verde agua"),
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: "Adentro del local",
    fotos: [
      { imagen: fotoDeSeccion("galeria-mesa-probadores", "Mesa con frascos de perfume de vidrio de distintas formas y colores"), leyenda: "La mesa de los probadores" },
      { imagen: fotoDeSeccion("galeria-vitrina", "Vitrina del fondo con estantes llenos de frascos y botellas de colores"), leyenda: "Los árabes, en la vitrina del fondo" },
      { imagen: fotoDeSeccion("galeria-decants", "Cinco frasquitos de decant con perfume anaranjado sobre una superficie clara, con reflejos de agua"), leyenda: "Decants de 10 ml, listos para probar" },
      { imagen: fotoDeSeccion("galeria-envio", "Frasco de perfume dorado junto a una caja oscura, sobre un fondo color crema"), leyenda: "El frasco para regalar, con su caja" },
      { imagen: fotoDeSeccion("galeria-estantes-curvos", "Estantes curvos del local con cientos de frascos ordenados y un sillón blanco delante"), leyenda: "Los estantes del local" },
    ],
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: "Lo que cuentan los que ya compraron",
    testimonios: [
      {
        cita: "Usé el decant de Lapacho un mes entero y después volví por el frasco. Me lo envolvieron para regalo sin pedirlo.",
        nombre: "Graciela M.",
        rol: "Docente, barrio San Miguel",
        destacado: true,
      },
      { cita: "Me ayudaron a elegir uno para mi papá sin que yo supiera nada de perfumes.", nombre: "Matías R.", rol: "Compró para regalar", destacado: false },
      { cita: "Los decants llegan bien cerrados a Clorinda. Ya pedí tres veces.", nombre: "Lorena A.", rol: "Pide desde Clorinda", destacado: false },
    ],
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: "Cómo comprar",
    titulo: "Del probador a tu casa",
    pasos: [
      { numero: "01", titulo: "Elegí dos para probar", descripcion: "Mirá el catálogo o pasá por el local: probar no se cobra." },
      { numero: "02", titulo: "Llevate un decant", descripcion: "Con 10 ml lo usás unas semanas y sabés si es el tuyo." },
      { numero: "03", titulo: "Volvé por el frasco", descripcion: "Te lo guardamos y lo retirás, o te lo mandamos por encomienda." },
    ],
  },
  marcas: {
    id: "marcas",
    tipo: "marcas",
    variante: "franja",
    copete: "Casas que trabajamos",
    marcas: ["Dar Al Rimal", "Velarde", "Atelier Pirané", "Nordeste"],
  },
  proposito: {
    id: "proposito",
    tipo: "proposito",
    variante: "frase",
    icono: "flower",
    texto: "Que nadie en Formosa tenga que comprarse un perfume sin haberlo probado.",
  },
  faq: {
    id: "faq",
    tipo: "faq",
    variante: "acordeon",
    titulo: "Lo que más nos preguntan",
    items: [
      { pregunta: "¿Qué es un decant?", respuesta: "Es el mismo perfume del frasco, pasado a un atomizador de 5 o 10 ml. Sirve para usarlo unas semanas antes de comprar el frasco." },
      { pregunta: "¿Los perfumes árabes son originales?", respuesta: "Sí. Llegan sellados de un importador de Buenos Aires, cada uno con su lote." },
      { pregunta: "¿Mandan al interior?", respuesta: "Mandamos por encomienda a Clorinda, El Colorado y Pirané. Para otras localidades, escribinos." },
    ],
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: "Contanos qué buscás",
    descripcion: "Decinos qué perfume usás o qué te gusta oler, y te recomendamos dos o tres para probar.",
    formulario: {
      etiquetaNombre: "Tu nombre",
      etiquetaContacto: "WhatsApp o correo",
      etiquetaMensaje: "Qué estás buscando",
      textoDelBoton: "Enviar la consulta",
    },
    confirmacion: {
      titulo: "Recibimos tu consulta",
      texto: "Te respondemos hoy, en el horario del local.",
      textoDelEnlace: "Seguir por WhatsApp",
    },
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: "Dónde seguirnos",
    bajada: "Los perfumes que van entrando, el local y la forma más rápida de preguntarnos por uno.",
    imagen: null,
    enlaces: [
      { texto: "Preguntanos por un perfume", icono: "whatsapp-logo", accion: WHATSAPP, destacado: true },
      { texto: "Instagram", icono: "instagram-logo", accion: enlace("instagram"), destacado: false },
      { texto: "Los decants de esta semana", icono: "sparkle", accion: enlace("decants"), destacado: false },
      { texto: "Cómo llegar al local", icono: "map-pin", accion: { tipo: "enlace", url: MAPA }, destacado: false },
    ],
  },
};

export const seccionesMinimasDePerfumes: SeccionesDePerfumes = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: "Perfumes",
    bajada: null,
    mostrarFiltros: false,
    gruposDeFiltros: ["genero"],
    // Los de siempre de un molde con datos de perfume (los que el CMS manda en perfumes y decants).
    etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
    prefijoDeLaFicha: "#perfume/",
    minimoParaFiltros: 2,
    accion: WHATSAPP,
    mensajeDeConsulta: "Hola, quiero {producto}.",
    textos: {
      todos: "Todos",
      verMas: "Más",
      sinResultados: "Nada.",
      ...TEXTOS_DE_LA_FICHA,
      paraCuando: "Cuándo",
      botella: "{numero}",
      prueba: "Prueba.",
      verLaFicha: "Ficha",
      presentacion: "Tamaño",
      piramide: "Pirámide",
      botellaEnUso: "Botella",
      salidaCuando: "primero",
      corazonCuando: "después",
      fondoCuando: "al final",
      fuenteDeLaPiramide: "",
      botellaAyuda: "El número de la etiqueta.",
      mensajeQueSeAbre: "Mensaje:",
      etiquetaLeyenda: "",
      contador: "{n}",
      contadorDeUno: "Uno",
    },
    ayuda: null,
    productos: [armado(porNombre("Nordeste Fresh"))],
  },
  destacados: {
    id: "destacados",
    tipo: "destacados",
    variante: "protagonista",
    titulo: "Destacado",
    bajada: null,
    accion: WHATSAPP,
    mensajeDeConsulta: "Hola, quiero {producto}.",
    textos: TEXTOS_DE_LA_FICHA,
    productos: [armado(porNombre("Lapacho"))],
  },
  promociones: {
    id: "promociones",
    tipo: "promociones",
    variante: "precios",
    titulo: "Promociones",
    bajada: null,
    accion: WHATSAPP,
    mensajeDeConsulta: "Hola, quiero {producto}.",
    textos: { consultar: "Consultar" },
    productos: [armado(porNombre("Brisa de Junio"))],
  },
  local: {
    id: "local",
    tipo: "local",
    variante: "datos",
    titulo: "Local",
    direccion: "Centro de Formosa",
    referencia: null,
    horarios: [{ dias: "Todos los días", horas: "9 a 21" }],
    boton: { texto: "Mapa", accion: { tipo: "enlace", url: MAPA } },
    imagen: null,
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "fotoCompleta",
    copete: null,
    titulo: "Perfumería",
    bajada: "Perfumes y decants.",
    botonPrincipal: { texto: "Consultar", accion: WHATSAPP },
    botonSecundario: null,
    imagen: foto(2, "Frascos en un estante"),
    enfasis: null,
    giro: null,
    textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: "El local",
    titulo: "Perfumería",
    parrafos: ["Vendemos perfumes."],
    imagen: foto(1, "Mostrador"),
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: null,
    fotos: [
      { imagen: foto(3, "Probadores"), leyenda: null },
      { imagen: foto(4, "Vitrina"), leyenda: null },
      { imagen: foto(5, "Decants"), leyenda: null },
    ],
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: "Opiniones",
    testimonios: [{ cita: "Muy buena atención.", nombre: "Rosa", rol: "Clienta", destacado: false }],
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: "Cómo comprar",
    titulo: "Así",
    pasos: [{ numero: "01", titulo: "Escribinos", descripcion: "Te pasamos el precio." }],
  },
  marcas: { id: "marcas", tipo: "marcas", variante: "franja", copete: "Casas", marcas: ["Nordeste"] },
  proposito: { id: "proposito", tipo: "proposito", variante: "frase", icono: "heart", texto: "Perfumes para probar." },
  faq: { id: "faq", tipo: "faq", variante: "acordeon", titulo: "Preguntas", items: [{ pregunta: "¿Hacen envíos?", respuesta: "Sí." }] },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: "Escribinos",
    descripcion: "Te contestamos en el día.",
    formulario: { etiquetaNombre: "Nombre", etiquetaContacto: "Contacto", etiquetaMensaje: "Mensaje", textoDelBoton: "Enviar" },
    confirmacion: { titulo: "Gracias", texto: "Ya nos llegó.", textoDelEnlace: "Ir a WhatsApp" },
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: null,
    bajada: null,
    imagen: null,
    enlaces: [{ texto: "Instagram", icono: "instagram-logo", accion: enlace("instagram"), destacado: false }],
  },
};

/** Cuántos productos elige como mucho una sección de destacados y cuántos muestran las promociones (diseño, secciones 6.2 y 6.3). */
const MAXIMO_DE_DESTACADOS = 4;
const MAXIMO_DE_PROMOCIONES = 8;
const MAXIMO_DE_PRESENTACIONES = 6;
const MAXIMO_DE_HORARIOS = 7;

/**
 * Un producto con cada texto en el tope de la colección de productos (nombre 60, casa 40, descripción 200, cada nota 80 y cada
 * etiqueta 20) y sus seis presentaciones, con promoción: el caso más largo que una sección tiene que dibujar.
 */
const NOMBRE_MAXIMO = aLargo("Flor de Mburucuyá edición de invierno", 60);
const CASA_MAXIMA = aLargo("Atelier Pirané de Formosa", 40);

function productoMaximo(id: number): Producto {
  return {
    id,
    nombre: NOMBRE_MAXIMO,
    casa: CASA_MAXIMA,
    categoria: null,
    descripcion: aLargo("Frutal y ácido, con la flor del mburucuyá que trepa los alambrados del barrio", 200),
    genero: { clave: "femenino", etiqueta: ETIQUETAS_DE_GENERO.femenino },
    familia: { clave: "aromatica", etiqueta: ETIQUETAS_DE_FAMILIA_OLFATIVA.aromatica },
    notas: {
      salida: aLargo("Maracuyá, lima y pimienta rosa", 80),
      corazon: aLargo("Flor de mburucuyá, jazmín y azahar", 80),
      fondo: aLargo("Almizcle, guayacán y ámbar", 80),
    },
    presentaciones: varios(MAXIMO_DE_PRESENTACIONES, (n) => ({
      etiqueta: aLargo(`Decant ${n * 5} ml para viaje`, 20),
      precio: precio(118900 + n * 1000, { monto: 99900 + n * 1000, hasta: "2027-01-31" }),
    })),
    ...structuredClone(SIN_DATOS_DE_DECANTS),
    imagen: { url: `/muestrario/foto-${(id % 6) + 1}.png`, textoAlternativo: aLargo("Frasco de Flor de Mburucuyá, de Atelier Pirané", 120) },
    ancla: anclaDeProducto(CASA_MAXIMA, NOMBRE_MAXIMO),
  };
}

/** Los textos de la ficha en su tope (24 caracteres cada uno). */
const TEXTOS_DE_LA_FICHA_MAXIMOS = {
  consultar: aLargo("Consultar por WhatsApp", 24),
  salida: aLargo("Notas de salida", 24),
  corazon: aLargo("Notas de corazón", 24),
  fondo: aLargo("Notas de fondo", 24),
  cerrar: aLargo("Cerrar la ficha", 24),
};

export const seccionesMaximasDePerfumes: SeccionesDePerfumes = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: aLargo("Todos nuestros perfumes, árabes, de autor y nacionales", 60),
    bajada: aLargo("Árabes, de autor y nacionales, en frasco o en decant, con envío a toda la provincia", 140),
    mostrarFiltros: true,
    gruposDeFiltros: ["familia", "genero", "casa"],
    // Los de siempre de un molde con datos de perfume (los que el CMS manda en perfumes y decants).
    etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
    prefijoDeLaFicha: "#perfume/",
    minimoParaFiltros: MINIMO_PARA_FILTROS,
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} en {presentacion}? Lo quiero retirar por el local", 160),
    textos: {
      todos: aLargo("Todos los perfumes", 24),
      verMas: aLargo("Ver más perfumes", 24),
      sinResultados: aLargo("Nada con ese filtro", 24),
      ...TEXTOS_DE_LA_FICHA_MAXIMOS,
      paraCuando: aLargo("Para cuándo lo usás", 24),
      botella: aLargo("Botella {numero}", 24),
      prueba: aLargo("El decant junto a la botella de la que sale.", 80),
      verLaFicha: aLargo("Ver la ficha completa", 24),
      presentacion: aLargo("Presentación del decant", 24),
      piramide: aLargo("Pirámide olfativa completa", 24),
      botellaEnUso: aLargo("Botella en uso ahora", 24),
      salidaCuando: aLargo("lo primero que olés al abrirlo", 40),
      corazonCuando: aLargo("cuando se asienta en la piel", 40),
      fondoCuando: aLargo("lo que queda en la piel horas después", 40),
      fuenteDeLaPiramide: aLargo("Pirámide según Fragrantica, revisada por nosotros", 60),
      botellaAyuda: aLargo("Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió el perfume que pediste", 120),
      mensajeQueSeAbre: aLargo("Se abre WhatsApp con este mensaje", 60),
      etiquetaLeyenda: aLargo("Así va el número en la etiqueta de tu decant, abajo a la derecha", 80),
      contador: aLargo("Se ven {n} perfumes de los que tenemos", 40),
      contadorDeUno: aLargo("Se ve un solo perfume de los que tenemos", 40),
    },
    ayuda: {
      titulo: aLargo("¿No sabés por cuál perfume empezar a probar?", 60),
      texto: aLargo("Contanos para cuándo lo querés y qué perfumes te gustaron antes. Te pasamos dos o tres para probar en tu piel", 160),
      boton: aLargo("Escribinos por WhatsApp", 28),
    },
    productos: [productoMaximo(101), ...TODOS],
  },
  destacados: {
    id: "destacados",
    tipo: "destacados",
    variante: "protagonista",
    titulo: aLargo("Los más pedidos de diciembre para las fiestas", 60),
    bajada: aLargo("Los cuatro que más se llevaron para regalar en las fiestas de fin de año", 140),
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} en {presentacion}? Lo quiero retirar por el local", 160),
    textos: TEXTOS_DE_LA_FICHA_MAXIMOS,
    productos: varios(MAXIMO_DE_DESTACADOS, (n) => productoMaximo(100 + n)),
  },
  promociones: {
    id: "promociones",
    tipo: "promociones",
    variante: "precios",
    titulo: aLargo("En promoción este mes, hasta agotar el stock", 60),
    bajada: aLargo("Precios de contado, hasta agotar el stock de cada uno, en el local y por WhatsApp", 140),
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} en {presentacion}? Lo quiero retirar por el local", 160),
    textos: { consultar: aLargo("Consultar por WhatsApp", 24) },
    productos: varios(MAXIMO_DE_PROMOCIONES, (n) => productoMaximo(100 + n)),
  },
  local: {
    id: "local",
    tipo: "local",
    variante: "fotoYDatos",
    titulo: aLargo("Vení a probarlos al local del centro", 60),
    direccion: aLargo("Centro de Formosa, a media cuadra de la plaza San Martín", 120),
    referencia: aLargo("Frente a la plaza San Martín, al lado de la farmacia", 80),
    horarios: varios(MAXIMO_DE_HORARIOS, (n) => ({ dias: aLargo(`Día ${n} de la semana, sin feriados`, 40), horas: aLargo("9 a 12:30 y de 17 a 21", 40) })),
    boton: { texto: aLargo("Cómo llegar al local", 28), accion: { tipo: "enlace", url: MAPA } },
    imagen: { url: "/muestrario/foto-3.png", textoAlternativo: "Vidriera de la perfumería con los frascos iluminados" },
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "fotoCompleta",
    copete: aLargo("Centro de Formosa, a media cuadra de la plaza", 40),
    titulo: aLargo("Tu perfume árabe, de autor o nacional, en frasco o en decant", 60),
    bajada: aLargo("Probalos en el local o pedí un decant de 10 ml por WhatsApp antes de llevarte el frasco entero a tu casa", 140),
    botonPrincipal: { texto: aLargo("Consultanos por WhatsApp", 28), accion: WHATSAPP },
    botonSecundario: { texto: aLargo("Ver el catálogo completo", 28), accion: { tipo: "seccion", destino: "catalogo" } },
    imagen: foto(2, "Estante de la perfumería con frascos de vidrio iluminados de costado"),
    enfasis: aLargo("Tu perfume árabe, de autor o nacional, en frasco o en decant", 24),
    giro: null,
    textos: { pausar: aLargo("Pausar el giro", 24), seguir: aLargo("Seguir el giro", 24), verElGiro: aLargo("Ver el giro", 24) },
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: aLargo("La perfumería y quiénes la atienden", 40),
    titulo: aLargo("Una perfumería de barrio con perfumes de medio mundo, en el centro de Formosa desde 2009", 140),
    parrafos: varios(4, () => aLargo(FRASE_DE_PERFUMERIA, 410)),
    imagen: foto(1, "Mostrador con probadores de vidrio y tiras de papel para oler"),
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: aLargo("Adentro del local, de la vidriera al mostrador", 60),
    fotos: varios(12, (n) => ({ imagen: foto(((n - 1) % 6) + 1, `Foto ${n} del local`), leyenda: aLargo("La mesa de los probadores, con los árabes del fondo", 80) })),
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: aLargo("Lo que cuentan los que ya compraron acá", 40),
    testimonios: varios(6, (n) => ({
      cita: aLargo("Usé el decant de Lapacho un mes entero y después volví por el frasco, que me envolvieron para regalo sin pedirlo", 260),
      nombre: aLargo("Graciela Montiel Paz", 20),
      rol: aLargo("Docente del barrio San Miguel", 30),
      destacado: n === 1,
    })),
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: aLargo("Cómo comprar en la perfumería", 30),
    titulo: aLargo("Del probador del local a tu casa, con un decant en el medio", 80),
    pasos: varios(5, (n) => ({
      numero: aLargo(`Paso ${n}`, 10),
      titulo: aLargo("Elegí dos perfumes para probar en el local", 90),
      descripcion: aLargo(FRASE_DE_PERFUMERIA, 240),
    })),
  },
  marcas: {
    id: "marcas",
    tipo: "marcas",
    variante: "franja",
    copete: aLargo("Casas árabes, de autor y nacionales que trabajamos", 70),
    marcas: varios(10, (n) => aLargo(`Casa de perfumes de autor número ${n}`, 40)),
  },
  proposito: {
    id: "proposito",
    tipo: "proposito",
    variante: "frase",
    icono: "flower",
    texto: aLargo("Que nadie en Formosa tenga que comprarse un perfume sin haberlo probado antes en la piel", 260),
  },
  faq: {
    id: "faq",
    tipo: "faq",
    variante: "acordeon",
    titulo: aLargo("Lo que más nos preguntan en el local", 40),
    items: varios(8, (n) => ({ pregunta: aLargo(`¿Pregunta ${n} sobre los decants y los envíos al interior?`, 90), respuesta: aLargo(FRASE_DE_PERFUMERIA, 280) })),
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: aLargo("Contanos qué perfume buscás y te ayudamos a elegir", 60),
    descripcion: aLargo("Decinos qué perfume usás o qué te gusta oler, y te recomendamos dos o tres para probar", 230),
    formulario: {
      etiquetaNombre: aLargo("Tu nombre completo", 20),
      etiquetaContacto: aLargo("Tu WhatsApp o tu correo electrónico", 40),
      etiquetaMensaje: aLargo("Qué perfume estás buscando", 30),
      textoDelBoton: aLargo("Enviar la consulta al local", 30),
    },
    confirmacion: {
      titulo: aLargo("Recibimos tu consulta, gracias por escribir", 50),
      texto: aLargo("Te respondemos hoy mismo, en el horario del local", 90),
      textoDelEnlace: aLargo("Seguir la consulta por WhatsApp", 60),
    },
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: aLargo("Dónde seguirnos y cómo preguntarnos por un perfume", 60),
    bajada: aLargo("Los perfumes que van entrando, el local y la forma más rápida de preguntarnos por uno", 140),
    imagen: null,
    enlaces: varios(10, (n) => ({ texto: aLargo(`Enlace ${n} a los decants de la semana`, 40), icono: "link", accion: enlace(`enlace-${n}`), destacado: n === 1 })),
  },
};

/** Un producto con su foto nula. */
function sinFoto(producto: Producto): Producto {
  return { ...producto, imagen: null };
}

export const seccionesSinFotosDePerfumes: SeccionesDePerfumes = {
  ...seccionesDeMuestraDePerfumes,
  portada: { ...seccionesDeMuestraDePerfumes.portada, imagen: null },
  sobreMi: { ...seccionesDeMuestraDePerfumes.sobreMi, imagen: null },
  galeria: { ...seccionesDeMuestraDePerfumes.galeria, fotos: seccionesDeMuestraDePerfumes.galeria.fotos.map((elemento) => ({ ...elemento, imagen: null })) },
  catalogo: { ...seccionesDeMuestraDePerfumes.catalogo, productos: seccionesDeMuestraDePerfumes.catalogo.productos.map(sinFoto) },
  destacados: { ...seccionesDeMuestraDePerfumes.destacados, productos: seccionesDeMuestraDePerfumes.destacados.productos.map(sinFoto) },
  promociones: { ...seccionesDeMuestraDePerfumes.promociones, productos: seccionesDeMuestraDePerfumes.promociones.productos.map(sinFoto) },
  local: { ...seccionesDeMuestraDePerfumes.local, imagen: null },
};

/**
 * El sitio de muestra del molde de perfumes: Perfumería Acosta, una perfumería inventada del centro de Formosa (diseño del molde
 * de perfumerías, sección 7, y D34). Sus textos están escritos a mano, no son los de la plantilla: la carga lo publica con su
 * `generacion` y la regla del texto de ejemplo lo mira (D42 y D64 del proyecto 4). Muestra las seis secciones de D10, en este orden:
 * portada, destacados, catálogo, promociones, local y contacto (seis visibles, el lugar inicial del molde, sin lugares adicionales).
 * Creció con las tareas de diseño: la 8 le dio la portada, la presentación, el catálogo y el contacto; la 9 sumó destacados y
 * promociones; la 10 sumó el local y sacó la presentación (el contrato solo trae lo visible: oculta, no está acá, y sigue siendo un
 * tipo del molde que el cliente puede mostrar desde el panel). Dice
 * que es una muestra (D22): la nota del pie, un WhatsApp que no es de nadie (a confirmar el de Axs) y una dirección sin número. El
 * pie no lleva enlaces. Los productos del catálogo son los 18 de demostración: la carga los crea en la colección y el endpoint
 * los arma.
 */
export const contenidoDeAcosta: ContenidoDeSitio = {
  slug: "perfumeria-acosta",
  ajustes: {
    nombre: "Perfumería Acosta",
    molde: "perfumes",
    paleta: "azahar",
    estiloDeAnimacion: "suave",
    urlDelSitio: null,
    // Ni el de ejemplo de las plantillas (`5493704000000`) ni el de Rocío (`5493704000001`).
    datosDeContacto: { whatsapp: "5493704000002", ubicacion: "Centro de Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: "Perfumería Acosta · Perfumes árabes, de autor y nacionales en Formosa",
      descripcion: "Perfumes árabes, de autor y nacionales en el centro de Formosa, en frasco o en decant para probarlos antes.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    bandera: null,
    cabecera: { boton: { texto: "Consultanos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "Perfumería Acosta",
      descripcion: "Perfumes árabes, de autor y nacionales, en frasco y en decant. En el centro de Formosa.",
      enlaces: [],
      nota: "Sitio de muestra de Axs. Perfumería Acosta es una perfumería inventada.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    textosDeFotos: { ...TEXTOS_DE_LAS_FOTOS_DE_PARTIDA },
  },
  secciones: [
    seccionesDeMuestraDePerfumes.portada,
    seccionesDeMuestraDePerfumes.destacados,
    seccionesDeMuestraDePerfumes.catalogo,
    seccionesDeMuestraDePerfumes.promociones,
    seccionesDeMuestraDePerfumes.local,
    seccionesDeMuestraDePerfumes.contacto,
  ],
};
