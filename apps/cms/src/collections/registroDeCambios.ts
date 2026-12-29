import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionAfterOperationHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  PayloadRequest,
} from "payload";
import { ACTOR_DE_SISTEMA, esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { idsDeRelaciones, perfilDesde } from "../permisos/persona";
import { OPERACIONES_QUE_CAMBIAN } from "./reglasDeDuenos";

/**
 * El registro de cambios de acceso (diseño, sección 8): quién creó, editó o borró un perfil, y quién
 * cambió los perfiles, el alcance o las clientas de una persona, con lo que había antes y lo que
 * quedó después. Lo escribe solo el código, desde los hooks de `perfiles` y de `usuarios`.
 *
 * Las dos cosas que importan más que su contenido:
 * - **Un cambio no ocurre sin su entrada, ni una entrada sobrevive a un cambio que se deshizo.** Las
 *   entradas se escriben en los hooks de cada operación, dentro de su transacción, que se confirma o
 *   se deshace entera. Se escriben con `req.payload.db.create` y la `req` de quien llama, nunca con
 *   la API local anidada: un error dentro de `createOperation` hace `killTransaction(args.req)`
 *   (collections/operations/create.js:435), que deshace la transacción de quien llama y le borra el
 *   `transactionID`; en un lote, los demás documentos seguirían sin transacción y sus entradas se
 *   confirmarían solas. `db.create` no pasa por ahí (es lo que llama `createOperation` al guardar,
 *   create.js:291): un error de la base deja la transacción abortada y nada se confirma. En un lote,
 *   Payload junta el error de un documento y confirma (update.js:288-298, delete.js:222-232), y solo un
 *   error de `afterOperation` deshace todo: por eso una entrada que no se pudo escribir lo marca y
 *   `comprobarQueSeAnoto` lo rechaza al terminar la operación.
 * - **Nadie cambia ni borra una entrada**, ni el actor de sistema: `rechazarEdicionDelRegistro` y
 *   `rechazarBorradoDelRegistro` no tienen exentos y corren también con `overrideAccess`.
 *
 * **Lo que se anota sale de la base, nunca del `doc` que reciben `afterChange` y `afterDelete`**: ese
 * documento lo da forma el `select` de quien llama (`?select[perfiles]=false` en POST, PATCH y DELETE;
 * collections/endpoints/create.js:9, updateByID.js:8, deleteByID.js:8), que le saca campos guardados.
 * El antes y el después se leen con `req.payload.db.findOne`, dentro de la transacción y sin hooks: el
 * antes en `beforeChange` o `beforeDelete`, el después en `afterChange`.
 *
 * Lo que este módulo no ve: Payload escribe algunas filas de `usuarios` sin pasar por los hooks de la
 * colección (iniciar y cerrar sesión, renovar, restablecer la clave, verificar el correo, desbloquear),
 * pero ninguna toca perfiles, alcance ni clientas más que para volver a escribir lo que leyó
 * (auth/sessions.js:37-60, resetPassword.js:101). Y el borrado de un perfil o de una clienta se lleva
 * sus vínculos con las personas por la clave foránea, sin hooks de `usuarios`: sus entradas guardan
 * quiénes los tenían (`recordarElPerfilBorrado`, `recordarTitularesDeLaClienta`).
 * - **Solo el sistema escribe una entrada** (`soloElSistemaEscribe`): el acceso de la colección cierra
 *   la creación por HTTP, y este hook la cierra también para la API local con `overrideAccess`,
 *   donde una entrada falsa que atribuya un cambio a otra persona valdría tanto como borrar una. Las
 *   del código no pasan por ahí: `db.create` no corre hooks de colección.
 */

export type AccionDeRegistro =
  | "perfilCreado"
  | "perfilEditado"
  | "perfilBorrado"
  | "perfilesDePersona"
  | "alcanceDePersona"
  | "claveProvisoria"
  | "contenidoBorrado"
  | "correoDePersona";

type Registro = Record<string, unknown>;

const MENSAJE_DEL_REGISTRO = "El registro de cambios no se edita ni se borra.";
const MENSAJE_SOLO_EL_SISTEMA = "El registro de cambios lo escribe solo el sistema.";

/** Las peticiones en las que una entrada no se pudo escribir: la operación se rechaza al terminar. */
const PETICIONES_CON_ENTRADAS_PERDIDAS = new WeakSet<PayloadRequest>();

/**
 * Lo que un hook de antes deja para el de después de la misma operación, por petición y por clave
 * (colección, id y qué es). No va en `req.context`: lo puede traer quien llama a la API local, y el
 * registro diría lo que él quiera.
 */
const GUARDADO_POR_PETICION = new WeakMap<PayloadRequest, Map<string, unknown>>();

function guardar(req: PayloadRequest, clave: string, valor: unknown): void {
  const deLaPeticion = GUARDADO_POR_PETICION.get(req) ?? new Map<string, unknown>();
  deLaPeticion.set(clave, valor);
  GUARDADO_POR_PETICION.set(req, deLaPeticion);
}

/** Lo que se guardó con esa clave, y lo retira. Si no hay nada, el hook de antes no corrió: se rechaza. */
function retirar<T>(req: PayloadRequest, clave: string): T {
  const deLaPeticion = GUARDADO_POR_PETICION.get(req);
  if (!deLaPeticion?.has(clave)) throw new Error(`No se guardó lo de antes (${clave}): no se puede anotar el cambio.`);
  const valor = deLaPeticion.get(clave) as T;
  deLaPeticion.delete(clave);
  return valor;
}

/**
 * Una fila guardada, leída sin hooks, sin acceso y dentro de la transacción de `req`. Es lo único que
 * el registro lee para saber qué hay guardado.
 */
async function filaGuardada(
  req: PayloadRequest,
  coleccion: "usuarios" | "perfiles",
  id: number | string,
  select?: Record<string, true>,
): Promise<Registro | null> {
  return req.payload.db.findOne<Registro & { id: number }>({
    collection: coleccion,
    where: { id: { equals: Number(id) } },
    ...(select ? { select } : {}),
    req,
  });
}

/** Un texto guardado de una persona o de un perfil. Sin la fila (ya borrada) no hay texto. */
async function textoGuardado(
  req: PayloadRequest,
  coleccion: "usuarios" | "perfiles",
  id: number,
  campo: "email" | "nombre",
): Promise<string | null> {
  const valor = (await filaGuardada(req, coleccion, id, { [campo]: true }))?.[campo];
  return typeof valor === "string" ? valor : null;
}

export interface Quien {
  autor: number | null;
  porSistema: boolean;
  correo: string | null;
}

/**
 * El correo de quien operaba al empezar cada operación, leído de la base, por petición. Sirve para la
 * entrada de una operación en la que quien opera se borra a sí misma: los documentos de un lote corren
 * en paralelo y la entrada de otro documento puede escribirse después de que esa persona ya no existe.
 */
const AUTORES_AL_EMPEZAR = new WeakMap<PayloadRequest, { id: number; correo: string }>();

/**
 * Quién opera. El actor de sistema es el sistema, nunca una persona: sin autor y con su correo fijo.
 * Sin ninguna persona (el alta del primer usuario) no hay autor y tampoco es el sistema. El correo de
 * una persona se lee de la base, no de lo que traiga `req.user`: quien llama a la API local puede
 * pasar cualquier objeto como `user`. Si esa persona ya no está guardada porque se borró en esta misma
 * operación, la entrada deja el autor vacío y conserva el correo que se leyó al empezarla, que es lo
 * que la clave foránea dejaría después del borrado; si nunca estuvo, la clave foránea rechaza la
 * entrada y la operación no se hace.
 */
export async function quienOpera(req: PayloadRequest): Promise<Quien> {
  const usuario: unknown = req.user;
  if (esActorDeSistema(usuario)) return { autor: null, porSistema: true, correo: ACTOR_DE_SISTEMA.email };
  if (typeof usuario === "object" && usuario !== null) {
    const { id } = usuario as Registro;
    if (typeof id === "number") {
      const correo = await textoGuardado(req, "usuarios", id, "email");
      if (correo !== null) return { autor: id, porSistema: false, correo };
      const alEmpezar = AUTORES_AL_EMPEZAR.get(req);
      if (alEmpezar?.id === id) return { autor: null, porSistema: false, correo: alEmpezar.correo };
      return { autor: id, porSistema: false, correo: null };
    }
  }
  return { autor: null, porSistema: false, correo: null };
}

/**
 * Corre lo que un hook hace para escribir el registro. Si falla, marca la petición para que
 * `comprobarQueSeAnoto` rechace la operación al terminar (en un lote, el error de un documento no
 * deshace la transacción), y relanza el error.
 */
export async function sinPerderEntradas<T>(req: PayloadRequest, paso: () => Promise<T>): Promise<T> {
  try {
    return await paso();
  } catch (error) {
    PETICIONES_CON_ENTRADAS_PERDIDAS.add(req);
    throw error;
  }
}

function nombreDe(valor: unknown): string | null {
  const nombre = typeof valor === "object" && valor !== null ? (valor as Registro)["nombre"] : undefined;
  return typeof nombre === "string" ? nombre : null;
}

/** Lo que se escribe en una entrada, ya con los textos copiados. */
interface DatosDeLaEntrada {
  accion: AccionDeRegistro;
  perfil: number | null;
  persona: number | null;
  antes: unknown;
  despues: unknown;
  correoDeLaPersona: string | null;
  nombreDelPerfil: string | null;
}

/**
 * Escribe la entrada con `db.create` y la `req` de quien llama, en su transacción y sin hooks de
 * colección ni `killTransaction` propio. Sin `quien`, lee quién opera en este momento.
 */
async function escribirEntrada(req: PayloadRequest, datos: DatosDeLaEntrada, quienYaLeido?: Quien): Promise<void> {
  const quien = quienYaLeido ?? (await quienOpera(req));
  const ahora = new Date().toISOString();
  await req.payload.db.create({
    collection: "cambios-de-acceso",
    data: {
      accion: datos.accion,
      autor: quien.autor,
      porSistema: quien.porSistema,
      perfil: datos.perfil,
      persona: datos.persona,
      antes: datos.antes ?? null,
      despues: datos.despues ?? null,
      correoDelAutor: quien.correo,
      correoDeLaPersona: datos.correoDeLaPersona,
      nombreDelPerfil: datos.nombreDelPerfil,
      createdAt: ahora,
      updatedAt: ahora,
    },
    req,
    returning: false,
  });
}

/**
 * Anota un cambio. `autor` es la persona que opera, o ninguno y `porSistema` con el actor de
 * sistema. Copia como texto el correo de quien opera, el de la persona y el nombre del perfil, leídos
 * ahora, porque las relaciones quedan vacías cuando se borra el documento al que apuntan. En
 * `perfilBorrado` la fila del perfil ya no existe: su nombre sale de `antes`. "Nada" (antes de crear,
 * después de borrar) se anota siempre como `null`.
 */
export async function anotarCambio(
  req: PayloadRequest,
  entrada: { accion: AccionDeRegistro; perfil?: number; persona?: number; antes: unknown; despues: unknown },
): Promise<void> {
  await sinPerderEntradas(req, async () => {
    const correoDeLaPersona =
      entrada.persona === undefined ? null : await textoGuardado(req, "usuarios", entrada.persona, "email");
    let nombreDelPerfil: string | null = null;
    if (entrada.accion === "perfilBorrado") nombreDelPerfil = nombreDe(entrada.antes);
    else if (entrada.perfil !== undefined) nombreDelPerfil = await textoGuardado(req, "perfiles", entrada.perfil, "nombre");
    await escribirEntrada(req, {
      accion: entrada.accion,
      perfil: entrada.perfil ?? null,
      persona: entrada.persona ?? null,
      antes: entrada.antes,
      despues: entrada.despues,
      correoDeLaPersona,
      nombreDelPerfil,
    });
  });
}

/**
 * Las entradas de las personas que se borran, pendientes hasta el final de la operación (ver
 * `registrarBorradoDePersona` y `comprobarQueSeAnoto`), por petición.
 */
const ENTRADAS_DE_BORRADOS_PENDIENTES = new WeakMap<PayloadRequest, DatosDeLaEntrada[]>();

async function escribirLasEntradasPendientes(req: PayloadRequest): Promise<void> {
  const pendientes = ENTRADAS_DE_BORRADOS_PENDIENTES.get(req);
  ENTRADAS_DE_BORRADOS_PENDIENTES.delete(req);
  if (!pendientes?.length) return;
  await sinPerderEntradas(req, async () => {
    for (const pendiente of pendientes) await escribirEntrada(req, pendiente);
  });
}

/**
 * Antes de cada alta, edición y borrado: borra la marca de las entradas perdidas y anota el correo de
 * quien opera. Si una operación anterior de la misma petición falló antes de llegar a `afterOperation`,
 * la marca quedaría y la siguiente fallaría sin motivo.
 */
export const abrirElRegistro: CollectionBeforeOperationHook = async ({ operation, req }) => {
  if (operation !== "create" && operation !== "update" && operation !== "delete") return;
  PETICIONES_CON_ENTRADAS_PERDIDAS.delete(req);
  AUTORES_AL_EMPEZAR.delete(req);
  ENTRADAS_DE_BORRADOS_PENDIENTES.delete(req);
  const usuario: unknown = req.user;
  const id = typeof usuario === "object" && usuario !== null && !esActorDeSistema(usuario) ? (usuario as Registro)["id"] : undefined;
  if (typeof id !== "number") return;
  const correo = await textoGuardado(req, "usuarios", id, "email");
  if (correo !== null) AUTORES_AL_EMPEZAR.set(req, { id, correo });
};

/**
 * Una edición o un borrado de varios documentos sin transacción no se hace, salvo el actor de sistema:
 * la comprobación del final (`comprobarQueSeAnoto`) no tendría qué deshacer. Es lo mismo que hace
 * `prepararLaOperacion` con las personas.
 */
export function rechazarLoteSinTransaccion(plural: string): CollectionBeforeOperationHook {
  return ({ args, operation, req }) => {
    if (operation !== "update" && operation !== "delete") return;
    const { id, where, disableTransaction } = args as { id?: unknown; where?: unknown; disableTransaction?: unknown };
    if (id === undefined && where !== undefined && disableTransaction === true && !esActorDeSistema(req.user)) {
      throw new PermisoDenegado(`Una edición o un borrado de ${plural} no se hace sin transacción.`);
    }
  };
}

/**
 * Al terminar una operación que cambia algo (`OPERACIONES_QUE_CAMBIAN`), antes de confirmar: escribe las
 * entradas de las personas borradas y, si alguna entrada no se pudo escribir, rechaza la operación
 * entera para que se deshaga. Hace falta en los lotes, donde el error de un documento no revierte la
 * transacción. Con cualquier otra operación (las lecturas también pasan por `afterOperation`, y los
 * hooks y el resolvedor de la persona leen con la `req` de quien llama en medio de un lote) no toca nada:
 * ni las entradas pendientes ni la marca. Cuándo escribe, exactamente: en un borrado por id, después de
 * borrar a la persona (`deleteByID.js:127` y luego `afterOperation`, `:209`); en un lote, después de que
 * terminaron todos los documentos (`await Promise.all` de `delete.js:244`, y luego `afterOperation`,
 * `:265`). Lo pendiente de una operación que falló antes de llegar acá lo descarta `abrirElRegistro` al
 * empezar la siguiente. Va primero entre los `afterOperation`: si lo que viene después rechaza la
 * operación, esta marca ya está limpia.
 */
export const comprobarQueSeAnoto: CollectionAfterOperationHook = async ({ operation, req, result }) => {
  if (!OPERACIONES_QUE_CAMBIAN.has(operation)) return result;
  await escribirLasEntradasPendientes(req);
  if (PETICIONES_CON_ENTRADAS_PERDIDAS.delete(req)) {
    throw new ReglaIncumplida("No se pudo anotar el cambio en el registro: no se hizo.");
  }
  return result;
};

/* ------------------------------------------------------------------------------------------------
 * El registro no se edita ni se borra, y solo lo escribe el sistema. Sin exentos para lo primero.
 * --------------------------------------------------------------------------------------------- */

/**
 * Las tres barreras de un libro de solo agregar, con el mensaje de cada uno: sin edición, sin borrado y sin más escritor que el
 * sistema. El registro de cambios de acceso y el de parámetros las usan con su propio texto.
 */
export function rechazarEdicionDeUnLibro(mensaje: string): CollectionBeforeChangeHook {
  return ({ data, operation }) => {
    if (operation === "update") throw new PermisoDenegado(mensaje);
    return data;
  };
}

export function rechazarBorradoDeUnLibro(mensaje: string): CollectionBeforeDeleteHook {
  return () => {
    throw new PermisoDenegado(mensaje);
  };
}

export function soloElSistemaEscribeEnUnLibro(mensaje: string): CollectionBeforeChangeHook {
  return ({ data, operation, req }) => {
    if (operation === "create" && !esActorDeSistema(req.user)) throw new PermisoDenegado(mensaje);
    return data;
  };
}

export const rechazarEdicionDelRegistro: CollectionBeforeChangeHook = rechazarEdicionDeUnLibro(MENSAJE_DEL_REGISTRO);

/**
 * Una entrada la crea solo el actor de sistema, reconocido por referencia como en todos lados. Con
 * `overrideAccess` la regla de acceso no corre: sin este hook cualquiera podría escribir una entrada
 * con la API local. Las del código no pasan por acá: `anotarCambio` usa `db.create`.
 */
export const soloElSistemaEscribe: CollectionBeforeChangeHook = soloElSistemaEscribeEnUnLibro(MENSAJE_SOLO_EL_SISTEMA);

export const rechazarBorradoDelRegistro: CollectionBeforeDeleteHook = rechazarBorradoDeUnLibro(MENSAJE_DEL_REGISTRO);

/* ------------------------------------------------------------------------------------------------
 * Perfiles.
 * --------------------------------------------------------------------------------------------- */

/** Lo que se guarda de un perfil, antes y después. La `clave` y `protegido` deciden quién es dueño. */
interface InstantaneaDeUnPerfil {
  nombre: string | null;
  tipo: string | null;
  permisos: string[];
  clave: string | null;
  protegido: boolean;
}

function instantaneaDe(perfil: Registro): InstantaneaDeUnPerfil {
  const leido = perfilDesde(perfil);
  return {
    nombre: nombreDe(perfil),
    tipo: leido?.tipo ?? null,
    permisos: [...(leido?.permisos ?? [])].sort(),
    clave: leido?.clave ?? null,
    protegido: perfil["protegido"] === true,
  };
}

/** El perfil como está guardado ahora. Sin la fila, el cambio no se puede anotar. */
async function instantaneaGuardada(req: PayloadRequest, id: number | string): Promise<InstantaneaDeUnPerfil> {
  const fila = await filaGuardada(req, "perfiles", id);
  if (!fila) throw new Error("No se encontró el perfil guardado: no se puede anotar el cambio.");
  return instantaneaDe(fila);
}

/** El id de un documento de `originalDoc` o de `doc` (la creación no tiene otro). */
function idDelDocumento(documento: unknown): number {
  const id = typeof documento === "object" && documento !== null ? (documento as Registro)["id"] : undefined;
  if (typeof id !== "number") throw new Error("El documento no tiene un id numérico: no se puede anotar el cambio.");
  return id;
}

/** Antes de editar un perfil: cómo está guardado. Va después de las reglas que pueden rechazar el cambio. */
export const recordarElAntesDelPerfil: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update") return data;
  const id = idDelDocumento(originalDoc);
  await sinPerderEntradas(req, async () => guardar(req, `perfil-antes:${id}`, await instantaneaGuardada(req, id)));
  return data;
};

