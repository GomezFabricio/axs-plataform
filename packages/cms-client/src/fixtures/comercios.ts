import { vocabularioDeProducto } from "../catalogo/moldes";
import { MINIMO_PARA_FILTROS, TEXTOS_DE_DATOS_DE_PERFUME } from "../catalogo/productos";
import type { TipoDeCatalogo } from "../catalogo/claves";
import { anclasDeProductos } from "../catalogo/producto";
import type { ContenidoDeSitio, Medio, Precio, Producto } from "../tipos";
import { aLargo, varios, type SeccionesDe } from "./marcaPersonal";

/**
 * Los fixtures del molde de comercios: una sección de cada tipo en cuatro estados, como los de perfumes, y los diez productos de
 * demostración del sitio de muestra, Tienda Costanera (DP8 del molde de comercios), una tienda de ropa y calzado del centro de
 * Formosa, inventada. Los nombres llevan el sufijo `DeComercios`, como los de perfumes llevan `DePerfumes`.
 *
 * - `seccionesDeMuestraDeComercios`: lo que escribiría una tienda del centro de Formosa, con sus fotos.
 * - `seccionesMinimasDeComercios`: lo mínimo que cada sección necesita para publicarse y ningún campo opcional.
 * - `seccionesMaximasDeComercios`: cada texto en su tope (`maxLength` del bloque del CMS), cada lista en su `maxRows` y un
 *   producto con cada texto en el tope de la colección; un test del CMS lo ata (`topes-de-los-fixtures.test.ts`). Los textos que
 *   solo usan datos de perfume van vacíos, como los manda el contrato en este molde (DP3).
 * - `seccionesSinFotosDeComercios`: la de muestra con cada foto nula, como la arma la vista previa cuando falta una (silueta).
 *
 * Los productos son los de un molde sin datos de perfume: sin género, familia ni notas, con su categoría, con la ficha en
 * `#producto/` y los filtros en el vocabulario del molde (la categoría y la marca). Dos no tienen marca y uno tiene una sola opción
 * sin nombre, que es lo que el catálogo tiene que saber dibujar. Las marcas y los productos son inventados y ninguno repite el
 * nombre, la marca ni la descripción de un producto de ejemplo (`PRODUCTOS_DE_EJEMPLO_COMERCIOS`): un producto con esos textos no se
 * publica. Las fotos de los productos son las del muestrario (`/muestrario/comercios/<slug>.webp`) y las de las secciones, las
 * genéricas (`/muestrario/foto-<n>.png`). Los textos siguen las reglas anti-IA: voseo, lugares de Formosa, sin raya larga.
 */

