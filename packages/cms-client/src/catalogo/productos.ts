/**
 * El vocabulario de un producto de perfumería (diseño del molde de perfumerías, sección 3): el género y la familia olfativa
 * son listas cerradas, porque los filtros del catálogo solo funcionan con valores fijos. Sus etiquetas viven acá y viajan
 * en el contrato junto a la clave: ningún componente las escribe.
 */

export const GENEROS = ["femenino", "masculino", "unisex"] as const;
export type Genero = (typeof GENEROS)[number];

export const FAMILIAS_OLFATIVAS = [
  "floral",
  "frutal",
  "citrica",
  "amaderada",
  "oriental",
  "gourmand",
  "aromatica",
  "acuatica",
  "chipre",
] as const;
export type FamiliaOlfativa = (typeof FAMILIAS_OLFATIVAS)[number];

export const ETIQUETAS_DE_GENERO = {
  femenino: "Femenino",
  masculino: "Masculino",
  unisex: "Unisex",
} as const satisfies Record<Genero, string>;

export const ETIQUETAS_DE_FAMILIA_OLFATIVA = {
  floral: "Floral",
  frutal: "Frutal",
  citrica: "Cítrica",
  amaderada: "Amaderada",
  oriental: "Oriental",
  gourmand: "Gourmand",
  aromatica: "Aromática",
  acuatica: "Acuática",
  chipre: "Chipre",
} as const satisfies Record<FamiliaOlfativa, string>;

/** Para qué momento del día se recomienda un perfume (los socios lo piensan así: «día», «noche»). */
export const MOMENTOS = ["dia", "noche"] as const;
export type MomentoDelDia = (typeof MOMENTOS)[number];

/** En qué estaciones rinde mejor. «Todo el año» se carga marcando las cuatro. */
export const ESTACIONES = ["primavera", "verano", "otono", "invierno"] as const;
export type EstacionDelAnio = (typeof ESTACIONES)[number];

export const ETIQUETAS_DE_MOMENTO = { dia: "Día", noche: "Noche" } as const satisfies Record<MomentoDelDia, string>;

export const ETIQUETAS_DE_ESTACION = {
  primavera: "Primavera",
  verano: "Verano",
  otono: "Otoño",
  invierno: "Invierno",
} as const satisfies Record<EstacionDelAnio, string>;

/**
 * Los grupos por los que se puede filtrar el catálogo, en el orden en que el panel los ofrece. Es el orden del tipo enumerado de la
 * base: la categoría (molde de comercios, diseño 5.2) va al final. Qué grupos ofrece un catálogo depende del molde
 * (`vocabularioDeProducto`).
 */
export const GRUPOS_DE_FILTROS = ["genero", "familia", "casa", "momento", "estacion", "categoria"] as const;
export type GrupoDeFiltro = (typeof GRUPOS_DE_FILTROS)[number];

/**
 * Cómo se llaman los grupos de filtros: los rótulos de los campos en el panel y el nombre que un lector de pantalla anuncia
 * para cada grupo del catálogo (revisión de la tarea 8, D59). Son del catálogo, como `ETIQUETAS_DE_TIPO`: el componente no los
 * escribe. Salen también por `@axs/cms-client/claves`, que usan los componentes de cliente.
 */
export const ETIQUETAS_DE_LOS_FILTROS = {
  genero: "Género",
  familia: "Familia olfativa",
  casa: "Casa",
  momento: "Momento",
  estacion: "Estación",
  categoria: "Categoría",
} as const satisfies Record<GrupoDeFiltro, string>;

/** Cuántos grupos de filtros elige un catálogo como mucho, y cuáles trae por defecto (los de siempre: género y familia). */
export const MAXIMO_DE_GRUPOS_DE_FILTROS = 3;
export const GRUPOS_DE_FILTROS_DE_PARTIDA = ["genero", "familia"] as const satisfies readonly GrupoDeFiltro[];

/**
 * Qué hace un catálogo con la presentación de un producto que no tiene monto (diseño del sitio de decants, sección 8.4): la
 * muestra «a consultar» (lo de siempre) o no la muestra, y el producto sin ninguna con monto tampoco. Lo aplica el CMS: el sitio
 * no decide qué presentación ver, por eso la opción no viaja en el contrato.
 */
export const PRESENTACIONES_SIN_PRECIO = ["aConsultar", "ocultar"] as const;
export type PresentacionSinPrecio = (typeof PRESENTACIONES_SIN_PRECIO)[number];

/** Lo que dice la opción en el panel. */
export const ETIQUETAS_DE_LAS_PRESENTACIONES_SIN_PRECIO = {
  aConsultar: "Mostrarla «a consultar»",
  ocultar: "No mostrarla",
} as const satisfies Record<PresentacionSinPrecio, string>;

/**
 * El lugar, dentro del texto de la botella, donde el sitio escribe el número («Botella {numero}»). Sin él, el texto no diría
 * de qué botella sale el decant.
 */
