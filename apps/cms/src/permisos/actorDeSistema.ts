import { isolateObjectProperty } from "payload";
import type { PayloadRequest } from "payload";

type ActorDeSistema = Readonly<{ id: 0; collection: "usuarios"; email: string }>;

/** Dónde vive el actor en el proceso: una clave de `Symbol.for`, que ningún JSON ni ninguna petición puede traer. */
const CLAVE_DEL_ACTOR = Symbol.for("axs.actorDeSistema");

/**
 * El actor del proceso, uno solo para todas las copias de este módulo. En un servidor de Next las rutas de la API y las páginas del
 * panel cargan cada módulo por separado (D86): el actor que pone `conCandado` en una ruta y el que comparan los hooks que registró la
 * configuración al arrancar Payload salían de dos copias y la comparación por referencia los veía distintos. La primera copia lo crea
 * congelado y lo deja en `globalThis` como una propiedad que no se reescribe ni se borra; las demás lo leen.
 *
 * Se lee solo la propiedad propia del registro, nunca la cadena de prototipos: un objeto congelado puesto en `Object.prototype` por
 * código ajeno no es el actor. La propiedad propia vale únicamente si es un objeto congelado y su descriptor no es escribible ni
 * configurable; si hay una propia que no cumple, el módulo no carga (falla cerrado: no se la pisa, porque quien la puso pudo guardar
 * una referencia). Si no hay propia, se crea el actor y su propiedad, aunque la cadena de prototipos traiga algo con esa clave.
 * `destino` es el registro: en producción siempre `globalThis`; el parámetro existe para probar cada caso sin tocar el del proceso.
 */
export function actorDelProceso(destino: object = globalThis): ActorDeSistema {
  const descriptor = Object.getOwnPropertyDescriptor(destino, CLAVE_DEL_ACTOR);
  if (descriptor !== undefined) {
    const existente: unknown = descriptor.value;
    if (
      descriptor.writable !== false ||
      descriptor.configurable !== false ||
      typeof existente !== "object" ||
      existente === null ||
      !Object.isFrozen(existente)
    ) {
      throw new Error("La clave del actor de sistema tiene algo que no es el actor de sistema.");
    }
    return existente as ActorDeSistema;
  }
  const actor: ActorDeSistema = Object.freeze({ id: 0, collection: "usuarios", email: "sistema@axs.invalid" });
  Object.defineProperty(destino, CLAVE_DEL_ACTOR, { value: actor, writable: false, configurable: false, enumerable: false });
  return actor;
}

/**
 * Quien opera en las llamadas internas (carga inicial, comandos de servidor, fábricas de los
 * tests): regla 13 del diseño. Se reconoce **por referencia**, nunca por su id ni por su forma: una
 * persona guardada con el mismo id, o una copia de este objeto, no es el actor de sistema. No se
 * puede activar desde una petición HTTP, porque ninguna petición tiene esta referencia.
 *
 * Lleva `collection` (DP9): sin ella, `createLocalReq` de Payload copia el `user` para ponérsela y
 * la comparación por referencia deja de servir.
 */
export const ACTOR_DE_SISTEMA: ActorDeSistema = actorDelProceso();

export function esActorDeSistema(usuario: unknown): boolean {
  return usuario === ACTOR_DE_SISTEMA;
}

/**
 * Una petición que opera como el actor de sistema y comparte todo lo demás con `req`, también su
 * transacción: para escribir como sistema dentro de la petición de una persona. Solo `user` es propio
 * de la derivada (`isolateObjectProperty`, payload/dist/utilities/isolateObjectProperty.js en 3.93.0),
 * así que el `user` de `req` no cambia y las comprobaciones que vienen después en esa petición siguen
 * viendo a la persona. Nunca se pasa `user` junto con la petición compartida: `createLocalReq` lo
 * escribiría en `req`.
 */
export function peticionDelSistema(req: PayloadRequest): PayloadRequest {
  const delSistema = isolateObjectProperty(req, "user");
  delSistema.user = ACTOR_DE_SISTEMA as unknown as PayloadRequest["user"];
  return delSistema;
}