export const TIPOS_CON_FIXTURE_DE_COMERCIOS = [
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

export type SeccionesDeComercios = SeccionesDe<(typeof TIPOS_CON_FIXTURE_DE_COMERCIOS)[number]>;

/**
 * Un producto de demostración: lo que se carga en la colección de productos, en la forma del contrato y con su `slug` explícito (en
 * minúsculas, sin tildes, con guiones), con el que la carga busca su foto fija. Sin id ni foto: los pone quien lo carga. Nunca trae
 * datos de perfume: el género y la familia son nulos y las notas vacías.
 */
export interface ProductoDeDemostracionDeComercios
  extends Omit<Producto, "id" | "imagen" | "notasSimples" | "paraCuando" | "numeroDeBotella" | "imagenIlustrativa" | "imagenDePrueba" | "imagenDelDecant" | "imagenDelDecantIlustrativa" | "ancla"> {
  slug: string;
  categoria: string;
}

/** Lo que un producto de comercios no trae del contrato: las claves llegan siempre, nulas o vacías. */
const SIN_DATOS_DE_PERFUME: Pick<Producto, "notasSimples" | "paraCuando" | "numeroDeBotella" | "imagenIlustrativa" | "imagenDePrueba" | "imagenDelDecant" | "imagenDelDecantIlustrativa"> = {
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

/** Las opciones de un producto, cada una con el precio de su grupo. */
function opciones(...grupos: ReadonlyArray<[readonly string[], Precio]>): Producto["presentaciones"] {
  return grupos.flatMap(([etiquetas, valor]) => etiquetas.map((etiqueta) => ({ etiqueta, precio: { ...valor } })));
}

function demostracion(
  slug: string,
  nombre: string,
  casa: string,
  categoria: string,
  presentaciones: Producto["presentaciones"],
  descripcion: string,
): ProductoDeDemostracionDeComercios {
  return {
    slug,
    nombre,
    casa,
    categoria,
    descripcion,
    genero: null,
    familia: null,
    notas: { salida: null, corazon: null, fondo: null },
    presentaciones,
  };
}

const TEJIDOS = "Tejidos del Alto";
const CANADON = "Sastrería Cañadón";
const PILCOMAYO = "Calzados Pilcomayo";
const YACARE = "Marroquinería Yacaré";

/** Los diez productos del sitio de muestra: tres remeras, dos pantalones, tres de calzado y dos accesorios; dos sin marca y dos en promoción. */
export const PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS: readonly ProductoDeDemostracionDeComercios[] = [
  demostracion("remera-gris-claro", "Remera Gris Claro", "", "Remeras", opciones([["S", "M", "L", "XL"], precio(14200)]),
    "Gris claro y lisa, de cuello redondo y punto grueso. La que va con todo."),
  demostracion("remera-azul-estampada", "Remera Azul Estampada", TEJIDOS, "Remeras", opciones([["S", "M", "L", "XL"], precio(17900)]),
    "Azul intenso con una estampa blanca al frente y cuello redondo."),
  demostracion("remera-naranja-degrade", "Remera Naranja Degradé", TEJIDOS, "Remeras",
    opciones([["S", "M", "L"], precio(19500, { monto: 15900, hasta: "2027-02-15" })]),
    "Teñida en degradé de naranja a amarillo, de manga corta y cuello redondo."),
  demostracion("pantalon-gris-de-vestir", "Pantalón Gris de Vestir", CANADON, "Pantalones", opciones([["38", "40", "42", "44"], precio(38700)]),
    "Gris con microcuadros, de corte clásico y botamanga prolija."),
  demostracion("pantalon-marron-de-gabardina", "Pantalón Marrón de Gabardina", CANADON, "Pantalones",
    opciones([["40", "42"], precio(44900)], [["44"], precio(46500)]),
    "Gabardina color tierra de tiro alto, con botones de metal y bolsillos al frente."),
  demostracion("botin-marron-con-cordones", "Botín Marrón con Cordones", PILCOMAYO, "Calzado", opciones([["38", "39", "40", "41", "42"], precio(78400)]),
    "Cuero marrón engrasado, con cordones y suela de goma negra, para todo el año."),
  demostracion("zapato-de-cuero-marron", "Zapato de Cuero Marrón", PILCOMAYO, "Calzado", opciones([["40", "41", "42", "43", "44"], precio(71400)]),
    "Cuero marrón lustrado, con cordones y costuras a la vista, para la oficina y para salir."),
  demostracion("sandalia-de-cuero-negra", "Sandalia de Cuero Negra", PILCOMAYO, "Calzado",
    opciones([["36", "37", "38", "39"], precio(36800, { monto: 31900, hasta: null })]),
    "Sandalia de tiras de cuero negro, con hebillas al tobillo y planta de cuero."),
  demostracion("sombrero-de-paja", "Sombrero de Paja", "", "Accesorios", opciones([[""], precio(9800)]),
    "Paja natural tejida, de ala ancha y cinta al tono, para el sol de enero."),
  demostracion("bolso-de-cuero-marron", "Bolso de Cuero Marrón", YACARE, "Accesorios", opciones([["Chico"], precio(38900)], [["Grande"], precio(46500)]),
    "Cuero curtido a mano, con dos bolsillos al frente y bandolera ajustable."),
];

/** La foto de un producto de demostración: la fija del muestrario, con su texto alternativo. */
function fotoDe(producto: ProductoDeDemostracionDeComercios): Medio {
  return { url: `/muestrario/comercios/${producto.slug}.webp`, textoAlternativo: `${producto.nombre}, ${producto.categoria.toLowerCase()}` };
}

/** Un producto de demostración armado como lo entrega el CMS: con un id (su posición desde 1), su foto y su ancla en el vocabulario del molde. */
function armado(producto: ProductoDeDemostracionDeComercios): Producto {
  const posicion = PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.indexOf(producto);
  const { slug: _slug, ...resto } = producto;
  const ancla = anclasDeProductos(
    PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.map(({ casa, nombre }, i) => ({ id: i + 1, casa, nombre })),
    vocabularioDeProducto("comercios").reservaDelAncla,
  ).get(posicion + 1)!;
  return { ...resto, ...structuredClone(SIN_DATOS_DE_PERFUME), id: posicion + 1, imagen: fotoDe(producto), ancla };
}

function porNombre(nombre: string): ProductoDeDemostracionDeComercios {
  const producto = PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.find((candidato) => candidato.nombre === nombre);
  if (!producto) throw new Error(`No hay un producto de demostración llamado ${nombre}`);
  return producto;
}

const TODOS = PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.map(armado);
const EN_PROMOCION = PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.filter((producto) => producto.presentaciones.some(({ precio: valor }) => valor.promocional !== null)).map(armado);

const WHATSAPP = { tipo: "whatsapp", mensaje: null } as const;
const MENSAJE_DE_CONSULTA = "Hola, ¿tienen {producto} ({presentacion})?";
const MAPA = "https://www.google.com/maps/search/?api=1&query=Plaza+San+Martin+Formosa";

/** Lo que el catálogo de un molde sin datos de perfume dice con las palabras del molde: sus filtros, su ficha y sus textos de partida. */
const VOCABULARIO = vocabularioDeProducto("comercios");
const GRUPOS_DE_PARTIDA = [...VOCABULARIO.gruposDeFiltrosDePartida];
const ETIQUETAS_DE_LOS_FILTROS = Object.fromEntries(GRUPOS_DE_PARTIDA.map((grupo) => [grupo, VOCABULARIO.etiquetasDeLosFiltros[grupo]!]));

/** Un enlace de ejemplo: nunca la cuenta de alguien. */
function enlace(camino: string): { tipo: "enlace"; url: string } {
  return { tipo: "enlace", url: `https://example.com/tienda-costanera/${camino}` };
}

/** Una de las seis fotos del muestrario. */
function foto(numero: number, textoAlternativo: string): Medio {
  return { url: `/muestrario/foto-${numero}.png`, textoAlternativo };
}

/** Una foto real de una sección de la muestra de comercios, de licencia libre (D27 y D28): `/muestrario/comercios/secciones/<nombre>.webp`. */
function fotoDeSeccion(nombre: string, textoAlternativo: string): Medio {
  return { url: `/muestrario/comercios/secciones/${nombre}.webp`, textoAlternativo };
}

const FRASE_DE_TIENDA = "Probate todo lo que quieras en el probador y, si no está tu talle, te lo pedimos y te avisamos por WhatsApp";

/** Los textos de la ficha con las tres capas de la pirámide vacías, como los manda el contrato en este molde. */
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "", corazon: "", fondo: "", cerrar: "Cerrar" } as const;

/** Los textos del catálogo en este molde: los de partida (con los de datos de perfume vacíos) con los de la ficha. */
const TEXTOS_DEL_CATALOGO = { ...TEXTOS_DE_LA_FICHA, ...VOCABULARIO.textosDePartidaDelCatalogo } as const;

export const seccionesDeMuestraDeComercios: SeccionesDeComercios = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: "Lo que hay en la tienda",
    bajada: "Remeras, pantalones, calzado y accesorios, con los talles a la vista.",
    mostrarFiltros: true,
    gruposDeFiltros: GRUPOS_DE_PARTIDA,
    etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
    prefijoDeLaFicha: VOCABULARIO.prefijoDeLaFicha,
    minimoParaFiltros: MINIMO_PARA_FILTROS,
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DEL_CATALOGO },
    ayuda: null,
    productos: TODOS,
  },
  destacados: {
    id: "destacados",
    tipo: "destacados",
    variante: "protagonista",
    titulo: "Lo más pedido del verano",
    bajada: "Los cuatro que más salieron en diciembre.",
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: TEXTOS_DE_LA_FICHA,
    productos: ["Botín Marrón con Cordones", "Remera Azul Estampada", "Pantalón Marrón de Gabardina", "Sandalia de Cuero Negra"].map((nombre) => armado(porNombre(nombre))),
  },
  promociones: {
    id: "promociones",
    tipo: "promociones",
    variante: "precios",
    titulo: "En promoción este mes",
    bajada: "Precios de contado, hasta agotar el stock de cada talle.",
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA,
    textos: { consultar: "Consultar" },
    productos: EN_PROMOCION,
  },
  local: {
    id: "local",
    tipo: "local",
    variante: "fotoYDatos",
    titulo: "Vení a probártelo",
    direccion: "Centro de Formosa",
    referencia: "A una cuadra de la plaza San Martín",
    horarios: [
      { dias: "Lunes a viernes", horas: "9 a 12:30 y 17 a 21" },
      { dias: "Sábados", horas: "9 a 13" },
    ],
    boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: MAPA } },
    imagen: fotoDeSeccion("local-de-la-tienda", "Salón de la tienda con jeans doblados en un mueble de madera y remeras en los percheros, junto a las ventanas de arco"),
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "fotoCompleta",
    copete: "Centro de Formosa",
    titulo: "Ropa y calzado para todos los días",
    bajada: "Mirá los talles y los precios, y escribinos para reservar el tuyo antes de pasar por la tienda.",
    botonPrincipal: { texto: "Consultanos", accion: WHATSAPP },
    botonSecundario: { texto: "Ver el catálogo", accion: { tipo: "seccion", destino: "catalogo" } },
    imagen: fotoDeSeccion("perchero-de-la-tienda", "Perchero con sweaters y camisas en tonos crudos y marrones, detrás de la vidriera de la tienda"),
    enfasis: null,
    giro: null,
    textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: "La tienda",
    titulo: "Una tienda de barrio con ropa para toda la familia",
    parrafos: [
      "Abrimos en 2012 con un puesto de remeras en la feria de la costanera. Hoy tenemos un local con ropa, calzado y accesorios de talleres de la zona.",
      "Probate lo que quieras antes de llevar, y si no está tu talle, te lo pedimos.",
    ],
    imagen: foto(1, "Mostrador de la tienda con una pila de remeras dobladas"),
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: "Adentro de la tienda",
    fotos: [
      { imagen: foto(3, "Perchas con camisas de lino en el fondo del local"), leyenda: "Las camisas, al fondo" },
      { imagen: foto(4, "Pared con botines y sandalias ordenados por talle"), leyenda: "La pared del calzado, por talle" },
      { imagen: foto(5, "Bolsos de cuero colgados de un clavo"), leyenda: null },
      { imagen: foto(6, "Bolsas de papel con pedidos listos para retirar"), leyenda: "Pedidos listos para retirar" },
      { imagen: foto(1, "Vidriera de la tienda de noche"), leyenda: "La vidriera en diciembre" },
    ],
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: "Lo que cuentan los que ya compraron",
    testimonios: [
      {
        cita: "Pedí los botines por WhatsApp un martes y el jueves ya los estaba usando. Me los guardaron con mi talle.",
        nombre: "Graciela M.",
        rol: "Docente, barrio San Miguel",
        destacado: true,
      },
      { cita: "Me cambiaron el talle del jean sin ponerme problemas.", nombre: "Matías R.", rol: "Compró para regalar", destacado: false },
      { cita: "Mandan a Clorinda con una encomienda que llega bien embalada. Ya pedí tres veces.", nombre: "Lorena A.", rol: "Pide desde Clorinda", destacado: false },
    ],
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: "Cómo comprar",
    titulo: "De la percha a tu casa",
    pasos: [
      { numero: "01", titulo: "Elegí lo que te guste", descripcion: "Mirá el catálogo o pasá por la tienda: probarse no se cobra." },
      { numero: "02", titulo: "Confirmá tu talle", descripcion: "Escribinos y te decimos si lo tenemos en el talle y el color que buscás." },
      { numero: "03", titulo: "Retiralo o te lo mandamos", descripcion: "Lo guardamos para que lo retires, o te lo enviamos por encomienda." },
    ],
  },
  marcas: {
    id: "marcas",
    tipo: "marcas",
    variante: "franja",
    copete: "Talleres que trabajamos",
    marcas: [TEJIDOS, CANADON, PILCOMAYO, YACARE],
  },
  proposito: {
    id: "proposito",
    tipo: "proposito",
    variante: "frase",
    icono: "heart",
    texto: "Que nadie en Formosa tenga que comprar ropa sin probársela antes.",
  },
  faq: {
    id: "faq",
    tipo: "faq",
    variante: "acordeon",
    titulo: "Lo que más nos preguntan",
    items: [
      { pregunta: "¿Puedo cambiar un talle?", respuesta: "Sí, dentro de los siete días y con la etiqueta puesta. Escribinos por WhatsApp y lo coordinamos." },
      { pregunta: "¿Los botines son de cuero?", respuesta: "Los botines, las sandalias y los bolsos son de cuero curtido, y las remeras, de algodón. Cada ficha lo dice." },
      { pregunta: "¿Mandan al interior?", respuesta: "Mandamos por encomienda a Clorinda, El Colorado y Pirané. Para otras localidades, escribinos." },
    ],
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: "Contanos qué buscás",
    descripcion: "Decinos qué prenda o qué talle necesitás, y te respondemos con lo que tenemos y cuánto sale.",
    formulario: {
      etiquetaNombre: "Tu nombre",
      etiquetaContacto: "WhatsApp o correo",
      etiquetaMensaje: "Qué estás buscando",
      textoDelBoton: "Enviar la consulta",
    },
    confirmacion: {
      titulo: "Recibimos tu consulta",
      texto: "Te respondemos hoy, en el horario de la tienda.",
      textoDelEnlace: "Seguir por WhatsApp",
    },
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: "Dónde seguirnos",
    bajada: "Lo nuevo que va entrando, la tienda y la forma más rápida de preguntarnos por un talle.",
    imagen: null,
    enlaces: [
      { texto: "Preguntanos por un talle", icono: "whatsapp-logo", accion: WHATSAPP, destacado: true },
      { texto: "Instagram", icono: "instagram-logo", accion: enlace("instagram"), destacado: false },
      { texto: "Lo que entró esta semana", icono: "sparkle", accion: enlace("novedades"), destacado: false },
      { texto: "Cómo llegar a la tienda", icono: "map-pin", accion: { tipo: "enlace", url: MAPA }, destacado: false },
    ],
  },
};

