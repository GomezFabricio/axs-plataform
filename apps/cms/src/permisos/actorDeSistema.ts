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