/**
 * `perfilCreado` y `perfilEditado`, con lo guardado antes y después. Una edición que no toca nada de lo
 * que se anota no deja entrada.
 */
export const registrarCambioDePerfil: CollectionAfterChangeHook = ({ doc, operation, previousDoc, req }) =>
  sinPerderEntradas(req, async () => {
    if (operation === "create") {
      const id = idDelDocumento(doc);
      await anotarCambio(req, { accion: "perfilCreado", perfil: id, antes: null, despues: await instantaneaGuardada(req, id) });
      return doc;
    }
    const id = idDelDocumento(previousDoc);
    const antes = retirar<InstantaneaDeUnPerfil>(req, `perfil-antes:${id}`);
    const despues = await instantaneaGuardada(req, id);
    if (JSON.stringify(antes) !== JSON.stringify(despues)) {
      await anotarCambio(req, { accion: "perfilEditado", perfil: id, antes, despues });
    }
    return doc;
  });

/** Quién tiene un perfil, por persona: el correo va como texto porque la persona puede borrarse después. */
interface Titular {
  id: number;
  correo: string | null;
}

/**
 * Antes de borrar un perfil: cómo está guardado y quiénes lo tienen. El borrado se lleva los vínculos
 * con las personas por la clave foránea, sin pasar por los hooks de `usuarios`: ninguna entrada de
 * persona va a decir que perdieron el perfil, así que la del perfil tiene que decirlo. Va después de
 * las reglas que pueden rechazar el borrado.
 */
