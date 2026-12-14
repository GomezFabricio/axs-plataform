import { ValidationError, isolateObjectProperty } from "payload";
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
import { exigir } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import {
  cubreClientas,
  cubrePersona,
  esDuenaDeClienta,
  esDuenoDeAxs,
  filtroDeClientas,
  puedeAdministrar,
  puedeRepartir,
} from "../permisos/motor";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS, TIPO_DEL_DUENO } from "../permisos/perfilesDuenos";
import { idDeRelacion, perfilDesde, personaDe, resolverPersona } from "../permisos/persona";
import type { PerfilDePersona, Persona } from "../permisos/tipos";

/**
 * Los hooks de `usuarios`: las reglas que comparan el antes y el después de un cambio sobre una
 * persona (reglas 3, 4, 7, 8, 9, 10, 11 y 13 del diseño, y las combinaciones válidas de la sección
 * 5). Corren también cuando la API local saltea las reglas de acceso (`overrideAccess: true`); el
 * único exento es el actor de sistema, reconocido por referencia. La tarea 8 del plan los completa
 * con el registro de cambios.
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
 * - en una edición o un borrado en lote, Payload pasa cada documento por los hooks en paralelo
 *   (update.js:324, delete.js:244) dentro de una sola transacción, y el error de un documento no la
 *   revierte: lo junta en `errors` y sigue (update.js:288-298, delete.js:222-232). Solo un error de
 *   `afterOperation`, que corre una vez después de todos, la revierte entera (update.js:338-347 y
 *   :362, delete.js:262-275). Por eso las reglas 4 y 10 se vuelven a comprobar ahí (ver
 *   `comprobarAlTerminarLaOperacion`);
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

/**
 * Lo que se reparte (regla 3): un cambio sobre otra persona que solo toca esto alcanza con cubrirla
 * (`cubrePersona`); lo que se le puede dar lo decide `repartirSoloLoQueCabe` (DP17).
 */
export const CAMPOS_DE_ASIGNACION = ["perfiles", "alcance", "clientas"] as const;

/** R1: quien tiene una lista de clientas no deja a una persona sin ninguna (al crear y al editar). */
const MENSAJE_SIN_CLIENTAS = "Hay que asignarle al menos una clienta.";

/** Lo que decide si una persona tiene una combinación válida (diseño, sección 5). */
const CAMPOS_DE_LA_COMBINACION = ["tipo", "perfiles", "alcance"] as const;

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
 * El cambio no toca nada fuera de `campos`, comparado con el documento guardado: los campos que
 * identifican y dan acceso, con `cambia`; el resto, campo por campo como en `soloCambiaElToken`.
 */
function soloCambian(campos: readonly Campo[], antes: Registro, despues: Registro): boolean {
  const protegidos: readonly string[] = CAMPOS_PROTEGIDOS;
  if (cambiaAlguno(CAMPOS_PROTEGIDOS.filter((campo) => !campos.includes(campo)), antes, despues)) return false;
  return Object.keys(despues)
    .filter((campo) => !protegidos.includes(campo) && !CAMPOS_QUE_PONE_PAYLOAD.includes(campo))
    .every((campo) => JSON.stringify(normalizado(despues[campo])) === JSON.stringify(normalizado(antes[campo])));
}

/** La persona que quedaría: lo guardado con lo que trae el cambio encima. Lo que no viene, no cambia. */
function conElCambio(antes: Registro, data: Registro): Registro {
  const resultado: Registro = { ...antes };
  for (const [campo, valor] of Object.entries(data)) {
    if (valor !== undefined) resultado[campo] = valor;
  }
  return resultado;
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
 * Regla 7 aplicada al alta (DP5, DP17): hace falta `personas.crear`, quien tiene una lista de
 * clientas le da al menos una, y quien la crea la cubre (`cubrePersona`: su tipo y sus clientas en
 * el alcance propio). Qué perfiles, alcance y clientas se le pueden dar lo decide la regla 3
 * (`repartirSoloLoQueCabe`), no los permisos de quien la crea.
 */
export const defenderElAlta: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  if (esActorDeSistema(req.user)) return data;
  if (!req.user) return altaDelPrimerUsuario(req, data);

  const actor = await exigir(req, "personas.crear");
  if (!filtroDeClientas(actor).todas && idsDe(data["clientas"]).length === 0) {
    throw new ValidationError(
      { errors: [{ message: MENSAJE_SIN_CLIENTAS, path: "clientas" }], req },
      req.t,
    );
  }
  const nueva = await personaDe(req, data);
  if (!nueva || !cubrePersona(actor, nueva)) {
    throw new PermisoDenegado("No se puede crear a una persona fuera del alcance propio.");
  }
  return data;
};

