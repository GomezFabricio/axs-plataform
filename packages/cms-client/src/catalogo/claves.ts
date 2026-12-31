import { ETIQUETAS_DE_AXS, FAMILIAS_DE_AXS, TIPOS_DE_AXS, VARIANTES_DE_AXS } from "./axs/claves";
import {
  ETIQUETAS_DE_DECANTS,
  FAMILIAS_DE_DECANTS,
  TIPOS_DE_DECANTS,
  VARIANTES_DE_DECANTS,
} from "./decants/claves";
import {
  ETIQUETAS_DE_SABRINA,
  FAMILIAS_DE_SABRINA,
  TIPOS_DE_SABRINA,
  VARIANTES_DE_SABRINA,
} from "./sabrina/claves";

export { TIPOS_DE_SABRINA } from "./sabrina/claves";
// Las claves de los cobros salen también por la entrada liviana (`@axs/cms-client/claves`), sin Zod (M9).
export * from "../cobros/claves";
// Y las del alta, por lo mismo (D70).
export * from "../alta/claves";
export { TIPOS_DE_DECANTS } from "./decants/claves";
// Las del sitio de Axs, también por la entrada liviana: el panel lee las marcas de cada texto sin cargar Zod (DP5).
export {
  CLAVES_DE_DOCUMENTO_LEGAL,
  DESTINOS_DEL_ENLACE_SECUNDARIO,
  ETIQUETAS_DE_AXS,
  FAMILIAS_DE_AXS,
  MARCAS_DE_AXS,
  MARCAS_DE_LOS_DOCUMENTOS_LEGALES,
  TIPOS_DE_AXS,
  TITULOS_DE_LOS_DOCUMENTOS,
  VAN_AL_INICIO,
  VARIANTES_DE_AXS,
  type ClaveDeDocumentoLegal,
  type DestinoDelEnlaceSecundario,
  type MarcaDeAxs,
  type TipoDeAxs,
} from "./axs/claves";
export { SLUGS_RESERVADOS, esSlugDeSubdominio, esSlugReservado } from "./reservados";
export * from "./productos";

/**
 * Las claves de lo que un sitio puede usar: tipos de sección, variantes, familias de diseño,
 * paletas, estilos de animación e íconos. No son diseño: el diseño (componentes, paletas como
 * variables CSS) vive en `packages/secciones`. Este módulo no importa React ni nada de fuera de
 * `cms-client`, así lo usan el CMS (para restringir el panel) y el contrato (para tipar).
 */

/**
 * Las secciones de catálogo: las que cualquier molde puede ofrecer. Las siete del proyecto 3, las seis que suma el molde de
 * marca personal (diseño, sección 8) y las cuatro de productos que suma el de perfumes (catálogo, destacados, promociones y
 * local; diseño del molde de perfumerías, sección 6). Un molde lista una recién cuando tiene componente.
 */
export const TIPOS_DE_CATALOGO = [
  "faq",
  "testimonios",
  "sobreMi",
  "contacto",
  "marcas",
  "comoTrabajo",
  "proposito",
  "portada",
  "galeria",
  "enlaces",
  "cifras",
  "propuestas",
  "contenidos",
  "catalogo",
  "destacados",
  "promociones",
  "local",
] as const;

export type TipoDeCatalogo = (typeof TIPOS_DE_CATALOGO)[number];

/**
 * Las secciones de lujo (diseño del molde de perfumerías, sección 8): video por tramos y secuencia de imágenes, solo para los
 * moldes a medida (CLAUDE.md; `docs/anti-ia-principios.md`, sección 5). No son de catálogo, así que para `armarMolde` un molde
 * genérico no las puede usar, y no las dibuja la aplicación genérica. Las arma Axs (`clientas.editar`): el cliente las muestra,
 * las oculta, las mueve y edita sus textos.
 */
export const TIPOS_DE_LUJO = ["pasarelaDeProductos", "productoEstrella"] as const;

export type TipoDeLujo = (typeof TIPOS_DE_LUJO)[number];

