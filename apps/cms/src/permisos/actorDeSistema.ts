import { isolateObjectProperty } from "payload";
import type { PayloadRequest } from "payload";

/**
 * Quien opera en las llamadas internas (carga inicial, comandos de servidor, fábricas de los
 * tests): regla 13 del diseño. Se reconoce **por referencia**, nunca por su id ni por su forma: una
 * persona guardada con el mismo id, o una copia de este objeto, no es el actor de sistema. No se
 * puede activar desde una petición HTTP, porque ninguna petición tiene esta referencia.
 *
 * Lleva `collection` (DP9): sin ella, `createLocalReq` de Payload copia el `user` para ponérsela y
 * la comparación por referencia deja de servir.
 */
export const ACTOR_DE_SISTEMA: Readonly<{ id: 0; collection: "usuarios"; email: string }> = Object.freeze({
  id: 0,
  collection: "usuarios",
  email: "sistema@axs.invalid",
});

export function esActorDeSistema(usuario: unknown): boolean {
  return usuario === ACTOR_DE_SISTEMA;
}

/**
 * Una petición para que el código escriba como el sistema dentro de la petición de una persona,
 * sin que la persona deje de ser quien opera. Nunca se le pasa a la API local `user: ACTOR_DE_SISTEMA`
 * junto con la `req` de la petición: `createLocalReq` de Payload 3.93.0 le asigna ese `user` a la
 * `req` que recibe (utilities/createLocalReq.js:91), y el resto de la petición correría como el
 * sistema, con cada comprobación salteada.
 *
 * La derivada es un `Proxy` de la original (utilities/isolateObjectProperty.js:3-38) que comparte
 * todo con ella, la transacción incluida, salvo las propiedades que se aíslan, que se leen y se
 * escriben en un objeto aparte:
 * - `user`: es el sistema solo en la derivada; en la original sigue siendo la persona;
 * - `file` y `context`: la API local de crear le pone a la `req` que recibe `file`
 *   (collections/operations/local/create.js:13) y reemplaza `context` por una copia
 *   (utilities/createLocalReq.js:4-19, :86): sin aislarlos, escribir una entrada de registro le
 *   cambiaría a la petición de quien llama lo que otros hooks leen.
 * La transacción no se aísla: `initTransaction` ve el `transactionID` de la original y no abre otra
 * (utilities/initTransaction.js:11-14), así que la escritura se confirma o se deshace con la operación
 * de quien llama.
 */
export function peticionComoSistema(req: PayloadRequest): PayloadRequest {
  const derivada = isolateObjectProperty(req, ["user", "file", "context"]);
  derivada.user = ACTOR_DE_SISTEMA as unknown as PayloadRequest["user"];
  return derivada;
}
