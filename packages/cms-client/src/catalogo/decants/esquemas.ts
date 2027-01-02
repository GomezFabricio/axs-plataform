import { z } from "zod";
import { MedioOSiluetaSchema, MedioSchema } from "../../esquemas";
import { ProductoSchema } from "../producto";
import { AccionSchema, BotonSchema, PrecioSchema } from "../esquemas";
import { MAXIMO_DE_MEDIDAS } from "../productos";
import { VARIANTES_DE_DECANTS } from "./claves";

/**
 * Los esquemas de las secciones exclusivas del sitio de decants (sección 8 del diseño). Una exclusiva vive en cuatro lugares:
 * su clave (`claves.ts`), este esquema, su bloque de Payload y su componente en el sitio. Ningún componente escribe un texto:
 * todo lo que se lee viene de acá.
 */

/** Cuántos pasos tiene «Cómo pedir» y cuántos perfumes lleva cada combo: son el diseño, no un tope que la clienta mueva. */
export const PASOS_DE_COMO_PEDIR = 3;
export const PERFUMES_DE_UN_COMBO = 3;
/** Cuántos combos entran (de 1 a 4) en la sección. */
export const MAXIMO_DE_COMBOS = 4;

/**
 * La explicación del decant y, si la hay, la foto de la botella con el decant. La foto se dibuja solo en `fotoYExplicacion`: en
 * `definicion` llega nula. Nunca es una foto marcada como ilustrativa (regla de publicación, sección 16 del diseño).
 */
export const MedidaSchema = z.object({ cifra: z.string(), rotulo: z.string() });

export const SeccionDeDecantsQueEsSchema = z.object({
  id: z.string(),
  tipo: z.literal("decantsQueEs"),
  variante: z.enum(VARIANTES_DE_DECANTS.decantsQueEs),
  titulo: z.string(),
  explicacion: z.string(),
  frasco: z.string().nullable(),
  /** Hasta tres cifras con su rótulo («5 ml», «Decant»), en su orden (DP13). Llega siempre: vacía si no hay. */
  medidas: z.array(MedidaSchema).max(MAXIMO_DE_MEDIDAS),
  imagen: MedioOSiluetaSchema,
  leyenda: z.string().nullable(),
  boton: BotonSchema.nullable(),
});

export const PasoDeComoPedirSchema = z.object({ titulo: z.string(), texto: z.string() });

/**
 * Los tres pasos para pedir y, cuando están, los medios de pago y la zona de entrega. Una fila sin su dato no se dibuja. Los
 * rótulos de esas dos filas viajan en `textos`.
 */
export const SeccionDeDecantsComoPedirSchema = z.object({
  id: z.string(),
  tipo: z.literal("decantsComoPedir"),
  variante: z.enum(VARIANTES_DE_DECANTS.decantsComoPedir),
  titulo: z.string(),
  pasos: z.array(PasoDeComoPedirSchema).length(PASOS_DE_COMO_PEDIR),
  mediosDePago: z.string().nullable(),
  zonaDeEntrega: z.string().nullable(),
  textos: z.object({ mediosDePago: z.string(), zonaDeEntrega: z.string() }),
  boton: BotonSchema.nullable(),
});

/**
 * Un combo: tres perfumes del cliente por una ocasión, con su precio (que puede traer promoción) y una foto opcional, nunca marcada
 * como ilustrativa. Llega solo si sus tres perfumes pueden salir (activos, con foto y no de ejemplo en lo público).
 */
export const ComboSchema = z.object({
  nombre: z.string(),
  ocasion: z.string(),
  productos: z.array(ProductoSchema).length(PERFUMES_DE_UN_COMBO),
  precio: PrecioSchema,
  imagen: MedioSchema.nullable(),
});

/**
 * Tres decants por ocasión, para quien regala. Sin ningún combo que entregar la lista llega vacía y la sección no se dibuja (y la
 * vista previa avisa). `mensajeDeConsulta` lleva `{combo}`: es el mensaje que abre el chat de cada combo.
 */
export const SeccionDeDecantsCombosSchema = z.object({
  id: z.string(),
  tipo: z.literal("decantsCombos"),
  variante: z.enum(VARIANTES_DE_DECANTS.decantsCombos),
  titulo: z.string(),
  bajada: z.string().nullable(),
  combos: z.array(ComboSchema).max(MAXIMO_DE_COMBOS),
  accion: AccionSchema,
  mensajeDeConsulta: z.string(),
  textos: z.object({ consultar: z.string() }),
});