/**
 * Catálogo, después las exclusivas de Sabrina, las de decants, las de Axs y al final las de lujo, en ese orden.
 */
export const TIPOS_DE_SECCION = [...TIPOS_DE_CATALOGO, ...TIPOS_DE_SABRINA, ...TIPOS_DE_DECANTS, ...TIPOS_DE_AXS, ...TIPOS_DE_LUJO] as const;

export type TipoDeSeccion = (typeof TIPOS_DE_SECCION)[number];

/**
 * Las variantes de cada tipo, la primera por defecto. Las cuatro que suma el rediseño de los sitios (DP1: `portada.giro`,
 * `catalogo.vitrina`, `enlaces.conFoto` y `pasarelaDeProductos.giros`) van al final de su lista: Postgres suma un valor nuevo de un
 * tipo enumerado al final, y la primera sigue siendo la de partida de las secciones que ya existen. Ningún molde las lista hasta que
 * el suyo las pide (el de decants, en la tarea 5).
 */
export const VARIANTES = {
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
  ...VARIANTES_DE_SABRINA,
  ...VARIANTES_DE_DECANTS,
  ...VARIANTES_DE_AXS,
  pasarelaDeProductos: ["escenario", "giros"],
  productoEstrella: ["secuencia"],
} as const satisfies Record<TipoDeSeccion, readonly string[]>;

export type VarianteDe<T extends TipoDeSeccion> = (typeof VARIANTES)[T][number];

/**
 * Cómo se ve cada variante, a grandes rasgos. La regla 5 del panel impide que más de dos secciones
 * visibles seguidas compartan familia. Se asignan mirando el componente, nunca para que pase un
 * orden en particular.
 */
export type Familia =
  | "portada"
  | "imagenYTexto"
  | "frase"
  | "mosaico"
  | "video"
  | "pasos"
  | "galeria"
  | "citas"
  | "franja"
  | "preguntas"
  | "formulario"
  | "tira"
  | "enlaces"
  | "cifras"
  | "ofertas"
  | "productos"
  | "listaDePrecios"
  | "datos"
  | "escenario"
  | "documento";

export const FAMILIAS = {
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
  ...FAMILIAS_DE_SABRINA,
  ...FAMILIAS_DE_DECANTS,
  ...FAMILIAS_DE_AXS,
  pasarelaDeProductos: { escenario: "escenario", giros: "escenario" },
  productoEstrella: { secuencia: "escenario" },
} as const satisfies { readonly [T in TipoDeSeccion]: { readonly [V in VarianteDe<T>]: Familia } };

/**
 * Las de Sabrina, las cuatro del molde de marca personal, las tres del de perfumes, las dos de Casa Benítez, las dos del sitio de
 * decants y las dos del sitio de Axs; una paleta sin valores todavía no la lista ningún molde. `sabrinaCacao`, la oscura de Sabrina
 * (D86), las dos de decants y las dos de Axs van al final: es el orden de los valores en la base, donde Postgres suma cada valor nuevo de un tipo enumerado al final.
 *
 * `casaBenitezPiedra` y `casaBenitezNoche` quedaron del sitio de demostración que se quitó (D1 y D4 del rediseño de los sitios): las
 * migraciones no se editan, así que siguen en el tipo enumerado de la base y en esta lista, aceptadas para una fila vieja, pero ya no
 * tienen valores en `PALETAS` y ningún molde las lista.
 */
export const CLAVES_DE_PALETA = [
  "sabrinaRosa",
  "sabrinaAlternativa",
  "lapacho",
  "banado",
  "laguna",
  "noche",
  "azahar",
  "iris",
  "oud",
  "casaBenitezPiedra",
  "casaBenitezNoche",
  "sabrinaCacao",
  "decantsBotella",
  "decantsNoche",
  "axsDia",
  "axsNoche",
] as const;
export type ClavePaleta = (typeof CLAVES_DE_PALETA)[number];

export const CLAVES_DE_ESTILO = ["suave", "sin-animacion"] as const;
export type ClaveEstilo = (typeof CLAVES_DE_ESTILO)[number];

