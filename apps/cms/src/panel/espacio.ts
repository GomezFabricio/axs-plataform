import type { PayloadRequest } from "payload";
import type { Clienta } from "../payload-types";
import { resolverPersona } from "../permisos/persona";
import {
  CLAVE_DE_PREFERENCIA_DEL_ESPACIO,
  elegirEspacio,
  espaciosPosibles,
  leerEspacio,
  type Espacio,
} from "./eleccionDelEspacio";

/**
 * El espacio de cada petición, validado en el servidor (diseño del panel, sección 3; DP13). Es
 * presentación: alimenta el filtro de las listas, la clienta por defecto de un archivo y el menú, y
 * nunca reemplaza las reglas de acceso ni el aislamiento por `campoClienta`. Los componentes de
 * cliente importan de `eleccionDelEspacio.ts`, no de acá.
 */

export {
  CLAVE_DE_PREFERENCIA_DEL_ESPACIO,
  elegirEspacio,
  espaciosPosibles,
  leerEspacio,
  type Espacio,
} from "./eleccionDelEspacio";

/** Lo que ofrece el selector de espacio por cada uno. */
export interface OpcionDeEspacio {
  espacio: Espacio;
  nombre: string;
  slug: string | null;
  dominio: string | null;
  activa: boolean;
}

function opcionAxs(): OpcionDeEspacio {
  return { espacio: { tipo: "axs" }, nombre: "Axs", slug: null, dominio: null, activa: true };
}

/** Una clienta como opción del selector. El adaptador guarda `""` tal cual: un dominio vacío es ninguno. */
function opcionDeClienta(clienta: Pick<Clienta, "id" | "nombre" | "slug" | "dominio" | "estaActiva">): OpcionDeEspacio {
  const dominio = clienta.dominio?.trim() ?? "";
  return {
    espacio: { tipo: "clienta", clienta: clienta.id },
    nombre: clienta.nombre,
    slug: clienta.slug,
    dominio: dominio === "" ? null : dominio,
    activa: clienta.estaActiva === true,
  };
}

function idDeLaOpcion(opcion: OpcionDeEspacio): number {
  return opcion.espacio.tipo === "clienta" ? opcion.espacio.clienta : 0;
}

/** Los ids de las clientas que existen, leídos una vez por petición. */
const CLIENTAS_POR_PETICION = new WeakMap<PayloadRequest, Promise<number[]>>();

function clientasExistentes(req: PayloadRequest): Promise<number[]> {
  let ids = CLIENTAS_POR_PETICION.get(req);
  if (!ids) {
    ids = req.payload
      .find({
        collection: "clientas",
        select: { slug: true },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
      })
      .then(({ docs }) => docs.map((clienta) => clienta.id));
    CLIENTAS_POR_PETICION.set(req, ids);
  }
  return ids;
}

/**
 * Una preferencia guardada por esa persona, leída como la lee Payload para el panel
 * (`getPreferences` de `@payloadcms/next`): por su clave y por la relación con la persona. La usan el
 * espacio y el menú achicado. `undefined` si no guardó ninguna.
 */
export async function preferenciaGuardada(req: PayloadRequest, idDeLaPersona: number, clave: string): Promise<unknown> {
  const { docs } = await req.payload.find({
    collection: "payload-preferences",
    where: {
      and: [
        { key: { equals: clave } },
        { "user.relationTo": { equals: "usuarios" } },
        { "user.value": { equals: idDeLaPersona } },
      ],
    },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return docs[0]?.value;
}

/**
 * El espacio en que está quien hace la petición: el que eligió, si sigue siendo uno de los suyos, o
 * el primero que le corresponde. Null sin persona (sin sesión, con la marca de la contraseña
 * provisoria) o para una persona inactiva.
 */
export async function espacioDeLaPeticion(req: PayloadRequest): Promise<Espacio | null> {
  const persona = await resolverPersona(req);
  if (!persona) return null;
  const [preferencia, existentes] = await Promise.all([
    preferenciaGuardada(req, persona.id, CLAVE_DE_PREFERENCIA_DEL_ESPACIO),
    clientasExistentes(req),
  ]);
  return elegirEspacio(persona, leerEspacio(preferencia), existentes);
}

/**
 * Lo que ofrece el selector: el espacio Axs primero (solo a una persona de tipo `axs`) y después sus
 * clientas por nombre. Lee nombre, slug, dominio y estado con `overrideAccess: true`, pero solo de
 * los ids que `espaciosPosibles` le permite (los mismos entre los que elige `elegirEspacio`): nada
 * fuera de su alcance. Sin persona, ninguna opción.
 */
export async function espaciosDeLaPeticion(req: PayloadRequest): Promise<OpcionDeEspacio[]> {
  const persona = await resolverPersona(req);
  if (!persona) return [];
  const posibles = espaciosPosibles(persona, await clientasExistentes(req));
  const ids = posibles.flatMap((espacio) => (espacio.tipo === "clienta" ? [espacio.clienta] : []));
  const opciones: OpcionDeEspacio[] = posibles.some((espacio) => espacio.tipo === "axs") ? [opcionAxs()] : [];
  // Una lista vacía no va a la base: un `in` vacío no es un filtro que el adaptador respete.
  if (ids.length === 0) return opciones;

  const { docs } = await req.payload.find({
    collection: "clientas",
    where: { id: { in: ids } },
    select: { nombre: true, slug: true, dominio: true, estaActiva: true },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  const deClientas = docs
    .map(opcionDeClienta)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || idDeLaOpcion(a) - idDeLaOpcion(b));
  return [...opciones, ...deClientas];
}
