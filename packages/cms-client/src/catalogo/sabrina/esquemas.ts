import { z } from "zod";
import {
  EscenaHeroSchema,
  EtiquetaConIconoSchema,
  ExperienciaSchema,
  MedioSchema,
  VideoSchema,
} from "../../esquemas";
import { AccionEnlaceSchema, BotonSchema, IconoSchema } from "../esquemas";
import { VARIANTES_DE_SABRINA } from "./claves";

/**
 * Los esquemas de las secciones exclusivas del molde de Sabrina. Una exclusiva vive en cuatro
 * lugares: su clave (`claves.ts`), este esquema, su bloque de Payload y su componente en el sitio.
 */

export const SeccionDeSabrinaHeroSchema = z.object({
  id: z.string(),
  tipo: z.literal("sabrinaHero"),
  variante: z.enum(VARIANTES_DE_SABRINA.sabrinaHero),
  botonPrincipal: BotonSchema,
  botonSecundario: BotonSchema,
  escenas: z.array(EscenaHeroSchema).min(1),
});

export const PilarDeSabrinaSchema = z.object({
  icono: IconoSchema,
  titulo: z.string(),
  descripcion: z.string(),
  nota: z.string().nullable(),
  lugar: z.enum(["grande", "compacto", "banda"]),
});

export const SeccionDeSabrinaPilaresSchema = z.object({
  id: z.string(),
  tipo: z.literal("sabrinaPilares"),
  variante: z.enum(VARIANTES_DE_SABRINA.sabrinaPilares),
  titulo: z.string(),
  copete: z.string(),
  pilares: z.array(PilarDeSabrinaSchema),
});

export const SeccionDeSabrinaExperienciasSchema = z.object({
  id: z.string(),
  tipo: z.literal("sabrinaExperiencias"),
  variante: z.enum(VARIANTES_DE_SABRINA.sabrinaExperiencias),
  titulo: z.string(),
  copete: z.string(),
  experiencias: z.array(ExperienciaSchema),
  tituloTambienOrganizo: z.string(),
  tambienOrganizo: z.array(EtiquetaConIconoSchema.extend({ icono: IconoSchema })),
});

export const SeccionDeSabrinaPackSchema = z.object({
  id: z.string(),
  tipo: z.literal("sabrinaPack"),
  variante: z.enum(VARIANTES_DE_SABRINA.sabrinaPack),
  etiqueta: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
  incluye: z.array(z.string()),
  cita: z.string(),
  imagen: MedioSchema,
  boton: BotonSchema.nullable(),
});

export const ReelDeSabrinaSchema = z.object({
  titulo: z.string(),
  descripcion: z.string(),
  video: VideoSchema,
  imagen: MedioSchema,
  accion: AccionEnlaceSchema.nullable(),
});

export const SeccionDeSabrinaReelsSchema = z.object({
  id: z.string(),
  tipo: z.literal("sabrinaReels"),
  variante: z.enum(VARIANTES_DE_SABRINA.sabrinaReels),
  titulo: z.string(),
  copete: z.string(),
  /** El texto del enlace de cada reel que lleva una acción («Ver en Instagram»): uno para todos los reels de la sección. */
  textoDelEnlace: z.string(),
  reels: z.array(ReelDeSabrinaSchema),
});
