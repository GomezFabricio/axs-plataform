import { TIPOS_DE_DECANTS, type TipoDeDecants } from "../catalogo/decants/claves";
import { MAXIMO_DE_COMBOS } from "../catalogo/decants/esquemas";
import { MOLDE_DECANTS } from "../catalogo/decants/molde";
import { anclasDeProductos } from "../catalogo/producto";
import {
  ETIQUETAS_DE_ESTACION,
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ETIQUETAS_DE_LOS_FILTROS,
  ETIQUETAS_DE_MOMENTO,
  LARGO_DE_LA_CIFRA_DE_UNA_MEDIDA,
  LARGO_DEL_ROTULO_DE_UNA_MEDIDA,
  MAXIMO_DE_MEDIDAS,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
} from "../catalogo/productos";
import type { EstacionDelAnio, FamiliaOlfativa, Genero, MomentoDelDia } from "../catalogo/productos";
import type { Combo, ContenidoDeSitio, Medio, Precio, Producto, SeccionDe } from "../tipos";
import { aLargo, varios } from "./marcaPersonal";

/**
 * Los fixtures de las secciones exclusivas del sitio de decants y los diez perfumes de prueba (DP13 del sitio de decants): una
 * sección de cada tipo en cuatro estados, como los de los otros moldes, para el muestrario y los tests, y el contenido entero del
 * sitio de prueba (`contenidoDeDecants`, «Decants»), que carga `apps/cms/src/seed/decants.ts`.
 *
 * Todo combo de muestra lleva solo perfumes con algún precio: el molde oculta en todo el sitio lo que no tiene monto (D22), y un
 * combo con un perfume que desaparece no se entrega nunca (`perfumes` lo exige).
 *
 * - `seccionesDeMuestraDeDecants`: lo que escribiría el negocio, con sus fotos.
 * - `seccionesMinimasDeDecants`: lo mínimo que cada sección necesita para publicarse y ningún campo opcional.
 * - `seccionesMaximasDeDecants`: cada texto en su tope (`maxLength` del bloque del CMS), cada lista en su `maxRows`; un test del CMS
 *   lo ata (`topes-de-los-fixtures.test.ts`).
 * - `seccionesSinFotosDeDecants`: la de muestra con cada foto nula, como la arma la vista previa cuando falta una (silueta).
 *
 * La etiqueta del frasco entero es «frasco de 100 ml» y no «frasco cerrado de 100 ml» (la del plan): la colección de productos admite
 * 20 caracteres por etiqueta y esa tiene 24. Las casas y los perfumes son inventados (D33): ninguno es de una marca que exista. Las fotos son las del muestrario por
 * dirección relativa (`/muestrario/foto-<n>.png`) y los textos no repiten los de la plantilla del molde (el sitio de muestra se
 * publica, y la regla del texto de ejemplo mira los de la plantilla). Voseo, lugares de Formosa, sin raya larga.
 */

/** Las tres exclusivas con fixture. */
export const TIPOS_CON_FIXTURE_DE_DECANTS = TIPOS_DE_DECANTS;

export type SeccionesDeDecants = { readonly [K in TipoDeDecants]: SeccionDe<K> };

/**
 * Un perfume de prueba: lo que se carga en la colección de productos, en la forma del contrato y con su `slug` explícito (en
 * minúsculas, sin tildes, con guiones), con el que la carga busca su foto provisoria. Sin id ni foto: los pone quien lo carga.
 */
export interface ProductoDeDecants extends Omit<Producto, "id" | "imagen" | "imagenIlustrativa" | "imagenDePrueba" | "imagenDelDecant" | "imagenDelDecantIlustrativa" | "ancla"> {
  slug: string;
}

function precio(monto: number | null): Precio {
  return { monto, desde: false, promocional: null, promocionHasta: null };
}

/** Los tamaños en que se vende cada perfume: el monto de cada uno, o `null` si todavía no tiene precio. */
interface Montos {
  cinco: number | null;
  diez: number | null;
  frasco?: number | null;
}