/**
 * Reglas 7, 8 y 13 al editar. El pedido de recuperar la clave de esta cuenta, con sesión o sin
 * ella, pasa si solo escribe el token y su vencimiento. Fuera de eso, sin una persona que opere (y
 * sin el actor de sistema) no se cambia nada (DP11, enmendada). Sobre sí misma, cada persona
 * cambia su correo y su clave, nunca su acceso. Sobre otra hace falta `personas.editar` y, según lo
 * que cambie (DP17):
 * - si solo cambian sus perfiles, su alcance o sus clientas (`CAMPOS_DE_ASIGNACION`), cubrirla
 *   (`cubrePersona`): lo que se le puede dar o quitar lo decide la regla 3, en
 *   `repartirSoloLoQueCabe`;
 * - si cambia cualquier otro campo, o ninguno, poder administrarla antes y después del cambio
 *   (`puedeAdministrar`): nadie toca a quien puede más, ni le da un tipo fuera del suyo.
 * Quién es "sí misma" sale del documento guardado, nunca del dato del cambio.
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
  if (cambiaAlguno(CAMPOS_DE_ASIGNACION, antes, data) && soloCambian(CAMPOS_DE_ASIGNACION, antes, data)) {
    if (!objetivo || !cubrePersona(actor, objetivo)) {
      throw new PermisoDenegado("No se puede modificar a una persona fuera del alcance propio.");
    }
    return data;
  }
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

/* ------------------------------------------------------------------------------------------------
 * Reglas 3, 4 y 10 y las combinaciones válidas (tarea 7). Corren en `create` y `update` después de
 * las de arriba. En el alta del primer usuario (`ALTAS_DEL_PRIMER_USUARIO`) no corren las reglas 3
 * y 10; nunca se mira `req.context`.
 * --------------------------------------------------------------------------------------------- */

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

/** Un perfil guardado con su nombre, para los mensajes. */
interface PerfilConNombre {
  nombre: string;
  perfil: PerfilDePersona;
}

