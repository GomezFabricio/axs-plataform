import { APIError } from "payload";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionConfig,
  RelationshipField,
} from "payload";
import { accesoPorTenant } from "../access/porTenant";

/**
 * Lo que comparten las bibliotecas de archivos de las clientas (`medios` y `videos`): a qué
 * clienta pertenece cada archivo y quién puede verlo y tocarlo. Las dos colecciones lo importan
 * de acá, así una regla de aislamiento no queda escrita dos veces.
 *
 * Modelo de permisos (ver D6 en docs/auditoria/cambios/2026-06-chore-hardening-cms-deploy/decisiones.md):
 * - read: público sin sesión, para que los sitios y los navegadores carguen los archivos
 *   (/api/<coleccion>/file/<archivo>). Con sesión, accesoPorTenant: en el panel cada editor
 *   ve solo los archivos de su clienta.
 * - create/update/delete colección: accesoPorTenant (editor solo sus archivos).
 * - field clienta: create y update restringidos a super_admin a nivel field; read oculto
 *   sin sesión. Para tenant_editor, el hook beforeChange fija clienta = req.user.clienta
 *   automáticamente en create, permitiendo subir archivos sin setear el campo manualmente
 *   (y sin poder apuntar a otra clienta).
 */

export const accesoArchivosDeClienta: NonNullable<CollectionConfig["access"]> = {
  // Sin sesión: lectura pública (los archivos se muestran en el sitio de la clienta).
  // Con sesión: tenant_editor solo ve los suyos; super_admin ve todos.
  read: (args) => (args.req.user ? accesoPorTenant(args) : true),
  create: accesoPorTenant,
  update: accesoPorTenant,
  delete: accesoPorTenant,
};

/**
 * Para tenant_editor: auto-asignar la clienta del usuario en create.
 * Esto permite que el editor suba archivos sin exponer el selector de clienta
 * (el field-access de clienta.create es super_admin only, así que el editor
 * no puede setearlo manualmente de todos modos).
 */
export const asignarClientaDeLaEditora: CollectionBeforeChangeHook = ({ req, data, operation }) => {
  if (operation === "create" && req.user?.rol === "tenant_editor" && req.user.clienta) {
    const clientaId = typeof req.user.clienta === "object" ? req.user.clienta.id : req.user.clienta;
    return { ...data, clienta: clientaId };
  }
  return data;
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
    access: {
      // La lectura pública no expone a qué clienta pertenece cada archivo.
      read: ({ req }) => Boolean(req.user),
      // Solo super_admin puede setear o reasignar la clienta de un archivo.
      // Para tenant_editor el hook beforeChange fija la clienta automáticamente en create.
      create: ({ req }) => req.user?.rol === "super_admin",
      update: ({ req }) => req.user?.rol === "super_admin",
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
