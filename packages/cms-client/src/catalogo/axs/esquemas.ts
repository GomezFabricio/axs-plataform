import { z } from "zod";
import { CLAVES_DE_PLAN } from "../../cobros/claves";
import { MedioOSiluetaSchema, MedioSchema, VideoSchema } from "../../esquemas";
import { CLAVES_DE_MOLDE_GENERICO } from "../claves";
import { ClavePaletaSchema, UrlHttpsSchema } from "../esquemas";
import { CLAVES_DE_DOCUMENTO_LEGAL, DESTINOS_DEL_ENLACE_SECUNDARIO, VARIANTES_DE_AXS } from "./claves";

/**
 * Los esquemas de las secciones exclusivas del sitio de Axs (sección 8 del diseño del sitio de Axs). Una exclusiva vive en cuatro
 * lugares: su clave (`claves.ts`), este esquema, su bloque de Payload y su componente en el sitio. Ningún componente escribe un texto:
 * todo lo que se lee viene de acá. Están las ocho: la portada, los rubros, el panel, los planes, a medida, el lujo, el cierre y los
 * legales, y el ejemplo y el `seo` que comparten.
 *
 * Una foto obligatoria llega como `MedioOSiluetaSchema`: lo publicado trae siempre un medio, y solo la vista previa la arma nula (el
 * sitio dibuja su silueta, como las fotos de catálogo). Los topes de cada lista son el diseño, los mismos de los bloques del CMS.
 */

/**
 * Cuántas capturas del panel entran (de 2 a 3: el mínimo lo pide la regla de publicación y el máximo, el bloque y este esquema): una grande
 * y hasta dos chicas. Con tres chicas no había disposición que cerrara simétrica (D116).
 */
export const MINIMO_DE_CAPTURAS_DEL_PANEL = 2;
export const MAXIMO_DE_CAPTURAS_DEL_PANEL = 3;
/** Cuántos puntos tiene «A medida» (de 3 a 5) y cuántos ejemplos (de 1 a 2). */
export const MINIMO_DE_PUNTOS_A_MEDIDA = 3;
export const MAXIMO_DE_PUNTOS_A_MEDIDA = 5;
export const MINIMO_DE_EJEMPLOS_A_MEDIDA = 1;
export const MAXIMO_DE_EJEMPLOS_A_MEDIDA = 2;
/** Cuántos rubros hay (uno por molde genérico), cuántas muestras de paleta tiene cada uno (de 1 a 4), qué trae (de 3 a 8) y cuántos ejemplos (de 1 a 3). */
export const MAXIMO_DE_RUBROS = CLAVES_DE_MOLDE_GENERICO.length;
export const MINIMO_DE_MUESTRAS_DE_UN_RUBRO = 1;
export const MAXIMO_DE_MUESTRAS_DE_UN_RUBRO = 4;
export const MINIMO_DE_LO_QUE_TRAE_UN_RUBRO = 3;
export const MAXIMO_DE_LO_QUE_TRAE_UN_RUBRO = 8;
export const MINIMO_DE_EJEMPLOS_DE_UN_RUBRO = 1;
export const MAXIMO_DE_EJEMPLOS_DE_UN_RUBRO = 3;
/** Los planes son dos, uno por clave de `CLAVES_DE_PLAN`; cada uno incluye de 3 a 6 cosas. */
export const CANTIDAD_DE_PLANES = CLAVES_DE_PLAN.length;
export const MINIMO_DE_LO_QUE_INCLUYE_UN_PLAN = 3;
export const MAXIMO_DE_LO_QUE_INCLUYE_UN_PLAN = 6;
/** Los documentos legales son dos, uno por clave; cada uno tiene de 1 a 30 apartados. */
export const CANTIDAD_DE_DOCUMENTOS_LEGALES = CLAVES_DE_DOCUMENTO_LEGAL.length;
export const MINIMO_DE_APARTADOS_LEGALES = 1;
export const MAXIMO_DE_APARTADOS_LEGALES = 30;

/** El texto y la dirección de un enlace de la vidriera: una dirección `https://` (regla 8). */
export const EnlaceDeAxsSchema = z.object({ texto: z.string(), url: UrlHttpsSchema });