function presentaciones({ cinco, diez, frasco }: Montos): Producto["presentaciones"] {
  return [
    { etiqueta: "decant de 5 ml", precio: precio(cinco) },
    { etiqueta: "decant de 10 ml", precio: precio(diez) },
    ...(frasco === undefined ? [] : [{ etiqueta: "frasco de 100 ml", precio: precio(frasco) }]),
  ];
}

/**
 * La pirámide olfativa de cada perfume de prueba, por `slug`: la vitrina la dibuja en la ficha (DP3 del rediseño, una capa por campo
 * con las notas separadas por comas). Son inventadas como los perfumes (D33): por eso el sitio de muestra deja vacía la fuente
 * («Pirámide según Fragrantica.») y no se la firma a nadie.
 */
const PIRAMIDES: Readonly<Record<string, Producto["notas"]>> = {
  "zahir-noir": { salida: "Pimienta negra, Cardamomo", corazon: "Cuero, Salvia", fondo: "Pachulí, Haba tonka, Ámbar" },
  "ambar-wadi": { salida: "Canela, Mandarina", corazon: "Ámbar, Flor de naranjo", fondo: "Vainilla, Benjuí" },
  "rosa-sahra": { salida: "Azafrán, Frambuesa", corazon: "Rosa, Geranio", fondo: "Almizcle, Sándalo" },
  "noche-de-oud": { salida: "Cardamomo, Rosa", corazon: "Oud, Incienso", fondo: "Cedro, Ámbar" },
  "jazmin-layali": { salida: "Pera, Bergamota", corazon: "Jazmín, Flor de azahar", fondo: "Almizcle blanco, Cedro" },
  "dulce-sultan": { salida: "Dátil, Canela", corazon: "Praliné, Caramelo", fondo: "Vainilla, Haba tonka" },
  "cedron-17": { salida: "Limón, Cedrón", corazon: "Menta, Jengibre", fondo: "Vetiver, Cedro" },
  "patio-de-naranjos": { salida: "Naranja, Mandarina", corazon: "Flor de azahar, Pera", fondo: "Almizcle, Madera blanca" },
  "qamar-blanc": { salida: "Lavanda, Bergamota", corazon: "Salvia, Geranio", fondo: "Cedro, Almizcle" },
  "marea-baja": { salida: "Notas marinas, Menta", corazon: "Salvia, Geranio", fondo: "Ámbar gris, Musgo" },
};

function perfume(
  slug: string,
  nombre: string,
  casa: string,
  genero: Genero,
  familia: FamiliaOlfativa,
  notasSimples: string[],
  paraCuando: { momentos: MomentoDelDia[]; estaciones: EstacionDelAnio[]; frase: string | null },
  montos: Montos,
  descripcion: string,
): ProductoDeDecants {
  return {
    slug,
    nombre,
    casa,
    // La categoría es de comercios: un perfume la trae nula (diseño del molde de comercios, 5.2).
    categoria: null,
    descripcion,
    genero: { clave: genero, etiqueta: ETIQUETAS_DE_GENERO[genero] },
    familia: { clave: familia, etiqueta: ETIQUETAS_DE_FAMILIA_OLFATIVA[familia] },
    notasSimples,
    notas: PIRAMIDES[slug] ?? { salida: null, corazon: null, fondo: null },
    paraCuando: {
      momentos: paraCuando.momentos.map((clave) => ({ clave, etiqueta: ETIQUETAS_DE_MOMENTO[clave] })),
      estaciones: paraCuando.estaciones.map((clave) => ({ clave, etiqueta: ETIQUETAS_DE_ESTACION[clave] })),
      frase: paraCuando.frase,
    },
    presentaciones: presentaciones(montos),
    numeroDeBotella: null,
  };
}

const ZAHIR = "Casa Zahir";
const LAYALI = "Dar Layali";
const CEDRON = "Atelier Cedrón";
const QAMAR = "Maison Qamar";