export const seccionesMinimasDeComercios: SeccionesDeComercios = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: "Productos",
    bajada: null,
    mostrarFiltros: false,
    gruposDeFiltros: ["categoria"],
    etiquetasDeLosFiltros: { categoria: VOCABULARIO.etiquetasDeLosFiltros.categoria! },
    prefijoDeLaFicha: VOCABULARIO.prefijoDeLaFicha,
    minimoParaFiltros: 2,
    accion: WHATSAPP,
    mensajeDeConsulta: "Hola, quiero {producto}.",
    textos: { ...TEXTOS_DEL_CATALOGO, todos: "Todos", verMas: "Más", sinResultados: "Nada.", verLaFicha: "Ficha", presentacion: "Talle", contador: "{n}", contadorDeUno: "Uno" },
    ayuda: null,
    productos: [armado(porNombre("Sombrero de Paja"))],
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
    productos: [armado(porNombre("Remera Gris Claro"))],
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
    productos: [armado(porNombre("Sandalia de Cuero Negra"))],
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
    titulo: "Tienda",
    bajada: "Ropa y calzado.",
    botonPrincipal: { texto: "Consultar", accion: WHATSAPP },
    botonSecundario: null,
    imagen: foto(2, "Percheros con ropa"),
    enfasis: null,
    giro: null,
    textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: "El local",
    titulo: "Tienda",
    parrafos: ["Vendemos ropa."],
    imagen: foto(1, "Mostrador"),
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: null,
    fotos: [
      { imagen: foto(3, "Perchas"), leyenda: null },
      { imagen: foto(4, "Calzado"), leyenda: null },
      { imagen: foto(5, "Bolsos"), leyenda: null },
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
  marcas: { id: "marcas", tipo: "marcas", variante: "franja", copete: "Marcas", marcas: [PILCOMAYO] },
  proposito: { id: "proposito", tipo: "proposito", variante: "frase", icono: "heart", texto: "Ropa para probarse." },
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

/** Cuántos productos elige como mucho una sección de destacados y cuántos muestran las promociones (diseño del molde de perfumerías, 6.2 y 6.3). */
const MAXIMO_DE_DESTACADOS = 4;
const MAXIMO_DE_PROMOCIONES = 8;
const MAXIMO_DE_PRESENTACIONES = 6;
const MAXIMO_DE_HORARIOS = 7;

/**
 * Un producto con cada texto en el tope de la colección de productos (nombre 60, marca 40, categoría 30, descripción 200 y cada
 * etiqueta 20) y sus seis opciones, con promoción: el caso más largo que una sección tiene que dibujar. Sin datos de perfume.
 */
const NOMBRE_MAXIMO = aLargo("Remera Azul Estampada edición de verano", 60);
const CASA_MAXIMA = aLargo("Tejidos del Alto de Formosa", 40);
const CATEGORIA_MAXIMA = aLargo("Ropa de verano para la familia", 30);

function productoMaximo(id: number): Producto {
  return {
    id,
    nombre: NOMBRE_MAXIMO,
    casa: CASA_MAXIMA,
    categoria: CATEGORIA_MAXIMA,
    descripcion: aLargo("Algodón suave en azul intenso, de corte recto y manga corta, para los días de calor", 200),
    genero: null,
    familia: null,
    notas: { salida: null, corazon: null, fondo: null },
    presentaciones: varios(MAXIMO_DE_PRESENTACIONES, (n) => ({
      etiqueta: aLargo(`Talle ${n} con ajuste`, 20),
      precio: precio(118900 + n * 1000, { monto: 99900 + n * 1000, hasta: "2027-01-31" }),
    })),
    ...structuredClone(SIN_DATOS_DE_PERFUME),
    imagen: { url: `/muestrario/comercios/${PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS[id % PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.length]!.slug}.webp`, textoAlternativo: aLargo("Remera Azul Estampada, de Tejidos del Alto", 120) },
    ancla: `remera-${id}`,
  };
}

/** Los textos de la ficha en su tope (24 caracteres cada uno), menos las tres capas de la pirámide, que en este molde van vacías. */
const TEXTOS_DE_LA_FICHA_MAXIMOS = {
  consultar: aLargo("Consultar por WhatsApp", 24),
  salida: "",
  corazon: "",
  fondo: "",
  cerrar: aLargo("Cerrar la ficha", 24),
};

export const seccionesMaximasDeComercios: SeccionesDeComercios = {
  catalogo: {
    id: "catalogo",
    tipo: "catalogo",
    variante: "grilla",
    titulo: aLargo("Todo lo que hay en la tienda, de la percha al calzado", 60),
    bajada: aLargo("Remeras, pantalones, calzado y accesorios, con los talles a la vista y envío a toda la provincia", 140),
    mostrarFiltros: true,
    gruposDeFiltros: GRUPOS_DE_PARTIDA,
    etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
    prefijoDeLaFicha: VOCABULARIO.prefijoDeLaFicha,
    minimoParaFiltros: MINIMO_PARA_FILTROS,
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} ({presentacion})? Lo quiero retirar por la tienda", 160),
    textos: {
      todos: aLargo("Todos los productos", 24),
      verMas: aLargo("Ver más productos", 24),
      sinResultados: aLargo("Nada con ese filtro", 24),
      ...TEXTOS_DE_LA_FICHA_MAXIMOS,
      // Los de datos de perfume, vacíos: el contrato los manda así en este molde.
      ...Object.fromEntries(TEXTOS_DE_DATOS_DE_PERFUME.map((nombre) => [nombre, ""])),
      verLaFicha: aLargo("Ver la ficha completa", 24),
      presentacion: aLargo("Talle o color del producto", 24),
      mensajeQueSeAbre: aLargo("Se abre WhatsApp con este mensaje", 60),
      contador: aLargo("Se ven {n} productos de los que tenemos", 40),
      contadorDeUno: aLargo("Se ve un solo producto de los que tenemos", 40),
    } as SeccionesDeComercios["catalogo"]["textos"],
    ayuda: {
      titulo: aLargo("¿No sabés qué talle te conviene probarte?", 60),
      texto: aLargo("Contanos qué prenda buscás y cuánto medís. Te pasamos dos o tres talles para probarte en la tienda", 160),
      boton: aLargo("Escribinos por WhatsApp", 28),
    },
    productos: [productoMaximo(101), ...TODOS],
  },
  destacados: {
    id: "destacados",
    tipo: "destacados",
    variante: "protagonista",
    titulo: aLargo("Lo más pedido del verano para toda la familia", 60),
    bajada: aLargo("Los cuatro que más se llevaron en las fiestas de fin de año, con el talle que queda", 140),
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} ({presentacion})? Lo quiero retirar por la tienda", 160),
    textos: TEXTOS_DE_LA_FICHA_MAXIMOS,
    productos: varios(MAXIMO_DE_DESTACADOS, (n) => productoMaximo(100 + n)),
  },
  promociones: {
    id: "promociones",
    tipo: "promociones",
    variante: "precios",
    titulo: aLargo("En promoción este mes, hasta agotar el stock", 60),
    bajada: aLargo("Precios de contado, hasta agotar el stock de cada talle, en la tienda y por WhatsApp", 140),
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, ¿tienen {producto} ({presentacion})? Lo quiero retirar por la tienda", 160),
    textos: { consultar: aLargo("Consultar por WhatsApp", 24) },
    productos: varios(MAXIMO_DE_PROMOCIONES, (n) => productoMaximo(100 + n)),
  },
  local: {
    id: "local",
    tipo: "local",
    variante: "fotoYDatos",
    titulo: aLargo("Vení a probarte lo que te guste a la tienda del centro", 60),
    direccion: aLargo("Centro de Formosa, a una cuadra de la plaza San Martín", 120),
    referencia: aLargo("Frente a la plaza San Martín, al lado de la farmacia", 80),
    horarios: varios(MAXIMO_DE_HORARIOS, (n) => ({ dias: aLargo(`Día ${n} de la semana, sin feriados`, 40), horas: aLargo("9 a 12:30 y de 17 a 21", 40) })),
    boton: { texto: aLargo("Cómo llegar a la tienda", 28), accion: { tipo: "enlace", url: MAPA } },
    imagen: foto(3, "Vidriera de la tienda con la ropa de la temporada en las perchas"),
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "fotoCompleta",
    copete: aLargo("Centro de Formosa, a una cuadra de la plaza", 40),
    titulo: aLargo("Ropa, calzado y accesorios para todos los días del año", 60),
    bajada: aLargo("Mirá los talles y los precios, y escribinos para reservar el tuyo antes de pasar por la tienda a probártelo", 140),
    botonPrincipal: { texto: aLargo("Consultanos por WhatsApp", 28), accion: WHATSAPP },
    botonSecundario: { texto: aLargo("Ver el catálogo completo", 28), accion: { tipo: "seccion", destino: "catalogo" } },
    imagen: foto(2, "Percheros con remeras y camisas en la tienda, con luz de tarde por la vidriera"),
    enfasis: aLargo("Ropa, calzado y accesorios", 24),
    giro: null,
    textos: { pausar: aLargo("Pausar el giro", 24), seguir: aLargo("Seguir el giro", 24), verElGiro: aLargo("Ver el giro", 24) },
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: aLargo("La tienda y quiénes la atienden", 40),
    titulo: aLargo("Una tienda de barrio con ropa para toda la familia, en el centro de Formosa desde 2012", 140),
    parrafos: varios(4, () => aLargo(FRASE_DE_TIENDA, 410)),
    imagen: foto(1, "Mostrador de la tienda con una pila de remeras dobladas"),
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: aLargo("Adentro de la tienda, de la vidriera al probador", 60),
    fotos: varios(12, (n) => ({ imagen: foto(((n - 1) % 6) + 1, `Foto ${n} de la tienda`), leyenda: aLargo("Las camisas de lino, al fondo del local", 80) })),
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: aLargo("Lo que cuentan los que ya compraron acá", 40),
    testimonios: varios(6, (n) => ({
      cita: aLargo("Pedí los botines por WhatsApp un martes y el jueves ya los estaba usando, porque me los guardaron con mi talle", 260),
      nombre: aLargo("Graciela Montiel Paz", 20),
      rol: aLargo("Docente del barrio San Miguel", 30),
      destacado: n === 1,
    })),
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: aLargo("Cómo comprar en la tienda", 30),
    titulo: aLargo("De la percha de la tienda a tu casa, con el talle justo", 80),
    pasos: varios(5, (n) => ({
      numero: aLargo(`Paso ${n}`, 10),
      titulo: aLargo("Elegí lo que te guste y confirmá tu talle", 90),
      descripcion: aLargo(FRASE_DE_TIENDA, 240),
    })),
  },
  marcas: {
    id: "marcas",
    tipo: "marcas",
    variante: "franja",
    copete: aLargo("Talleres y marcas de la zona que trabajamos", 70),
    marcas: varios(10, (n) => aLargo(`Taller de ropa de Formosa número ${n}`, 40)),
  },
  proposito: {
    id: "proposito",
    tipo: "proposito",
    variante: "frase",
    icono: "heart",
    texto: aLargo("Que nadie en Formosa tenga que comprarse ropa o calzado sin habérselo probado antes", 260),
  },
  faq: {
    id: "faq",
    tipo: "faq",
    variante: "acordeon",
    titulo: aLargo("Lo que más nos preguntan en la tienda", 40),
    items: varios(8, (n) => ({ pregunta: aLargo(`¿Pregunta ${n} sobre los talles y los envíos al interior?`, 90), respuesta: aLargo(FRASE_DE_TIENDA, 280) })),
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: aLargo("Contanos qué buscás y te ayudamos a elegir el talle", 60),
    descripcion: aLargo("Decinos qué prenda o qué talle necesitás, y te respondemos con lo que tenemos y cuánto sale", 230),
    formulario: {
      etiquetaNombre: aLargo("Tu nombre completo", 20),
      etiquetaContacto: aLargo("Tu WhatsApp o tu correo electrónico", 40),
      etiquetaMensaje: aLargo("Qué estás buscando", 30),
      textoDelBoton: aLargo("Enviar la consulta a la tienda", 30),
    },
    confirmacion: {
      titulo: aLargo("Recibimos tu consulta, gracias por escribir", 50),
      texto: aLargo("Te respondemos hoy mismo, en el horario de la tienda", 90),
      textoDelEnlace: aLargo("Seguir la consulta por WhatsApp", 60),
    },
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: aLargo("Dónde seguirnos y cómo preguntarnos por un talle", 60),
    bajada: aLargo("Lo nuevo que va entrando, la tienda y la forma más rápida de preguntarnos por un talle", 140),
    imagen: null,
    enlaces: varios(10, (n) => ({ texto: aLargo(`Enlace ${n} a lo nuevo de la semana`, 40), icono: "link", accion: enlace(`enlace-${n}`), destacado: n === 1 })),
  },
};

