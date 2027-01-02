import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionAfterOperationHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  PayloadRequest,
  Where,
} from "payload";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { esDuenaDeClienta, esDuenoDeAxs } from "../permisos/motor";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS, TIPO_DEL_DUENO } from "../permisos/perfilesDuenos";
import { personaDe } from "../permisos/persona";
import type { Persona } from "../permisos/tipos";
import { clientaGuardada, conElCambio, cuantasPersonas, errorDeCampo, pasaElTope } from "./consultasDePersonas";

/**
 * La regla 4 sobre las personas (los últimos dueños no se pierden) y lo pendiente de cada operación
 * sobre `usuarios`, que se comprueba al terminarla (reglas 4 y 10 en lote). Separado de
 * `reglasDePersonas.ts`, que lo vuelve a exportar: las firmas del plan siguen saliendo de ahí.
 * Por qué se cuenta al terminar la operación, comprobado en Payload 3.93.0, está en
 * `comprobarAlTerminarLaOperacion` y en `decisiones.md` (tarea 7).
 */

type Registro = Record<string, unknown>;

/**
 * Lo que una operación sobre `usuarios` deja pendiente para comprobar al terminar, cuando ya
 * pasaron todos sus documentos (`comprobarAlTerminarLaOperacion`). Lo abre `prepararLaOperacion` en
 * el `beforeOperation` de cada alta, edición y borrado; se reconoce por referencia a la petición.
 */
interface Operacion {
  /** Una edición o un borrado en lote (con `where`, sin `id`). */
  enLote: boolean;
  /** Alguien dejó de tener el perfil dueño de Axs. */
  perdioDuenoDeAxs: boolean;
  /** Las clientas en las que alguien dejó de ser Dueña. */
  clientasQuePerdieronDuena: Set<number>;
  /** En lote: las clientas a las que se les sumó una persona de tipo clienta. */
  clientasConAltas: Set<number>;
}

const OPERACIONES = new WeakMap<PayloadRequest, Operacion>();

/**
 * Lo único que `respetarElTope` necesita de lo pendiente: si la operación en curso con esta petición
 * es un lote, anota esas clientas para contarlas al terminar y responde `true`; si no, no toca nada
 * y responde `false`. Lo pendiente en sí no sale de este módulo.
 */
export function anotarAltasDelLote(req: PayloadRequest, clientas: readonly number[]): boolean {
  const operacion = OPERACIONES.get(req);
  if (!operacion?.enLote) return false;
  for (const id of clientas) operacion.clientasConAltas.add(id);
  return true;
}

/**
 * La persona como está guardada, leída sin hooks y dentro de la transacción de `req`; `null` si no
 * existe. Con ella se sabe quién era una persona que se borra: el `doc` que recibe `afterDelete` lo da
 * forma el `select` de quien llama (`?select[perfiles]=false`) y le saca campos guardados.
 */
async function personaGuardada(req: PayloadRequest, id: number | string): Promise<Persona | null> {
  const fila = await req.payload.db.findOne<Registro & { id: number }>({
    collection: "usuarios",
    where: { id: { equals: Number(id) } },
    select: { tipo: true, alcance: true, perfiles: true, clientas: true },
    req,
  });
  return fila ? personaDe(req, fila) : null;
}

/** Las personas que se están borrando, como estaban antes de borrarlas, por petición y por id. */
const PERSONAS_ANTES_DE_BORRAR = new WeakMap<PayloadRequest, Map<string, Persona | null>>();

/**
 * El perfil dueño de esa clave, como lo guarda la base; `undefined` si no existe (una base de `push`). Lo usa también la entrega de los
 * accesos del alta, que le da a la persona nueva el perfil Titular de su cliente.
 */