/**
 * Un ejemplo de lo que hace Axs (sección 14): el sitio, su captura y, si es inventado, la aclaración que va debajo de ella. El enlace
 * lleva al sitio de muestra cuando está publicado; sin él, el ejemplo se ve igual. Que un ejemplo inventado traiga su aclaración lo
 * pide la regla de publicación, no este esquema: un borrador puede quedar a medias.
 */
export const EjemploSchema = z.object({
  nombre: z.string(),
  imagen: MedioOSiluetaSchema,
  inventado: z.boolean(),
  aclaracion: z.string().nullable(),
  enlace: EnlaceDeAxsSchema.nullable(),
});

/** El título, la descripción y la imagen para compartir de la página que una sección es dueña de (campo `seo`, sección 8). */
export const SeoDePaginaSchema = z.object({
  titulo: z.string(),
  descripcion: z.string(),
  imagen: MedioSchema.nullable(),
});

/**
 * La portada de la vidriera (sección 8.1): el abanico de capturas de sitios de muestra (`imagen`, desde 768 px), una sola captura para
 * el celular (`imagenCelular`) y, debajo de cada una, la leyenda que dice que son de muestra. El botón lleva al plan genérico; con el
 * alta sola cerrada, todo botón del genérico dice `textoDelBotonSinAlta` (D37). No se puede ocultar.
 */
export const SeccionDeAxsPortadaSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsPortada"),
  variante: z.enum(VARIANTES_DE_AXS.axsPortada),
  titulo: z.string(),
  texto: z.string(),
  imagen: MedioOSiluetaSchema,
  imagenCelular: MedioOSiluetaSchema,
  leyenda: z.string(),
  leyendaCelular: z.string(),
  textoDelBoton: z.string(),
  textoDelBotonSinAlta: z.string(),
  enlaceSecundario: z.object({ texto: z.string(), destino: z.enum(DESTINOS_DEL_ENLACE_SECUNDARIO) }),
});

/** Una captura del panel de Axs con lo que muestra: lo que la clienta hace sola. */
export const CapturaDelPanelSchema = z.object({
  imagen: MedioOSiluetaSchema,
  titulo: z.string(),
  texto: z.string(),
});

/** El panel (sección 8.3): de 2 a 3 capturas, la primera grande y las otras más chicas. */
export const SeccionDeAxsPanelSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsPanel"),
  variante: z.enum(VARIANTES_DE_AXS.axsPanel),
  titulo: z.string(),
  texto: z.string(),
  capturas: z.array(CapturaDelPanelSchema).max(MAXIMO_DE_CAPTURAS_DEL_PANEL, `El panel lleva hasta ${MAXIMO_DE_CAPTURAS_DEL_PANEL} capturas: una grande y dos chicas.`),
});

/**
 * El cierre de una página de la vidriera (D3 del cierre del sitio de Axs): el llamado del final de `/planes` o de `/a-medida`, con la
 * composición del cierre del inicio. El botón lleva al alta con el plan de la página y el secundario, al contacto; las dos direcciones
 * las arma el sitio. Nulo en un contenido guardado antes del campo, o con el título vacío: la página termina como antes.
 */
export const CierreDePaginaDeAxsSchema = z.object({
  titulo: z.string(),
  texto: z.string(),
  textoDelBoton: z.string(),
  textoDelSecundario: z.string(),
});

/** Un punto de cómo es el encargo a medida: lo que se hace y qué significa. */
export const PuntoDeAMedidaSchema = z.object({ titulo: z.string(), texto: z.string() });

/**
 * El plan a medida (sección 8.5): cómo es el encargo, los ejemplos, el plazo y el botón al alta con `plan=aMedida`. El pago inicial
 * y sus cuotas salen de los precios con los textos de «Planes», no de acá. Es dueña de la página `/a-medida`, con su `seo`.
 */
export const SeccionDeAxsAMedidaSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsAMedida"),
  variante: z.enum(VARIANTES_DE_AXS.axsAMedida),
  titulo: z.string(),
  texto: z.string(),
  etiquetaDelMenu: z.string(),
  seo: SeoDePaginaSchema,
  imagen: MedioOSiluetaSchema,
  puntos: z.array(PuntoDeAMedidaSchema).max(MAXIMO_DE_PUNTOS_A_MEDIDA),
  ejemplos: z.array(EjemploSchema).max(MAXIMO_DE_EJEMPLOS_A_MEDIDA),
  plazo: z.string(),
  textoDelBoton: z.string(),
  textoDelEnlace: z.string(),
  /** El cierre de `/a-medida` (D3): «Contanos qué vendés.». Un contenido guardado antes del campo lo lee nulo. */
  cierre: CierreDePaginaDeAxsSchema.nullable().default(null),
});

