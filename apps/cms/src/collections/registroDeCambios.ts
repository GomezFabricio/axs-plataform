import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionAfterOperationHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
} from "payload";
import type { CambiosDeAcceso } from "../payload-types";
import { ACTOR_DE_SISTEMA, esActorDeSistema, peticionComoSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { idDeRelacion, perfilDesde } from "../permisos/persona";

/**
 * El registro de cambios de acceso (diseño, sección 8): quién creó, editó o borró un perfil, y quién
 * cambió los perfiles, el alcance o las clientas de una persona, con lo que había antes y lo que
 * quedó después. Lo escribe solo el código, desde los hooks de `perfiles` y de `usuarios`.
 *
 * Las dos cosas que importan más que su contenido:
 * - **Un cambio no ocurre sin su entrada, ni una entrada sobrevive a un cambio que se deshizo.** Las
 *   entradas se escriben en `afterChange` y `afterDelete`, dentro de la transacción de la operación
 *   (la petición derivada de `peticionComoSistema` comparte la de quien llama), que se confirma o se
 *   deshace entera. En un lote, Payload junta el error de un documento y confirma (update.js:288-298,
 *   delete.js:222-232), y solo un error de `afterOperation` deshace todo: por eso una entrada que no se
 *   pudo escribir lo marca y `comprobarQueSeAnoto` lo rechaza al terminar la operación.
 * - **Nadie cambia ni borra una entrada**, ni el actor de sistema: `rechazarEdicionDelRegistro` y
 *   `rechazarBorradoDelRegistro` no tienen exentos y corren también con `overrideAccess`.
 *
 * Lo que este módulo no ve: Payload escribe algunas filas de `usuarios` sin pasar por los hooks de la
 * colección (iniciar y cerrar sesión, renovar, restablecer la clave, verificar el correo, desbloquear),
 * pero ninguna toca perfiles, alcance ni clientas más que para volver a escribir lo que leyó
 * (auth/sessions.js:37-60, resetPassword.js:101). Y el borrado de un perfil se lleva sus vínculos con
 * las personas por la clave foránea, sin hooks de `usuarios`: la entrada del perfil guarda quiénes lo
 * tenían (`recordarTitularesDelPerfil`). Con una clienta pasa lo mismo, y cada persona que la tenía
 * recibe su entrada de alcance (`recordarTitularesDeLaClienta`).
 * - **Solo el sistema escribe una entrada** (`soloElSistemaEscribe`): el acceso de la colección cierra
 *   la creación por HTTP, y este hook la cierra también para la API local con `overrideAccess`,
 *   donde una entrada falsa que atribuya un cambio a otra persona valdría tanto como borrar una.
 */

export type AccionDeRegistro = "perfilCreado" | "perfilEditado" | "perfilBorrado" | "perfilesDePersona" | "alcanceDePersona";

type Registro = Record<string, unknown>;

const MENSAJE_DEL_REGISTRO = "El registro de cambios no se edita ni se borra.";

/** Las peticiones en las que una entrada no se pudo escribir: la operación se rechaza al terminar. */
const PETICIONES_CON_ENTRADAS_PERDIDAS = new WeakSet<PayloadRequest>();

interface Quien {
  autor: number | null;
  porSistema: boolean;
  correo: string | null;
}

/**
 * Quién opera. El actor de sistema es el sistema, nunca una persona: sin autor y con su correo fijo.
 * Sin ninguna persona (el alta del primer usuario) no hay autor y tampoco es el sistema.
 */
function quienOpera(req: PayloadRequest): Quien {
  const usuario: unknown = req.user;
  if (esActorDeSistema(usuario)) return { autor: null, porSistema: true, correo: ACTOR_DE_SISTEMA.email };
  if (typeof usuario === "object" && usuario !== null) {
    const { id, email } = usuario as Registro;
    if (typeof id === "number") return { autor: id, porSistema: false, correo: typeof email === "string" ? email : null };
  }
  return { autor: null, porSistema: false, correo: null };
}

/**
 * Un texto guardado de una persona o de un perfil, leído sin hooks, sin acceso y dentro de la
 * transacción de `req`. Sin la fila (ya borrada) no hay texto.
 */
async function textoGuardado(
  req: PayloadRequest,
  coleccion: "usuarios" | "perfiles",
  id: number,
  campo: "email" | "nombre",
): Promise<string | null> {
  const fila = await req.payload.db.findOne<Registro & { id: number }>({
    collection: coleccion,
    where: { id: { equals: id } },
    select: { [campo]: true },
    req,
  });
  const valor = fila?.[campo];
  return typeof valor === "string" ? valor : null;
}

/**
 * Corre lo que un hook hace para escribir el registro. Si falla, marca la petición para que
 * `comprobarQueSeAnoto` rechace la operación al terminar (en un lote, el error de un documento no
 * deshace la transacción), y relanza el error.
 */
async function sinPerderEntradas<T>(req: PayloadRequest, paso: () => Promise<T>): Promise<T> {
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

/**
 * Anota un cambio. `autor` es la persona que opera, o ninguno y `porSistema` con el actor de
 * sistema. Copia como texto el correo de quien opera, el de la persona y el nombre del perfil, leídos
 * ahora, porque las relaciones quedan vacías cuando se borra el documento al que apuntan. En
 * `perfilBorrado` la fila del perfil ya no existe: su nombre sale de `antes`. La entrada la escribe
 * el sistema con una petición derivada que comparte la transacción de `req` y deja intacto a su `user`.
 */
export async function anotarCambio(
  req: PayloadRequest,
  entrada: { accion: AccionDeRegistro; perfil?: number; persona?: number; antes: unknown; despues: unknown },
): Promise<void> {
  await sinPerderEntradas(req, async () => {
    const quien = quienOpera(req);
    const correoDeLaPersona =
      entrada.persona === undefined ? null : await textoGuardado(req, "usuarios", entrada.persona, "email");
    let nombreDelPerfil: string | null = null;
    if (entrada.accion === "perfilBorrado") nombreDelPerfil = nombreDe(entrada.antes);
    else if (entrada.perfil !== undefined) nombreDelPerfil = await textoGuardado(req, "perfiles", entrada.perfil, "nombre");

    await req.payload.create({
      collection: "cambios-de-acceso",
      data: {
        accion: entrada.accion,
        autor: quien.autor,
        porSistema: quien.porSistema,
        perfil: entrada.perfil ?? null,
        persona: entrada.persona ?? null,
        antes: entrada.antes as CambiosDeAcceso["antes"],
        despues: entrada.despues as CambiosDeAcceso["despues"],
        correoDelAutor: quien.correo,
        correoDeLaPersona,
        nombreDelPerfil,
      },
      overrideAccess: true,
      select: { accion: true },
      req: peticionComoSistema(req),
    });
  });
}

/**
 * Al terminar la operación, antes de confirmar: si alguna entrada no se pudo escribir, la operación
 * entera se rechaza y se deshace. Hace falta en los lotes, donde el error de un documento no
 * revierte la transacción. Va en `afterOperation` de `perfiles` y de `usuarios`.
 */
export const comprobarQueSeAnoto: CollectionAfterOperationHook = ({ req, result }) => {
  if (PETICIONES_CON_ENTRADAS_PERDIDAS.delete(req)) {
    throw new ReglaIncumplida("No se pudo anotar el cambio en el registro: no se hizo.");
  }
  return result;
};

/* ------------------------------------------------------------------------------------------------
 * El registro no se edita ni se borra. Sin exentos: tampoco el actor de sistema.
 * --------------------------------------------------------------------------------------------- */

export const rechazarEdicionDelRegistro: CollectionBeforeChangeHook = ({ data, operation }) => {
  if (operation === "update") throw new PermisoDenegado(MENSAJE_DEL_REGISTRO);
  return data;
};

const MENSAJE_SOLO_EL_SISTEMA = "El registro de cambios lo escribe solo el sistema.";

/**
 * Una entrada la crea solo el actor de sistema, reconocido por referencia como en todos lados. Las
 * del código llegan con la petición derivada de `peticionComoSistema`, que lo lleva como `user`. Con
 * `overrideAccess` la regla de acceso no corre: sin este hook cualquiera podría escribir una entrada.
 */
export const soloElSistemaEscribe: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === "create" && !esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_SOLO_EL_SISTEMA);
  return data;
};