export async function perfilDuenoGuardado(
  req: PayloadRequest,
  clave: typeof CLAVE_DUENO_AXS | typeof CLAVE_DUENA_CLIENTA,
): Promise<{ id: number; nombre: string } | undefined> {
  const { docs } = await req.payload.find({
    collection: "perfiles",
    where: { and: [{ clave: { equals: clave } }, { tipo: { equals: TIPO_DEL_DUENO[clave] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ? { id: docs[0].id, nombre: docs[0].nombre } : undefined;
}

/** Lo que una persona deja de ser al cambiar o al borrarse: dueño de Axs, y Dueña de qué clientas. */
interface Perdidas {
  duenoDeAxs: boolean;
  /** Cada clienta, con el campo que la pierde: el perfil o la clienta misma. */
  clientas: Array<{ id: number; campo: "perfiles" | "clientas" }>;
}

/** `despues` en `null`: la persona se borra. */
function perdidasDeDuenos(antes: Persona, despues: Persona | null): Perdidas {
  const sigueDuena = despues !== null && esDuenaDeClienta(despues);
  return {
    duenoDeAxs: esDuenoDeAxs(antes) && !(despues !== null && esDuenoDeAxs(despues)),
    clientas: esDuenaDeClienta(antes)
      ? antes.clientas
          .filter((id) => !(sigueDuena && despues.clientas.includes(id)))
          .map((id) => ({ id, campo: sigueDuena ? ("clientas" as const) : ("perfiles" as const) }))
      : [],
  };
}

/**
 * La primera pérdida que dejaría sin dueños: a Axs sin nadie con el perfil dueño de Axs (con tipo
 * `axs` y alcance `todas`, como lo reconoce `esDuenoDeAxs`), o a una clienta sin ninguna persona de
 * tipo clienta Dueña con ella. `sinContar` es la persona que cambia, cuando se mira antes del cambio.
 * El nombre del perfil se lee de la base.
 */
async function faltaDeDuenos(
  req: PayloadRequest,
  perdidas: Perdidas,
  sinContar?: number,
): Promise<{ mensaje: string; campo: "perfiles" | "clientas" } | null> {
  const duenoDeAxs = perdidas.duenoDeAxs ? await perfilDuenoGuardado(req, CLAVE_DUENO_AXS) : undefined;
  if (duenoDeAxs) {
    const condiciones: Where[] = [
      { perfiles: { in: [duenoDeAxs.id] } },
      { tipo: { equals: "axs" } },
      { alcance: { equals: "todas" } },
    ];
    if ((await cuantasPersonas(req, condiciones, sinContar)) === 0) {
      return { mensaje: `Tiene que quedar al menos una persona con el perfil «${duenoDeAxs.nombre}».`, campo: "perfiles" };
    }
  }
  if (perdidas.clientas.length === 0) return null;
  const perfil = await perfilDuenoGuardado(req, CLAVE_DUENA_CLIENTA);
  if (!perfil) return null;
  for (const { id, campo } of perdidas.clientas) {
    const clienta = await clientaGuardada(req, id);
    if (!clienta) continue;
    const condiciones: Where[] = [
      { perfiles: { in: [perfil.id] } },
      { tipo: { equals: "clienta" } },
      { clientas: { in: [id] } },
    ];
    if ((await cuantasPersonas(req, condiciones, sinContar)) === 0) {
      return {
        mensaje: `El cliente ${clienta.nombre} no puede quedarse sin una persona con el perfil «${perfil.nombre}».`,
        campo,
      };
    }
  }
  return null;
}

/**
 * Regla 4, antes del cambio: si la persona tenía el perfil dueño de Axs y deja de tenerlo (o se la
 * borra), tiene que quedar otra con él; por cada clienta en la que era Dueña y deja de serlo
 * (pierde el perfil o la clienta, o se la borra), tiene que quedar otra persona de tipo clienta
 * Dueña con ella. Al editar, `ValidationError`; al borrar, `ReglaIncumplida`. En lote no se mira
 * acá: los documentos pasan en paralelo y cada uno vería todavía a los otros, así que se comprueba
 * al terminar (`comprobarAlTerminarLaOperacion`). Borrar una clienta no pasa por acá: las filas de
 * `usuarios_rels` se van solas, y borrar un perfil dueño no se puede (está protegido).
 */
export const noDejarSinDuenos: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook } = {
  cambio: async ({ data, operation, originalDoc, req }) => {
    if (operation !== "update" || esActorDeSistema(req.user)) return data;
    if (OPERACIONES.get(req)?.enLote) return data;
    const guardado = (originalDoc ?? {}) as Registro;
    const antes = await personaDe(req, guardado);
    if (!antes) return data;
    const despues = await personaDe(req, conElCambio(guardado, data));
    const falta = await faltaDeDuenos(req, perdidasDeDuenos(antes, despues), antes.id);
    if (falta) throw errorDeCampo(req, falta.campo, falta.mensaje);
    return data;
  },
  borrado: async ({ id, req }) => {
    if (esActorDeSistema(req.user)) return;
    const antes = await personaGuardada(req, id);
    // `comprobarDuenosDespues.borrado` la necesita aunque sea un lote: después de borrar ya no está.
    const deLaPeticion = PERSONAS_ANTES_DE_BORRAR.get(req) ?? new Map<string, Persona | null>();
    deLaPeticion.set(String(id), antes);
    PERSONAS_ANTES_DE_BORRAR.set(req, deLaPeticion);
    // Lo que se pierde se anota acá, antes de borrar, y no solo en `afterDelete`: en un lote, un error
    // entre el borrado de la fila y `afterDelete` (por ejemplo en `afterRead`) se junta en `errors`, no
    // corre ese `afterDelete` y la operación se confirma igual (delete.js:160-232). Anotado acá, la
    // cuenta del final (`comprobarAlTerminarLaOperacion`) se hace siempre; si el borrado no llega a
    // ocurrir, solo se cuenta de más.
    const operacion = OPERACIONES.get(req);
    if (operacion && antes) anotarPerdidas(operacion, perdidasDeDuenos(antes, null));
    if (operacion?.enLote) return;
    if (!antes) return;
    const falta = await faltaDeDuenos(req, perdidasDeDuenos(antes, null), antes.id);
    if (falta) throw new ReglaIncumplida(falta.mensaje);
  },
};

function anotarPerdidas(operacion: Operacion, perdidas: Perdidas): void {
  if (perdidas.duenoDeAxs) operacion.perdioDuenoDeAxs = true;
  for (const { id } of perdidas.clientas) operacion.clientasQuePerdieronDuena.add(id);
}

/**
 * Regla 4, después del cambio o del borrado (R9): anota lo que cada documento dejó de ser, mirando
 * el documento de antes y el de después, para que `comprobarAlTerminarLaOperacion` vuelva a contar
 * cuando pasaron todos. En el borrado, `noDejarSinDuenos.borrado` ya lo anotó antes de borrar (por si
 * este hook no llega a correr); volver a anotarlo acá no cambia nada. No cuenta acá: en Payload
 * 3.93.0 un error de `afterChange` o `afterDelete` en un lote se junta en `errors` y no revierte la
 * transacción (update.js:288-298, delete.js:222-232); solo la revierte un error de `afterOperation`.
 * Actor de sistema exento.
 */
export const comprobarDuenosDespues: { cambio: CollectionAfterChangeHook; borrado: CollectionAfterDeleteHook } = {
  cambio: async ({ doc, operation, previousDoc, req }) => {
    if (operation !== "update" || esActorDeSistema(req.user)) return doc;
    const operacion = OPERACIONES.get(req);
    const antes = operacion ? await personaDe(req, previousDoc) : null;
    if (operacion && antes) anotarPerdidas(operacion, perdidasDeDuenos(antes, await personaDe(req, doc)));
    return doc;
  },
  borrado: async ({ doc, id, req }) => {
    if (esActorDeSistema(req.user)) return doc;
    const operacion = OPERACIONES.get(req);
    const deLaPeticion = PERSONAS_ANTES_DE_BORRAR.get(req);
    const antes = deLaPeticion?.get(String(id)) ?? null;
    deLaPeticion?.delete(String(id));
    if (operacion && antes) anotarPerdidas(operacion, perdidasDeDuenos(antes, null));
    return doc;
  },
};

/**
 * Abre lo pendiente de cada alta, edición y borrado de `usuarios` (`Operacion`). Corre antes de la
 * regla de acceso (DP6, tarea 5), así que no responde nada que dependa de lo guardado: solo rechaza
 * un lote sin transacción (`disableTransaction`, que solo pasa la API local), porque la comprobación
 * del final no tendría qué revertir. Va antes de `reconocerPedidoDeRecuperarLaClave`, que tiene que
 * quedar última.
 */
export const prepararLaOperacion: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== "create" && operation !== "update" && operation !== "delete") return;
  const { id, where, disableTransaction } = args as { id?: unknown; where?: unknown; disableTransaction?: unknown };
  const enLote = operation !== "create" && id === undefined && where !== undefined;
  if (enLote && disableTransaction === true && !esActorDeSistema(req.user)) {
    throw new PermisoDenegado("Una edición o un borrado de varias personas no se hace sin transacción.");
  }
  OPERACIONES.set(req, {
    enLote,
    perdioDuenoDeAxs: false,
    clientasQuePerdieronDuena: new Set(),
    clientasConAltas: new Set(),
  });
};

/**
 * Los nombres con que `afterOperation` recibe las operaciones que cambian algo, comprobado en Payload
 * 3.93.0: `create` (collections/operations/create.js:408), `update` (update.js:341, el lote), `updateByID`
 * (updateByID.js:218), `delete` (delete.js:265, el lote) y `deleteByID` (deleteByID.js:209). Las lecturas
 * también pasan por `afterOperation` (`find`, `findByID` y `count`: find.js:276, findByID.js:288,
 * count.js:71), y los hooks de acá no deben hacer nada con ellas. Los comparten la comprobación de los
 * dueños y el registro de cambios (`comprobarQueSeAnoto`): una sola lista para que no se separen.
 */
export const OPERACIONES_QUE_CAMBIAN: ReadonlySet<string> = new Set(["create", "update", "updateByID", "delete", "deleteByID"]);

/**
 * Reglas 4 y 10 al terminar la operación, dentro de su transacción y con `req`: tiene que quedar al
 * menos una persona con el perfil dueño de Axs si alguien lo perdió, cada clienta que perdió una
 * Dueña tiene que seguir con alguna, y en lote ninguna clienta a la que se le sumó gente pasa su
 * tope. Si no, el error revierte la operación entera: `afterOperation` corre una vez, después de
 * todos los documentos y antes de confirmar (update.js:338-348, delete.js:262-271), y su error llega
 * al `catch` que deshace la transacción (update.js:351-363, delete.js:273-276; también por id,
 * updateByID.js:215-240 y deleteByID.js:206-222). Así un borrado o una edición masiva no se lleva
 * juntos a los últimos dueños. Actor de sistema exento. **Límite conocido:** dos peticiones separadas
 * y simultáneas pueden dejar sin dueños; se recupera con `permisos:adoptar` (tarea 9).
 */
export const comprobarAlTerminarLaOperacion: CollectionAfterOperationHook = async ({ operation, req, result }) => {
  if (!OPERACIONES_QUE_CAMBIAN.has(operation)) return result;
  if (esActorDeSistema(req.user)) {
    OPERACIONES.delete(req);
    return result;
  }
  const operacion = OPERACIONES.get(req);
  // Sin lo pendiente (otra operación con la misma petición lo reemplazó y lo cerró) no se sabe qué
  // comprobar: se rechaza, y la operación entera se revierte.
  if (!operacion) throw new ReglaIncumplida("No se pudo comprobar la operación entera: no se hizo.");
  OPERACIONES.delete(req);
  const falta = await faltaDeDuenos(req, {
    duenoDeAxs: operacion.perdioDuenoDeAxs,
    clientas: [...operacion.clientasQuePerdieronDuena].map((id) => ({ id, campo: "perfiles" as const })),
  });
  if (falta) throw new ReglaIncumplida(falta.mensaje);
  const tope = await pasaElTope(req, [...operacion.clientasConAltas], undefined, 0);
  if (tope) throw tope;
  return result;
};