export const recordarElPerfilBorrado: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await sinPerderEntradas(req, async () => {
    const { docs } = await req.payload.db.find<{ id: number; email?: string | null }>({
      collection: "usuarios",
      where: { perfiles: { in: [Number(id)] } },
      pagination: false,
      select: { email: true },
      sort: "id",
      req,
    });
    const titulares: Titular[] = docs.map((persona) => ({ id: persona.id, correo: persona.email ?? null }));
    guardar(req, `perfil-borrado:${id}`, { perfil: await instantaneaGuardada(req, id), titulares });
  });
};

/**
 * `perfilBorrado`: el perfil queda sin relación (la fila ya no existe) y su nombre, como texto. Sin lo
 * anotado antes no se sabe qué perfil era ni a quién se le quitó, y el borrado se deshace.
 */
export const registrarBorradoDePerfil: CollectionAfterDeleteHook = ({ doc, id, req }) =>
  sinPerderEntradas(req, async () => {
    const { perfil, titulares } = retirar<{ perfil: InstantaneaDeUnPerfil; titulares: Titular[] }>(req, `perfil-borrado:${id}`);
    await anotarCambio(req, { accion: "perfilBorrado", antes: { ...perfil, personas: titulares }, despues: null });
    return doc;
  });

/* ------------------------------------------------------------------------------------------------
 * Personas.
 * --------------------------------------------------------------------------------------------- */

