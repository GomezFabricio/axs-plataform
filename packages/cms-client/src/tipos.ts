import type { z } from "zod";
import type { TipoDeSeccion } from "./catalogo/claves";
import type {
  AccionEnlaceSchema,
  AccionSchema,
  AccionSeccionSchema,
  AccionWhatsappSchema,
  BotonSchema,
  EnlaceSchema,
  PrecioSchema,
} from "./catalogo/esquemas";
import type {
  ApartadoLegalSchema,
  CapturaDelLujoSchema,
  CapturaDelPanelSchema,
  CierreDePaginaDeAxsSchema,
  DocumentoLegalSchema,
  EjemploSchema,
  EnlaceDeAxsSchema,
  MuestraDeUnRubroSchema,
  PlanDeAxsSchema,
  PuntoDeAMedidaSchema,
  RubroDeAxsSchema,
  SeccionDeAxsAMedidaSchema,
  SeccionDeAxsCierreSchema,
  SeccionDeAxsLegalesSchema,
  SeccionDeAxsLujoSchema,
  SeccionDeAxsPanelSchema,
  SeccionDeAxsPlanesSchema,
  SeccionDeAxsPortadaSchema,
  SeccionDeAxsRubrosSchema,
  SeoDePaginaSchema,
  TextosDePreciosDeAxsSchema,
} from "./catalogo/axs/esquemas";
import type {
  ComboSchema,
  PasoDeComoPedirSchema,
  SeccionDeDecantsComoPedirSchema,
  SeccionDeDecantsCombosSchema,
  SeccionDeDecantsQueEsSchema,
} from "./catalogo/decants/esquemas";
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
  CifraSchema,
  ContenidoDeSitioSchema,
  DiapositivaSchema,
  EnlaceDeEnlacesSchema,
  FotoDeGaleriaSchema,
  HorarioSchema,
  MomentoSchema,
  PiezaDeContenidoSchema,
  ProductoSchema,
  PropuestaSchema,
  SeccionDeCatalogoSchema,
  SeccionDeCifrasSchema,
  SeccionDeComoTrabajoSchema,
  SeccionDeContactoSchema,
  SeccionDeContenidosSchema,
  SeccionDeDestacadosSchema,
  SeccionDeEnlacesSchema,
  SeccionDeFaqSchema,
  SeccionDeGaleriaSchema,
  SeccionDeLocalSchema,
  SeccionDeMarcasSchema,
  SeccionDePasarelaDeProductosSchema,
  SeccionDePortadaSchema,
  SeccionDeProductoEstrellaSchema,
  SeccionDePromocionesSchema,
  SeccionDePropositoSchema,
  SeccionDePropuestasSchema,
  SeccionDeSobreMiSchema,
  SeccionDeTestimoniosSchema,
  SeccionSchema,
} from "./contrato";
import type {
  MedioSchema,
  EscenaHeroSchema,
  VideoSchema,
  PasoTrabajoSchema,
  ExperienciaSchema,
  TestimonioSchema,
  ItemFaqSchema,
} from "./esquemas";

/**
 * Tipos de DTO inferidos de los esquemas Zod. No se editan a mano: si cambia el
 * contrato, se cambia el esquema y el tipo se actualiza solo.
 */

export type Medio = z.infer<typeof MedioSchema>;
export type EscenaHero = z.infer<typeof EscenaHeroSchema>;
export type Video = z.infer<typeof VideoSchema>;
export type PasoTrabajo = z.infer<typeof PasoTrabajoSchema>;
export type Experiencia = z.infer<typeof ExperienciaSchema>;
export type Testimonio = z.infer<typeof TestimonioSchema>;
export type ItemFaq = z.infer<typeof ItemFaqSchema>;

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
export type Precio = z.infer<typeof PrecioSchema>;