/** La sección quieta de decants que acompaña a la grabación: su captura y lo que dice debajo. */
export const CapturaDelLujoSchema = z.object({ imagen: MedioSchema, leyenda: z.string() });

/**
 * El lujo (sección 8.6): una grabación de 10 segundos del giro de un producto de decants, que se reproduce cuando la persona la toca
 * (el video lleva controles y el póster). `textoDelPrecio` lleva `{monto}`, el del extra «Producto nuevo en una sección de lujo». El
 * enlace a la demo y la captura de la sección quieta son opcionales; `captura` llega nula si no hay foto del cliente.
 */
export const SeccionDeAxsLujoSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsLujo"),
  variante: z.enum(VARIANTES_DE_AXS.axsLujo),
  titulo: z.string(),
  texto: z.string(),
  video: VideoSchema,
  poster: MedioOSiluetaSchema,
  textoDelPrecio: z.string(),
  enlaceALaDemo: EnlaceDeAxsSchema.nullable(),
  nota: z.string(),
  textoDelBoton: z.string(),
  detalleDelVideo: z.string(),
  captura: CapturaDelLujoSchema.nullable(),
});

/** El cierre (sección 8.7): el llamado final, sobre la superficie. El botón es el del plan genérico y el secundario, el del a medida. */
export const SeccionDeAxsCierreSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsCierre"),
  variante: z.enum(VARIANTES_DE_AXS.axsCierre),
  titulo: z.string(),
  texto: z.string(),
  textoDelBoton: z.string(),
  textoDelSecundario: z.string(),
});

/**
 * Una muestra de un rubro (sección 8.2, D63): la captura del sitio de muestra con una paleta, de escritorio y de celular. Las dos
 * fotos llegan como foto o silueta, como las demás. Que la paleta sea del molde del rubro y no se repita lo pide el bloque del CMS
 * al publicar, no este esquema: el contrato no se rompe si un molde cambia sus paletas.
 */
export const MuestraDeUnRubroSchema = z.object({
  paleta: ClavePaletaSchema,
  imagen: MedioOSiluetaSchema,
  imagenCelular: MedioOSiluetaSchema,
});

/**
 * Un rubro (sección 8.2): su resumen en el inicio y su página. `lugares` lo pone el armado con el parámetro de lugares de su molde
 * (sección 11): no se escribe en el CMS. La ruta de la página no viaja: la arma el sitio.
 */
export const RubroDeAxsSchema = z.object({
  rubro: z.enum(CLAVES_DE_MOLDE_GENERICO),
  /**
   * El rubro dentro de cuya página se muestra este, en lugar del inicio (molde de comercios, 5.7). Vacío, es un rubro más. Un contenido
   * guardado antes de este campo se lee con `null`: sigue dibujándose como siempre.
   */
  esUnCasoDe: z.enum(CLAVES_DE_MOLDE_GENERICO).nullable().default(null),
  nombre: z.string(),
  frase: z.string(),
  muestras: z.array(MuestraDeUnRubroSchema).max(MAXIMO_DE_MUESTRAS_DE_UN_RUBRO),
  lugares: z.number().int().min(0),
  textoDeLugares: z.string(),
  loQueTrae: z.array(z.string()).max(MAXIMO_DE_LO_QUE_TRAE_UN_RUBRO),
  ejemplos: z.array(EjemploSchema).max(MAXIMO_DE_EJEMPLOS_DE_UN_RUBRO),
  textoDelBoton: z.string(),
  textoDelBotonAMedida: z.string(),
  textoDelEnlace: z.string(),
  seo: SeoDePaginaSchema,
});

/**
 * Los rubros (sección 8.2): uno por molde genérico, cada uno con su resumen en el inicio y su página. `textoDeLasPaletas` es el nombre
 * del grupo de muestras de color (el `<legend>` del muestrario, D63). Es dueña de la sección «Rubros» del menú, no de una página.
 */
export const SeccionDeAxsRubrosSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsRubros"),
  variante: z.enum(VARIANTES_DE_AXS.axsRubros),
  titulo: z.string(),
  texto: z.string(),
  etiquetaDelMenu: z.string(),
  textoDeLasPaletas: z.string(),
  rubros: z.array(RubroDeAxsSchema).max(MAXIMO_DE_RUBROS),
});

/** Lo que incluye un plan, el texto de su botón y a qué plan se refiere. El nombre y la descripción vienen de la lista de precios. */
export const PlanDeAxsSchema = z.object({
  plan: z.enum(CLAVES_DE_PLAN),
  incluye: z.array(z.string()).max(MAXIMO_DE_LO_QUE_INCLUYE_UN_PLAN),
  textoDelBoton: z.string(),
});

/**
 * Los textos que la vidriera escribe junto a un precio (sección 8.4, D39): son la fuente de todo texto de precio de las demás páginas.
 * Cada uno admite las marcas de `MARCAS_DE_AXS`; el sitio las reemplaza por el dato. Los tres últimos son opcionales (D3 del cierre del
 * sitio de Axs): la garantía de debajo de los planes del inicio, con `{plazo}`, el texto de su enlace y la nota de cada extra. Un contenido
 * guardado antes de ellos, o uno que los dejó vacíos, los lee nulos, y el sitio no los dibuja.
 */
export const TextosDePreciosDeAxsSchema = z.object({
  porMes: z.string(),
  porAno: z.string(),
  desde: z.string(),
  ahorroAnual: z.string(),
  conPagoInicial: z.string(),
  pagoInicialDeContado: z.string(),
  sinPagoInicial: z.string(),
  cambioDePrecios: z.string(),
  sinPrecios: z.string(),
  garantia: z.string().nullable().default(null),
  textoDelEnlaceDeLaGarantia: z.string().nullable().default(null),
  notaDeLosExtras: z.string().nullable().default(null),
});

/**
 * Los planes (sección 8.4): uno por clave de `CLAVES_DE_PLAN`, los extras, los textos de precio y el cierre de su página. Es dueña de la
 * página `/planes`.
 */
export const SeccionDeAxsPlanesSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsPlanes"),
  variante: z.enum(VARIANTES_DE_AXS.axsPlanes),
  titulo: z.string(),
  texto: z.string(),
  etiquetaDelMenu: z.string(),
  seo: SeoDePaginaSchema,
  planes: z.array(PlanDeAxsSchema).max(CANTIDAD_DE_PLANES),
  extras: z.object({ titulo: z.string(), texto: z.string() }),
  textos: TextosDePreciosDeAxsSchema,
  textoDelEnlace: z.string(),
  /** El cierre de `/planes` (D3): «Miralo antes de pagar.». Un contenido guardado antes del campo lo lee nulo. */
  cierre: CierreDePaginaDeAxsSchema.nullable().default(null),
});

/** Un apartado de un documento legal: su título (opcional) y su texto plano, donde cada línea en blanco separa un párrafo. */
export const ApartadoLegalSchema = z.object({ titulo: z.string().nullable(), texto: z.string() });

/** Un documento legal: `actualizadoEl` es el día de la última revisión, `AAAA-MM-DD`, y se ve arriba del documento. */
export const DocumentoLegalSchema = z.object({
  documento: z.enum(CLAVES_DE_DOCUMENTO_LEGAL),
  titulo: z.string(),
  actualizadoEl: z.iso.date(),
  apartados: z.array(ApartadoLegalSchema).max(MAXIMO_DE_APARTADOS_LEGALES),
});

/**
 * Los textos legales (sección 8.8): la política de privacidad y el texto del arrepentimiento, uno por clave. Cada uno se dibuja solo en
 * `/legales/<documento>`. El de `arrepentimiento` va debajo del formulario y es opcional para la página (sección 15).
 */
export const SeccionDeAxsLegalesSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsLegales"),
  variante: z.enum(VARIANTES_DE_AXS.axsLegales),
  documentos: z.array(DocumentoLegalSchema).max(CANTIDAD_DE_DOCUMENTOS_LEGALES),
});
