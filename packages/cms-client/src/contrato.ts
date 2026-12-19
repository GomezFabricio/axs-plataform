import { z } from "zod";
import {
  ItemFaqSchema,
  MedioOSiluetaSchema,
  MedioSchema,
  PasoTrabajoSchema,
  TestimonioSchema,
} from "./esquemas";
import {
  AccionEnlaceSchema,
  AccionSchema,
  AccionWhatsappSchema,
  BotonSchema,
  ClaveEstiloSchema,
  ClaveMoldeSchema,
  ClavePaletaSchema,
  EnlaceSchema,
  IconoSchema,
  PrecioSchema,
  RedSchema,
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
  imagen: MedioOSiluetaSchema,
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

/*
 * Las seis secciones de catálogo del molde de marca personal (diseño, sección 8). Sus fotos son `MedioOSiluetaSchema`:
 * en la vista previa, una foto que falta llega nula y el sitio dibuja su silueta.
 */

/** La portada genérica: quién es y qué hace, con un botón. La de Sabrina sigue siendo `sabrinaHero`. */
export const SeccionDePortadaSchema = z.object({
  id: z.string(),
  tipo: z.literal("portada"),
  variante: z.enum(VARIANTES.portada),
  copete: z.string().nullable(),
  titulo: z.string(),
  bajada: z.string(),
  botonPrincipal: BotonSchema,
  botonSecundario: BotonSchema.nullable(),
  imagen: MedioOSiluetaSchema,
});

export const FotoDeGaleriaSchema = z.object({ imagen: MedioOSiluetaSchema, leyenda: z.string().nullable() });

/** Su mundo en fotos, con una leyenda opcional debajo de cada una. */
export const SeccionDeGaleriaSchema = z.object({
  id: z.string(),
  tipo: z.literal("galeria"),
  variante: z.enum(VARIANTES.galeria),
  titulo: z.string().nullable(),
  fotos: z.array(FotoDeGaleriaSchema),
});

export const EnlaceDeEnlacesSchema = z.object({ texto: z.string(), icono: IconoSchema, accion: AccionSchema, destacado: z.boolean() });

/** El destino del «link en la bio»: sus redes, su tienda, su último video. A lo sumo uno destacado. */
export const SeccionDeEnlacesSchema = z.object({
  id: z.string(),
  tipo: z.literal("enlaces"),
  variante: z.enum(VARIANTES.enlaces),
  titulo: z.string().nullable(),
  bajada: z.string().nullable(),
  enlaces: z.array(EnlaceDeEnlacesSchema),
});

/** Una cifra se escribe como la dice el creador («12,8 mil»): es texto, no número. */
export const CifraSchema = z.object({ valor: z.string(), etiqueta: z.string(), icono: IconoSchema.nullable() });

/** Los números que una marca pregunta antes de contratar. */
export const SeccionDeCifrasSchema = z.object({
  id: z.string(),
  tipo: z.literal("cifras"),
  variante: z.enum(VARIANTES.cifras),
  titulo: z.string().nullable(),
  cifras: z.array(CifraSchema),
  nota: z.string().nullable(),
});

export const PropuestaSchema = z.object({
  nombre: z.string(),
  descripcion: z.string(),
  incluye: z.array(z.string()),
  precio: PrecioSchema.nullable(),
  destacada: z.boolean(),
  boton: BotonSchema.nullable(),
});

/** Qué le ofrece a una marca y, si quiere, cuánto cuesta. El pack de Sabrina sigue siendo su exclusiva. */
export const SeccionDePropuestasSchema = z.object({
  id: z.string(),
  tipo: z.literal("propuestas"),
  variante: z.enum(VARIANTES.propuestas),
  titulo: z.string(),
  bajada: z.string().nullable(),
  propuestas: z.array(PropuestaSchema),
});

/** Una publicación destacada: su portada, su título y la red donde se ve. Lleva a la publicación, no la reproduce. */
export const PiezaDeContenidoSchema = z.object({ portada: MedioOSiluetaSchema, titulo: z.string(), red: RedSchema, accion: AccionEnlaceSchema });

export const SeccionDeContenidosSchema = z.object({
  id: z.string(),
  tipo: z.literal("contenidos"),
  variante: z.enum(VARIANTES.contenidos),
  titulo: z.string(),
  bajada: z.string().nullable(),
  piezas: z.array(PiezaDeContenidoSchema),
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
  SeccionDePortadaSchema,
  SeccionDeGaleriaSchema,
  SeccionDeEnlacesSchema,
  SeccionDeCifrasSchema,
  SeccionDePropuestasSchema,
  SeccionDeContenidosSchema,
  SeccionDeSabrinaHeroSchema,
  SeccionDeSabrinaPilaresSchema,
  SeccionDeSabrinaExperienciasSchema,
  SeccionDeSabrinaPackSchema,
  SeccionDeSabrinaReelsSchema,
]);

export const AjustesSchema = z.object({
  nombre: z.string(),
  /** El molde del sitio: el que fija Axs al crearlo. Con él el sitio sabe qué tipografía y qué cabecera usar. */
  molde: ClaveMoldeSchema,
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
  /** El logo solo lo dibujan los moldes genéricos; sin logo, la cabecera escribe el nombre (diseño, sección 6). */
  cabecera: z.object({ boton: BotonSchema, logo: MedioSchema.nullable() }),
  pie: z.object({
    nombre: z.string(),
    descripcion: z.string(),
    enlaces: z.array(EnlaceSchema),
    nota: z.string(),
  }),
  /** Solo WhatsApp: el sitio nunca pierde la forma de contacto (DP6). */
  botonFlotante: z.object({ accion: AccionWhatsappSchema }),
  /** Lo que el sitio escribe junto a un precio: «Desde», «A consultar» (D19) y «Hasta el {fecha}». Vacíos en un sitio que no muestra precios. */
  textosDePrecios: z.object({ desde: z.string(), aConsultar: z.string(), promocionHasta: z.string() }),
});

export const ContenidoDeSitioSchema = z.object({
  slug: z.string(),
  ajustes: AjustesSchema,
  secciones: z.array(SeccionSchema),
  /** Lo que impediría publicar y las secciones que quedaron afuera: solo en la vista previa. */
  avisos: z.array(z.string()).optional(),
});
