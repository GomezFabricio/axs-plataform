import { TIPOS_DE_DECANTS, type TipoDeDecants } from "../catalogo/decants/claves";
import { MAXIMO_DE_COMBOS } from "../catalogo/decants/esquemas";
import { ETIQUETAS_DE_ESTACION, ETIQUETAS_DE_FAMILIA_OLFATIVA, ETIQUETAS_DE_GENERO, ETIQUETAS_DE_MOMENTO } from "../catalogo/productos";
import type { EstacionDelAnio, FamiliaOlfativa, Genero, MomentoDelDia } from "../catalogo/productos";
import type { Combo, Medio, Precio, Producto, SeccionDe } from "../tipos";
import { aLargo, varios } from "./marcaPersonal";

/**
 * Los fixtures de las secciones exclusivas del sitio de decants y los diez perfumes de prueba (DP13 del sitio de decants): una
 * sección de cada tipo en cuatro estados, como los de los otros moldes, para el muestrario y los tests. El contenido entero del
 * sitio de prueba (`contenidoDeDecants`) llega con la tarea 13.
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
export interface ProductoDeDecants extends Omit<Producto, "id" | "imagen" | "imagenIlustrativa" | "imagenDePrueba"> {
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

function perfume(
  slug: string,
  nombre: string,
  casa: string,
  genero: Genero,
  familia: FamiliaOlfativa,
  notasSimples: string[],
  paraCuando: { momentos: MomentoDelDia[]; estaciones: EstacionDelAnio[]; frase: string | null },
  montos: Montos,
  numeroDeBotella: string | null,
  descripcion: string,
): ProductoDeDecants {
  return {
    slug,
    nombre,
    casa,
    descripcion,
    genero: { clave: genero, etiqueta: ETIQUETAS_DE_GENERO[genero] },
    familia: { clave: familia, etiqueta: ETIQUETAS_DE_FAMILIA_OLFATIVA[familia] },
    notasSimples,
    notas: { salida: null, corazon: null, fondo: null },
    paraCuando: {
      momentos: paraCuando.momentos.map((clave) => ({ clave, etiqueta: ETIQUETAS_DE_MOMENTO[clave] })),
      estaciones: paraCuando.estaciones.map((clave) => ({ clave, etiqueta: ETIQUETAS_DE_ESTACION[clave] })),
      frase: paraCuando.frase,
    },
    presentaciones: presentaciones(montos),
    numeroDeBotella,
  };
}

const ZAHIR = "Casa Zahir";
const LAYALI = "Dar Layali";
const CEDRON = "Atelier Cedrón";
const QAMAR = "Maison Qamar";

/**
 * Los diez perfumes de prueba, con sus precios de diciembre de 2026. Cuatro casas inventadas, notas simples, «para cuándo» (uno
 * con la frase), tres con número de botella y presentaciones de decant de 5 y de 10 ml: unas sin monto todavía (el catálogo las
 * oculta, D22) y dos con frasco cerrado.
 */