export const rechazarBorradoDelRegistro: CollectionBeforeDeleteHook = () => {
  throw new PermisoDenegado(MENSAJE_DEL_REGISTRO);
};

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

function idDelDocumento(documento: Registro): number {
  const { id } = documento;
  if (typeof id !== "number") throw new Error("El documento no tiene un id numérico: no se puede anotar el cambio.");
  return id;
}

/** `perfilCreado` y `perfilEditado`. Una edición que no toca nada de lo guardado no deja entrada. */
export const registrarCambioDePerfil: CollectionAfterChangeHook = ({ doc, operation, previousDoc, req }) =>
  sinPerderEntradas(req, async () => {
    const perfil = doc as Registro;
    const despues = instantaneaDe(perfil);
    if (operation === "create") {
      await anotarCambio(req, { accion: "perfilCreado", perfil: idDelDocumento(perfil), antes: null, despues });
      return doc;
    }
    const antes = instantaneaDe(previousDoc as Registro);
    if (JSON.stringify(antes) !== JSON.stringify(despues)) {
      await anotarCambio(req, { accion: "perfilEditado", perfil: idDelDocumento(perfil), antes, despues });
    }
    return doc;
  });

/** Quién tiene un perfil, por persona: el correo va como texto porque la persona puede borrarse después. */
interface Titular {
  id: number;
  correo: string | null;
}