/** Un producto con su foto nula. */
function sinFoto(producto: Producto): Producto {
  return { ...producto, imagen: null };
}

export const seccionesSinFotosDeComercios: SeccionesDeComercios = {
  ...seccionesDeMuestraDeComercios,
  portada: { ...seccionesDeMuestraDeComercios.portada, imagen: null },
  sobreMi: { ...seccionesDeMuestraDeComercios.sobreMi, imagen: null },
  galeria: { ...seccionesDeMuestraDeComercios.galeria, fotos: seccionesDeMuestraDeComercios.galeria.fotos.map((elemento) => ({ ...elemento, imagen: null })) },
  catalogo: { ...seccionesDeMuestraDeComercios.catalogo, productos: seccionesDeMuestraDeComercios.catalogo.productos.map(sinFoto) },
  destacados: { ...seccionesDeMuestraDeComercios.destacados, productos: seccionesDeMuestraDeComercios.destacados.productos.map(sinFoto) },
  promociones: { ...seccionesDeMuestraDeComercios.promociones, productos: seccionesDeMuestraDeComercios.promociones.productos.map(sinFoto) },
  local: { ...seccionesDeMuestraDeComercios.local, imagen: null },
};

/**
 * El sitio de muestra del molde de comercios: Tienda Costanera, una tienda de ropa y calzado inventada del centro de Formosa (DP8).
 * Sus textos están escritos a mano, no son los de la plantilla: la carga lo publica con su `generacion` y la regla del texto de
 * ejemplo lo mira. Muestra las seis secciones de siempre, en este orden: portada, destacados, catálogo, promociones, local y contacto.
 * Dice que es una muestra: la nota del pie, un WhatsApp que no es de nadie y una dirección sin número. El pie no lleva enlaces. Los
 * productos del catálogo son los diez de demostración: la carga los crea en la colección y el endpoint los arma.
 */