/**
 * Los moldes que acepta la base: los valores del tipo enumerado `molde`, en su orden. Cada exclusiva lleva como prefijo la clave de su
 * molde (`anclaDe`). `casaBenitez` es el del sitio de demostración que se quitó (D1 y D4 del rediseño de los sitios): las migraciones
 * no se editan, así que el valor sigue en la base y en esta lista, aceptado para leer una fila vieja, pero no tiene molde en `MOLDES`,
 * el panel no lo ofrece y ningún sitio nuevo lo usa (`CLAVES_DE_MOLDE_QUITADAS`).
 */
export const CLAVES_DE_MOLDE = ["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants", "axs", "comercios"] as const;
export type ClaveMolde = (typeof CLAVES_DE_MOLDE)[number];

/** Los valores de `CLAVES_DE_MOLDE` que quedaron en la base sin molde: aceptados y sin usar. */
export const CLAVES_DE_MOLDE_QUITADAS = ["casaBenitez"] as const satisfies readonly ClaveMolde[];

/** Los moldes que existen en el código: los de `MOLDES`, los que el panel ofrece. */
export type ClaveMoldeVigente = Exclude<ClaveMolde, (typeof CLAVES_DE_MOLDE_QUITADAS)[number]>;

/** Si la clave es la de un molde que existe en el código (no una quitada). Acepta cualquier valor: el molde de un documento llega sin tipar. */
export function esMoldeVigente(clave: unknown): clave is ClaveMoldeVigente {
  return (
    typeof clave === "string" &&
    (CLAVES_DE_MOLDE as readonly string[]).includes(clave) &&
    !(CLAVES_DE_MOLDE_QUITADAS as readonly string[]).includes(clave)
  );
}

/**
 * Los moldes del plan genérico (`docs/modelo-de-negocio.md`, sección 2.1): los dibuja la aplicación genérica por su
 * subdominio y no pueden usar una exclusiva. Los demás son a medida. `armarMolde` exige que el `plan` de cada molde
 * coincida con esta lista.
 *
 * El orden es el de los tipos enumerados de la base (un molde nuevo va al final: `comercios`, DP9 del molde de comercios). El orden
 * en que el alta los muestra es otro, `ORDEN_DE_LOS_RUBROS`.
 */
export const CLAVES_DE_MOLDE_GENERICO = ["marcaPersonal", "perfumes", "comercios"] as const satisfies readonly ClaveMoldeVigente[];
export type ClaveMoldeGenerico = (typeof CLAVES_DE_MOLDE_GENERICO)[number];

/**
 * Los íconos que la clienta puede elegir: nombres de `@phosphor-icons/web` 2.1.2, en orden
 * alfabético. Que cada uno exista en esa versión lo comprueba un test del CMS, porque este paquete
 * no depende de Phosphor.
 */
export const ICONOS = [
  "arrow-right",
  "briefcase",
  "calendar-blank",
  "calendar-check",
  "camera",
  "chalkboard-simple",
  "chart-line-up",
  "chat-circle-text",
  "check-circle",
  "coffee",
  "confetti",
  "envelope-simple",
  "eye",
  "facebook-logo",
  "flower",
  "flower-lotus",
  "gift",
  "globe",
  "hand-heart",
  "handshake",
  "heart",
  "heart-straight",
  "house",
  "image",
  "instagram-logo",
  "lightbulb",
  "link",
  "linkedin-logo",
  "map-pin",
  "megaphone",
  "microphone",
  "music-notes",
  "palette",
  "phone",
  "pinterest-logo",
  "play",
  "presentation-chart",
  "quotes",
  "rocket",
  "shopping-bag",
  "smiley",
  "sparkle",
  "spotify-logo",
  "star",
  "storefront",
  "sun",
  "target",
  "tiktok-logo",
  "users",
  "users-three",
  "video-camera",
  "whatsapp-logo",
  "x-logo",
  "youtube-logo",
] as const;

export type Icono = (typeof ICONOS)[number];

/** La red de una pieza de contenidos: dice qué ícono va debajo de su portada (`otra` lleva el de un enlace). */
export const REDES = ["instagram", "tiktok", "youtube", "otra"] as const;
export type Red = (typeof REDES)[number];

