import { APIError, ValidationError } from "payload";
import { relationship } from "payload/shared";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  CollectionConfig,
  PayloadRequest,
  RelationshipField,
} from "payload";
import { eligeClienta, regla } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";
import { estaActiva, filtroDeClientas } from "../permisos/motor";
import { resolverPersona } from "../permisos/persona";
import type { Persona } from "../permisos/tipos";

/**
 * Lo que comparten las bibliotecas de archivos de las clientas (`medios` y `videos`): a qué
 * clienta pertenece cada archivo y quién puede verlo y tocarlo. Las dos colecciones lo importan
 * de acá, así una regla de aislamiento no queda escrita dos veces.
 *
 * Modelo de permisos (ver D6 en docs/auditoria/cambios/2026-06-chore-hardening-cms-deploy/decisiones.md
 * y la regla 12 del diseño de perfiles y permisos):
 * - read: público sin sesión y para entregar el archivo (`/api/<coleccion>/file/<archivo>`, aun con
 *   sesión de otra clienta: lo piden los sitios y los navegadores). Con sesión, en el panel, solo
 *   los archivos de las clientas de la persona y con el permiso de ver.
 * - create/update/delete: el permiso de la acción (`subir`, `editar`, `borrar`) y, al editar y
 *   borrar, solo archivos de las clientas de la persona.
 * - campo `clienta`: la elige o la cambia quien trabaja para varias clientas o para todas, siempre
 *   dentro de su alcance. Quien trabaja para una sola no la elige: el archivo queda en la suya.
 */

const MENSAJE_FALTA_CLIENTA = "Hay que elegir de qué clienta es este archivo.";
const MENSAJE_FUERA_DEL_ALCANCE = "Esa clienta no está entre las asignadas.";
const MENSAJE_CLIENTA_INEXISTENTE = "Esa clienta no existe.";

/** Las dos bibliotecas, que dan nombre a sus permisos (`fotos.ver`, `videos.subir`). */
export type RecursoDeArchivos = "fotos" | "videos";

export function accesoArchivosDeClienta(recurso: RecursoDeArchivos): NonNullable<CollectionConfig["access"]> {
  const ver = regla(`${recurso}.ver`, { campoClienta: "clienta" });
  return {
    // Sin sesión y al entregar el archivo: lectura pública. Con sesión, solo lo propio.
    read: (args) => (args.isReadingStaticFile || !args.req.user ? true : ver(args)),
    create: regla(`${recurso}.subir`),
    update: regla(`${recurso}.editar`, { campoClienta: "clienta" }),
    delete: regla(`${recurso}.borrar`, { campoClienta: "clienta" }),
  };
}

function errorDeClienta(req: PayloadRequest, mensaje: string): ValidationError {
  return new ValidationError({ errors: [{ message: mensaje, path: "clienta" }], req }, req.t);
}

/** El id de una clienta, venga suelto, como texto o poblado. Lo que no es un id es `undefined`. */
function idDeClienta(valor: unknown): number | undefined {
  if (typeof valor === "number" && Number.isInteger(valor)) return valor;
  if (typeof valor === "string" && /^\d+$/.test(valor)) return Number(valor);
  if (typeof valor === "object" && valor !== null && "id" in valor) return idDeClienta(valor.id);
  return undefined;
}

/** Elige la clienta de un archivo quien trabaja para todas o para más de una. */
function puedeElegirClienta(persona: Persona): boolean {
  if (!estaActiva(persona)) return false;
  const filtro = filtroDeClientas(persona);
  return filtro.todas || filtro.ids.length > 1;
}

/**
 * La clienta elegida tiene que ser una de las que la persona puede elegir. Quien administra todas
 * puede elegir cualquiera, pero tiene que existir: la validación del campo la rechazaría igual,
 * pero al editar con un archivo nuevo llega cuando Payload ya borró el anterior.
 */
async function exigirClientaDelAlcance(req: PayloadRequest, persona: Persona, valor: unknown): Promise<number> {
  const elegida = idDeClienta(valor);
  if (elegida === undefined) throw errorDeClienta(req, MENSAJE_FALTA_CLIENTA);
  const filtro = filtroDeClientas(persona);
  if (!filtro.todas) {
    if (!filtro.ids.includes(elegida)) throw errorDeClienta(req, MENSAJE_FUERA_DEL_ALCANCE);
    return elegida;
  }
  const { totalDocs } = await req.payload.count({
    collection: "clientas",
    where: { id: { equals: elegida } },
    overrideAccess: true,
    req,
  });
  if (totalDocs === 0) throw errorDeClienta(req, MENSAJE_CLIENTA_INEXISTENTE);
  return elegida;
}

/**
 * Regla 12 al subir: sin persona o con el actor de sistema (la carga inicial, las llamadas
 * internas) queda la clienta que viene. Con una sola clienta, el archivo es de esa, pida lo que
 * pida. Con varias o con todas, hay que elegir una y dentro del alcance. Solo mira el alta: al
 * crear, Payload escribe el archivo después de `beforeChange`, y el rechazo no deja rastros.
 */
