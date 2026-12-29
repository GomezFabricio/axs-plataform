import type { Block } from "payload";
import { TIPOS_DE_SECCION, type SeccionDe, type TipoDeSeccion } from "@axs/cms-client";
import type {
  AxsAMedida,
  AxsCierre,
  AxsLegales,
  AxsLujo,
  AxsPanel,
  AxsPlanes,
  AxsPortada,
  AxsRubros,
  Catalogo,
  Cifras,
  ComoTrabajo,
  Contacto,
  Contenidos,
  DecantsComoPedir,
  DecantsCombos,
  DecantsQueEs,
  Destacados,
  Enlaces,
  Faq,
  Galeria,
  Local,
  Marcas,
  PasarelaDeProductos,
  Portada,
  ProductoEstrella,
  Promociones,
  Proposito,
  Propuestas,
  SabrinaExperiencias,
  SabrinaHero,
  SabrinaPack,
  SabrinaPilares,
  SabrinaReels,
  SobreMi,
  Testimonios,
} from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
import { BLOQUE_AXS_A_MEDIDA, aContratoAxsAMedida } from "./axs/aMedida";
import { BLOQUE_AXS_CIERRE, aContratoAxsCierre } from "./axs/cierre";
import { BLOQUE_AXS_LEGALES, aContratoAxsLegales } from "./axs/legales";
import { BLOQUE_AXS_LUJO, aContratoAxsLujo } from "./axs/lujo";
import { BLOQUE_AXS_PANEL, aContratoAxsPanel } from "./axs/panel";
import { BLOQUE_AXS_PLANES, aContratoAxsPlanes } from "./axs/planes";
import { BLOQUE_AXS_PORTADA, aContratoAxsPortada } from "./axs/portada";
import { BLOQUE_AXS_RUBROS, aContratoAxsRubros } from "./axs/rubros";
import { BLOQUE_CATALOGO, aContratoCatalogo } from "./catalogo";
import { BLOQUE_CIFRAS, aContratoCifras } from "./cifras";
import { BLOQUE_COMO_TRABAJO, aContratoComoTrabajo } from "./comoTrabajo";
import { BLOQUE_CONTACTO, aContratoContacto } from "./contacto";
import { BLOQUE_CONTENIDOS, aContratoContenidos } from "./contenidos";
import { BLOQUE_DECANTS_COMO_PEDIR, aContratoDecantsComoPedir } from "./decants/comoPedir";
import { BLOQUE_DECANTS_COMBOS, aContratoDecantsCombos } from "./decants/combos";
import { BLOQUE_DECANTS_QUE_ES, aContratoDecantsQueEs } from "./decants/queEs";
import { BLOQUE_DESTACADOS, aContratoDestacados } from "./destacados";
import { BLOQUE_ENLACES, aContratoEnlaces } from "./enlaces";
import { BLOQUE_FAQ, aContratoFaq } from "./faq";
import { BLOQUE_GALERIA, aContratoGaleria } from "./galeria";
import { BLOQUE_LOCAL, aContratoLocal } from "./local";
import { BLOQUE_PASARELA_DE_PRODUCTOS, aContratoPasarelaDeProductos } from "./lujo/pasarelaDeProductos";
import { BLOQUE_PRODUCTO_ESTRELLA, aContratoProductoEstrella } from "./lujo/productoEstrella";
import { BLOQUE_MARCAS, aContratoMarcas } from "./marcas";
import { BLOQUE_PORTADA, aContratoPortada } from "./portada";
import { BLOQUE_PROMOCIONES, aContratoPromociones } from "./promociones";
import { BLOQUE_PROPOSITO, aContratoProposito } from "./proposito";
import { BLOQUE_PROPUESTAS, aContratoPropuestas } from "./propuestas";
import { BLOQUE_SABRINA_EXPERIENCIAS, aContratoSabrinaExperiencias } from "./sabrina/experiencias";
import { BLOQUE_SABRINA_HERO, aContratoSabrinaHero } from "./sabrina/hero";
import { BLOQUE_SABRINA_PACK, aContratoSabrinaPack } from "./sabrina/pack";
import { BLOQUE_SABRINA_PILARES, aContratoSabrinaPilares } from "./sabrina/pilares";
import { BLOQUE_SABRINA_REELS, aContratoSabrinaReels } from "./sabrina/reels";
import { BLOQUE_SOBRE_MI, aContratoSobreMi } from "./sobreMi";
import { BLOQUE_TESTIMONIOS, aContratoTestimonios } from "./testimonios";