export const PRODUCTOS_DE_DECANTS: readonly ProductoDeDecants[] = [
  perfume("zahir-noir", "Zahir Noir", ZAHIR, "masculino", "amaderada", ["Cuero", "Pimienta negra", "Pachulí"],
    { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Me lo pongo para las cenas de invierno." },
    { cinco: 6400, diez: 11200, frasco: 87500 }, "B07", "Oscuro y seco, con mucha estela. Con dos toques alcanza."),
  perfume("ambar-wadi", "Ámbar Wadi", ZAHIR, "unisex", "oriental", ["Ámbar", "Vainilla", "Canela"],
    { momentos: ["dia", "noche"], estaciones: ["otono", "invierno"], frase: null },
    { cinco: 5900, diez: 10300 }, "B12", "Un ámbar cálido que va de la mañana a la cena."),
  perfume("rosa-sahra", "Rosa Sahra", ZAHIR, "femenino", "floral", ["Rosa", "Azafrán", "Almizcle"],
    { momentos: ["dia"], estaciones: ["primavera"], frase: null },
    { cinco: 5600, diez: null }, null, "Rosa con un toque de azafrán, dulce sin empalagar."),
  perfume("noche-de-oud", "Noche de Oud", LAYALI, "unisex", "amaderada", ["Oud", "Incienso", "Cedro"],
    { momentos: ["noche"], estaciones: ["invierno"], frase: null },
    { cinco: 7100, diez: 12600, frasco: 98200 }, "C03", "Un oud limpio, menos animal que los clásicos."),
  perfume("jazmin-layali", "Jazmín Layali", LAYALI, "femenino", "floral", ["Jazmín", "Pera", "Almizcle blanco"],
    { momentos: ["dia"], estaciones: ["primavera", "verano"], frase: "Aguanta bien el calor de enero." },
    { cinco: 5200, diez: 9400 }, null, "Floral blanco y liviano para el día."),
  perfume("dulce-sultan", "Dulce Sultán", LAYALI, "unisex", "gourmand", ["Dátil", "Praliné", "Vainilla"],
    { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: null },
    { cinco: null, diez: null }, null, "Dulce y cremoso, como un postre. Todavía sin precio."),
  perfume("cedron-17", "Cedrón 17", CEDRON, "masculino", "citrica", ["Limón", "Cedrón", "Vetiver"],
    { momentos: ["dia"], estaciones: ["primavera", "verano"], frase: null },
    { cinco: 4800, diez: 8600 }, "A21", "Cítrico fresco para la siesta de verano."),
  perfume("patio-de-naranjos", "Patio de Naranjos", CEDRON, "femenino", "frutal", ["Naranja", "Flor de azahar", "Pera"],
    { momentos: ["dia"], estaciones: ["primavera", "verano"], frase: null },
    { cinco: 5000, diez: 9000 }, null, "Frutal y luminoso, con el azahar del patio."),
  perfume("qamar-blanc", "Qamar Blanc", QAMAR, "unisex", "aromatica", ["Lavanda", "Salvia", "Cedro"],
    { momentos: ["dia", "noche"], estaciones: ["primavera", "verano", "otono", "invierno"], frase: null },
    { cinco: 5400, diez: 9800 }, null, "Aromático y limpio, para todo el año."),
  perfume("marea-baja", "Marea Baja", QAMAR, "masculino", "acuatica", ["Notas marinas", "Menta", "Ámbar gris"],
    { momentos: ["dia"], estaciones: ["verano"], frase: null },
    { cinco: 5700, diez: null }, null, "Acuático y fresco, de todos los días."),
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
  };
}

function perfumes(...nombres: string[]): [Producto, Producto, Producto] {
  const elegidos = nombres.map((nombre) => {
    const producto = PRODUCTOS_DE_DECANTS.find((candidato) => candidato.nombre === nombre);
    if (!producto) throw new Error(`No hay un perfume de prueba llamado ${nombre}`);
    return armado(producto);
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
    explicacion: "Es una parte del perfume de la botella original, pasada a un frasquito de 5 o 10 ml para que lo pruebes en tu piel antes de decidir.",
    frasco: "Si te enamoraste, cuando tenemos el frasco cerrado también te lo vendemos.",
    imagen: foto(1, "Una botella de perfume y, al lado, el frasquito de 10 ml del que sale el decant"),
    leyenda: "El decant, al lado de la botella de donde sale.",
    boton: boton("Ver los perfumes", "catalogo"),
  },
  decantsComoPedir: {
    id: "decantsComoPedir",
    tipo: "decantsComoPedir",
    variante: "pasos",
    titulo: "Cómo pedir",
    pasos: [
      { titulo: "Elegí el perfume", texto: "Mirá el catálogo y anotá cuál querés probar y en qué tamaño. Si dudás, preguntanos." },
      { titulo: "Escribinos", texto: "Mandanos un mensaje por WhatsApp con tu pedido y coordinamos el día." },
      { titulo: "Probalo en mano", texto: "Te lo entregamos en Formosa. Lo ves, lo olés y recién ahí lo pagás." },
    ],
    mediosDePago: "Efectivo, transferencia o Mercado Pago.",
    zonaDeEntrega: "En mano, en el centro de Formosa. Coordinamos el lugar.",
    textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
    boton: { texto: "Hacer mi pedido", accion: WHATSAPP },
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
        productos: perfumes("Ámbar Wadi", "Cedrón 17", "Qamar Blanc"),
        precio: precio(26500),
        imagen: foto(2, "Los tres decants del combo en una caja"),
      },
      {
        nombre: "Noches de invierno",
        ocasion: "Para regalar en una cena",
        productos: perfumes("Zahir Noir", "Noche de Oud", "Dulce Sultán"),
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
    ["Noche de Oud", "Jazmín Layali", "Dulce Sultán"],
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
    frasco: aLargo("Si te enamoraste, cuando tenemos el frasco cerrado también te lo vendemos y te lo dejamos al mismo precio", 140),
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