export const MARCADOR_DEL_NUMERO_DE_BOTELLA = "{numero}";

/**
 * El lugar, dentro del contador de la vitrina, donde el sitio escribe cuántos perfumes se ven («Se ven {n} perfumes»). Sin él, el
 * contador no diría cuántos son.
 */
export const MARCADOR_DE_LA_CANTIDAD = "{n}";

/**
 * Los tres textos nuevos del catálogo con el texto con que nacen (diseño del sitio de decants, sección 15): «Para cuándo» (la
 * línea de la ficha), el de la botella (lleva `{numero}`) y la leyenda de la foto de prueba. Los catálogos que ya existían los
 * reciben con la migración.
 */
export const TEXTOS_DE_PARTIDA_DEL_CATALOGO = {
  paraCuando: "Para cuándo",
  botella: `Botella ${MARCADOR_DEL_NUMERO_DE_BOTELLA}`,
  prueba: "El decant junto a la botella de la que sale.",
  // Los once de la vitrina (DP13 del rediseño de los sitios) y los dos del contador: se ven solo con la variante `vitrina`, pero todo catálogo los trae,
  // así el sitio no pregunta si existen. `fuenteDeLaPiramide` y `etiquetaLeyenda` pueden quedar vacíos: vacíos no se ven.
  verLaFicha: "Ver la ficha",
  presentacion: "Presentación",
  piramide: "Pirámide olfativa",
  botellaEnUso: "Botella en uso",
  salidaCuando: "lo primero que olés",
  corazonCuando: "cuando se asienta",
  fondoCuando: "lo que queda en la piel",
  fuenteDeLaPiramide: "Pirámide según Fragrantica.",
  botellaAyuda: "Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.",
  mensajeQueSeAbre: "Se abre WhatsApp con este mensaje:",
  etiquetaLeyenda: "Así va el número en la etiqueta de tu decant.",
  // El contador de la vitrina (ronda 1 de la tarea 10 del rediseño): cuántos perfumes deja ver el filtro. Con uno solo, el singular,
  // que es otro texto porque el sitio no arma plurales; con ninguno, el texto de «Sin resultados».
  contador: `Se ven ${MARCADOR_DE_LA_CANTIDAD} perfumes`,
  contadorDeUno: "Se ve 1 perfume",
} as const;

/**
 * Los textos del catálogo que solo usan los datos de perfume de un producto (DP3 del molde de comercios): las tres capas de la
 * ficha, «Para cuándo», la botella, la prueba y los de la pirámide y la etiqueta de la vitrina. En un molde sin datos de perfume el
 * panel no los muestra y el contrato los manda vacíos (nada los dibuja sin esos datos); en perfumes y decants no cambian.
 */
export const TEXTOS_DE_DATOS_DE_PERFUME = [
  "salida",
  "corazon",
  "fondo",
  "paraCuando",
  "botella",
  "prueba",
  "piramide",
  "botellaEnUso",
  "salidaCuando",
  "corazonCuando",
  "fondoCuando",
  "fuenteDeLaPiramide",
  "botellaAyuda",
  "etiquetaLeyenda",
] as const;

/**
 * Lo que cambia según el molde en el producto y en el catálogo (DP2 del molde de comercios): la dirección de la ficha y la palabra de
 * reserva de su ancla, los rótulos de los filtros, los grupos que el panel ofrece y con los que nace un catálogo, y los textos de
 * partida del catálogo. Lo elige `vocabularioDeProducto` (en `moldes.ts`, que sabe qué molde no tiene datos de perfume).
 */
export interface VocabularioDeProducto {
  prefijoDeLaFicha: "#perfume/" | "#producto/";
  reservaDelAncla: "perfume" | "producto";
  etiquetasDeLosFiltros: Readonly<Partial<Record<GrupoDeFiltro, string>>>;
  gruposDeFiltrosQueSeOfrecen: readonly GrupoDeFiltro[];
  gruposDeFiltrosDePartida: readonly GrupoDeFiltro[];
  textosDePartidaDelCatalogo: Readonly<Record<keyof typeof TEXTOS_DE_PARTIDA_DEL_CATALOGO, string>>;
}

/** El vocabulario de un molde con datos de perfume (perfumes, decants y todo molde que no declare lo contrario): el de siempre. */
export const VOCABULARIO_CON_DATOS_DE_PERFUME: VocabularioDeProducto = {
  prefijoDeLaFicha: "#perfume/",
  reservaDelAncla: "perfume",
  etiquetasDeLosFiltros: ETIQUETAS_DE_LOS_FILTROS,
  gruposDeFiltrosQueSeOfrecen: ["genero", "familia", "casa", "momento", "estacion"],
  gruposDeFiltrosDePartida: GRUPOS_DE_FILTROS_DE_PARTIDA,
  textosDePartidaDelCatalogo: TEXTOS_DE_PARTIDA_DEL_CATALOGO,
};