/**
 * El nombre de cada red: el que muestra el panel al elegirla y el que el sitio anuncia, oculto a la vista, en cada pieza (el ícono
 * no se lee). `otra` dice «Otra red» y no solo «Otra», que leído suelto no dice de qué.
 */
export const ETIQUETAS_DE_RED = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", otra: "Otra red" } as const satisfies Record<Red, string>;

export const ETIQUETAS_DE_TIPO = {
  faq: "Preguntas frecuentes",
  testimonios: "Opiniones",
  // Una etiqueta de bloque es una por tipo y vale para todos los moldes: «Sobre mí» no le sirve a un negocio (D11 del
  // molde de perfumerías).
  sobreMi: "Presentación",
  contacto: "Contacto",
  marcas: "Marcas",
  comoTrabajo: "Cómo trabajo",
  proposito: "Propósito",
  portada: "Portada",
  galeria: "Galería",
  enlaces: "Enlaces",
  cifras: "Cifras",
  propuestas: "Propuestas",
  contenidos: "Contenidos",
  catalogo: "Catálogo",
  destacados: "Destacados",
  promociones: "Promociones",
  local: "Local",
  ...ETIQUETAS_DE_SABRINA,
  ...ETIQUETAS_DE_DECANTS,
  ...ETIQUETAS_DE_AXS,
  pasarelaDeProductos: "Pasarela de productos",
  productoEstrella: "Producto estrella",
} as const satisfies Record<TipoDeSeccion, string>;

/**
 * Lo que la persona lee al elegir la paleta: el color, en palabras de todos los días. «Frambuesa» es una propuesta de
 * la tarea 17 para Fabricio (D94): «Alternativa» no decía cómo se ve (D59).
 */
export const ETIQUETAS_DE_PALETA = {
  sabrinaRosa: "Rosa",
  sabrinaAlternativa: "Frambuesa",
  lapacho: "Lapacho",
  banado: "Bañado",
  laguna: "Laguna",
  noche: "Noche",
  azahar: "Azahar",
  iris: "Iris",
  oud: "Oud",
  // Las de Casa Benítez, sin uso desde que se quitó el sitio (D4 del rediseño): siguen en la base y conservan su etiqueta.
  casaBenitezPiedra: "Piedra",
  casaBenitezNoche: "Noche",
  // La oscura de Sabrina, por su color, como Rosa y Frambuesa (D89, a confirmar por Fabricio).
  sabrinaCacao: "Cacao",
  // Las dos del sitio de decants, por su color: el verde de la botella y la noche de la misma botella (sección 12 del diseño).
  decantsBotella: "Botella",
  decantsNoche: "Noche",
  // Las dos del sitio de Axs: el día, que es la paleta de siempre de la vidriera, y la noche (DP4 del sitio de Axs).
  axsDia: "Día",
  axsNoche: "Noche",
} as const satisfies Record<ClavePaleta, string>;

export const ETIQUETAS_DE_ESTILO = {
  suave: "Suave",
  "sin-animacion": "Sin animación",
} as const satisfies Record<ClaveEstilo, string>;

/**
 * El ancla de una sección en la página: la clave del tipo, sin el prefijo del molde cuando es una
 * exclusiva (`sabrinaPilares` da `pilares`). Los anclas de hoy (`#pilares`, `#contacto`, `#reels`)
 * no cambian.
 */
export function anclaDe(tipo: TipoDeSeccion): string {
  for (const molde of CLAVES_DE_MOLDE) {
    const resto = tipo.slice(molde.length);
    if (tipo.startsWith(molde) && /^[A-Z]/.test(resto)) {
      return resto.charAt(0).toLowerCase() + resto.slice(1);
    }
  }
  return tipo;
}

export function esVarianteDe(tipo: TipoDeSeccion, variante: string): boolean {
  if (!Object.hasOwn(VARIANTES, tipo)) return false;
  return (VARIANTES[tipo] as readonly string[]).includes(variante);
}
