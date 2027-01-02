import { z } from "zod";

/**
 * Los esquemas Zod de los elementos que se repiten dentro de las secciones: una foto, un video, una
 * pregunta, un testimonio. El contrato de sitios (`contrato.ts` y `catalogo/`) los reusa (DP3).
 * Los tipos TypeScript se infieren de acá (ver tipos.ts), una sola fuente de verdad.
 */

export const MedioSchema = z.object({
  url: z.string(),
  textoAlternativo: z.string(),
  ancho: z.number().int().positive().optional(),
  alto: z.number().int().positive().optional(),
});

/**
 * La foto de una sección de catálogo: un medio o `null`, que el sitio dibuja como silueta (diseño, sección 6). Solo la
 * vista previa la arma nula (`aMedioOSilueta` del CMS, DP11): lo publicado trae siempre un medio. Las exclusivas de
 * Sabrina siguen con `MedioSchema`.
 */
export const MedioOSiluetaSchema = MedioSchema.nullable();

export const EscenaHeroSchema = z.object({
  etiqueta: z.string(),
  titulo: z.string(),
  copete: z.string(),
  imagen: MedioSchema,
});

/** Un video del sitio: solo su dirección. La foto que lo representa va aparte, como `imagen`. */
export const VideoSchema = z.object({ url: z.string() });

export const PasoTrabajoSchema = z.object({
  numero: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
});

export const ExperienciaSchema = z.object({
  titulo: z.string(),
  descripcion: z.string(),
  imagen: MedioSchema,
});

export const EtiquetaConIconoSchema = z.object({
  icono: z.string(),
  texto: z.string(),
});

export const TestimonioSchema = z.object({
  cita: z.string(),
  nombre: z.string(),
  rol: z.string(),
  destacado: z.boolean().default(false),
});

export const ItemFaqSchema = z.object({
  pregunta: z.string(),
  respuesta: z.string(),
});