/**
 * Los titulares de cada perfil que se está borrando, por petición y por id. No se guarda en
 * `req.context`: lo puede traer quien llama a la API local, y el registro diría lo que él quiera.
 */
const TITULARES_POR_PETICION = new WeakMap<PayloadRequest, Map<string, Titular[]>>();

/**
 * Antes de borrar un perfil: quiénes lo tienen. El borrado se lleva los vínculos con las personas
 * por la clave foránea, sin pasar por los hooks de `usuarios`: ninguna entrada de persona va a decir
 * que perdieron el perfil, así que la del perfil tiene que decirlo. Va después de las reglas que
 * pueden rechazar el borrado.
 */
export const recordarTitularesDelPerfil: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { docs } = await req.payload.db.find<{ id: number; email?: string | null }>({
    collection: "usuarios",
    where: { perfiles: { in: [Number(id)] } },
    pagination: false,
    select: { email: true },
    sort: "id",
    req,
  });
  const titulares: Titular[] = docs.map((persona) => ({ id: persona.id, correo: persona.email ?? null }));
  const deLaPeticion = TITULARES_POR_PETICION.get(req) ?? new Map<string, Titular[]>();
  deLaPeticion.set(String(id), titulares);
  TITULARES_POR_PETICION.set(req, deLaPeticion);
};

/**
 * `perfilBorrado`: el perfil queda sin relación (la fila ya no existe) y su nombre, como texto. Sin
 * los titulares anotados antes no se sabe a quién se le quitó, y el borrado se deshace.
 */
export const registrarBorradoDePerfil: CollectionAfterDeleteHook = ({ doc, id, req }) =>
  sinPerderEntradas(req, async () => {
    const deLaPeticion = TITULARES_POR_PETICION.get(req);
    const titulares = deLaPeticion?.get(String(id));
    if (!deLaPeticion || !titulares) throw new Error("No se sabe quiénes tenían el perfil: no se puede anotar el borrado.");
    deLaPeticion.delete(String(id));
    await anotarCambio(req, {
      accion: "perfilBorrado",
      antes: { ...instantaneaDe(doc as Registro), personas: titulares },
      despues: null,
    });
    return doc;
  });

