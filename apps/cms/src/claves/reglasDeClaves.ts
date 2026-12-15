import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook, PayloadRequest } from "payload";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";
import { debeCambiarSuClave } from "../permisos/persona";
import { CAMPOS_DE_CLAVE_PROVISORIA } from "./campos";

/**
 * Lo que hace cumplir la marca de elegir una contraseña nueva (diseño del panel por espacios,
 * sección 6; DP9 del plan). Con la marca, `resolverPersona` no da persona y toda regla del motor
 * niega; lo que no pasa por el motor se cierra acá: el ingreso al panel y renovar la sesión. Salir
 * (`logout`) no pasa por ningún hook que rechace, y elegir la nueva es un endpoint propio (tarea 5).
 * Además, los campos de la provisoria los escribe solo el sistema, por todos los caminos.
 */

type CampoDeClave = (typeof CAMPOS_DE_CLAVE_PROVISORIA)[number];

/**
 * Un valor de la provisoria, comparable: la marca vale solo si es `true` (la columna admite NULL),
 * el vencimiento en ISO y la huella como texto; lo vacío es `null`.
 */
function comparable(campo: CampoDeClave, valor: unknown): unknown {
  if (campo === "debeCambiarClave") return valor === true;
  if (valor === undefined || valor === null || valor === "") return null;
  if (campo === "vencimientoDeClaveProvisoria") {
    const fecha = valor instanceof Date ? valor : new Date(String(valor));
    return Number.isNaN(fecha.getTime()) ? String(valor) : fecha.toISOString();
  }
  return String(valor);
}

/**
 * Segunda barrera de los campos de la provisoria (la primera es su acceso de campo, que no corre con
 * `overrideAccess: true`). Al crear, un valor distinto del de por defecto (`false`, vacío): no se
 * compara con `originalDoc`, que al duplicar es la persona copiada (collections/operations/create.js
 * :110-143 y :175-205 en Payload 3.93.0) y traería su marca. Al editar, uno que viene en el dato y
 * difiere de lo guardado (Payload rellena con lo guardado lo que el pedido no trae). Solo el actor de
 * sistema los cambia. Va primero en `beforeChange` de `usuarios`.
 */
export const protegerCamposDeClave: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  if (esActorDeSistema(req.user)) return data;
  const antes = (originalDoc ?? {}) as Record<string, unknown>;
  const cambiaAlguno = CAMPOS_DE_CLAVE_PROVISORIA.some((campo) => {
    const valor: unknown = data[campo];
    if (operation === "create") return comparable(campo, valor) !== comparable(campo, undefined);
    return valor !== undefined && comparable(campo, valor) !== comparable(campo, antes[campo]);
  });
  if (cambiaAlguno) throw new PermisoDenegado("Los datos de la contraseña provisoria los cambia solo el sistema.");
  return data;
};

/**
 * Con la marca no se renueva la sesión. Va en `beforeOperation`, que corre antes de la regla de
 * acceso: la respuesta depende solo de la marca de quien llama, que ella ya conoce. Va antes de
 * `reconocerPedidoDeRecuperarLaClave`, que sigue última.
 */
export const soloElegirLaClaveNueva: CollectionBeforeOperationHook = async ({ operation, req }) => {
  if (operation === "refresh" && (await debeCambiarSuClave(req))) {
    throw new PermisoDenegado("Primero tenés que elegir tu contraseña nueva.");
  }
};

/** `access.admin` de `usuarios`: con sesión y sin la marca. Decide `canAccessAdmin`. */
export const accesoAlPanel = async ({ req }: { req: PayloadRequest }): Promise<boolean> =>
  Boolean(req.user) && !(await debeCambiarSuClave(req));