function mismaLista(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((id, indice) => id === b[indice]);
}

/** Lo que el registro anota del acceso de una persona. */
interface AccesoGuardado {
  perfiles: number[];
  alcance: unknown;
  clientas: number[];
}

/** El acceso de una persona como está guardado ahora, o `null` si ya no existe. */
async function accesoGuardado(req: PayloadRequest, id: number | string): Promise<AccesoGuardado | null> {
  const fila = await filaGuardada(req, "usuarios", id, { perfiles: true, alcance: true, clientas: true });
  return fila ? { perfiles: idsDeRelaciones(fila["perfiles"]), alcance: fila["alcance"], clientas: idsDeRelaciones(fila["clientas"]) } : null;
}

/** Con alcance `todas` o con alguna clienta, una persona tiene algo que anotar de su alcance. */
function tieneAlcance(acceso: AccesoGuardado): boolean {
  return acceso.alcance === "todas" || acceso.clientas.length > 0;
}

/** Antes de editar una persona: su acceso guardado. Va después de las reglas que pueden rechazar el cambio. */
export const recordarElAntesDeLaPersona: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update") return data;
  const id = idDelDocumento(originalDoc);
  await sinPerderEntradas(req, async () => {
    const acceso = await accesoGuardado(req, id);
    if (!acceso) throw new Error("No se encontró a la persona guardada: no se puede anotar el cambio.");
    guardar(req, `persona-antes:${id}`, acceso);
  });
  return data;
};

