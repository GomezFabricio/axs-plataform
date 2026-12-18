import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { MAXIMO_DE_PERSONAS_INICIAL } from "../collections/Clientas";
import type { Sitio } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";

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
 * Devuelve el id del medio para una imagen del fixture, subiéndola si todavía no existe.
 * Idempotente: identifica el medio por nombre de archivo dentro de los medios de la clienta.
 */
async function asegurarMedio(
  payload: Payload,
  clientaId: string | number,
  imagen: { url: string; textoAlternativo: string },
): Promise<number> {
  const archivo = path.basename(imagen.url);
  const existentes = await payload.find({
    collection: "medios",
    where: { filename: { equals: archivo }, clienta: { equals: Number(clientaId) } },
    limit: 1,
  });
  if (existentes.docs[0]) return existentes.docs[0].id;

  const medio = await payload.create({
    collection: "medios",
    data: { textoAlternativo: imagen.textoAlternativo, clienta: Number(clientaId) },
    filePath: path.join(DIR_PUBLIC_SITIO, imagen.url),
  });
  payload.logger.info(`Medio subido: ${archivo} (id: ${medio.id})`);
  return medio.id;
}

/**
 * Devuelve el id del video de un reel del fixture, subiéndolo si todavía no existe. `nombre` es
 * el título del reel. Idempotente como asegurarMedio: identifica el video por nombre de archivo
 * dentro de los videos de la clienta.
 */
async function asegurarVideo(
  payload: Payload,
  clientaId: string | number,
  video: { url: string },
  nombre: string,
): Promise<number> {
  const archivo = path.basename(video.url);
  const existentes = await payload.find({
    collection: "videos",
    where: { filename: { equals: archivo }, clienta: { equals: Number(clientaId) } },
    limit: 1,
  });
  if (existentes.docs[0]) return existentes.docs[0].id;

  const creado = await payload.create({
    collection: "videos",
    data: { nombre, clienta: Number(clientaId) },
    filePath: path.join(DIR_PUBLIC_SITIO, video.url),
  });
  payload.logger.info(`Video subido: ${archivo} (id: ${creado.id})`);
  return creado.id;
}

/** El dominio de Sabrina: lo toma el cliente si todavía no tiene uno (la `urlDelSitio` del contrato sale de él). */
const DOMINIO_DE_SABRINA = new URL(contenidoDeSabrina.ajustes.urlDelSitio ?? "https://sabrinabaez.com.ar").host;

/** Una foto del contrato: tiene `url` y `textoAlternativo` (solo ellas; el pie y las acciones no). */
function esFoto(valor: object): valor is { url: string; textoAlternativo: string } {
  return typeof (valor as Record<string, unknown>)["url"] === "string" && "textoAlternativo" in valor;
}

/** Un video del contrato: un objeto cuya única clave es `url`. */
function esVideo(valor: object): valor is { url: string } {
  return Object.keys(valor).length === 1 && typeof (valor as Record<string, unknown>)["url"] === "string";
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Lo guardado sin contenido: cada hoja en `null`, con la misma forma (un grupo sigue siendo un grupo). */
function vaciado(guardado: unknown): unknown {
  if (!esObjeto(guardado)) return null;
  return Object.fromEntries(Object.entries(guardado).map(([clave, hijo]) => [clave, vaciado(hijo)]));
}

/**
 * El contrato en la forma en que lo guarda Payload: cada foto y cada video como el id de su archivo en la
 * biblioteca (subiéndolo si falta) y cada lista de textos sueltos como filas `{ texto }`. Un `null` del
 * contrato no se manda (Payload rechaza un grupo en `null`, D69, y un campo vacío se guarda igual si se
 * omite), salvo que `guardado` (lo que ya tiene el sitio en ese lugar) tenga algo: entonces va vacío, con la
 * forma de lo guardado, para que volver a cargar no deje, por ejemplo, una bandera que alguien puso.
 * `nombre` es el título de la sección donde está, que le da nombre al video.
 */
async function enFormaDePayload(payload: Payload, clientaId: number, valor: unknown, nombre: string, guardado?: unknown): Promise<unknown> {
  if (Array.isArray(valor)) {
    const filas: unknown[] = [];
    for (const elemento of valor) {
      filas.push(typeof elemento === "string" ? { texto: elemento } : await enFormaDePayload(payload, clientaId, elemento, nombre));
    }
    return filas;
  }
  if (typeof valor !== "object" || valor === null) return valor;
  if (esFoto(valor)) return asegurarMedio(payload, clientaId, valor);
  if (esVideo(valor)) return asegurarVideo(payload, clientaId, valor, nombre);
  const campos: Record<string, unknown> = {};
  const tituloDeEste = typeof (valor as Record<string, unknown>)["titulo"] === "string" ? String((valor as Record<string, unknown>)["titulo"]) : nombre;
  for (const [clave, hijo] of Object.entries(valor)) {
    const guardadoDelHijo = esObjeto(guardado) ? guardado[clave] : undefined;
    if (hijo === null) {
      if (guardadoDelHijo !== undefined && guardadoDelHijo !== null) campos[clave] = vaciado(guardadoDelHijo);
      continue;
    }
    campos[clave] = await enFormaDePayload(payload, clientaId, hijo, tituloDeEste, guardadoDelHijo);
  }
  return campos;
}

/** El cliente `sabrina`: lo crea si no existe y, si no tiene dominio, le pone el de su sitio. */
async function asegurarClientaSabrina(payload: Payload) {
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
  const ajustesGuardados = (await enFormaDePayload(payload, clienta.id, ajustes, ajustes.nombre, existente)) as Record<string, unknown>;
  const secciones: unknown[] = [];
  for (const { id: _id, tipo, ...resto } of contenidoDeSabrina.secciones) {
    const guardada = (await enFormaDePayload(payload, clienta.id, resto, tipo)) as Record<string, unknown>;
    secciones.push({ blockType: tipo, visible: true, ...guardada });
  }
  const datos = { clienta: clienta.id, molde: "sabrina", ...ajustesGuardados, secciones, _status: "published" };

  const opciones = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;
  if (existente) {
    return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...opciones });
  }
  return payload.create({ collection: "sitios", data: datos as never, ...opciones });
}
