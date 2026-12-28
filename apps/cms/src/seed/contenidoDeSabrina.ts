import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { MAXIMO_DE_PERSONAS_INICIAL } from "../collections/Clientas";
import { asegurarCortesia } from "../cobros/servicios/cortesia";
import type { Sitio } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";
import { enFormaDePayload, esFoto, type ArchivoDelContrato } from "../secciones/formaDePayload";

/**
 * La carga del sitio de Sabrina en la colección `sitios`, desde el contenido de referencia del contrato
 * nuevo (`contenidoDeSabrina`, en `@axs/cms-client/fixtures`). La usan los tests y la carga inicial
 * (`cms:seed`, desde la tarea 19). Corre como el actor de sistema: crea o actualiza el sitio publicado.
 *
 * Idempotente: volver a correrla sube cada archivo una sola vez (`asegurarMedio` y `asegurarVideo`
 * buscan por nombre dentro de los archivos del cliente) y deja el mismo sitio, no uno nuevo.
 */

/** Carpeta public/ del sitio: las rutas de imagen y de video del fixture (/assets/...) son relativas a ella. */
const DIR_PUBLIC_SITIO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../sites/influencers/sabrina/public",
);

/**
 * A dónde sube una carga los archivos de un contenido de referencia: el cliente dueño y la carpeta de la que salen (las
 * rutas del fixture, `/assets/...` o `/muestrario/...`, son relativas a ella). La comparten la carga de Sabrina y la de los
 * sitios de muestra (`seed/muestra.ts`, D49).
 */
export interface DestinoDeLaCarga {
  payload: Payload;
  clientaId: number;
  carpeta: string;
}

/**
 * Devuelve el id del medio para una imagen del fixture, subiéndola si todavía no existe.
 * Idempotente: identifica el medio por nombre de archivo dentro de los medios de la clienta.
 */
export async function asegurarMedio(destino: DestinoDeLaCarga, imagen: { url: string; textoAlternativo: string }): Promise<number> {
  const { payload, clientaId, carpeta } = destino;
  const archivo = path.basename(imagen.url);
  const existentes = await payload.find({
    collection: "medios",
    where: { filename: { equals: archivo }, clienta: { equals: clientaId } },
    limit: 1,
  });
  if (existentes.docs[0]) return existentes.docs[0].id;

  const medio = await payload.create({
    collection: "medios",
    data: { textoAlternativo: imagen.textoAlternativo, clienta: clientaId },
    filePath: path.join(carpeta, imagen.url),
  });
  payload.logger.info(`Medio subido: ${archivo} (id: ${medio.id})`);
  return medio.id;
}

/**
 * Devuelve el id del video de un reel del fixture, subiéndolo si todavía no existe. `nombre` es
 * el título del reel. Idempotente como asegurarMedio: identifica el video por nombre de archivo
 * dentro de los videos de la clienta.
 */
async function asegurarVideo(destino: DestinoDeLaCarga, video: { url: string }, nombre: string): Promise<number> {
  const { payload, clientaId, carpeta } = destino;
  const archivo = path.basename(video.url);
  const existentes = await payload.find({
    collection: "videos",
    where: { filename: { equals: archivo }, clienta: { equals: clientaId } },
    limit: 1,
  });
  if (existentes.docs[0]) return existentes.docs[0].id;

  const creado = await payload.create({
    collection: "videos",
    data: { nombre, clienta: clientaId },
    filePath: path.join(carpeta, video.url),
  });
  payload.logger.info(`Video subido: ${archivo} (id: ${creado.id})`);
  return creado.id;
}

/**
 * Cómo sube una carga cada foto y cada video que encuentra `enFormaDePayload` (`secciones/formaDePayload.ts`): el id del
 * archivo en la biblioteca del cliente, subiéndolo si falta.
 */
export function subirArchivosA(destino: DestinoDeLaCarga): (archivo: ArchivoDelContrato, nombre: string) => Promise<number> {
  return (archivo, nombre) => (esFoto(archivo) ? asegurarMedio(destino, archivo) : asegurarVideo(destino, archivo, nombre));
}

/** El dominio de Sabrina: lo toma el cliente si todavía no tiene uno (la `urlDelSitio` del contrato sale de él). */
const DOMINIO_DE_SABRINA = new URL(contenidoDeSabrina.ajustes.urlDelSitio ?? "https://sabrinabaez.com.ar").host;

/** El cliente `sabrina` con su cortesía (M8 del preflight de cobros). */
async function asegurarClientaSabrina(payload: Payload) {
  const clienta = await crearOEncontrarAClientaSabrina(payload);
  // Sabrina "no es una venta" (modelo de negocio, sección 1): su sitio es a medida y no se cobra. El sitio todavía no existe, así que el plan va explícito.
  await asegurarCortesia(payload, clienta.id, "Sabrina no es una venta: su sitio es el ejemplo del plan a medida", { plan: "aMedida" });
  return clienta;
}

/** El cliente `sabrina`: lo crea si no existe y, si no tiene dominio, le pone el de su sitio. */
async function crearOEncontrarAClientaSabrina(payload: Payload) {
  const existentes = await payload.find({
    collection: "clientas",
    where: { slug: { equals: contenidoDeSabrina.slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const existente = existentes.docs[0];
  if (!existente) {
    return payload.create({
      collection: "clientas",
      data: {
        nombre: contenidoDeSabrina.ajustes.nombre,
        slug: contenidoDeSabrina.slug,
        dominio: DOMINIO_DE_SABRINA,
        estaActiva: true,
        maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL,
      },
      overrideAccess: true,
    });
  }
  if (existente.dominio) return existente;
  return payload.update({
    collection: "clientas",
    id: existente.id,
    data: { dominio: DOMINIO_DE_SABRINA },
    overrideAccess: true,
  });
}

/**
 * Sube las fotos y los videos del contenido de referencia y deja el sitio de Sabrina publicado, como el
 * actor de sistema. Devuelve el sitio guardado.
 */
export async function cargarContenidoDeSabrina(payload: Payload): Promise<Sitio> {
  const clienta = await asegurarClientaSabrina(payload);
  const existentes = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta.id } },
    limit: 1,
    depth: 0,
    // El último borrador: es lo que Payload toma como lo guardado al escribir encima.
    draft: true,
    overrideAccess: true,
  });
  const existente = existentes.docs[0];

  // `urlDelSitio` sale del dominio del cliente y no es un campo del sitio; las secciones pierden su `id` (Payload
  // les pone el suyo) y pasan a la forma de los bloques: su tipo es `blockType` y todas quedan visibles. Las
  // secciones se escriben enteras (filas nuevas), así que solo los ajustes miran lo que el sitio ya tenía.
  // `molde` tampoco: es parte de la identidad del documento y se escribe abajo, como siempre.
  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = contenidoDeSabrina.ajustes;
  const archivo = subirArchivosA({ payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_SITIO });
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo, nombre: ajustes.nombre, guardado: existente })) as Record<string, unknown>;
  const secciones: unknown[] = [];
  for (const { id: _id, tipo, ...resto } of contenidoDeSabrina.secciones) {
    const guardada = (await enFormaDePayload(resto, { archivo, nombre: tipo })) as Record<string, unknown>;
    secciones.push({ blockType: tipo, visible: true, ...guardada });
  }
  const datos = { clienta: clienta.id, molde: "sabrina", ...ajustesGuardados, secciones, _status: "published" };

  const opciones = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;
  if (existente) {
    return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...opciones });
  }
  return payload.create({ collection: "sitios", data: datos as never, ...opciones });
}