/* ------------------------------------------------------------------------------------------------
 * Personas.
 * --------------------------------------------------------------------------------------------- */

/** Los ids de una lista de relaciones, ordenados, leídos como los lee el motor (`idDeRelacion`). */
function idsDe(valor: unknown): number[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map(idDeRelacion)
    .filter((id): id is number => id !== undefined)
    .sort((a, b) => a - b);
}

function mismaLista(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((id, indice) => id === b[indice]);
}

/**
 * `perfilesDePersona` y `alcanceDePersona`, al crear o editar una persona. Compara el documento de
 * antes con el de después: lo que no cambia no deja entrada (cambiar solo el correo, o pedir
 * recuperar la clave, no deja nada). Al crear, el antes es nada: deja entrada si la persona nace con
 * algún perfil, con alcance `todas` o con alguna clienta.
 */
export const registrarCambioDePersona: CollectionAfterChangeHook = ({ doc, operation, previousDoc, req }) =>
  sinPerderEntradas(req, async () => {
    const persona = doc as Registro;
    const id = idDelDocumento(persona);
    const alta = operation === "create";
    const antes = alta ? {} : (previousDoc as Registro);

    const perfilesAntes = idsDe(antes["perfiles"]);
    const perfilesDespues = idsDe(persona["perfiles"]);
    if (!mismaLista(perfilesAntes, perfilesDespues)) {
      await anotarCambio(req, {
        accion: "perfilesDePersona",
        persona: id,
        antes: { perfiles: perfilesAntes },
        despues: { perfiles: perfilesDespues },
      });
    }

    const clientasAntes = idsDe(antes["clientas"]);
    const clientasDespues = idsDe(persona["clientas"]);
    const cambioElAlcance = alta
      ? persona["alcance"] === "todas" || clientasDespues.length > 0
      : antes["alcance"] !== persona["alcance"] || !mismaLista(clientasAntes, clientasDespues);
    if (cambioElAlcance) {
      await anotarCambio(req, {
        accion: "alcanceDePersona",
        persona: id,
        antes: alta ? null : { alcance: antes["alcance"], clientas: clientasAntes },
        despues: { alcance: persona["alcance"], clientas: clientasDespues },
      });
    }
    return doc;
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

/** Los titulares de cada clienta que se está borrando, por petición y por id (como los de los perfiles). */
const TITULARES_DE_CLIENTAS_POR_PETICION = new WeakMap<PayloadRequest, Map<string, TitularDeUnaClienta[]>>();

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
  const titulares = docs.map((persona) => ({
    id: persona.id,
    alcance: persona.alcance,
    clientas: idsDe(persona.clientas),
  }));
  const deLaPeticion = TITULARES_DE_CLIENTAS_POR_PETICION.get(req) ?? new Map<string, TitularDeUnaClienta[]>();
  deLaPeticion.set(String(id), titulares);
  TITULARES_DE_CLIENTAS_POR_PETICION.set(req, deLaPeticion);
};

/**
 * Una entrada `alcanceDePersona` por cada persona que tenía la clienta: sus clientas antes y sin esa
 * después. Cada entrada cuenta lo que hizo este borrado; si un lote borra dos clientas de la misma
 * persona, cada una la cuenta por separado. Sin los titulares anotados antes no se sabe a quién se
 * le quitó, y el borrado se deshace.
 */
export const registrarBorradoDeClienta: CollectionAfterDeleteHook = ({ id, doc, req }) =>
  sinPerderEntradas(req, async () => {
    const deLaPeticion = TITULARES_DE_CLIENTAS_POR_PETICION.get(req);
    const titulares = deLaPeticion?.get(String(id));
    if (!deLaPeticion || !titulares) throw new Error("No se sabe quiénes tenían la clienta: no se puede anotar el borrado.");
    deLaPeticion.delete(String(id));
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
