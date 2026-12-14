import { ValidationError, isolateObjectProperty } from "payload";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  PayloadRequest,
} from "payload";
import { exigir } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";
import { filtroDeClientas, puedeAdministrar } from "../permisos/motor";
import { CLAVE_DUENO_AXS } from "../permisos/perfilesDuenos";
import { idDeRelacion, personaDe, resolverPersona } from "../permisos/persona";

/**
 * Los hooks de `usuarios`: las reglas que comparan el antes y el después de un cambio sobre una
 * persona (reglas 7, 8, 9, 11 y 13 del diseño). Corren también cuando la API local saltea las
 * reglas de acceso (`overrideAccess: true`); el único exento es el actor de sistema, reconocido
 * por referencia. Las tareas 7 y 8 del plan los completan (el tope, el reparto de perfiles, los
 * últimos dueños, el registro de cambios).
 *
 * Dónde corre cada uno, comprobado en Payload 3.93.0:
 * - el alta, también la de `first-register` (auth/operations/registerFirstUser.js:37-42, con
 *   `overrideAccess: true`), pasa por `beforeChange`;
 * - la edición pasa por `beforeChange` con `originalDoc`, por id y en lote
 *   (collections/operations/utilities/update.js:158-169); pedir recuperar la clave también
 *   (auth/operations/forgotPassword.js:156-164, una edición que solo toca el token, con la
 *   persona de la petición si tiene sesión). Es la única escritura con hooks que Payload hace sola
 *   sobre una colección de autenticación sin quien opere, junto con el alta de `first-register`;
 *   las demás (inicio y cierre de sesión, renovar, desbloquear, restablecer, verificar) van por
 *   `payload.db` y no pasan por estos hooks;
 * - el borrado pasa por `beforeDelete`, por id y en lote, después de la regla de acceso
 *   (collections/operations/deleteByID.js:68-79, delete.js:105-115);
 * - el desbloqueo no pasa por ningún hook de cambio: borra el bloqueo con `payload.db.updateOne`
 *   (auth/strategies/local/resetLoginAttempts.js:5-14). Solo corren `beforeOperation`
 *   (auth/operations/unlock.js:26-31) y la regla `unlock` (:37-45, salteada con `overrideAccess`).
 */

/**
 * Lo que identifica y da acceso a una persona. Dentro de un pedido de recuperar la clave no cambia
 * nada de esto (DP11, enmendada tras la revisión de la tarea 5: sin persona no se cambia nada).
 */
export const CAMPOS_PROTEGIDOS = ["email", "password", "tipo", "perfiles", "alcance", "clientas"] as const;

/** Lo que nadie se cambia a sí mismo (DP17). */
export const CAMPOS_DE_ACCESO = ["tipo", "perfiles", "alcance", "clientas"] as const;

type Campo = (typeof CAMPOS_PROTEGIDOS)[number];
type Registro = Record<string, unknown>;

/**
 * Las altas del primer usuario de una base vacía (regla 11, DP11). Las suma solo el código que
 * comprobó que `usuarios` está vacía; se reconocen por referencia, nunca por `req.context` ni por
 * la forma del dato. Las consultan las reglas del alta que la eximen (tareas 7 y 8).
 */
const ALTAS_DEL_PRIMER_USUARIO = new WeakSet<PayloadRequest>();

/**
 * Los pedidos de recuperar una clave, cada uno con el correo que nombró, tal como Payload lo usa
 * para buscar la cuenta (auth/operations/forgotPassword.js:19: en minúsculas y sin espacios). La
 * marca no va en la petición de quien llama sino en una derivada que `reconocerPedidoDeRecuperarLaClave`
 * crea en el `beforeOperation` de esa operación y le devuelve a Payload, que sigue con ella
 * (:35-41) y hace con ella su única escritura con hooks (:156-164). Nadie más tiene esa petición:
 * quien llamó conserva la suya, que nunca queda marcada. Por eso no importa que la marca no termine
 * con la operación (Payload sale antes de escribir cuando no encuentra la cuenta o cuando se pidió
 * hace menos de `minRequestInterval`, :150-155): queda en un objeto que solo tuvo la operación ya
 * terminada. Además sirve **una sola vez** (la regla de editar la borra al mirarla) y **solo para la
 * cuenta de ese correo**, comparado tal cual con el guardado, como compara Payload (:51-55). Nunca
 * se lee de `req.context`.
 */
