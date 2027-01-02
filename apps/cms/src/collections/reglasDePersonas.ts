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
import { cubreClientas, cubrePersona, filtroDeClientas, puedeAdministrar, puedeRepartir } from "../permisos/motor";
import { CLAVE_DUENO_AXS } from "../permisos/perfilesDuenos";
import { idsDeRelaciones, perfilDesde, personaDe, resolverPersona } from "../permisos/persona";
import { etiquetaDelTipo } from "../permisos/tipos";
import type { PerfilDePersona } from "../permisos/tipos";
import { conElCambio, errorDeCampo, pasaElTope } from "./consultasDePersonas";
import { anotarAltasDelLote } from "./reglasDeDuenos";

/**
 * La regla 4 y lo pendiente de cada operación viven en `reglasDeDuenos.ts`; se exportan también
 * desde acá, donde los nombra el plan.
 */
export {
  comprobarAlTerminarLaOperacion,
  comprobarDuenosDespues,
  noDejarSinDuenos,
  prepararLaOperacion,
} from "./reglasDeDuenos";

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
 *   `comprobarAlTerminarLaOperacion`, en `reglasDeDuenos.ts`);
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
const MENSAJE_SIN_CLIENTAS = "Hay que asignarle al menos un cliente.";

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
      return idsDeRelaciones(despues[campo]).join(",") !== idsDeRelaciones(antes[campo]).join(",");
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
  if (!filtroDeClientas(actor).todas && idsDeRelaciones(data["clientas"]).length === 0) {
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
      throw new PermisoDenegado("Nadie puede cambiar sus propios perfiles, alcance, clientes ni tipo.");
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
 * Reglas 3 y 10 y las combinaciones válidas (tarea 7; la 4, en `reglasDeDuenos.ts`). Corren en
 * `create` y `update` después de las de arriba. En el alta del primer usuario
 * (`ALTAS_DEL_PRIMER_USUARIO`) no corren las reglas 3 y 10; nunca se mira `req.context`.
 * --------------------------------------------------------------------------------------------- */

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
  const perfiles = await perfilesGuardados(req, idsDeRelaciones(persona["perfiles"]));
  const errores: Array<{ message: string; path: string }> = [];

  const deOtroTipo = perfiles.filter(({ perfil }) => perfil.tipo !== tipo);
  if (deOtroTipo.length > 0) {
    errores.push({
      path: "perfiles",
      message: `Una persona de tipo ${etiquetaDelTipo(tipo)} solo puede tener perfiles de tipo ${etiquetaDelTipo(tipo)}: ${deOtroTipo
        .map(({ nombre }) => `«${nombre}»`)
        .join(", ")}.`,
    });
  }
  if (tipo === "clienta" && alcance === "todas") {
    errores.push({ path: "alcance", message: "Una persona de un cliente no puede tener alcance todas." });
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
 * (`puedeRepartir`, con las clientas de la persona antes y después, juntas). Ampliarle el alcance a
 * `todas` o sumarle una clienta juzga igual cada perfil que conserva. Nadie da un alcance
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
  const clientasDeAntes = idsDeRelaciones(antes["clientas"]);
  const clientasDeDespues = idsDeRelaciones(despues["clientas"]);
  const clientas = [...new Set([...clientasDeAntes, ...clientasDeDespues])];
  const previos = idsDeRelaciones(antes["perfiles"]);
  const nuevos = idsDeRelaciones(despues["perfiles"]);

  if (cambia("perfiles", antes, data)) {
    await exigir(req, "personas.asignarPerfiles");
    const tocados = [...nuevos.filter((id) => !previos.includes(id)), ...previos.filter((id) => !nuevos.includes(id))];
    const guardados = await perfilesGuardados(req, tocados);
    // Quien es de una clienta solo ve los perfiles de tipo clienta (DP5): uno de Axs le responde lo
    // mismo que uno que no existe, así ninguna respuesta le dice qué perfiles de Axs hay.
    const queVe = guardados.filter(({ perfil }) => actor.tipo !== "clienta" || perfil.tipo === "clienta");
    const sumados = nuevos.filter((id) => !previos.includes(id));
    if (actor.tipo === "clienta" && sumados.some((id) => !queVe.some(({ perfil }) => perfil.id === id))) {
      throw new PermisoDenegado("Ese perfil no está entre los que se pueden asignar.");
    }
    for (const { nombre, perfil } of guardados) {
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
    throw new PermisoDenegado("Nadie da un cliente que no tiene.");
  }
  // Ampliar el alcance o sumar una clienta también reparte lo que dan los perfiles que la persona
  // conserva: un permiso reservado de plataforma empieza a valer con `todas`, y una Dueña pasa a ser
  // Dueña de la clienta nueva. Por eso esos perfiles pasan por la misma regla que los que se dan.
  const amplia = (despues["alcance"] === "todas" && antes["alcance"] !== "todas") || sumadas.length > 0;
  if (amplia) {
    const conservados = nuevos.filter((id) => previos.includes(id));
    for (const { nombre, perfil } of await perfilesGuardados(req, conservados)) {
      if (!puedeRepartir(actor, perfil, clientas)) {
        throw new PermisoDenegado(`Solo un dueño puede dar o quitar un perfil con permisos reservados: «${nombre}».`);
      }
    }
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
  const previas = antes["tipo"] === "clienta" ? idsDeRelaciones(antes["clientas"]) : [];
  return idsDeRelaciones(despues["clientas"]).filter((id) => !previas.includes(id));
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
  if (anotarAltasDelLote(req, sumadas)) return data;
  const error = await pasaElTope(req, sumadas, idDelDocumento(antes), 1);
  if (error) throw error;
  return data;
};
