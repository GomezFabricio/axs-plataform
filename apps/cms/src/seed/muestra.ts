import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { PLANTILLA_MARCA_PERSONAL, type ContenidoDeSitio } from "@axs/cms-client";
import { esSlugDeSubdominio } from "@axs/cms-client/claves";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import { MAXIMO_DE_PERSONAS_INICIAL } from "../collections/Clientas";
import { LUGARES_INICIALES } from "../globals/Parametros";
import type { Clienta, Sitio } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";
import { enFormaDePayload } from "../secciones/formaDePayload";
import { datosDeLaPlantilla } from "../secciones/plantilla";
import { subirArchivosA } from "./contenidoDeSabrina";

/**
 * La carga de los sitios de muestra de los moldes genéricos (diseño, sección 13), después de la de Sabrina en `cms:seed`:
 *
 * - **Rocío Villalba** (`rocio-villalba`), del molde de marca personal, publicado con `contenidoDeRocio`: el sitio entero para
 *   las capturas de punta a punta y la base de la vidriera (proyecto 7). Muestra todas sus secciones, más de los lugares del
 *   plan, así que su cliente lleva los lugares adicionales que hacen falta (D51).
 * - **Lucía Benítez** (`muestra-en-blanco`), un sitio recién nacido de la plantilla, en borrador: para capturar la vista
 *   previa con siluetas tal como la verá el alta.
 *
 * Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Idempotente como la de Sabrina: repetirla
 * no duplica clientes, archivos ni sitios, y vuelve los dos al contenido de referencia (lo que se cambió en el panel se pierde;
 * las versiones anteriores quedan). Con `NODE_ENV=production` la carga inicial se niega salvo con `-- --forzar` (D112).
 */

/** La carpeta `public/` de la aplicación genérica: las fotos del muestrario (`/muestrario/foto-<n>.png`, DP8) son relativas a ella. */
const DIR_PUBLIC_GENERICOS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../sites/genericos/public");

/**
 * La foto de un producto de un sitio de muestra: `/muestrario/perfumes/<slug>.webp` si Fabricio ya la dejó en la carpeta y, si
 * no, la de prueba (`respaldo`). La usará la muestra de perfumes (proyecto 4b): así el sitio se carga igual antes y después de
 * que estén las fotos reales. Un slug que no es una etiqueta de subdominio no arma una ruta: no puede salir de la carpeta.
 */
export function fotoDeProducto(slug: string, respaldo: string, carpeta: string = DIR_PUBLIC_GENERICOS): string {
  const ruta = `/muestrario/perfumes/${slug}.webp`;
  return esSlugDeSubdominio(slug) && existsSync(path.join(carpeta, ruta)) ? ruta : respaldo;
}

const OPCIONES_DEL_SISTEMA = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;

/** El cliente de un sitio de muestra: lo crea si no existe y deja sus lugares adicionales como la carga los pide. */
async function asegurarCliente(payload: Payload, datos: { slug: string; nombre: string; lugaresAdicionales: number }): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: datos.slug } }, limit: 1, depth: 0, overrideAccess: true });
  const existente = docs[0];
  if (!existente) {
    return payload.create({
      collection: "clientas",
      data: { ...datos, estaActiva: true, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
      ...OPCIONES_DEL_SISTEMA,
    });
  }
  if (existente.lugaresAdicionales === datos.lugaresAdicionales) return existente;
  return payload.update({ collection: "clientas", id: existente.id, data: { lugaresAdicionales: datos.lugaresAdicionales }, ...OPCIONES_DEL_SISTEMA });
}

/** El sitio del cliente con su último borrador (es lo que Payload toma como lo guardado al escribir encima), o nada. */
async function sitioDe(payload: Payload, clienta: Clienta): Promise<Sitio | undefined> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, limit: 1, depth: 0, draft: true, overrideAccess: true });
  return docs[0];
}

/** Cuántas secciones muestra un contenido: las que el contrato trae (solo trae las visibles). */
function visiblesDe(contenido: ContenidoDeSitio): number {
  return contenido.secciones.length;
}

/**
 * El sitio de Rocío, publicado con el contenido de referencia. Lleva `generacion` con su nombre y su marca aunque no nació de
 * la plantilla: sin ella la regla del texto de ejemplo no tendría con qué comparar, y un texto de la plantilla que se colara en
 * `contenidoDeRocio` se publicaría (revisión de la tarea 6, M4; D64). Con ella, la carga misma falla si pasa.
 */
async function cargarElSitioDeRocio(payload: Payload): Promise<Sitio> {
  const { ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeRocio;
  const clienta = await asegurarCliente(payload, {
    slug: contenidoDeRocio.slug,
    nombre: deReferencia.nombre,
    lugaresAdicionales: Math.max(0, visiblesDe(contenidoDeRocio) - LUGARES_INICIALES.marcaPersonal),
  });
  const existente = await sitioDe(payload, clienta);

  // Como en la carga de Sabrina: `urlDelSitio` sale del cliente y `molde` se escribe abajo; las secciones pierden su `id` y
  // su tipo pasa a `blockType`, todas visibles.
  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const archivo = subirArchivosA({ payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS });
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo, nombre: ajustes.nombre, guardado: existente })) as Record<string, unknown>;
  const secciones: unknown[] = [];
  for (const { id: _id, tipo, ...resto } of deReferenciaSecciones) {
    secciones.push({ blockType: tipo, visible: true, ...((await enFormaDePayload(resto, { archivo, nombre: tipo })) as Record<string, unknown>) });
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  if (existente) return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA });
  return payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
}

/** El cliente del sitio en blanco: «Lucía Benítez». */
const EN_BLANCO = { slug: "muestra-en-blanco", nombre: "Lucía Benítez" } as const;

/**
 * El sitio en blanco, en borrador. La primera vez lo crea sin secciones y la plantilla lo llena (el hook de la colección,
 * como cuando Axs crea un sitio desde el panel); las siguientes lo vuelve a la plantilla con un borrador nuevo. Nunca se
 * publica: tiene los textos de ejemplo y le faltan las fotos.
 */
async function cargarElSitioEnBlanco(payload: Payload): Promise<Sitio> {
  const clienta = await asegurarCliente(payload, { ...EN_BLANCO, lugaresAdicionales: 0 });
  const existente = await sitioDe(payload, clienta);
  const generacion = { nombre: EN_BLANCO.nombre, marca: EN_BLANCO.nombre };
  const opciones = { ...OPCIONES_DEL_SISTEMA, draft: true } as const;
  if (!existente) {
    const datos = { clienta: clienta.id, molde: PLANTILLA_MARCA_PERSONAL.molde, nombre: EN_BLANCO.nombre, _status: "draft" };
    return payload.create({ collection: "sitios", data: datos as never, ...opciones });
  }
  const datos = { ...(await datosDeLaPlantilla(PLANTILLA_MARCA_PERSONAL, generacion)), nombre: EN_BLANCO.nombre, generacion, _status: "draft" };
  return payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...opciones });
}

/** Carga los dos sitios de muestra del molde de marca personal y devuelve lo guardado de cada uno. */
export async function cargarSitiosDeMuestra(payload: Payload): Promise<{ deMuestra: Sitio; enBlanco: Sitio }> {
  const deMuestra = await cargarElSitioDeRocio(payload);
  payload.logger.info(`Sitio de muestra de Rocío Villalba publicado (sitio ${deMuestra.id})`);
  const enBlanco = await cargarElSitioEnBlanco(payload);
  payload.logger.info(`Sitio en blanco de Lucía Benítez en borrador (sitio ${enBlanco.id})`);
  return { deMuestra, enBlanco };
}