/**
 * El vocabulario de un molde sin datos de perfume (comercios): «Marca» donde perfumes dice «Casa», la categoría, la ficha en
 * `#producto/`, el contador de productos y vacíos los textos que solo usan datos de perfume.
 */
export const VOCABULARIO_SIN_DATOS_DE_PERFUME: VocabularioDeProducto = {
  prefijoDeLaFicha: "#producto/",
  reservaDelAncla: "producto",
  etiquetasDeLosFiltros: { categoria: ETIQUETAS_DE_LOS_FILTROS.categoria, casa: "Marca" },
  gruposDeFiltrosQueSeOfrecen: ["categoria", "casa"],
  gruposDeFiltrosDePartida: ["categoria", "casa"],
  textosDePartidaDelCatalogo: {
    ...TEXTOS_DE_PARTIDA_DEL_CATALOGO,
    ...Object.fromEntries(
      TEXTOS_DE_DATOS_DE_PERFUME.filter((clave) => Object.hasOwn(TEXTOS_DE_PARTIDA_DEL_CATALOGO, clave)).map((clave) => [clave, ""]),
    ),
    presentacion: "Opción",
    contador: `Se ven ${MARCADOR_DE_LA_CANTIDAD} productos`,
    contadorDeUno: "Se ve 1 producto",
  },
};

/** Los textos de la vitrina que pueden quedar vacíos: vacíos, no se dibujan (la fuente de la pirámide y la leyenda de la etiqueta). */
export const TEXTOS_DE_LA_VITRINA_OPCIONALES = ["fuenteDeLaPiramide", "etiquetaLeyenda"] as const;

/**
 * Lo que dicen los controles de la pasarela de giros y su lista de perfumes con el texto con que nacen (DP13): pausar los giros,
 * seguirlos, verlos con menos movimiento, abrir la ficha de un perfume y el nombre del índice para quien lee con un lector.
 */
export const TEXTOS_DE_PARTIDA_DE_LA_PASARELA = {
  pausar: "Pausar el giro",
  seguir: "Seguir el giro",
  verElGiro: "Ver el giro",
  verLaFicha: "Ver la ficha",
  indice: "Perfumes de esta sección",
} as const;

/** Cuántas medidas lleva «Qué es un decant» y lo que admite cada una: la cifra («5 ml») y su rótulo («Decant»). */
export const MAXIMO_DE_MEDIDAS = 3;
export const LARGO_DE_LA_CIFRA_DE_UNA_MEDIDA = 8;
export const LARGO_DEL_ROTULO_DE_UNA_MEDIDA = 40;

/** El «¿No sabés por cuál empezar?» del catálogo: lo que admite el título, el texto y el botón (DP13). */
export const LARGO_DE_LA_AYUDA = { titulo: 60, texto: 160, boton: 28 } as const;

/**
 * Los textos de las fotos ilustrativas de los ajustes con el texto con que nacen un sitio (sección 15): la leyenda corta y el
 * detalle para quien lo pide. Los sitios que ya existían los reciben con la migración.
 */
export const TEXTOS_DE_LAS_FOTOS_DE_PARTIDA = {
  ilustrativa: "Imagen ilustrativa",
  ilustrativaDetalle: "Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.",
} as const;

/** Cuántas notas simples («ciruela», «cacao») se cargan por producto. */
export const MAXIMO_DE_NOTAS_SIMPLES = 3;

/** El número de botella como en la etiqueta: de una a tres letras y de uno a cuatro números («B07»). */
export const FORMATO_DE_NUMERO_DE_BOTELLA = /^[A-Z]{1,3}[0-9]{1,4}$/;

/** Desde cuántos productos se ofrecen los filtros, salvo que el molde del sitio decida otro mínimo (D14 del molde de perfumerías). */
export const MINIMO_PARA_FILTROS = 9;

/**
 * La clave con que se comparan dos notas o dos casas: sin espacios a los lados, en minúscula `es-AR` y sin tildes (la ñ queda,
 * porque es otra letra). Los guiones tampoco se tocan: «Al Haramain» y «Al-Haramain» son dos casas. Toda comparación de notas y
 * de casas pasa por acá; nadie la reescribe.
 */
export function claveDeComparacion(texto: string): string {
  // La ñ se aparta antes de quitar las marcas: sin eso, su tilde (que NFD separa de la n) se iría con las demás.
  return texto
    .trim()
    .toLocaleLowerCase("es-AR")
    .normalize("NFC")
    .split("ñ")
    .map((parte) => parte.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
    .join("ñ");
}

/** El número de botella en su forma guardada: en mayúsculas y sin ningún espacio. Vacío da `null`. */
export function normalizarNumeroDeBotella(texto: string): string | null {
  const normalizado = texto.toLocaleUpperCase("es-AR").replace(/\s+/g, "");
  return normalizado === "" ? null : normalizado;
}
