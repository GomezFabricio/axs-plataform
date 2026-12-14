import { ValidationError } from "payload";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeValidateHook,
  PayloadRequest,
} from "payload";
import { exigir } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { CATALOGO } from "../permisos/catalogo";
import { PermisoDenegado } from "../permisos/errores";
import { completarPermisos, esDuenoDeAxs, reservadosDelPerfil, tieneReservados } from "../permisos/motor";
import { resolverPersona } from "../permisos/persona";
import type { PerfilDePersona, Persona, TipoDePersona } from "../permisos/tipos";

/**
 * Los hooks de `perfiles`: las reglas que comparan el antes y el después de un cambio sobre un
 * perfil (reglas 3 y 4 del diseño). Corren también cuando la API local saltea las reglas de acceso
 * (`overrideAccess: true`); el único exento es el actor de sistema, reconocido por referencia.
 *
 * Dónde corre cada uno, comprobado en Payload 3.93.0:
 * - `beforeValidate` y `beforeChange` de la colección corren en cada edición, por id y en lote:
 *   la edición en lote llama a `updateDocument` por cada documento
 *   (collections/operations/update.js:199 y :247), y ahí corren los hooks de la colección, primero
 *   `beforeValidate` y después `beforeChange` (collections/operations/utilities/update.js:137-168),
 *   con el documento guardado en `originalDoc`. Lo mismo la edición por id
 *   (collections/operations/updateByID.js:175) y el alta (collections/operations/create.js:183-199).
 *   Los dos van antes de la validación de los campos (la de `beforeChange` de los campos), así que
 *   `beforeValidate` sirve para completar los permisos antes de que se valide el select. El acceso
 *   de campo (`protegido`, `clave`, `tipo`) corre antes que los dos, en `beforeValidate` de los
 *   campos, y con `overrideAccess` no corre: por eso las reglas miran el resultado y no confían en
 *   que esos campos no lleguen.
 * - `beforeDelete` corre por cada documento, en el borrado por id
 *   (collections/operations/deleteByID.js:68-79) y en el borrado en lote
 *   (collections/operations/delete.js:105-115), siempre después de la regla de acceso y sin el
 *   documento: solo recibe el `id`. Por eso los hooks de borrado lo cargan.
 * - En una edición o un borrado en lote los errores de un documento no cortan a los demás: Payload
 *   los junta en `errors` (update.js:293, delete.js:227) y los otros siguen. Cada perfil pasa por
 *   las reglas por separado, así que ninguno se escapa por ir con otro (lo fija un test).
 *
 * Las reglas miran el perfil guardado y el resultado del cambio, los dos: un perfil que ya tiene un
 * permiso reservado no lo toca quien no es dueño, y tampoco el cambio que se lo suma. El efecto de
 * editar un perfil llega a quienes lo tienen en su próxima petición (la puerta resuelve los perfiles
 * una vez por petición), por eso "un perfil que tengo" y "un perfil con reservados" se juzgan sobre
 * lo guardado y sobre el resultado.
 */

type Registro = Record<string, unknown>;

const MENSAJE_PROTEGIDO = "Este perfil está protegido: no se puede editar ni borrar.";

function esTipo(valor: unknown): valor is TipoDePersona {
  return valor === "axs" || valor === "clienta";
}

function clavesDe(valor: unknown): string[] {
  return Array.isArray(valor) ? valor.filter((clave): clave is string => typeof clave === "string") : [];
}

/** El perfil como lo ve el motor: lo guardado, o lo que quedaría tras un cambio. */
function comoPerfilDePersona(perfil: Registro): PerfilDePersona | null {
  if (!esTipo(perfil["tipo"])) return null;
  return {
    id: typeof perfil["id"] === "number" ? perfil["id"] : null,
    tipo: perfil["tipo"],
    clave: typeof perfil["clave"] === "string" ? perfil["clave"] : null,
    permisos: clavesDe(perfil["permisos"]),
  };
}

/** El perfil que quedaría: lo guardado con lo que trae el cambio encima. Lo que no viene, no cambia. */
function conElCambio(antes: Registro, data: Registro): Registro {
  const resultado: Registro = { ...antes };
  for (const [campo, valor] of Object.entries(data)) {
    if (valor !== undefined) resultado[campo] = valor;
  }
  return resultado;
}

async function cargarPerfil(req: PayloadRequest, id: number | string): Promise<Registro> {
  return (await req.payload.findByID({
    collection: "perfiles",
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })) as unknown as Registro;
}

/**
 * Antes de que se valide el select: suma lo que cada permiso requiere y descarta lo que el código
 * ya no tiene. Un protegido no guarda una lista: tiene todo lo de su tipo.
 */
