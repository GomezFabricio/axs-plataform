import type {
  CollectionBeforeChangeHook,
  CollectionBeforeLoginHook,
  CollectionBeforeOperationHook,
  PayloadRequest,
} from "payload";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { debeCambiarSuClave } from "../permisos/persona";
import { CAMPOS_DE_CLAVE_PROVISORIA } from "./campos";
import { MENSAJE_CLAVE_CORTA, claveDemasiadoCorta } from "./claveProvisoria";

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
 * sistema los cambia; el hook que viene después, `soltarLaProvisoriaAlCambiarLaClave`, los pone en
 * "sin provisoria" cuando otra persona cambia la contraseña. Va primero en `beforeChange` de `usuarios`.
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
 * Cuando otra persona le cambia la contraseña directamente ("Cambiar contraseña" de Payload en la
 * ficha, DP12), esa contraseña reemplaza a la provisoria: en la misma operación se sacan la marca,
 * el vencimiento y la huella. Si no, con la provisoria vencida la persona no entraría con ninguna
 * contraseña hasta otro restablecimiento. Es la única escritura de esos campos que no hace el actor
 * de sistema, y la hace el servidor, no el pedido: va justo después de `protegerCamposDeClave`, que
 * ya rechazó cualquier valor que trajera el pedido, y los pone siempre en "sin provisoria". Quién
 * puede cambiar la contraseña lo siguen decidiendo la regla de `update` y los hooks que vienen
 * después. El sistema queda afuera: restablecer escribe la contraseña junto con la marca.
 * Payload toma `password` del dato antes de los hooks de la colección y lo saca recién al guardar
 * (collections/operations/utilities/update.js en 3.93.0), así que acá todavía está.
 */
export const soltarLaProvisoriaAlCambiarLaClave: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation !== "update" || esActorDeSistema(req.user)) return data;
  if (typeof data["password"] !== "string" || data["password"] === "") return data;
  return { ...data, debeCambiarClave: false, vencimientoDeClaveProvisoria: null, huellaDeClaveProvisoria: null };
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

/**
 * El mínimo de la contraseña vale por todos los caminos (DP29 del plan de la biblioteca de
 * secciones; D18 del panel): la cuenta propia y «Cambiar contraseña» de la ficha (`update`), el alta
 * y el primer registro (`create`, por donde pasa `registerFirstUser`) y restablecer por token
 * (`resetPassword`). Vale para toda persona y también para el actor de sistema: la provisoria más
 * corta tiene 12 caracteres. Va en `beforeOperation`, antes de la regla de acceso y de cualquier
 * otro hook de la colección, así que un rechazo no deja nada a medio hacer. Sin contraseña en el
 * dato (editar otros campos) no hace nada; una que no sea texto la rechaza la validación de Payload.
 */
export const exigirLargoMinimoDeClave: CollectionBeforeOperationHook = ({ args, operation }) => {
  if (operation !== "create" && operation !== "update" && operation !== "resetPassword") return;
  const clave = (args as { data?: Record<string, unknown> }).data?.["password"];
  if (typeof clave === "string" && clave !== "" && claveDemasiadoCorta(clave)) {
    throw new ReglaIncumplida(MENSAJE_CLAVE_CORTA);
  }
};

/** `access.admin` de `usuarios`: con sesión y sin la marca. Decide `canAccessAdmin`. */
export const accesoAlPanel = async ({ req }: { req: PayloadRequest }): Promise<boolean> =>
  Boolean(req.user) && !(await debeCambiarSuClave(req));

/** Lo que se ve de una persona para saber si su provisoria venció: la marca y el vencimiento guardados. */
export interface DatosDeLaProvisoria {
  debeCambiarClave?: boolean | null;
  vencimientoDeClaveProvisoria?: string | Date | null;
}

/**
 * Si la provisoria de esa persona ya no sirve: tiene la marca y `ahora` llegó a su vencimiento, como
 * `resetPasswordExpiration` en Payload. El vencimiento lo escribe solo el sistema
 * (`protegerCamposDeClave`) y se compara con el reloj del servidor. Con la marca y sin un vencimiento
 * que se pueda leer, también venció: ante la duda, la provisoria no sirve. Sin la marca no hay
 * provisoria, y un vencimiento viejo guardado no cuenta. Es la única regla de vencida: la usan el
 * ingreso (`rechazarProvisoriaVencida`) y el endpoint de la contraseña nueva.
 */
export function provisoriaVencida(datos: DatosDeLaProvisoria, ahora: Date): boolean {
  if (datos.debeCambiarClave !== true) return false;
  const valor = datos.vencimientoDeClaveProvisoria;
  const vence = valor instanceof Date ? valor.getTime() : valor ? new Date(valor).getTime() : Number.NaN;
  return Number.isNaN(vence) || vence <= ahora.getTime();
}

export const MENSAJE_PROVISORIA_VENCIDA = "La contraseña provisoria venció. Pedí que te la restablezcan de nuevo.";

/**
 * `beforeLogin` de `usuarios`: con la provisoria vencida no se entra. Corre después de que Payload
 * comprobó la contraseña y abrió la sesión, con la persona recién leída de la base; si lanza, Payload
 * revoca esa sesión y deshace la transacción del ingreso (auth/operations/login.js:226-360 en 3.93.0).
 */
export const rechazarProvisoriaVencida: CollectionBeforeLoginHook = ({ user }) => {
  if (provisoriaVencida(user as DatosDeLaProvisoria, new Date())) throw new PermisoDenegado(MENSAJE_PROVISORIA_VENCIDA);
  return user;
};
