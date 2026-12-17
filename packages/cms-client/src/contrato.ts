import { z } from "zod";
import {
  ItemFaqSchema,
  MedioSchema,
  PasoTrabajoSchema,
  TestimonioSchema,
} from "./esquemas";
import {
  AccionSchema,
  AccionWhatsappSchema,
  BotonSchema,
  ClaveEstiloSchema,
  ClavePaletaSchema,
  EnlaceSchema,
  IconoSchema,
  UrlHttpsSchema,
} from "./catalogo/esquemas";
import { VARIANTES } from "./catalogo/claves";
import {
  SeccionDeSabrinaExperienciasSchema,
  SeccionDeSabrinaHeroSchema,
  SeccionDeSabrinaPackSchema,
  SeccionDeSabrinaPilaresSchema,
  SeccionDeSabrinaReelsSchema,
} from "./catalogo/sabrina/esquemas";

/**
 * El contrato de sitios: lo que el CMS sirve en `GET /api/sitios/<slug>/contenido` y lo que un
 * sitio lee. Una lista ordenada de secciones (solo las visibles) con su variante, más los ajustes
 * del sitio. Los tipos se infieren de acá (ver `tipos.ts`). El cliente valida la respuesta contra
 * estos esquemas en el borde, así una variante desconocida falla ahí y no en pantalla.
 */

export const SeccionDeFaqSchema = z.object({
  id: z.string(),
  tipo: z.literal("faq"),
  variante: z.enum(VARIANTES.faq),
  titulo: z.string(),
  items: z.array(ItemFaqSchema),
});

export const SeccionDeTestimoniosSchema = z.object({
  id: z.string(),
  tipo: z.literal("testimonios"),
  variante: z.enum(VARIANTES.testimonios),
  titulo: z.string(),
  testimonios: z.array(TestimonioSchema),
});

export const SeccionDeSobreMiSchema = z.object({
  id: z.string(),
  tipo: z.literal("sobreMi"),
  variante: z.enum(VARIANTES.sobreMi),
  copete: z.string(),
  titulo: z.string(),
  parrafos: z.array(z.string()),
  imagen: MedioSchema,
});

/** El formulario siempre abre el WhatsApp del sitio (DP5): por eso no lleva acción propia. */
export const SeccionDeContactoSchema = z.object({
  id: z.string(),
  tipo: z.literal("contacto"),
  variante: z.enum(VARIANTES.contacto),
  titulo: z.string(),
  descripcion: z.string(),
  formulario: z.object({
    etiquetaNombre: z.string(),
    etiquetaContacto: z.string(),
    etiquetaMensaje: z.string(),
    textoDelBoton: z.string(),
  }),
  confirmacion: z.object({
    titulo: z.string(),
    texto: z.string(),
    textoDelEnlace: z.string(),
  }),
});

export const SeccionDeMarcasSchema = z.object({
  id: z.string(),
  tipo: z.literal("marcas"),
  variante: z.enum(VARIANTES.marcas),
  copete: z.string(),
  marcas: z.array(z.string()),
});

export const SeccionDeComoTrabajoSchema = z.object({
  id: z.string(),
  tipo: z.literal("comoTrabajo"),
  variante: z.enum(VARIANTES.comoTrabajo),
  copete: z.string(),
  titulo: z.string(),
  pasos: z.array(PasoTrabajoSchema),
});

export const SeccionDePropositoSchema = z.object({
  id: z.string(),
  tipo: z.literal("proposito"),
  variante: z.enum(VARIANTES.proposito),
  icono: IconoSchema,
  texto: z.string(),
});

/** Las de catálogo primero y después las exclusivas, como `TIPOS_DE_SECCION`. */
export const SeccionSchema = z.discriminatedUnion("tipo", [
  SeccionDeFaqSchema,
  SeccionDeTestimoniosSchema,
  SeccionDeSobreMiSchema,
  SeccionDeContactoSchema,
  SeccionDeMarcasSchema,
  SeccionDeComoTrabajoSchema,
  SeccionDePropositoSchema,
  SeccionDeSabrinaHeroSchema,
  SeccionDeSabrinaPilaresSchema,
  SeccionDeSabrinaExperienciasSchema,
  SeccionDeSabrinaPackSchema,
  SeccionDeSabrinaReelsSchema,
]);

export const AjustesSchema = z.object({
  nombre: z.string(),
  paleta: ClavePaletaSchema,
  estiloDeAnimacion: ClaveEstiloSchema,
  /**
   * `https://<dominio>` de la clienta, o nulo si todavía no tiene dominio (DP15). Solo una dirección `https://`
   * que el navegador pueda leer: el sitio la pasa a `new URL(...)` (la base de los metadatos).
   */
  urlDelSitio: UrlHttpsSchema.nullable(),
  datosDeContacto: z.object({
    whatsapp: z.string(),
    ubicacion: z.string(),
    localidad: z.string(),
    codigoDePais: z.string(),
  }),
  seo: z.object({
    titulo: z.string(),
    descripcion: z.string(),
    descripcionAlCompartir: z.string().nullable(),
    imagen: MedioSchema.nullable(),
  }),
  /** Nula si no hay bandera o ya venció. */
  bandera: z.object({ texto: z.string(), accion: AccionSchema.nullable() }).nullable(),
  cabecera: z.object({ boton: BotonSchema }),
  pie: z.object({
    nombre: z.string(),
    descripcion: z.string(),
    enlaces: z.array(EnlaceSchema),
    nota: z.string(),
  }),
  /** Solo WhatsApp: el sitio nunca pierde la forma de contacto (DP6). */
  botonFlotante: z.object({ accion: AccionWhatsappSchema }),
});

export const ContenidoDeSitioSchema = z.object({
  slug: z.string(),
  ajustes: AjustesSchema,
  secciones: z.array(SeccionSchema),
  /** Lo que impediría publicar y las secciones que quedaron afuera: solo en la vista previa. */
  avisos: z.array(z.string()).optional(),
});