export type SeccionDeFaq = z.infer<typeof SeccionDeFaqSchema>;
export type SeccionDeTestimonios = z.infer<typeof SeccionDeTestimoniosSchema>;
export type SeccionDeSobreMi = z.infer<typeof SeccionDeSobreMiSchema>;
export type SeccionDeContacto = z.infer<typeof SeccionDeContactoSchema>;
export type SeccionDeMarcas = z.infer<typeof SeccionDeMarcasSchema>;
export type SeccionDeComoTrabajo = z.infer<typeof SeccionDeComoTrabajoSchema>;
export type SeccionDeProposito = z.infer<typeof SeccionDePropositoSchema>;
export type SeccionDePortada = z.infer<typeof SeccionDePortadaSchema>;
export type FotoDeGaleria = z.infer<typeof FotoDeGaleriaSchema>;
export type SeccionDeGaleria = z.infer<typeof SeccionDeGaleriaSchema>;
export type EnlaceDeEnlaces = z.infer<typeof EnlaceDeEnlacesSchema>;
export type SeccionDeEnlaces = z.infer<typeof SeccionDeEnlacesSchema>;
export type Cifra = z.infer<typeof CifraSchema>;
export type SeccionDeCifras = z.infer<typeof SeccionDeCifrasSchema>;
export type Propuesta = z.infer<typeof PropuestaSchema>;
export type SeccionDePropuestas = z.infer<typeof SeccionDePropuestasSchema>;
export type PiezaDeContenido = z.infer<typeof PiezaDeContenidoSchema>;
export type SeccionDeContenidos = z.infer<typeof SeccionDeContenidosSchema>;
/** Un producto armado para el sitio. El CMS tiene otro `Producto` (el de Payload): quien use los dos les pone un alias. */
export type Producto = z.infer<typeof ProductoSchema>;
export type SeccionDeCatalogo = z.infer<typeof SeccionDeCatalogoSchema>;
export type SeccionDeDestacados = z.infer<typeof SeccionDeDestacadosSchema>;
export type SeccionDePromociones = z.infer<typeof SeccionDePromocionesSchema>;
export type Horario = z.infer<typeof HorarioSchema>;
export type SeccionDeLocal = z.infer<typeof SeccionDeLocalSchema>;
export type Diapositiva = z.infer<typeof DiapositivaSchema>;
export type SeccionDePasarelaDeProductos = z.infer<typeof SeccionDePasarelaDeProductosSchema>;
export type Momento = z.infer<typeof MomentoSchema>;
export type SeccionDeProductoEstrella = z.infer<typeof SeccionDeProductoEstrellaSchema>;
export type SeccionDeSabrinaHero = z.infer<typeof SeccionDeSabrinaHeroSchema>;
export type PilarDeSabrina = z.infer<typeof PilarDeSabrinaSchema>;
export type SeccionDeSabrinaPilares = z.infer<typeof SeccionDeSabrinaPilaresSchema>;
export type SeccionDeSabrinaExperiencias = z.infer<typeof SeccionDeSabrinaExperienciasSchema>;
export type SeccionDeSabrinaPack = z.infer<typeof SeccionDeSabrinaPackSchema>;
export type ReelDeSabrina = z.infer<typeof ReelDeSabrinaSchema>;
export type SeccionDeSabrinaReels = z.infer<typeof SeccionDeSabrinaReelsSchema>;
export type SeccionDeDecantsQueEs = z.infer<typeof SeccionDeDecantsQueEsSchema>;
export type PasoDeComoPedir = z.infer<typeof PasoDeComoPedirSchema>;
export type SeccionDeDecantsComoPedir = z.infer<typeof SeccionDeDecantsComoPedirSchema>;
export type Combo = z.infer<typeof ComboSchema>;
export type SeccionDeDecantsCombos = z.infer<typeof SeccionDeDecantsCombosSchema>;
export type EnlaceDeAxs = z.infer<typeof EnlaceDeAxsSchema>;
export type Ejemplo = z.infer<typeof EjemploSchema>;
export type SeoDePagina = z.infer<typeof SeoDePaginaSchema>;
export type SeccionDeAxsPortada = z.infer<typeof SeccionDeAxsPortadaSchema>;
export type CapturaDelPanel = z.infer<typeof CapturaDelPanelSchema>;
export type SeccionDeAxsPanel = z.infer<typeof SeccionDeAxsPanelSchema>;
export type PuntoDeAMedida = z.infer<typeof PuntoDeAMedidaSchema>;
export type SeccionDeAxsAMedida = z.infer<typeof SeccionDeAxsAMedidaSchema>;
export type CapturaDelLujo = z.infer<typeof CapturaDelLujoSchema>;
export type SeccionDeAxsLujo = z.infer<typeof SeccionDeAxsLujoSchema>;
export type SeccionDeAxsCierre = z.infer<typeof SeccionDeAxsCierreSchema>;
export type CierreDePaginaDeAxs = z.infer<typeof CierreDePaginaDeAxsSchema>;
export type MuestraDeUnRubro = z.infer<typeof MuestraDeUnRubroSchema>;
export type RubroDeAxs = z.infer<typeof RubroDeAxsSchema>;
export type SeccionDeAxsRubros = z.infer<typeof SeccionDeAxsRubrosSchema>;
export type PlanDeAxs = z.infer<typeof PlanDeAxsSchema>;
export type TextosDePreciosDeAxs = z.infer<typeof TextosDePreciosDeAxsSchema>;
export type SeccionDeAxsPlanes = z.infer<typeof SeccionDeAxsPlanesSchema>;
export type ApartadoLegal = z.infer<typeof ApartadoLegalSchema>;
export type DocumentoLegal = z.infer<typeof DocumentoLegalSchema>;
export type SeccionDeAxsLegales = z.infer<typeof SeccionDeAxsLegalesSchema>;
