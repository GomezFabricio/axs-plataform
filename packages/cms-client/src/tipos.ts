import type { z } from "zod";
import type { TipoDeSeccion } from "./catalogo/claves";
import type {
  AccionEnlaceSchema,
  AccionSchema,
  AccionSeccionSchema,
  AccionWhatsappSchema,
  BotonSchema,
  EnlaceSchema,
} from "./catalogo/esquemas";
import type {
  PilarDeSabrinaSchema,
  ReelDeSabrinaSchema,
  SeccionDeSabrinaExperienciasSchema,
  SeccionDeSabrinaHeroSchema,
  SeccionDeSabrinaPackSchema,
  SeccionDeSabrinaPilaresSchema,
  SeccionDeSabrinaReelsSchema,
} from "./catalogo/sabrina/esquemas";
import type {
  AjustesSchema,
  ContenidoDeSitioSchema,
  SeccionDeComoTrabajoSchema,
  SeccionDeContactoSchema,
  SeccionDeFaqSchema,
  SeccionDeMarcasSchema,
  SeccionDePropositoSchema,
  SeccionDeSobreMiSchema,
  SeccionDeTestimoniosSchema,
  SeccionSchema,
} from "./contrato";
import type {
  MedioSchema,
  ConfigSitioSchema,
  EscenaHeroSchema,
  SeccionHeroSchema,
  SeccionSobreMiSchema,
  SeccionPropositoSchema,
  PilarSchema,
  SeccionPilaresSchema,
  VideoSchema,
  ReelSchema,
  SeccionReelsSchema,
  SeccionPackSchema,
  PasoTrabajoSchema,
  SeccionComoTrabajoSchema,
  ExperienciaSchema,
  SeccionExperienciasSchema,
  TestimonioSchema,
  SeccionTestimoniosSchema,
  SeccionMarcasSchema,
  ItemFaqSchema,
  SeccionFaqSchema,
  SeccionContactoSchema,
  RedSocialSchema,
  SeccionRedesSchema,
  SitioSabrinaSchema,
} from "./esquemas";

/**
 * Tipos de DTO inferidos de los esquemas Zod. No se editan a mano: si cambia el
 * contrato, se cambia el esquema en esquemas.ts y el tipo se actualiza solo.
 */

export type Medio = z.infer<typeof MedioSchema>;
export type ConfigSitio = z.infer<typeof ConfigSitioSchema>;
export type EscenaHero = z.infer<typeof EscenaHeroSchema>;
export type SeccionHero = z.infer<typeof SeccionHeroSchema>;
export type SeccionSobreMi = z.infer<typeof SeccionSobreMiSchema>;
export type SeccionProposito = z.infer<typeof SeccionPropositoSchema>;
export type Pilar = z.infer<typeof PilarSchema>;
export type SeccionPilares = z.infer<typeof SeccionPilaresSchema>;
export type Video = z.infer<typeof VideoSchema>;
export type Reel = z.infer<typeof ReelSchema>;
export type SeccionReels = z.infer<typeof SeccionReelsSchema>;
export type SeccionPack = z.infer<typeof SeccionPackSchema>;
export type PasoTrabajo = z.infer<typeof PasoTrabajoSchema>;
export type SeccionComoTrabajo = z.infer<typeof SeccionComoTrabajoSchema>;
export type Experiencia = z.infer<typeof ExperienciaSchema>;
export type SeccionExperiencias = z.infer<typeof SeccionExperienciasSchema>;
export type Testimonio = z.infer<typeof TestimonioSchema>;
export type SeccionTestimonios = z.infer<typeof SeccionTestimoniosSchema>;
export type SeccionMarcas = z.infer<typeof SeccionMarcasSchema>;
export type ItemFaq = z.infer<typeof ItemFaqSchema>;
export type SeccionFaq = z.infer<typeof SeccionFaqSchema>;
export type SeccionContacto = z.infer<typeof SeccionContactoSchema>;
export type RedSocial = z.infer<typeof RedSocialSchema>;
export type SeccionRedes = z.infer<typeof SeccionRedesSchema>;
export type SitioSabrina = z.infer<typeof SitioSabrinaSchema>;

/** El contrato de sitios (ver contrato.ts). */
export type ContenidoDeSitio = z.infer<typeof ContenidoDeSitioSchema>;
export type Ajustes = z.infer<typeof AjustesSchema>;
export type Seccion = z.infer<typeof SeccionSchema>;
/** La sección cuyo `tipo` es `T`: `SeccionDe<"faq">` es `SeccionDeFaq`. */
export type SeccionDe<T extends TipoDeSeccion> = Extract<Seccion, { tipo: T }>;

export type Accion = z.infer<typeof AccionSchema>;
export type AccionWhatsapp = z.infer<typeof AccionWhatsappSchema>;
export type AccionEnlace = z.infer<typeof AccionEnlaceSchema>;
export type AccionSeccion = z.infer<typeof AccionSeccionSchema>;
export type Boton = z.infer<typeof BotonSchema>;
export type Enlace = z.infer<typeof EnlaceSchema>;

export type SeccionDeFaq = z.infer<typeof SeccionDeFaqSchema>;
export type SeccionDeTestimonios = z.infer<typeof SeccionDeTestimoniosSchema>;
export type SeccionDeSobreMi = z.infer<typeof SeccionDeSobreMiSchema>;
export type SeccionDeContacto = z.infer<typeof SeccionDeContactoSchema>;
export type SeccionDeMarcas = z.infer<typeof SeccionDeMarcasSchema>;
export type SeccionDeComoTrabajo = z.infer<typeof SeccionDeComoTrabajoSchema>;
export type SeccionDeProposito = z.infer<typeof SeccionDePropositoSchema>;
export type SeccionDeSabrinaHero = z.infer<typeof SeccionDeSabrinaHeroSchema>;
export type PilarDeSabrina = z.infer<typeof PilarDeSabrinaSchema>;
export type SeccionDeSabrinaPilares = z.infer<typeof SeccionDeSabrinaPilaresSchema>;
export type SeccionDeSabrinaExperiencias = z.infer<typeof SeccionDeSabrinaExperienciasSchema>;
export type SeccionDeSabrinaPack = z.infer<typeof SeccionDeSabrinaPackSchema>;
export type ReelDeSabrina = z.infer<typeof ReelDeSabrinaSchema>;
export type SeccionDeSabrinaReels = z.infer<typeof SeccionDeSabrinaReelsSchema>;