/**
 * Los diez perfumes de prueba, con sus precios de diciembre de 2026. Cuatro casas inventadas, notas simples, «para cuándo» (uno
 * con la frase), sin número de botella (ningún sitio lo dibuja, D29) y presentaciones de decant de 5 y de 10 ml: unas sin monto todavía (el catálogo las
 * oculta, D22) y dos con frasco cerrado.
 */
export const PRODUCTOS_DE_DECANTS: readonly ProductoDeDecants[] = [
  perfume("zahir-noir", "Zahir Noir", ZAHIR, "masculino", "amaderada", ["Cuero", "Pimienta negra", "Pachulí"],
    { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Me lo pongo para las cenas de invierno." },
    { cinco: 6400, diez: 11200, frasco: 87500 }, "Oscuro y seco, con mucha estela. Con dos toques alcanza."),
  perfume("ambar-wadi", "Ámbar Wadi", ZAHIR, "unisex", "oriental", ["Ámbar", "Vainilla", "Canela"],
    { momentos: ["dia", "noche"], estaciones: ["otono", "invierno"], frase: null },
    { cinco: 5900, diez: 10300 }, "Un ámbar cálido que va de la mañana a la cena."),
  perfume("rosa-sahra", "Rosa Sahra", ZAHIR, "femenino", "floral", ["Rosa", "Azafrán", "Almizcle"],
    { momentos: ["dia"], estaciones: ["primavera"], frase: null },
    { cinco: 5600, diez: null }, "Rosa con un toque de azafrán, dulce sin empalagar."),
  perfume("noche-de-oud", "Noche de Oud", LAYALI, "unisex", "amaderada", ["Oud", "Incienso", "Cedro"],
    { momentos: ["noche"], estaciones: ["invierno"], frase: null },
    { cinco: 7100, diez: 12600, frasco: 98200 }, "Un oud limpio, menos animal que los clásicos."),
  perfume("jazmin-layali", "Jazmín Layali", LAYALI, "femenino", "floral", ["Jazmín", "Pera", "Almizcle blanco"],
    { momentos: ["dia"], estaciones: ["primavera", "verano"], frase: "Aguanta bien el calor de enero." },
    { cinco: 5200, diez: 9400 }, "Floral blanco y liviano para el día."),
  perfume("dulce-sultan", "Dulce Sultán", LAYALI, "unisex", "gourmand", ["Dátil", "Praliné", "Vainilla"],
    { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: null },
    { cinco: null, diez: null }, "Dulce y cremoso, como un postre. Todavía sin precio."),
  perfume("cedron-17", "Cedrón 17", CEDRON, "masculino", "citrica", ["Limón", "Cedrón", "Vetiver"],
    { momentos: ["dia"], estaciones: ["primavera", "verano"], frase: null },
    { cinco: 4800, diez: 8600 }, "Cítrico fresco para la siesta de verano."),
  perfume("patio-de-naranjos", "Patio de Naranjos", CEDRON, "femenino", "frutal", ["Naranja", "Flor de azahar", "Pera"],
    { momentos: ["dia"], estaciones: ["primavera", "verano"], frase: null },
    { cinco: 5000, diez: 9000 }, "Frutal y luminoso, con el azahar del patio."),
  perfume("qamar-blanc", "Qamar Blanc", QAMAR, "unisex", "aromatica", ["Lavanda", "Salvia", "Cedro"],
    { momentos: ["dia", "noche"], estaciones: ["primavera", "verano", "otono", "invierno"], frase: null },
    { cinco: 5400, diez: 9800 }, "Aromático y limpio, para todo el año."),
  perfume("marea-baja", "Marea Baja", QAMAR, "masculino", "acuatica", ["Notas marinas", "Menta", "Ámbar gris"],
    { momentos: ["dia"], estaciones: ["verano"], frase: null },
    { cinco: 5700, diez: null }, "Acuático y fresco, de todos los días."),
];

/** Una de las seis fotos del muestrario. */
function foto(numero: number, textoAlternativo: string): Medio {
  return { url: `/muestrario/foto-${numero}.png`, textoAlternativo };
}

/** Un perfume de prueba armado como lo entrega el CMS: con un id (su posición desde 1) y la foto del muestrario que le toca. */
function armado(producto: ProductoDeDecants): Producto {
  const posicion = PRODUCTOS_DE_DECANTS.indexOf(producto);
  const { slug: _slug, ...resto } = producto;
  return {
    ...structuredClone(resto),
    id: posicion + 1,
    imagen: foto((posicion % 6) + 1, `Frasco de ${producto.nombre}, de ${producto.casa}`),
    imagenIlustrativa: false,
    imagenDePrueba: null,
    imagenDelDecant: null,
    imagenDelDecantIlustrativa: false,
    ancla: anclaDelFixture(PRODUCTOS_DE_DECANTS, posicion + 1),
  };
}

/** El ancla que le toca a un perfume de prueba: la del CMS, con todos los perfumes del cliente y el id como posición desde 1. */
function anclaDelFixture(perfumes: readonly ProductoDeDecants[], id: number): string {
  return anclasDeProductos(perfumes.map(({ casa, nombre }, i) => ({ id: i + 1, casa, nombre }))).get(id)!;
}

/**
 * El perfume como lo entrega el CMS a un sitio que oculta lo que no tiene precio (D22): con solo las presentaciones que tienen
 * monto, o nada si no tiene ninguna.
 */
function conSoloLoQueTienePrecio(producto: Producto): Producto | null {
  const presentaciones = producto.presentaciones.filter(({ precio: { monto } }) => monto !== null);
  return presentaciones.length === 0 ? null : { ...producto, presentaciones };
}

function perfumes(...nombres: string[]): [Producto, Producto, Producto] {
  const elegidos = nombres.map((nombre) => {
    const producto = PRODUCTOS_DE_DECANTS.find((candidato) => candidato.nombre === nombre);
    if (!producto) throw new Error(`No hay un perfume de prueba llamado ${nombre}`);
    const conPrecio = conSoloLoQueTienePrecio(armado(producto));
    if (!conPrecio) throw new Error(`El perfume de prueba ${nombre} no tiene ningún precio: un combo con él no se entregaría (D22)`);
    return conPrecio;
  });
  return elegidos as [Producto, Producto, Producto];
}

const WHATSAPP = { tipo: "whatsapp", mensaje: null } as const;
const MENSAJE_DE_CONSULTA_DE_UN_COMBO = "Hola, vi el sitio y quiero consultar por el combo {combo}.";

function boton(texto: string, destino: "catalogo" | "decantsComoPedir") {
  return { texto, accion: { tipo: "seccion", destino } } as const;
}

export const seccionesDeMuestraDeDecants: SeccionesDeDecants = {
  decantsQueEs: {
    id: "decantsQueEs",
    tipo: "decantsQueEs",
    variante: "fotoYExplicacion",
    titulo: "Qué es un decant",
    explicacion: "Un decant es un poco del perfume de la botella, pasado a un frasquito de 5 o 10 ml para probarlo sin comprar el frasco entero.",
    frasco: "Si te gustó, también te vendemos el frasco cerrado.",
    medidas: [
      { cifra: "5 ml", rotulo: "unas 60 atomizaciones" },
      { cifra: "10 ml", rotulo: "unas 120 atomizaciones" },
      { cifra: "100 ml", rotulo: "Frasco cerrado" },
    ],
    imagen: foto(1, "Una mano sostiene un frasquito de vidrio de 10 ml con atomizador y, detrás, la botella de la que sale el decant"),
    leyenda: "El decant, al lado de la botella de donde sale.",
    boton: boton("Ver los perfumes", "catalogo"),
  },
  decantsComoPedir: {
    id: "decantsComoPedir",
    tipo: "decantsComoPedir",
    variante: "pasos",
    titulo: "Cómo pedir",
    pasos: [
      { titulo: "Escribinos por WhatsApp", texto: "Contanos qué perfume querés probar y en qué tamaño. Si no sabés cuál, te recomendamos." },
      { titulo: "La entrega", texto: "Coordinamos la entrega y te lo llevamos." },
      { titulo: "Lo disfrutás", texto: "Disfrutás el perfume sin comprar el frasco entero. Si te gustó, también te vendemos el frasco cerrado." },
    ],
    mediosDePago: "Efectivo, transferencia o Mercado Pago.",
    zonaDeEntrega: "En mano, en el centro de Formosa. Coordinamos el lugar.",
    textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
    boton: { texto: "Escribinos", accion: WHATSAPP },
  },
  decantsCombos: {
    id: "decantsCombos",
    tipo: "decantsCombos",
    variante: "porOcasion",
    titulo: "Para regalar",
    bajada: "Tres decants de 10 ml, elegidos para una ocasión.",
    combos: [
      {
        nombre: "Primer perfume árabe",
        ocasion: "Para alguien que no sabe por dónde empezar",
        productos: perfumes("Cedrón 17", "Qamar Blanc", "Patio de Naranjos"),
        precio: precio(26500),
        imagen: foto(2, "Los tres decants del combo en una caja"),
      },
      {
        nombre: "Noches de invierno",
        ocasion: "Para regalar en una cena",
        productos: perfumes("Zahir Noir", "Noche de Oud", "Ámbar Wadi"),
        precio: { monto: 38900, desde: false, promocional: 34900, promocionHasta: "2027-02-28" },
        imagen: null,
      },
    ],
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA_DE_UN_COMBO,
    textos: { consultar: "Consultar" },
  },
};

export const seccionesMinimasDeDecants: SeccionesDeDecants = {
  decantsQueEs: {
    id: "decantsQueEs",
    tipo: "decantsQueEs",
    variante: "definicion",
    titulo: "Qué es un decant",
    explicacion: "Un poco de perfume en un frasquito.",
    frasco: null,
    medidas: [],
    imagen: null,
    leyenda: null,
    boton: null,
  },
  decantsComoPedir: {
    id: "decantsComoPedir",
    tipo: "decantsComoPedir",
    variante: "pasos",
    titulo: "Cómo pedir",
    pasos: varios(3, (n) => ({ titulo: `Paso ${n}`, texto: `Lo que pasa en el paso ${n}.` })),
    mediosDePago: null,
    zonaDeEntrega: null,
    textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
    boton: null,
  },
  decantsCombos: {
    id: "decantsCombos",
    tipo: "decantsCombos",
    variante: "porOcasion",
    titulo: "Para regalar",
    bajada: null,
    combos: [
      {
        nombre: "Primer combo",
        ocasion: "Para empezar",
        productos: perfumes("Ámbar Wadi", "Cedrón 17", "Qamar Blanc"),
        precio: precio(null),
        imagen: null,
      },
    ],
    accion: WHATSAPP,
    mensajeDeConsulta: MENSAJE_DE_CONSULTA_DE_UN_COMBO,
    textos: { consultar: "Consultar" },
  },
};

/** Los combos de la sección máxima: los que entran (`MAXIMO_DE_COMBOS`), cada texto en su tope. */
function combosAlTope(): Combo[] {
  const ternas = [
    ["Zahir Noir", "Ámbar Wadi", "Rosa Sahra"],
    ["Noche de Oud", "Jazmín Layali", "Ámbar Wadi"],
    ["Cedrón 17", "Patio de Naranjos", "Qamar Blanc"],
    ["Marea Baja", "Ámbar Wadi", "Cedrón 17"],
  ] as const;
  return varios(MAXIMO_DE_COMBOS, (n) => ({
    nombre: aLargo(`Combo ${n} para regalar en una ocasión especial`, 40),
    ocasion: aLargo(`Para alguien que cumple años y todavía no sabe qué perfume usar ${n}`, 80),
    productos: perfumes(...ternas[n - 1]!),
    precio: { monto: 30000 + n * 1000, desde: n === 1, promocional: null, promocionHasta: null },
    imagen: foto(n, `Los tres decants del combo ${n}`),
  }));
}

export const seccionesMaximasDeDecants: SeccionesDeDecants = {
  decantsQueEs: {
    id: "decantsQueEs",
    tipo: "decantsQueEs",
    variante: "fotoYExplicacion",
    titulo: aLargo("Qué es un decant y por qué conviene probar el perfume antes de comprar el frasco", 60),
    explicacion: aLargo("Es una parte del perfume de la botella original, pasada a un frasquito de 5 o 10 ml para que lo pruebes en tu piel antes de decidir", 200),
    frasco: aLargo("Si te enamoraste, también te vendemos el frasco cerrado y te lo dejamos al mismo precio que figura en la ficha del perfume", 140),
    medidas: varios(MAXIMO_DE_MEDIDAS, (n) => ({
      cifra: aLargo(`${n * 5} ml de un perfume`, LARGO_DE_LA_CIFRA_DE_UNA_MEDIDA),
      rotulo: aLargo(`Decant de ${n * 5} ml que se pide por separado`, LARGO_DEL_ROTULO_DE_UNA_MEDIDA),
    })),
    imagen: foto(1, "Una botella de perfume y, al lado, el frasquito de 10 ml del que sale el decant"),
    leyenda: aLargo("El decant, al lado de la botella original de donde sale, en la mesa del local", 80),
    boton: { texto: aLargo("Ver todos los perfumes", 28), accion: { tipo: "seccion", destino: "catalogo" } },
  },
  decantsComoPedir: {
    id: "decantsComoPedir",
    tipo: "decantsComoPedir",
    variante: "pasos",
    titulo: aLargo("Cómo pedir tu decant en tres pasos y sin vueltas", 60),
    pasos: varios(3, (n) => ({
      titulo: aLargo(`Paso ${n} para pedir tu decant`, 40),
      texto: aLargo(`Lo que pasa en el paso ${n}: te explicamos qué hacer, cuánto tarda y qué tenés que tener a mano para coordinar`, 140),
    })),
    mediosDePago: aLargo("Efectivo, transferencia o Mercado Pago. Si pagás con transferencia, mandanos el comprobante por WhatsApp", 120),
    zonaDeEntrega: aLargo("En mano, en el centro de Formosa y en los barrios cercanos. Coordinamos el lugar y el horario por WhatsApp", 120),
    textos: { mediosDePago: aLargo("Cómo se paga el pedido", 24), zonaDeEntrega: aLargo("Dónde te lo entregamos", 24) },
    boton: { texto: aLargo("Hacer mi pedido por WhatsApp", 28), accion: WHATSAPP },
  },
  decantsCombos: {
    id: "decantsCombos",
    tipo: "decantsCombos",
    variante: "porOcasion",
    titulo: aLargo("Para regalar un perfume sin errarle a la elección", 60),
    bajada: aLargo("Tres decants de 10 ml, elegidos para una ocasión, en una caja lista para llevar", 140),
    combos: combosAlTope(),
    accion: WHATSAPP,
    mensajeDeConsulta: aLargo("Hola, vi el sitio y quiero consultar por el combo {combo}. Me gustaría saber si lo tienen disponible", 160),
    textos: { consultar: aLargo("Consultar este combo", 24) },
  },
};

/** Un perfume con su foto nula. */
function sinFotoElPerfume(producto: Producto): Producto {
  return { ...producto, imagen: null };
}

export const seccionesSinFotosDeDecants: SeccionesDeDecants = {
  ...seccionesDeMuestraDeDecants,
  decantsQueEs: { ...seccionesDeMuestraDeDecants.decantsQueEs, imagen: null },
  decantsCombos: {
    ...seccionesDeMuestraDeDecants.decantsCombos,
    combos: seccionesDeMuestraDeDecants.decantsCombos.combos.map((combo) => ({
      ...combo,
      productos: combo.productos.map(sinFotoElPerfume),
      imagen: null,
    })),
  },
};

/**
 * Los perfumes que el catálogo del sitio de prueba entrega: los de la colección menos los que no tienen ningún precio, cada uno con
 * solo las presentaciones con monto (el catálogo guarda `presentacionesSinPrecio: "ocultar"`, y el molde lo extiende a todo el
 * sitio, D22). Sus ids son los del fixture; la carga los busca por nombre y casa.
 */
export const PERFUMES_CON_PRECIO_DE_DECANTS: readonly Producto[] = PRODUCTOS_DE_DECANTS.flatMap((producto) => conSoloLoQueTienePrecio(armado(producto)) ?? []);

/**
 * El contenido de «Decants», el sitio publicado de prueba del molde de decants (DP13): un negocio inventado de Formosa. El nombre es
 * el provisorio de D5 del rediseño, hasta que el cliente defina el suyo. Lo carga `apps/cms/src/seed/decants.ts` (primero los
 * perfumes, después el sitio) y lo dibujan los tests del sitio. Los textos son los de la maqueta aprobada (v5, sin leyendas).
 *
 * - **Muestra lo que dice la maqueta, en su orden**: portada, «Qué es un decant» (con su foto y sus tres medidas), el catálogo en
 *   vitrina con su ayuda, «Cómo pedir», las preguntas y el contacto con foto. No lleva combos (la maqueta no los tiene), opiniones
 *   (no se inventan personas, sección 15), promociones (ningún perfume tiene una real) ni lo que arma Axs con material de lujo: la
 *   pasarela de giros y la portada con giro las suma la carga con el material (tarea 16 del rediseño).
 * - **Dice que es una demo**: la nota del pie y un WhatsApp que no es de nadie, distinto al de las plantillas y al de los otros sitios.
 * - **Sus textos no repiten los de la plantilla que se reemplazan** (`plantilla-de-decants.test.ts` lo ata): la regla del texto de
 *   ejemplo mira los de la plantilla, y este sitio se publica.
 * - **Ningún texto de foto ilustrativa** (D8): los dos de los ajustes van vacíos, como los de la plantilla.
 * - **La pirámide no cita fuente** (`fuenteDeLaPiramide` vacío): los perfumes son inventados y no son de Fragrantica.
 *
 * Las fotos son las del muestrario de la aplicación genérica (`/muestrario/foto-<n>.png`) y ninguna está marcada como ilustrativa.
 */
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" } as const;
const CONSULTA_DE_UN_PERFUME = "Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.";

export const contenidoDeDecants: ContenidoDeSitio = {
  slug: "decants",
  ajustes: {
    nombre: "Decants",
    molde: "decants",
    paleta: "decantsBotella",
    estiloDeAnimacion: "suave",
    urlDelSitio: null,
    // Ni el de las plantillas ni el de los otros sitios de muestra: no es de nadie.
    datosDeContacto: { whatsapp: "5493704000004", ubicacion: "Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: "Decants · Perfumes árabes en decants de 5 y 10 ml",
      descripcion: "Perfumes árabes para probar en decants de 5 y 10 ml, con entrega en mano en Formosa. Algunos también en frasco.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    bandera: null,
    cabecera: { boton: { texto: "Escribinos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "Decants",
      descripcion: "Perfumes para probar · Formosa",
      enlaces: [],
      nota: "Sitio de demostración de Axs. El nombre del negocio todavía es provisorio.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    // Vacíos: decants no muestra «Imagen ilustrativa» ni el aviso de la botella (D8 del rediseño). Con texto, la leyenda vuelve.
    textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" },
  },
  secciones: [
    {
      id: "portada",
      tipo: "portada",
      variante: "retratoAlCostado",
      copete: null,
      titulo: "Probá el perfume antes de comprar el frasco.",
      bajada: "Un poco del perfume en un frasquito de 5 o 10 ml, para disfrutarlo sin comprar el frasco entero.",
      botonPrincipal: boton("Ver los perfumes", "catalogo"),
      botonSecundario: { texto: "Escribinos", accion: WHATSAPP },
      imagen: foto(2, "Dos frasquitos de perfume junto a la botella de la que salen, sobre una mesa de madera"),
      enfasis: null,
      giro: null,
      textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
    },
    // La maqueta v5 no lleva pie de foto en «Qué es»: el sitio de muestra la deja sin leyenda (D8).
    { ...seccionesDeMuestraDeDecants.decantsQueEs, leyenda: null },
    {
      id: "catalogo",
      tipo: "catalogo",
      variante: "vitrina",
      titulo: "Los perfumes",
      bajada: "Cada decant sale del frasco del perfume, pasado a un frasquito de 5 o 10 ml.",
      mostrarFiltros: true,
      gruposDeFiltros: ["casa", "momento", "estacion"],
      // Los de siempre de un molde con datos de perfume (los que el CMS manda en perfumes y decants).
      etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
      prefijoDeLaFicha: "#perfume/",
      minimoParaFiltros: MOLDE_DECANTS.minimoParaFiltros!,
      accion: WHATSAPP,
      mensajeDeConsulta: CONSULTA_DE_UN_PERFUME,
      textos: {
        todos: "Todos",
        verMas: "Ver más",
        sinResultados: "Nada con ese filtro.",
        ...TEXTOS_DE_LA_FICHA,
        ...TEXTOS_DE_PARTIDA_DEL_CATALOGO,
        fuenteDeLaPiramide: "",
      },
      ayuda: {
        titulo: "¿No sabés por cuál empezar?",
        texto: "Si estás en Formosa, escribinos y te preparamos unas muestras para que pruebes antes de elegir.",
        boton: "Escribinos",
      },
      productos: [...PERFUMES_CON_PRECIO_DE_DECANTS],
    },
    // La maqueta no pide los medios de pago ni la zona de entrega: «Cómo pedir» es solo los tres pasos y el botón.
    { ...seccionesDeMuestraDeDecants.decantsComoPedir, mediosDePago: null, zonaDeEntrega: null },
    {
      id: "faq",
      tipo: "faq",
      variante: "acordeon",
      titulo: "Preguntas",
      items: [
        {
          pregunta: "¿Es original?",
          respuesta:
            "Lo pasamos del frasco del perfume a tu frasquito. En la ficha de cada perfume ves el decant junto al frasco del que sale.",
        },
        {
          pregunta: "¿Cuánto dura?",
          respuesta: "Depende de tu piel y del clima. Con el calor de Formosa, cualquier perfume dura menos: por eso conviene probarlo antes.",
        },
        {
          pregunta: "¿Tienen el frasco?",
          respuesta: "Sí. También vendemos el frasco cerrado: escribinos por WhatsApp y te pasamos el precio del perfume que quieras.",
        },
        {
          pregunta: "¿Hacen envíos?",
          respuesta: "Sí. A todo el país.",
        },
        {
          pregunta: "¿Qué me recomendás?",
          respuesta: "Contanos para cuándo lo querés (de día, de noche, para el verano) y qué perfumes te gustaron antes. Te pasamos dos o tres para probar.",
        },
      ],
    },
    {
      id: "enlaces",
      tipo: "enlaces",
      variante: "conFoto",
      titulo: "Escribinos.",
      bajada: "Estamos en Formosa.",
      imagen: foto(3, "Una mano abierta con cuatro frasquitos de vidrio en la palma"),
      enlaces: [{ texto: "WhatsApp", icono: "whatsapp-logo", accion: WHATSAPP, destacado: true }],
    },
  ],
};