const PEDIDOS_DE_RECUPERAR_LA_CLAVE = new WeakMap<PayloadRequest, string>();

/** Lo que escribe la operación de recuperar la clave (auth/operations/forgotPassword.js:156-164). */
const CAMPOS_DEL_TOKEN: readonly string[] = ["resetPasswordToken", "resetPasswordExpiration"];

/** Los campos que Payload pone solo en cada escritura: no cuentan como un cambio pedido. */
const CAMPOS_QUE_PONE_PAYLOAD: readonly string[] = ["id", "createdAt", "updatedAt"];

/** Los ids de una lista de relaciones, ordenados, leídos como los lee la persona (`idDeRelacion`). */
function idsDe(valor: unknown): number[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map(idDeRelacion)
    .filter((id): id is number => id !== undefined)
    .sort((a, b) => a - b);
}

/** Un correo como Payload lo busca al recuperar la clave (forgotPassword.js:19). */
function correoDe(valor: unknown): string {
  return typeof valor === "string" ? valor.toLowerCase().trim() : "";
}

/** Si el cambio toca ese campo. Lo que no viene en el dato no cambia. */
function cambia(campo: Campo, antes: Registro, despues: Registro): boolean {
  if (!(campo in despues) || despues[campo] === undefined) return false;
  switch (campo) {
    case "password":
      // La clave guardada no se puede comparar: traer una es cambiarla.
      return typeof despues[campo] === "string" && despues[campo] !== "";
    case "email":
      return correoDe(despues[campo]) !== correoDe(antes[campo]);
    case "perfiles":
    case "clientas":
      return idsDe(despues[campo]).join(",") !== idsDe(antes[campo]).join(",");
    default:
      return despues[campo] !== antes[campo];
  }
}

function cambiaAlguno(campos: readonly Campo[], antes: Registro, despues: Registro): boolean {
  return campos.some((campo) => cambia(campo, antes, despues));
}

/** Un valor guardado, comparable: las relaciones por su id, lo vacío como `null`. */
function normalizado(valor: unknown): unknown {
  if (valor === undefined || valor === null) return null;
  if (valor instanceof Date) return valor.toISOString();
  if (Array.isArray(valor)) return valor.map(normalizado);
  if (typeof valor === "object") {
    const { id } = valor as Registro;
    if (typeof id === "number" || typeof id === "string") return id;
    return Object.fromEntries(Object.entries(valor as Registro).map(([clave, hijo]) => [clave, normalizado(hijo)]));
  }
  return valor;
}

/**
 * El cambio no toca nada fuera del token y su vencimiento, comparado con el documento guardado:
 * cada campo del dato tiene que valer lo mismo que antes. La clave no está en el documento
 * guardado, así que traer una cuenta como cambio.
 */
function soloCambiaElToken(antes: Registro, despues: Registro): boolean {
  if (cambiaAlguno(CAMPOS_PROTEGIDOS, antes, despues)) return false;
  return Object.keys(despues)
    .filter((campo) => !CAMPOS_DEL_TOKEN.includes(campo) && !CAMPOS_QUE_PONE_PAYLOAD.includes(campo))
    .every((campo) => JSON.stringify(normalizado(despues[campo])) === JSON.stringify(normalizado(antes[campo])));
}

/**
 * Si la petición es un pedido de recuperar la clave de esta cuenta. La marca se borra al mirarla,
 * coincida o no: la escritura de Payload es la primera edición de `usuarios` del pedido
 * (forgotPassword.js:156-164).
 */
