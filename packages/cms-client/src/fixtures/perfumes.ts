import { ETIQUETAS_DE_FAMILIA_OLFATIVA, ETIQUETAS_DE_GENERO, type FamiliaOlfativa, type Genero } from "../catalogo/productos";
import type { TipoDeCatalogo } from "../catalogo/claves";
import type { Medio, Precio, Producto } from "../tipos";
import { aLargo, varios, type SeccionesDe } from "./marcaPersonal";

/**
 * Los fixtures del molde de perfumes (DP10 del molde de perfumerías): una sección de cada tipo en cuatro estados, como los de
 * marca personal, y los 18 productos de demostración de la sección 11 del diseño, que comparten el sitio de muestra
 * (Perfumería Acosta, tarea 8) y Casa Benítez. Los nombres llevan el sufijo `DePerfumes`: el barril ya exporta los de marca
 * personal con el nombre corto (D43). Crecen tarea a tarea: acá las cuatro secciones de productos; la tarea 8 suma las nueve que
 * ya tienen componente y la 7, `enlaces`.
 *
 * - `seccionesDeMuestraDePerfumes`: lo que escribiría una perfumería del centro de Formosa, con sus fotos.
 * - `seccionesMinimasDePerfumes`: lo mínimo que cada sección necesita para publicarse y ningún campo opcional.
 * - `seccionesMaximasDePerfumes`: cada texto en su tope (`maxLength` del bloque del CMS), cada lista en su `maxRows` y un
 *   producto con cada texto en el tope de la colección; un test del CMS lo ata (`topes-de-los-fixtures.test.ts`).
 * - `seccionesSinFotosDePerfumes`: la de muestra con cada foto nula, como la arma la vista previa cuando falta una (silueta).
 *
 * Las casas y los productos son inventados (diseño, sección 11). Las fotos son las del muestrario por dirección relativa
 * (`/muestrario/foto-<n>.png`) hasta que estén las fijas de cada producto (`/muestrario/perfumes/<slug>.webp`, tarea 8). Los
 * textos siguen las reglas anti-IA: voseo, lugares de Formosa, sin raya larga.
 */

/** Los tipos con fixture de perfumes. La tarea 8 suma los nueve que ya tienen componente y la 7, `enlaces`. */
export const TIPOS_CON_FIXTURE_DE_PERFUMES = ["catalogo", "destacados", "promociones", "local"] as const satisfies readonly TipoDeCatalogo[];

export type SeccionesDePerfumes = SeccionesDe<(typeof TIPOS_CON_FIXTURE_DE_PERFUMES)[number]>;

/**
 * Un producto de demostración: lo que se carga en la colección de productos, en la forma del contrato y con su `slug`
 * explícito (en minúsculas, sin tildes, con guiones), con el que la carga busca su foto fija (D42). Sin id ni foto: los pone
 * quien lo carga.
 */