const BLOQUE_POR_TIPO: Record<TipoDeSeccion, Block> = {
  faq: BLOQUE_FAQ,
  testimonios: BLOQUE_TESTIMONIOS,
  sobreMi: BLOQUE_SOBRE_MI,
  contacto: BLOQUE_CONTACTO,
  marcas: BLOQUE_MARCAS,
  comoTrabajo: BLOQUE_COMO_TRABAJO,
  proposito: BLOQUE_PROPOSITO,
  portada: BLOQUE_PORTADA,
  galeria: BLOQUE_GALERIA,
  enlaces: BLOQUE_ENLACES,
  cifras: BLOQUE_CIFRAS,
  propuestas: BLOQUE_PROPUESTAS,
  contenidos: BLOQUE_CONTENIDOS,
  catalogo: BLOQUE_CATALOGO,
  destacados: BLOQUE_DESTACADOS,
  promociones: BLOQUE_PROMOCIONES,
  local: BLOQUE_LOCAL,
  sabrinaHero: BLOQUE_SABRINA_HERO,
  sabrinaPilares: BLOQUE_SABRINA_PILARES,
  sabrinaExperiencias: BLOQUE_SABRINA_EXPERIENCIAS,
  sabrinaPack: BLOQUE_SABRINA_PACK,
  sabrinaReels: BLOQUE_SABRINA_REELS,
  decantsQueEs: BLOQUE_DECANTS_QUE_ES,
  decantsComoPedir: BLOQUE_DECANTS_COMO_PEDIR,
  decantsCombos: BLOQUE_DECANTS_COMBOS,
  axsPortada: BLOQUE_AXS_PORTADA,
  axsRubros: BLOQUE_AXS_RUBROS,
  axsPanel: BLOQUE_AXS_PANEL,
  axsPlanes: BLOQUE_AXS_PLANES,
  axsAMedida: BLOQUE_AXS_A_MEDIDA,
  axsLujo: BLOQUE_AXS_LUJO,
  axsCierre: BLOQUE_AXS_CIERRE,
  axsLegales: BLOQUE_AXS_LEGALES,
  pasarelaDeProductos: BLOQUE_PASARELA_DE_PRODUCTOS,
  productoEstrella: BLOQUE_PRODUCTO_ESTRELLA,
};

/**
 * Los 35 bloques, en el orden de `TIPOS_DE_SECCION`. Van en `config.blocks` y el campo `secciones`
 * de `sitios` los nombra con `blockReferences`: todos están definidos, pero el panel le ofrece a cada
 * sitio solo los de su molde. Sumar una exclusiva de un molde nuevo es sumar su bloque acá.
 */
export const BLOQUES: Block[] = TIPOS_DE_SECCION.map((tipo) => BLOQUE_POR_TIPO[tipo]);

/** Las claves de los bloques, para `blockReferences`. */
export const SLUGS_DE_BLOQUE: readonly TipoDeSeccion[] = TIPOS_DE_SECCION;

/**
 * Pasa un bloque guardado a su sección del contrato, uno por tipo. Reciben `unknown` porque quien
 * arma el contenido elige el mapeador por `blockType`: cada uno sabe cuál es la forma de su bloque.
 * Sumar una exclusiva de un molde nuevo es sumar su mapeador acá, junto a su bloque.
 */