function gastarPedidoDeRecuperarLaClave(req: PayloadRequest, antes: Registro): boolean {
  const correo = PEDIDOS_DE_RECUPERAR_LA_CLAVE.get(req);
  if (correo === undefined) return false;
  PEDIDOS_DE_RECUPERAR_LA_CLAVE.delete(req);
  return correo !== "" && correo === antes["email"];
}

function idDelDocumento(documento: Registro): number | undefined {
  const { id } = documento;
  return typeof id === "number" ? id : undefined;
}

/**
 * El alta sin persona (regla 11): solo en una base vacía, y nace dueño de Axs pida lo que pida. Si
 * el perfil dueño no existe (una base armada por `push`), nace sin perfiles: no se da nada
 * implícito, se arregla con `permisos:adoptar`.
 */
async function altaDelPrimerUsuario(req: PayloadRequest, data: Registro): Promise<Registro> {
  const { totalDocs } = await req.payload.count({ collection: "usuarios", overrideAccess: true, req });
  if (totalDocs > 0) throw new PermisoDenegado("Sin sesión no se crea a nadie.");
  const { docs } = await req.payload.find({
    collection: "perfiles",
    where: { and: [{ clave: { equals: CLAVE_DUENO_AXS } }, { tipo: { equals: "axs" } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  ALTAS_DEL_PRIMER_USUARIO.add(req);
  return { ...data, tipo: "axs", alcance: "todas", clientas: [], perfiles: docs[0] ? [docs[0].id] : [] };
}

/**
 * Regla 7 aplicada al alta (DP5): hace falta `personas.crear`, quien tiene una lista de clientas le
 * da al menos una, y la persona nueva no puede tener más acceso que quien la crea (sus clientas en
 * el alcance propio, su tipo y sus permisos). La tarea 7 cambia lo último por `cubrePersona`.
 */
export const defenderElAlta: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  if (esActorDeSistema(req.user)) return data;
  if (!req.user) return altaDelPrimerUsuario(req, data);

  const actor = await exigir(req, "personas.crear");
  if (!filtroDeClientas(actor).todas && idsDe(data["clientas"]).length === 0) {
    throw new ValidationError(
      { errors: [{ message: "Hay que asignarle al menos una clienta.", path: "clientas" }], req },
      req.t,
    );
  }
  const nueva = await personaDe(req, data);
  if (!nueva || !puedeAdministrar(actor, nueva)) {
    throw new PermisoDenegado("No se puede crear a una persona con más acceso.");
  }
  return data;
};

/**
 * Reglas 7, 8 y 13 al editar. El pedido de recuperar la clave de esta cuenta, con sesión o sin
 * ella, pasa si solo escribe el token y su vencimiento. Fuera de eso, sin una persona que opere (y
 * sin el actor de sistema) no se cambia nada (DP11, enmendada). Sobre sí misma, cada persona
 * cambia su correo y su clave, nunca su acceso. Sobre otra hace falta `personas.editar` y poder
 * administrarla antes y después del cambio: nadie toca a quien puede más, ni le da un alcance,
 * clientas o un tipo fuera de los suyos. Quién es "sí misma" sale del documento guardado, nunca del
 * dato del cambio.
 */
export const administrarSoloAQuienCabe: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update") return data;
  if (esActorDeSistema(req.user)) return data;
  const antes = (originalDoc ?? {}) as Registro;

  if (gastarPedidoDeRecuperarLaClave(req, antes) && soloCambiaElToken(antes, data)) return data;
  if (!req.user) throw new PermisoDenegado("Sin una persona que opere no se cambia a nadie.");

  const quienOpera = await resolverPersona(req);
  const idDelObjetivo = idDelDocumento(antes);
  if (quienOpera && idDelObjetivo !== undefined && quienOpera.id === idDelObjetivo) {
    if (cambiaAlguno(CAMPOS_DE_ACCESO, antes, data)) {
      throw new PermisoDenegado("Nadie puede cambiar sus propios perfiles, alcance, clientas ni tipo.");
    }
    return data;
  }

  const actor = await exigir(req, "personas.editar");
  const objetivo = await personaDe(req, antes);
  const resultado = await personaDe(req, data);
  if (!objetivo || !resultado || !puedeAdministrar(actor, objetivo) || !puedeAdministrar(actor, resultado)) {
    throw new PermisoDenegado("No se puede modificar a una persona con más acceso.");
  }
  return data;
};

/** Regla 7 al borrar: `personas.borrar`, y la propia persona o alguien a quien administra. */
export const borrarSoloAQuienCabe: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (esActorDeSistema(req.user)) return;
  if (!req.user) throw new PermisoDenegado("Sin sesión no se borra a nadie.");
  const actor = await exigir(req, "personas.borrar");
  const documento = await req.payload.findByID({ collection: "usuarios", id, depth: 0, overrideAccess: true, req });
  if (actor.id === documento.id) return;
  const objetivo = await personaDe(req, documento);
  if (!objetivo || !puedeAdministrar(actor, objetivo)) {
    throw new PermisoDenegado("No se puede borrar a una persona con más acceso.");
  }
};

/**
 * Regla 9: desbloquear exige `personas.editar` sobre esa persona. Va en `beforeOperation` porque
 * el desbloqueo no pasa por ningún otro hook, y corre antes de la regla de acceso
 * (auth/operations/unlock.js:26 y :37): por eso su respuesta no depende de lo guardado. Quien no
 * tiene el permiso recibe el rechazo antes de buscar a nadie, y para quien lo tiene una cuenta que
 * no existe y una que no administra dan el mismo rechazo.
 */
export const desbloquearSoloAQuienCabe: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== "unlock") return;
  if (esActorDeSistema(req.user)) return;
  if (!req.user) throw new PermisoDenegado("Sin sesión no se desbloquea ninguna cuenta.");
  const actor = await exigir(req, "personas.editar");
  const { data } = args as { data?: Registro };
  const { docs } = await req.payload.find({
    collection: "usuarios",
    where: { email: { equals: correoDe(data?.["email"]) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const objetivo = docs[0] ? await personaDe(req, docs[0]) : null;
  if (!objetivo || !puedeAdministrar(actor, objetivo)) {
    throw new PermisoDenegado("No se puede desbloquear esa cuenta.");
  }
};

/**
 * Reconoce el pedido de recuperar una clave por referencia: le devuelve a Payload sus argumentos con
 * una petición derivada y marca solo esa, atada al correo que nombra, limpio como lo limpia Payload
 * (forgotPassword.js:19). Comprobado en Payload 3.93.0:
 * - la operación sigue con los argumentos que devuelven los hooks (:35-41;
 *   collections/operations/utilities/buildBeforeOperation.js:10-21) y con su `req` hace la escritura
 *   del token (:156-164), confirma (:152, :224) y deshace (:228);
 * - la derivada es un `Proxy` sin propiedades propias (utilities/isolateObjectProperty.js:3-37, con
 *   una lista vacía): todo lo lee y lo escribe en la original, así que la transacción que abrió la
 *   operación sobre la original (:31; utilities/initTransaction.js) sigue siendo la misma, y el
 *   envío del correo y la respuesta no cambian;
 * - la API local de editar la recibe tal cual (`createLocalReq` devuelve el mismo objeto,
 *   utilities/createLocalReq.js:65-107) y la pasa a los hooks de la colección
 *   (collections/operations/updateByID.js:175-193, utilities/update.js:158-169);
 * - la operación devuelve solo el token (:226), el endpoint solo un mensaje
 *   (auth/endpoints/forgotPassword.js:14-27), y la marca no es una propiedad: no llega a quien llamó.
 */
export const reconocerPedidoDeRecuperarLaClave: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== "forgotPassword") return;
  const { data } = args as { data?: Registro };
  const deLaOperacion = isolateObjectProperty(req, []);
  PEDIDOS_DE_RECUPERAR_LA_CLAVE.set(deLaOperacion, correoDe(data?.["email"]));
  return { ...args, req: deLaOperacion };
};