/**
 * `perfilesDePersona` y `alcanceDePersona`, al crear o editar una persona, con lo guardado antes y
 * después. Lo que no cambia no deja entrada (cambiar solo el correo, o pedir recuperar la clave, no
 * deja nada). Al crear, el antes es nada: deja entrada si la persona nace con algún perfil, con alcance
 * `todas` o con alguna clienta.
 */
export const registrarCambioDePersona: CollectionAfterChangeHook = ({ doc, operation, previousDoc, req }) =>
  sinPerderEntradas(req, async () => {
    const alta = operation === "create";
    const id = idDelDocumento(alta ? doc : previousDoc);
    const antes = alta ? null : retirar<AccesoGuardado>(req, `persona-antes:${id}`);
    const despues = await accesoGuardado(req, id);
    if (!despues) throw new Error("No se encontró a la persona guardada: no se puede anotar el cambio.");

    if (!mismaLista(antes?.perfiles ?? [], despues.perfiles)) {
      await anotarCambio(req, {
        accion: "perfilesDePersona",
        persona: id,
        antes: antes ? { perfiles: antes.perfiles } : null,
        despues: { perfiles: despues.perfiles },
      });
    }
    const cambioElAlcance = antes
      ? antes.alcance !== despues.alcance || !mismaLista(antes.clientas, despues.clientas)
      : tieneAlcance(despues);
    if (cambioElAlcance) {
      await anotarCambio(req, {
        accion: "alcanceDePersona",
        persona: id,
        antes: antes ? { alcance: antes.alcance, clientas: antes.clientas } : null,
        despues: { alcance: despues.alcance, clientas: despues.clientas },
      });
    }
    return doc;
  });