/** Los perfiles guardados de esos ids, en una consulta. Un id que no existe no aparece. */
async function perfilesGuardados(req: PayloadRequest, ids: readonly number[]): Promise<PerfilConNombre[]> {
  if (ids.length === 0) return [];
  const { docs } = await req.payload.find({
    collection: "perfiles",
    where: { id: { in: [...ids] } },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return docs.flatMap((doc) => {
    const perfil = perfilDesde(doc as unknown as Registro);
    return perfil ? [{ nombre: doc.nombre, perfil }] : [];
  });
}

/** El perfil dueño de esa clave, como lo guarda la base; `undefined` si no existe (una base de `push`). */
async function perfilDuenoGuardado(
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

/** Una clienta guardada; `undefined` si no existe (la validación del campo rechaza ese id después). */
async function clientaGuardada(
  req: PayloadRequest,
  id: number,
): Promise<{ nombre: string; maximoDePersonas: number } | undefined> {
  const { docs } = await req.payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ? { nombre: docs[0].nombre, maximoDePersonas: docs[0].maximoDePersonas } : undefined;
}

/** Cuántas personas cumplen todo eso, sin reglas de acceso y dentro de la transacción de `req`. */
async function cuantasPersonas(req: PayloadRequest, condiciones: Where[], sinContar?: number): Promise<number> {
  const todas = sinContar === undefined ? condiciones : [...condiciones, { id: { not_equals: sinContar } }];
  const { totalDocs } = await req.payload.count({
    collection: "usuarios",
    where: { and: todas },
    overrideAccess: true,
    req,
  });
  return totalDocs;
}

function errorDeCampo(req: PayloadRequest, campo: string, mensaje: string): ValidationError {
  return new ValidationError({ errors: [{ message: mensaje, path: campo }], req }, req.t);
}

/**
 * Combinaciones válidas (diseño, sección 5), sobre lo guardado con el cambio encima: una persona
 * tiene solo perfiles de su tipo, una persona de una clienta tiene siempre alcance `asignadas`, y
 * quien tiene el perfil dueño de Axs tiene alcance `todas`. Es una regla del dato, no de quien opera:
 * vale para todos. Al editar solo se mira si el cambio toca el tipo, los perfiles o el alcance, para
 * que una persona guardada antes de esta regla con una combinación inválida pueda seguir cambiando
 * su correo o recuperando su clave.
 */
export const validarCombinacion: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const antes = operation === "update" ? ((originalDoc ?? {}) as Registro) : {};
  // DP7: el tipo no cambia después del alta. El acceso de campo lo cierra por HTTP; con
  // `overrideAccess` no corre, así que se mira acá. Solo el actor de sistema puede.
  if (operation === "update" && cambia("tipo", antes, data) && !esActorDeSistema(req.user)) {
    throw new PermisoDenegado("El tipo de una persona no cambia después del alta.");
  }
  if (operation === "update" && !cambiaAlguno(CAMPOS_DE_LA_COMBINACION, antes, data)) return data;
  const persona = conElCambio(antes, data);
  const { tipo, alcance } = persona;
  const perfiles = await perfilesGuardados(req, idsDe(persona["perfiles"]));
  const errores: Array<{ message: string; path: string }> = [];

  const deOtroTipo = perfiles.filter(({ perfil }) => perfil.tipo !== tipo);
  if (deOtroTipo.length > 0) {
    errores.push({
      path: "perfiles",
      message: `Una persona de tipo ${String(tipo)} solo puede tener perfiles de tipo ${String(tipo)}: ${deOtroTipo
        .map(({ nombre }) => `«${nombre}»`)
        .join(", ")}.`,
    });
  }
  if (tipo === "clienta" && alcance === "todas") {
    errores.push({ path: "alcance", message: "Una persona de una clienta no puede tener alcance todas." });
  }
  const duenoDeAxs = perfiles.find(({ perfil }) => perfil.tipo === "axs" && perfil.clave === CLAVE_DUENO_AXS);
  if (duenoDeAxs && alcance !== "todas") {
    errores.push({ path: "alcance", message: `Quien tiene el perfil «${duenoDeAxs.nombre}» tiene que tener alcance todas.` });
  }
  if (errores.length > 0) throw new ValidationError({ errors: errores, req }, req.t);
  return data;
};

/**
 * Regla 3 para personas (DP16, DP17), solo si cambian los perfiles, el alcance o las clientas (al
 * crear, contra nada). Un perfil normal lo da o lo quita cualquiera con `personas.asignarPerfiles`
 * que cubra a la persona, aunque no tenga sus permisos; uno con reservados, solo un dueño
 * (`puedeRepartir`, con las clientas de la persona antes y después, juntas). Nadie da un alcance
 * `todas` sin tenerlo, ni una clienta fuera de las suyas. No compara los permisos del perfil con los
 * de quien opera. El permiso se exige acá (`exigir`) para que valga también con `overrideAccess`, que
 * saltea el acceso de campo.
 */
export const repartirSoloLoQueCabe: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  // Redundante a propósito: `PERSONA_DE_SISTEMA` es dueño de Axs y pasaría cada comprobación de
  // abajo; se deja para que la única exención de las reglas siga siendo explícita y por referencia.
  if (esActorDeSistema(req.user)) return data;
  if (operation === "create" && ALTAS_DEL_PRIMER_USUARIO.has(req)) return data;
  const antes = operation === "update" ? ((originalDoc ?? {}) as Registro) : {};
  if (!cambiaAlguno(CAMPOS_DE_ASIGNACION, antes, data)) return data;
  const actor = req.user ? await resolverPersona(req) : null;
  if (!actor) throw new PermisoDenegado("Sin una persona que opere no se asigna nada.");
  const despues = conElCambio(antes, data);
  const clientasDeAntes = idsDe(antes["clientas"]);
  const clientasDeDespues = idsDe(despues["clientas"]);

  if (cambia("perfiles", antes, data)) {
    await exigir(req, "personas.asignarPerfiles");
    const previos = idsDe(antes["perfiles"]);
    const nuevos = idsDe(despues["perfiles"]);
    const tocados = [...nuevos.filter((id) => !previos.includes(id)), ...previos.filter((id) => !nuevos.includes(id))];
    const clientas = [...new Set([...clientasDeAntes, ...clientasDeDespues])];
    for (const { nombre, perfil } of await perfilesGuardados(req, tocados)) {
      if (!puedeRepartir(actor, perfil, clientas)) {
        throw new PermisoDenegado(`Solo un dueño puede dar o quitar un perfil con permisos reservados: «${nombre}».`);
      }
    }
  }
  if (despues["alcance"] === "todas" && antes["alcance"] !== "todas" && !filtroDeClientas(actor).todas) {
    throw new PermisoDenegado("Nadie da un alcance mayor que el suyo.");
  }
  const sumadas = clientasDeDespues.filter((id) => !clientasDeAntes.includes(id));
  if (sumadas.length > 0 && !cubreClientas(actor, "asignadas", sumadas)) {
    throw new PermisoDenegado("Nadie da una clienta que no tiene.");
  }
  // R1 también al editar (decidido tras la revisión de la tarea 7): quien tiene una lista de
  // clientas no deja a una persona sin ninguna. Sacar a alguien de la clienta propia es borrarlo.
  const sinNinguna = despues["alcance"] === "asignadas" && clientasDeDespues.length === 0;
  if (operation === "update" && cambia("clientas", antes, data) && sinNinguna && !filtroDeClientas(actor).todas) {
    throw errorDeCampo(req, "clientas", MENSAJE_SIN_CLIENTAS);
  }
  return data;
};

/** Las clientas a las que el cambio le suma una persona que cuenta para el tope (de tipo clienta). */
function clientasQueSuman(antes: Registro, despues: Registro): number[] {
  if (despues["tipo"] !== "clienta") return [];
  const previas = antes["tipo"] === "clienta" ? idsDe(antes["clientas"]) : [];
  return idsDe(despues["clientas"]).filter((id) => !previas.includes(id));
}

function mensajeDelTope(nombre: string, maximo: number): string {
  return maximo === 1
    ? `La clienta ${nombre} ya tiene la persona que incluye su plan.`
    : `La clienta ${nombre} ya tiene las ${maximo} personas que incluye su plan.`;
}

/**
 * La primera de esas clientas que pasaría su `maximoDePersonas`: las personas de tipo clienta que la
 * tienen (sin contar a `sinContar`) más `suma`. Una clienta que no existe no cuenta.
 */
async function pasaElTope(
  req: PayloadRequest,
  clientas: readonly number[],
  sinContar: number | undefined,
  suma: number,
): Promise<ValidationError | null> {
  for (const id of clientas) {
    const clienta = await clientaGuardada(req, id);
    if (!clienta) continue;
    const personas = await cuantasPersonas(req, [{ tipo: { equals: "clienta" } }, { clientas: { in: [id] } }], sinContar);
    if (personas + suma > clienta.maximoDePersonas) {
      return errorDeCampo(req, "clientas", mensajeDelTope(clienta.nombre, clienta.maximoDePersonas));
    }
  }
  return null;
}

/**
 * Regla 10: por cada clienta que se le suma a una persona de tipo clienta, las personas de tipo
 * clienta que ya la tienen (sin contar a esta) más una no pasan `maximoDePersonas`. Vale también
 * para Axs; la gente de Axs no cuenta. En lote no se cuenta acá: los documentos pasan en paralelo y
 * ninguno vería a los otros, así que se anota la clienta y se cuenta al terminar la operación.
 */
export const respetarElTope: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (esActorDeSistema(req.user)) return data;
  // Inalcanzable a propósito: el primer usuario nace sin clientas (DP11) y no hay nada que contar.
  // Se deja porque el plan exime de las reglas 3 y 10 a esa alta. Este hook es el último que mira la
  // marca: después de él no le sirve a nadie, y se borra.
  if (operation === "create" && ALTAS_DEL_PRIMER_USUARIO.delete(req)) return data;
  const antes = operation === "update" ? ((originalDoc ?? {}) as Registro) : {};
  const sumadas = clientasQueSuman(antes, conElCambio(antes, data));
  if (sumadas.length === 0) return data;
  const operacion = OPERACIONES.get(req);
  if (operacion?.enLote) {
    for (const id of sumadas) operacion.clientasConAltas.add(id);
    return data;
  }
  const error = await pasaElTope(req, sumadas, idDelDocumento(antes), 1);
  if (error) throw error;
  return data;
};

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
        mensaje: `La clienta ${clienta.nombre} no puede quedarse sin una persona con el perfil «${perfil.nombre}».`,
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
    if (OPERACIONES.get(req)?.enLote) return;
    const documento = await req.payload.findByID({ collection: "usuarios", id, depth: 0, overrideAccess: true, req });
    const antes = await personaDe(req, documento);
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
 * cuando pasaron todos. No cuenta acá: en Payload 3.93.0 un error de `afterChange` o `afterDelete` en
 * un lote se junta en `errors` y no revierte la transacción (update.js:288-298, delete.js:222-232);
 * solo la revierte un error de `afterOperation`. Actor de sistema exento.
 */
export const comprobarDuenosDespues: { cambio: CollectionAfterChangeHook; borrado: CollectionAfterDeleteHook } = {
  cambio: async ({ doc, operation, previousDoc, req }) => {
    if (operation !== "update" || esActorDeSistema(req.user)) return doc;
    const operacion = OPERACIONES.get(req);
    const antes = operacion ? await personaDe(req, previousDoc) : null;
    if (operacion && antes) anotarPerdidas(operacion, perdidasDeDuenos(antes, await personaDe(req, doc)));
    return doc;
  },
  borrado: async ({ doc, req }) => {
    if (esActorDeSistema(req.user)) return doc;
    const operacion = OPERACIONES.get(req);
    const antes = operacion ? await personaDe(req, doc) : null;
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

const OPERACIONES_QUE_CAMBIAN = new Set(["create", "update", "updateByID", "delete", "deleteByID"]);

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