export const contenidoDeCostanera: ContenidoDeSitio = {
  slug: "tienda-costanera",
  ajustes: {
    nombre: "Tienda Costanera",
    molde: "comercios",
    paleta: "lapacho",
    estiloDeAnimacion: "suave",
    urlDelSitio: null,
    // Ni el de ejemplo de las plantillas (`5493704000000`) ni el de los otros sitios de muestra: no es de nadie.
    datosDeContacto: { whatsapp: "5493704000005", ubicacion: "Centro de Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: "Tienda Costanera · Ropa y calzado en Formosa",
      descripcion: "Remeras, camisas, pantalones, calzado y accesorios en el centro de Formosa, con los talles y los precios a la vista.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    bandera: null,
    cabecera: { boton: { texto: "Consultanos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "Tienda Costanera",
      descripcion: "Ropa y calzado para todos los días. En el centro de Formosa.",
      enlaces: [],
      nota: "Sitio de muestra de Axs. Tienda Costanera es un negocio inventado.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    // Los de partida hablan de «esta botella»: un comercio dice «este producto».
    textosDeFotos: {
      ilustrativa: "Imagen ilustrativa",
      ilustrativaDetalle: "Todavía no tenemos la foto de este producto. Si querés verla, pedila por WhatsApp.",
    },
  },
  secciones: [
    seccionesDeMuestraDeComercios.portada,
    seccionesDeMuestraDeComercios.destacados,
    seccionesDeMuestraDeComercios.catalogo,
    seccionesDeMuestraDeComercios.promociones,
    seccionesDeMuestraDeComercios.local,
    seccionesDeMuestraDeComercios.contacto,
  ],
};