/**
 * Borrar una persona: una entrada `perfilesDePersona` si tenía perfiles y una `alcanceDePersona` si
 * tenía alcance `todas` o alguna clienta, con lo que tenía y `null` después. Quien no tenía nada no
 * deja entrada. Lo que tenía se lee de la base acá, con la persona todavía guardada, y se deja pendiente
 * en la petición. Las entradas no se escriben acá: las escribe `comprobarQueSeAnoto` al terminar la
 * operación, después de borrar (en un borrado por id, tras la persona; en un lote, tras todos los
 * documentos), y solo en una operación que cambia algo, no en una lectura de la misma petición. Los
 * documentos de un lote corren en paralelo y quien lo pide puede ser una de las personas que se borran:
 * escritas antes, la entrada de otro documento podía llegar a la base después de que su autora ya no
 * existe y la clave foránea rechazaba el lote. Al terminar, si quien opera ya no existe, la entrada deja
 * `autor` vacío y conserva su correo. `persona` va vacío (ya no existe), con su correo como texto: es lo
 * que la clave foránea dejaría de todos modos. Va último entre los `beforeDelete`: después de las reglas
 * que pueden rechazar el borrado.
 */
export const registrarBorradoDePersona: CollectionBeforeDeleteHook = ({ id, req }) =>
  sinPerderEntradas(req, async () => {
    const acceso = await accesoGuardado(req, id);
    if (!acceso) return;
    const correoDeLaPersona = await textoGuardado(req, "usuarios", Number(id), "email");
    const pendientes = ENTRADAS_DE_BORRADOS_PENDIENTES.get(req) ?? [];
    const base = { perfil: null, persona: null, despues: null, correoDeLaPersona, nombreDelPerfil: null };
    if (acceso.perfiles.length > 0) {
      pendientes.push({ ...base, accion: "perfilesDePersona", antes: { perfiles: acceso.perfiles } });
    }
    if (tieneAlcance(acceso)) {
      pendientes.push({ ...base, accion: "alcanceDePersona", antes: { alcance: acceso.alcance, clientas: acceso.clientas } });
    }
    ENTRADAS_DE_BORRADOS_PENDIENTES.set(req, pendientes);
  });