export const asignarClientaDelArchivo: CollectionBeforeChangeHook = async ({ req, data, operation }) => {
  if (operation !== "create") return data;
  if (!req.user || esActorDeSistema(req.user)) return data;
  const persona = await resolverPersona(req);
  if (!persona || !estaActiva(persona)) {
    throw new PermisoDenegado("Esta persona no tiene una clienta a la que subirle archivos.");
  }
  const filtro = filtroDeClientas(persona);
  if (!filtro.todas && filtro.ids.length === 1) return { ...data, clienta: filtro.ids[0] };
  return { ...data, clienta: await exigirClientaDelAlcance(req, persona, data["clienta"]) };
};

/**
 * Regla 12 al editar: quien puede elegir clienta no se la puede cambiar a una que no tiene. Va en
 * `beforeOperation` y no en `beforeChange` porque al editar con un archivo nuevo Payload borra el
 * archivo anterior antes de `beforeValidate` (collections/operations/utilities/update.js:91) y el
 * acceso de campo y la validación del campo corren después: un rechazo desde ahí dejaría el
 * archivo publicado borrado. Quien trabaja para una sola clienta no pasa por acá: el acceso de
 * campo descarta su valor. Corre en la edición por id y en la edición en lote.
 */
export const rechazarClientaFueraDelAlcance: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== "update" || !req.user || esActorDeSistema(req.user)) return;
  const { data } = args as { data?: Record<string, unknown> };
  if (!data || data["clienta"] === undefined) return;
  const persona = await resolverPersona(req);
  if (!persona || !puedeElegirClienta(persona)) return;
  await exigirClientaDelAlcance(req, persona, data["clienta"]);
};

/** Campo `clienta` de un archivo. `descripcion` es la ayuda que se ve en el panel. */
export function campoClientaDelArchivo(descripcion: string): RelationshipField {
  return {
    name: "clienta",
    type: "relationship",
    relationTo: "clientas",
    admin: {
      description: descripcion,
    },
    // Las opciones son las clientas de la persona (todas, para quien administra todas). Una
    // persona sin clientas no tiene opciones: nunca `{ in: [] }`, que el adaptador descartaría.
    // Sin persona (las llamadas internas, como la carga inicial) o con el actor de sistema no
    // restringe: una petición sin persona no llega a escribir, el acceso de la colección lo niega.
    filterOptions: async ({ req }) => {
      if (!req.user || esActorDeSistema(req.user)) return true;
      const persona = await resolverPersona(req);
      if (!persona || !estaActiva(persona)) return false;
      const filtro = filtroDeClientas(persona);
      return filtro.todas ? true : { id: { in: [...filtro.ids] } };
    },
    // Payload valida el valor contra `filterOptions` consultando `clientas` con el acceso de la
    // persona, y eso exigiría `clientas.ver` para subir o editar cualquier archivo. La comprobación
    // es la misma, pero la consulta de las opciones corre sin acceso: el alcance ya lo fija
    // `filterOptions`, y quien sube una foto no tiene por qué poder listar clientas.
    validate: (valor, opciones) => relationship(valor, { ...opciones, overrideAccess: true }),
    access: {
      // La lectura pública no expone a qué clienta pertenece cada archivo.
      read: ({ req }) => Boolean(req.user),
      // Quien tiene una sola clienta no elige: el hook `asignarClientaDelArchivo` fija la suya.
      create: eligeClienta(),
      update: eligeClienta(),
    },
  };
}

/**
 * Recorre el contenido del sitio buscando algún campo llamado `campo` que apunte al archivo. Cada
 * biblioteca busca el nombre con el que el sitio guarda sus archivos: `imagen` en medios, `video`
 * en videos.
 */
function usaArchivo(valor: unknown, campo: string, archivoId: string | number): boolean {
  if (Array.isArray(valor)) return valor.some((item) => usaArchivo(item, campo, archivoId));
  if (typeof valor !== "object" || valor === null) return false;
  return Object.entries(valor).some(([clave, hijo]) =>
    clave === campo && (typeof hijo === "number" || typeof hijo === "string")
      ? String(hijo) === String(archivoId)
      : usaArchivo(hijo, campo, archivoId),
  );
}

/**
 * Impide borrar un archivo que el sitio usa en algún campo `campo`, con `mensaje` como error.
 * La base lo rechazaría igual (FK NOT NULL), pero Payload ya habría eliminado el archivo del disco
 * y el sitio quedaría con el archivo roto.
 */
export function impedirBorrarArchivoEnUso(campo: string, mensaje: string): CollectionBeforeDeleteHook {
  return async ({ req, id }) => {
    const sitio = await req.payload.findGlobal({ slug: "sitio-sabrina", depth: 0, req });
    if (usaArchivo(sitio, campo, id)) {
      throw new APIError(mensaje, 400, undefined, true);
    }
  };
}