export interface ProductoDeDemostracion extends Omit<Producto, "id" | "imagen"> {
  slug: string;
}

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
  demostracion("rimal-ambar", "Rimal Ámbar", RIMAL, "unisex", "oriental", [["100 ml", precio(82400)], ["Decant 10 ml", precio(10900)]],
    ["Bergamota y cardamomo", "Ámbar y rosa", "Vainilla y sándalo"], "Un ámbar cálido que dura de la mañana a la cena. En invierno es el que más sale."),
  demostracion("layali-noir", "Layali Noir", RIMAL, "masculino", "amaderada",
    [["100 ml", precio(89900, { monto: 76400, hasta: "2027-01-31" })], ["Decant 10 ml", precio(11700)]],
    ["Pimienta negra y pomelo", "Cuero y oud", "Pachulí y musgo"], "Para la noche: oscuro, seco y con mucha estela. Con dos toques alcanza."),
  demostracion("ward-saffron", "Ward Saffron", RIMAL, "femenino", "oriental", [["100 ml", precio(79300)]],
    ["Azafrán y mandarina", "Rosa turca", "Ámbar gris y almizcle"], "Rosa con azafrán, dulce sin empalagar. Es el que más se llevan para regalar."),
  demostracion("oud-qamar", "Oud Qamar", RIMAL, "unisex", "amaderada", [["100 ml", precio(96400)], ["Decant 5 ml", precio(6200)]],
    ["Incienso y limón", "Oud y lirio", "Cedro y benjuí"], "Un oud limpio, menos animal que los clásicos. Para quien recién empieza con los árabes."),
  demostracion("sahra-blanc", "Sahra Blanc", RIMAL, "femenino", "floral", [["100 ml", precio(74900)]],
    ["Pera y neroli", "Jazmín y flor de azahar", "Almizcle blanco"], "Floral blanco y liviano para el día. Aguanta bien el calor de enero."),
  demostracion("bakhoor-rouge", "Bakhoor Rouge", RIMAL, "unisex", "gourmand", [["100 ml", precio(91800)], ["Decant 10 ml", precio(12300)]],
    ["Frutos rojos y azafrán", "Praliné y rosa", "Bakhoor y vainilla"], "Dulce y ahumado a la vez, como un postre al lado de un sahumerio."),
  demostracion("velarde-17", "Velarde 17", VELARDE, "unisex", "citrica", [["50 ml", precio(58700)], ["100 ml", precio(87300)]],
    ["Lima y pomelo rosado", "Té verde y jengibre", "Vetiver"], "Cítrico de autor para la siesta de enero. Fresco las primeras horas y después queda un vetiver suave."),
  demostracion("siesta", "Siesta", VELARDE, "femenino", "floral", [["50 ml", precio(61200)], ["100 ml", precio(92600)]],
    ["Mandarina", "Flor de azahar y magnolia", "Almizcle y guayacán"], "Un azahar de patio formoseño, con la luz de las tres de la tarde."),
  demostracion("tabaco-y-miel", "Tabaco y Miel", VELARDE, "masculino", "gourmand", [["100 ml", precio(94100)]],
    ["Ron y canela", "Hoja de tabaco y miel", "Haba tonka y cedro"], "Tabaco dulce, de invierno. Va mejor de noche y con ropa de abrigo."),
  demostracion("brisa-de-junio", "Brisa de Junio", VELARDE, "masculino", "acuatica", [["100 ml", precio(83500, { monto: 71900, hasta: null })]],
    ["Notas marinas y limón", "Lavanda y salvia", "Ámbar y madera de deriva"], "Acuático y limpio, de todos los días. Sirve igual para la oficina que para salir."),
  demostracion("flor-de-mburucuya", "Flor de Mburucuyá", VELARDE, "femenino", "frutal", [["50 ml", precio(57400)]],
    ["Maracuyá y lima", "Flor de mburucuyá y jazmín", "Almizcle"], "Frutal y ácido, con la flor del mburucuyá que trepa los alambrados del barrio."),
  demostracion("lapacho", "Lapacho", PIRANE, "femenino", "floral", [["50 ml", precio(112500)]],
    ["Pimienta rosa", "Flor de lapacho y peonía", "Madera de lapacho y ámbar"], "La flor rosada que cubre Pirané en agosto, en tiradas cortas de 40 frascos."),
  demostracion("palo-santo", "Palo Santo", PIRANE, "unisex", "amaderada", [["50 ml", precio(118900)]],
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

/** La foto de un producto de demostración: una de las seis del muestrario, con el texto alternativo de la carga (D42). */
function fotoDe(producto: ProductoDeDemostracion, posicion: number): Medio {
  return { url: `/muestrario/foto-${(posicion % 6) + 1}.png`, textoAlternativo: `Frasco de ${producto.nombre}, de ${producto.casa}` };
}

/** Un producto de demostración armado como lo entrega el CMS: con un id (su posición desde 1) y su foto. */
function armado(producto: ProductoDeDemostracion): Producto {
  const posicion = PRODUCTOS_DE_DEMOSTRACION.indexOf(producto);
  const { slug: _slug, ...resto } = producto;
  return { ...resto, id: posicion + 1, imagen: fotoDe(producto, posicion) };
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

const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" } as const;

export const seccionesDeMuestraDePerfumes: SeccionesDePerfumes = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: "Todos nuestros perfumes",
    bajada: "Árabes, de autor y nacionales, en frasco o en decant.",
    mostrarFiltros: true,
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA },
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
    productos: ["Lapacho", "Layali Noir", "Siesta", "Nordeste Rosé"].map((nombre) => armado(porNombre(nombre))),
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
    imagen: { url: "/muestrario/foto-3.png", textoAlternativo: "Vidriera de la perfumería con los frascos iluminados" },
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
    accion: WHATSAPP,
    mensajeDeConsulta: "Hola, quiero {producto}.",
    textos: { todos: "Todos", verMas: "Más", sinResultados: "Nada.", ...TEXTOS_DE_LA_FICHA },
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
function productoMaximo(id: number): Producto {
  return {
    id,
    nombre: aLargo("Flor de Mburucuyá edición de invierno", 60),
    casa: aLargo("Atelier Pirané de Formosa", 40),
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
    imagen: { url: `/muestrario/foto-${(id % 6) + 1}.png`, textoAlternativo: aLargo("Frasco de Flor de Mburucuyá, de Atelier Pirané", 120) },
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
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} en {presentacion}? Lo quiero retirar por el local", 160),
    textos: {
      todos: aLargo("Todos los perfumes", 24),
      verMas: aLargo("Ver más perfumes", 24),
      sinResultados: aLargo("Nada con ese filtro", 24),
      ...TEXTOS_DE_LA_FICHA_MAXIMOS,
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
};

/** Un producto con su foto nula. */
function sinFoto(producto: Producto): Producto {
  return { ...producto, imagen: null };
}

export const seccionesSinFotosDePerfumes: SeccionesDePerfumes = {
  catalogo: { ...seccionesDeMuestraDePerfumes.catalogo, productos: seccionesDeMuestraDePerfumes.catalogo.productos.map(sinFoto) },
  destacados: { ...seccionesDeMuestraDePerfumes.destacados, productos: seccionesDeMuestraDePerfumes.destacados.productos.map(sinFoto) },
  promociones: { ...seccionesDeMuestraDePerfumes.promociones, productos: seccionesDeMuestraDePerfumes.promociones.productos.map(sinFoto) },
  local: { ...seccionesDeMuestraDePerfumes.local, imagen: null },
};