export const completarPermisosDelPerfil: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
  if (!data) return data;
  if (data["protegido"] === true || (data["protegido"] === undefined && originalDoc?.["protegido"] === true)) {
    return { ...data, permisos: [] };
  }
  if (!Array.isArray(data["permisos"])) return data;
  return { ...data, permisos: completarPermisos(clavesDe(data["permisos"])) };
};

/** Un perfil de tipo `clienta` solo admite permisos de nivel `clienta` (diseño, sección 4). */
export const soloPermisosDelTipo: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const resultado = conElCambio((originalDoc ?? {}) as Registro, data as Registro);
  if (resultado["tipo"] !== "clienta") return data;
  const deMas = clavesDe(resultado["permisos"])
    .filter((clave) => CATALOGO.permisos.get(clave)?.nivel !== "clienta")
    .sort();
  if (deMas.length === 0) return data;
  throw new ValidationError(
    {
      errors: [
        {
          message: `Un perfil de tipo clienta solo puede tener permisos de nivel clienta: ${deMas.join(", ")}.`,
          path: "permisos",
        },
      ],
      req,
    },
    req.t,
  );
};

/** Los perfiles protegidos (los dueños) no se editan ni se borran, salvo el actor de sistema. */
export const protegerPerfilesDuenos: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook } = {
  cambio: ({ data, operation, originalDoc, req }) => {
    if (operation !== "update") return data;
    if (esActorDeSistema(req.user)) return data;
    if ((originalDoc as Registro | undefined)?.["protegido"] === true) throw new PermisoDenegado(MENSAJE_PROTEGIDO);
    return data;
  },
  borrado: async ({ id, req }) => {
    if (esActorDeSistema(req.user)) return;
    if ((await cargarPerfil(req, id))["protegido"] === true) throw new PermisoDenegado(MENSAJE_PROTEGIDO);
  },
};

/** Los perfiles de la persona que opera, por id: lo único que importa para la traba del perfil propio. */
function tieneElPerfil(persona: Persona, id: unknown): boolean {
  return typeof id === "number" && persona.perfiles.some((perfil) => perfil.id === id);
}

/**
 * Regla 3 sobre los perfiles: un perfil con permisos reservados, antes o después del cambio, lo
 * toca solo el dueño de Axs. Compara los dos y nombra los reservados de ambos, ordenados.
 */
function exigirDuenoSiHayReservados(persona: Persona, antes: PerfilDePersona | null, despues: PerfilDePersona | null): void {
  const perfiles = [antes, despues].filter((perfil): perfil is PerfilDePersona => perfil !== null);
  if (!perfiles.some((perfil) => tieneReservados(perfil))) return;
  if (esDuenoDeAxs(persona)) return;
  const claves = [...new Set(perfiles.flatMap((perfil) => reservadosDelPerfil(perfil)))].sort();
  throw new PermisoDenegado(
    `Solo el dueño de Axs crea, edita o borra un perfil con permisos reservados: ${claves.join(", ")}.`,
  );
}

/** La persona que opera, o `PermisoDenegado` si no hay ninguna (paso 2 de `quienCambiaPerfiles`). */
async function quienOpera(req: PayloadRequest): Promise<Persona> {
  const persona = await resolverPersona(req);
  if (!persona) throw new PermisoDenegado("Sin sesión no se cambian perfiles.");
  return persona;
}

/**
 * Quién cambia perfiles (regla 3 y la traba de DP17). En este orden: el actor de sistema pasa; sin
 * persona, rechazo; hace falta el permiso de la operación (también con `overrideAccess`); nadie edita
 * ni borra un perfil que tiene; y un perfil con reservados, antes o después, solo lo toca el dueño
 * de Axs. Quién es "quien lo tiene" sale del perfil guardado, nunca del dato del cambio.
 */
export const quienCambiaPerfiles: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook } = {
  cambio: async ({ data, operation, originalDoc, req }) => {
    if (esActorDeSistema(req.user)) return data;
    const persona = await quienOpera(req);
    await exigir(req, operation === "create" ? "perfiles.crear" : "perfiles.editar");

    const guardado = operation === "update" ? ((originalDoc ?? {}) as Registro) : null;
    if (guardado && tieneElPerfil(persona, guardado["id"])) throw new PermisoDenegado("Nadie puede editar ni borrar un perfil que tiene.");

    const despues = conElCambio(guardado ?? {}, data as Registro);
    exigirDuenoSiHayReservados(persona, guardado && comoPerfilDePersona(guardado), comoPerfilDePersona(despues));
    return data;
  },
  borrado: async ({ id, req }) => {
    if (esActorDeSistema(req.user)) return;
    const persona = await quienOpera(req);
    await exigir(req, "perfiles.borrar");

    const guardado = await cargarPerfil(req, id);
    if (tieneElPerfil(persona, guardado["id"])) throw new PermisoDenegado("Nadie puede editar ni borrar un perfil que tiene.");
    exigirDuenoSiHayReservados(persona, comoPerfilDePersona(guardado), null);
  },
};