/* ------------------------------------------------------------------------------------------------
 * Clientas.
 * --------------------------------------------------------------------------------------------- */

/** Una persona que tiene una clienta que se borra, tal como estaba: sin ella no se sabría qué perdió. */
interface TitularDeUnaClienta {
  id: number;
  alcance: unknown;
  clientas: number[];
}

/**
 * Antes de borrar una clienta: quiénes la tienen, con su alcance y todas sus clientas. El borrado se
 * lleva sus vínculos con las personas por la clave foránea, sin hooks de `usuarios`, y las deja sin
 * esa clienta (a quien solo tenía esa, inactiva): `afterDelete` anota ese cambio de cada una.
 */
export const recordarTitularesDeLaClienta: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { docs } = await req.payload.db.find<{ id: number; alcance?: unknown; clientas?: unknown }>({
    collection: "usuarios",
    where: { clientas: { in: [Number(id)] } },
    pagination: false,
    select: { alcance: true, clientas: true },
    sort: "id",
    req,
  });
  guardar(
    req,
    `clienta-borrada:${id}`,
    docs.map((persona): TitularDeUnaClienta => ({ id: persona.id, alcance: persona.alcance, clientas: idsDeRelaciones(persona.clientas) })),
  );
};

/**
 * Una entrada `alcanceDePersona` por cada persona que tenía la clienta: sus clientas antes y sin esa
 * después. Cada entrada cuenta lo que hizo este borrado; si un lote borra dos clientas de la misma
 * persona, cada una la cuenta por separado. Sin los titulares anotados antes no se sabe a quién se le
 * quitó, y el borrado se deshace.
 */