export const MAPEADORES: {
  [T in TipoDeSeccion]: (bloque: unknown, contexto: ContextoDeArmado) => SeccionDe<T>;
} = {
  faq: (bloque, contexto) => aContratoFaq(bloque as Faq, contexto),
  testimonios: (bloque, contexto) => aContratoTestimonios(bloque as Testimonios, contexto),
  sobreMi: (bloque, contexto) => aContratoSobreMi(bloque as SobreMi, contexto),
  contacto: (bloque, contexto) => aContratoContacto(bloque as Contacto, contexto),
  marcas: (bloque, contexto) => aContratoMarcas(bloque as Marcas, contexto),
  comoTrabajo: (bloque, contexto) => aContratoComoTrabajo(bloque as ComoTrabajo, contexto),
  proposito: (bloque, contexto) => aContratoProposito(bloque as Proposito, contexto),
  portada: (bloque, contexto) => aContratoPortada(bloque as Portada, contexto),
  galeria: (bloque, contexto) => aContratoGaleria(bloque as Galeria, contexto),
  enlaces: (bloque, contexto) => aContratoEnlaces(bloque as Enlaces, contexto),
  cifras: (bloque, contexto) => aContratoCifras(bloque as Cifras, contexto),
  propuestas: (bloque, contexto) => aContratoPropuestas(bloque as Propuestas, contexto),
  contenidos: (bloque, contexto) => aContratoContenidos(bloque as Contenidos, contexto),
  catalogo: (bloque, contexto) => aContratoCatalogo(bloque as Catalogo, contexto),
  destacados: (bloque, contexto) => aContratoDestacados(bloque as Destacados, contexto),
  promociones: (bloque, contexto) => aContratoPromociones(bloque as Promociones, contexto),
  local: (bloque, contexto) => aContratoLocal(bloque as Local, contexto),
  sabrinaHero: (bloque, contexto) => aContratoSabrinaHero(bloque as SabrinaHero, contexto),
  sabrinaPilares: (bloque, contexto) => aContratoSabrinaPilares(bloque as SabrinaPilares, contexto),
  sabrinaExperiencias: (bloque, contexto) => aContratoSabrinaExperiencias(bloque as SabrinaExperiencias, contexto),
  sabrinaPack: (bloque, contexto) => aContratoSabrinaPack(bloque as SabrinaPack, contexto),
  sabrinaReels: (bloque, contexto) => aContratoSabrinaReels(bloque as SabrinaReels, contexto),
  decantsQueEs: (bloque, contexto) => aContratoDecantsQueEs(bloque as DecantsQueEs, contexto),
  decantsComoPedir: (bloque, contexto) => aContratoDecantsComoPedir(bloque as DecantsComoPedir, contexto),
  decantsCombos: (bloque, contexto) => aContratoDecantsCombos(bloque as DecantsCombos, contexto),
  axsPortada: (bloque, contexto) => aContratoAxsPortada(bloque as AxsPortada, contexto),
  axsRubros: (bloque, contexto) => aContratoAxsRubros(bloque as AxsRubros, contexto),
  axsPanel: (bloque, contexto) => aContratoAxsPanel(bloque as AxsPanel, contexto),
  axsPlanes: (bloque, contexto) => aContratoAxsPlanes(bloque as AxsPlanes, contexto),
  axsAMedida: (bloque, contexto) => aContratoAxsAMedida(bloque as AxsAMedida, contexto),
  axsLujo: (bloque, contexto) => aContratoAxsLujo(bloque as AxsLujo, contexto),
  axsCierre: (bloque, contexto) => aContratoAxsCierre(bloque as AxsCierre, contexto),
  axsLegales: (bloque, contexto) => aContratoAxsLegales(bloque as AxsLegales, contexto),
  pasarelaDeProductos: (bloque, contexto) => aContratoPasarelaDeProductos(bloque as PasarelaDeProductos, contexto),
  productoEstrella: (bloque, contexto) => aContratoProductoEstrella(bloque as ProductoEstrella, contexto),
};
