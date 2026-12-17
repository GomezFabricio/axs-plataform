import type { Block } from "payload";
import { TIPOS_DE_SECCION, type TipoDeSeccion } from "@axs/cms-client";
import { BLOQUE_COMO_TRABAJO } from "./comoTrabajo";
import { BLOQUE_CONTACTO } from "./contacto";
import { BLOQUE_FAQ } from "./faq";
import { BLOQUE_MARCAS } from "./marcas";
import { BLOQUE_PROPOSITO } from "./proposito";
import { BLOQUE_SABRINA_EXPERIENCIAS } from "./sabrina/experiencias";
import { BLOQUE_SABRINA_HERO } from "./sabrina/hero";
import { BLOQUE_SABRINA_PACK } from "./sabrina/pack";
import { BLOQUE_SABRINA_PILARES } from "./sabrina/pilares";
import { BLOQUE_SABRINA_REELS } from "./sabrina/reels";
import { BLOQUE_SOBRE_MI } from "./sobreMi";
import { BLOQUE_TESTIMONIOS } from "./testimonios";

const BLOQUE_POR_TIPO: Record<TipoDeSeccion, Block> = {
  faq: BLOQUE_FAQ,
  testimonios: BLOQUE_TESTIMONIOS,
  sobreMi: BLOQUE_SOBRE_MI,
  contacto: BLOQUE_CONTACTO,
  marcas: BLOQUE_MARCAS,
  comoTrabajo: BLOQUE_COMO_TRABAJO,
  proposito: BLOQUE_PROPOSITO,
  sabrinaHero: BLOQUE_SABRINA_HERO,
  sabrinaPilares: BLOQUE_SABRINA_PILARES,
  sabrinaExperiencias: BLOQUE_SABRINA_EXPERIENCIAS,
  sabrinaPack: BLOQUE_SABRINA_PACK,
  sabrinaReels: BLOQUE_SABRINA_REELS,
};

/**
 * Los 12 bloques, en el orden de `TIPOS_DE_SECCION`. Van en `config.blocks` y el campo `secciones`
 * de `sitios` los nombra con `blockReferences`: todos están definidos, pero el panel le ofrece a cada
 * sitio solo los de su molde. Sumar una exclusiva de un molde nuevo es sumar su bloque acá.
 */
export const BLOQUES: Block[] = TIPOS_DE_SECCION.map((tipo) => BLOQUE_POR_TIPO[tipo]);

/** Las claves de los bloques, para `blockReferences`. */
export const SLUGS_DE_BLOQUE: readonly TipoDeSeccion[] = TIPOS_DE_SECCION;