export const registrarBorradoDeClienta: CollectionAfterDeleteHook = ({ id, doc, req }) =>
  sinPerderEntradas(req, async () => {
    const titulares = retirar<TitularDeUnaClienta[]>(req, `clienta-borrada:${id}`);
    for (const titular of titulares) {
      await anotarCambio(req, {
        accion: "alcanceDePersona",
        persona: titular.id,
        antes: { alcance: titular.alcance, clientas: titular.clientas },
        despues: { alcance: titular.alcance, clientas: titular.clientas.filter((clienta) => clienta !== Number(id)) },
      });
    }
    return doc;
  });

/* ------------------------------------------------------------------------------------------------
 * Borrar el contenido de un cliente (cobros, sección 14, D42).
 * --------------------------------------------------------------------------------------------- */

/** Una persona que tenía al cliente cuyo contenido se borra, tal como estaba guardada antes del borrado. */
export interface PersonaDelContenidoBorrado {
  id: number;
  correo: string | null;
  perfiles: number[];
  alcance: unknown;
  clientas: number[];
}

/**
 * Las entradas de «Borrar el contenido» (`borrarContenido`, en `cobros/servicios/borrarContenido.ts`), en la transacción de `req`:
 *
 * - una `contenidoBorrado` con quién lo hizo y qué cliente (`despues: { clienta }`), y nada del contenido borrado;
 * - por cada persona que se borró por ser solo de ese cliente, las mismas que deja borrar a una persona
 *   (`registrarBorradoDePersona`): sus perfiles y su alcance antes, nada después, y su correo como texto;
 * - por cada persona a la que solo se le quitó ese cliente, la misma `alcanceDePersona` que deja borrar a un cliente
 *   (`registrarBorradoDeClienta`).
 *
 * El borrado corre en la transacción del candado de cobros, que opera como el actor de sistema: quién lo hizo llega leído antes
 * (`quienOpera` con la petición de la persona), así la entrada nombra a la persona y no al sistema.
 */
export async function anotarContenidoBorrado(
  req: PayloadRequest,
  quien: Quien,
  datos: { clienta: number; borradas: readonly PersonaDelContenidoBorrado[]; desvinculadas: readonly PersonaDelContenidoBorrado[] },
): Promise<void> {
  const base = { perfil: null, persona: null, despues: null, nombreDelPerfil: null };
  for (const persona of datos.borradas) {
    const correoDeLaPersona = persona.correo;
    if (persona.perfiles.length > 0) {
      await escribirEntrada(req, { ...base, accion: "perfilesDePersona", antes: { perfiles: persona.perfiles }, correoDeLaPersona }, quien);
    }
    if (tieneAlcance(persona)) {
      await escribirEntrada(req, { ...base, accion: "alcanceDePersona", antes: { alcance: persona.alcance, clientas: persona.clientas }, correoDeLaPersona }, quien);
    }
  }
  for (const persona of datos.desvinculadas) {
    await escribirEntrada(
      req,
      {
        ...base,
        accion: "alcanceDePersona",
        persona: persona.id,
        antes: { alcance: persona.alcance, clientas: persona.clientas },
        despues: { alcance: persona.alcance, clientas: persona.clientas.filter((clienta) => clienta !== datos.clienta) },
        correoDeLaPersona: persona.correo,
      },
      quien,
    );
  }
  await escribirEntrada(req, { ...base, accion: "contenidoBorrado", antes: null, despues: { clienta: datos.clienta }, correoDeLaPersona: null }, quien);
}
