import { z } from "zod";
import { MedioOSiluetaSchema, MedioSchema, VideoSchema } from "../../esquemas";
import { UrlHttpsSchema } from "../esquemas";
import { DESTINOS_DEL_ENLACE_SECUNDARIO, VARIANTES_DE_AXS } from "./claves";

/**
 * Los esquemas de las secciones exclusivas del sitio de Axs (sección 8 del diseño del sitio de Axs). Una exclusiva vive en cuatro
 * lugares: su clave (`claves.ts`), este esquema, su bloque de Payload y su componente en el sitio. Ningún componente escribe un texto:
 * todo lo que se lee viene de acá. La tarea 3 trae la portada, el panel, a medida, el lujo y el cierre, y el ejemplo que comparten; la
 * tarea 4 suma rubros, planes y legales.
 *
 * Una foto obligatoria llega como `MedioOSiluetaSchema`: lo publicado trae siempre un medio, y solo la vista previa la arma nula (el
 * sitio dibuja su silueta, como las fotos de catálogo). Los topes de cada lista son el diseño, los mismos de los bloques del CMS.
 */

/** Cuántas capturas del panel entran (de 2 a 4: el mínimo lo pide la regla de publicación y el máximo, el bloque y este esquema). */
export const MINIMO_DE_CAPTURAS_DEL_PANEL = 2;
export const MAXIMO_DE_CAPTURAS_DEL_PANEL = 4;
/** Cuántos puntos tiene «A medida» (de 3 a 5) y cuántos ejemplos (de 1 a 2). */
export const MINIMO_DE_PUNTOS_A_MEDIDA = 3;
export const MAXIMO_DE_PUNTOS_A_MEDIDA = 5;
export const MINIMO_DE_EJEMPLOS_A_MEDIDA = 1;
export const MAXIMO_DE_EJEMPLOS_A_MEDIDA = 2;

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

/** El panel (sección 8.3): de 2 a 4 capturas, la primera grande y las otras más chicas. */
export const SeccionDeAxsPanelSchema = z.object({
  id: z.string(),
  tipo: z.literal("axsPanel"),
  variante: z.enum(VARIANTES_DE_AXS.axsPanel),
  titulo: z.string(),
  texto: z.string(),
  capturas: z.array(CapturaDelPanelSchema).max(MAXIMO_DE_CAPTURAS_DEL_PANEL),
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
