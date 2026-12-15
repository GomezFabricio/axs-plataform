import type { PayloadRequest } from "payload";
import { ACTOR_DE_SISTEMA, esActorDeSistema } from "./actorDeSistema";
import { CLAVE_DUENO_AXS } from "./perfilesDuenos";
import type { Alcance, PerfilDePersona, Persona, TipoDePersona } from "./tipos";

/**
 * La persona sobre la que decide el motor, armada a partir de un usuario de Payload (DP10). Es lo
 * único que lee `req.user`: las reglas de acceso y los hooks reciben una `Persona`, nunca un rol.
 */

/** Lo que opera el actor de sistema: de Axs, con todas las clientas y el perfil dueño de Axs. */
export const PERSONA_DE_SISTEMA: Persona = Object.freeze({
  id: ACTOR_DE_SISTEMA.id,
  tipo: "axs",
  alcance: "todas",
  clientas: Object.freeze([]),
  perfiles: Object.freeze([
    Object.freeze({ id: null, tipo: "axs", clave: CLAVE_DUENO_AXS, permisos: Object.freeze([]) }),
  ]),
});

/**
 * El id de una persona que todavía no se guardó (el `data` de un alta). `NaN` no es igual a
 * ningún id, ni al suyo: nadie la confunde consigo misma ni con otra.
 */
const SIN_ID = Number.NaN;

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null;
}

function esTipo(valor: unknown): valor is TipoDePersona {
  return valor === "axs" || valor === "clienta";
}

function esAlcance(valor: unknown): valor is Alcance {
  return valor === "todas" || valor === "asignadas";
}

function lista(valor: unknown): unknown[] {
  return Array.isArray(valor) ? valor : [];
}

/**
 * El id de una relación, venga suelta, como texto con su número o poblada. Lo que no es un id se
 * descarta. Es el único lector de ids de relaciones de una persona: los hooks de `usuarios` lo usan
 * también, así la persona y los hooks no pueden ver listas distintas para el mismo dato.
 */
export function idDeRelacion(relacion: unknown): number | undefined {
  if (typeof relacion === "number") return relacion;
  if (typeof relacion === "string" && /^\d+$/.test(relacion)) return Number(relacion);
  if (esRegistro(relacion) && !esRegistro(relacion["id"])) return idDeRelacion(relacion["id"]);
  return undefined;
}

/**
 * Los ids de una lista de relaciones (`perfiles`, `clientas`), leídos con `idDeRelacion` y ordenados
 * de menor a mayor. Lo que no es una lista da una lista vacía. Es el único lector de listas: los hooks
 * de `usuarios`, el registro de cambios y `permisos:adoptar` lo usan.
 */
export function idsDeRelaciones(valor: unknown): number[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map(idDeRelacion)
    .filter((id): id is number => id !== undefined)
    .sort((a, b) => a - b);
}

/** Un perfil poblado trae `tipo` y `permisos`; si no, llegó como id y hay que cargarlo. */
function esPerfilPoblado(valor: unknown): valor is Registro {
  return esRegistro(valor) && "tipo" in valor && "permisos" in valor;
}

/**
 * Un perfil guardado, como lo ve el motor. Es el único lector: la puerta y los hooks de `perfiles`
 * lo usan, así no pueden ver datos distintos del mismo perfil. Un perfil de un tipo que no existe no
 * da nada: se descarta (`undefined`).
 */
export function perfilDesde(perfil: Registro): PerfilDePersona | undefined {
  if (!esTipo(perfil["tipo"])) return undefined;
  return Object.freeze({
    id: typeof perfil["id"] === "number" ? perfil["id"] : null,
    tipo: perfil["tipo"],
    clave: typeof perfil["clave"] === "string" ? perfil["clave"] : null,
    permisos: Object.freeze(lista(perfil["permisos"]).filter((clave): clave is string => typeof clave === "string")),
  });
}

/** Lo que se lee del usuario sin ir a la base: la persona sin perfiles y lo que falta de ellos. */
interface Lectura {
  persona: Omit<Persona, "perfiles">;
  poblados: PerfilDePersona[];
  sinPoblar: number[];
}

/**
 * Sin usuario, con una `collection` que no es `usuarios`, o sin `tipo` o `alcance`: no es una
 * persona. Payload pone `collection` en `req.user` y en lo que lee de una colección de
 * autenticación, no en el `originalDoc` de un hook ni en el `data` de un alta: sin `collection`
 * también es una persona. Con `collection` (siempre así en `req.user`), el id es obligatorio.
 */
function leer(usuario: unknown): Lectura | null {
  if (!esRegistro(usuario)) return null;
  const { collection, id, tipo, alcance } = usuario;
  if (collection !== undefined && collection !== "usuarios") return null;
  if (!esTipo(tipo) || !esAlcance(alcance)) return null;
  if (typeof id !== "number" && (collection !== undefined || id !== undefined)) return null;

  const poblados: PerfilDePersona[] = [];
  const sinPoblar: number[] = [];
  for (const perfil of lista(usuario["perfiles"])) {
    if (esPerfilPoblado(perfil)) {
      const leido = perfilDesde(perfil);
      if (leido) poblados.push(leido);
      continue;
    }
    const idDelPerfil = idDeRelacion(perfil);
    if (idDelPerfil !== undefined) sinPoblar.push(idDelPerfil);
  }
  const clientas = lista(usuario["clientas"])
    .map(idDeRelacion)
    .filter((idDeLaClienta): idDeLaClienta is number => idDeLaClienta !== undefined);

  return {
    persona: { id: typeof id === "number" ? id : SIN_ID, tipo, alcance, clientas: Object.freeze(clientas) },
    poblados,
    sinPoblar,
  };
}

function armar(lectura: Lectura, perfiles: PerfilDePersona[]): Persona {
  return Object.freeze({ ...lectura.persona, perfiles: Object.freeze(perfiles) });
}

/** Los perfiles que llegaron como ids, en una sola consulta. Un id que ya no existe no da nada. */
async function cargarPerfiles(req: PayloadRequest, ids: number[]): Promise<PerfilDePersona[]> {
  const { docs } = await req.payload.find({
    collection: "perfiles",
    where: { id: { in: ids } },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  const porId = new Map(docs.map((perfil) => [perfil.id, perfil]));
  return ids
    .map((id) => porId.get(id))
    .map((perfil) => (perfil ? perfilDesde(perfil as unknown as Registro) : undefined))
    .filter((perfil): perfil is PerfilDePersona => perfil !== undefined);
}

/** La persona de un usuario o de un documento de `usuarios`, sin caché. */
export async function personaDe(req: PayloadRequest, usuario: unknown): Promise<Persona | null> {
  if (esActorDeSistema(usuario)) return PERSONA_DE_SISTEMA;
  const lectura = leer(usuario);
  if (!lectura) return null;
  if (lectura.sinPoblar.length === 0) return armar(lectura, lectura.poblados);
  return armar(lectura, [...lectura.poblados, ...(await cargarPerfiles(req, lectura.sinPoblar))]);
}

/** Sin ir a la base: para quien no tiene `req` (el menú del panel). Null si algún perfil llegó como id. */
export function personaDesdeUsuarioPoblado(usuario: unknown): Persona | null {
  if (esActorDeSistema(usuario)) return PERSONA_DE_SISTEMA;
  const lectura = leer(usuario);
  if (!lectura || lectura.sinPoblar.length > 0) return null;
  return armar(lectura, lectura.poblados);
}

/**
 * Si el usuario tiene puesta la marca de elegir una contraseña nueva, leída de la base y nunca del
 * objeto: quien llama a la API local puede pasar un `user` viejo o armado a mano. La columna admite
 * NULL; solo `true` es la marca. Sin usuario, con el actor de sistema o sin fila, no hay marca.
 */
async function leerLaMarca(req: PayloadRequest, usuario: unknown): Promise<boolean> {
  if (!esRegistro(usuario) || esActorDeSistema(usuario)) return false;
  const { id } = usuario;
  if (typeof id !== "number") return false;
  const fila = await req.payload.db.findOne<{ id: number; debeCambiarClave?: unknown }>({
    collection: "usuarios",
    where: { id: { equals: id } },
    select: { debeCambiarClave: true },
    req,
  });
  return fila?.debeCambiarClave === true;
}

/**
 * Lo que se resuelve de cada petición: la marca y, si no la tiene, la persona. La persona se arma
 * recién cuando alguien la pide: renovar la sesión pide solo la marca, y una persona que nadie espera
 * dejaría sin atender el rechazo de una lectura fallida.
 */
interface Resolucion {
  usuario: unknown;
  marca: Promise<boolean>;
  persona?: Promise<Persona | null>;
}

/** Cada petición se resuelve una vez, y otra vez solo si `req.user` pasa a ser otro objeto. */
const PERSONAS_POR_PETICION = new WeakMap<PayloadRequest, Resolucion>();

function resolver(req: PayloadRequest): Resolucion {
  const guardada = PERSONAS_POR_PETICION.get(req);
  if (guardada && guardada.usuario === req.user) return guardada;
  const usuario: unknown = req.user;
  const resolucion: Resolucion = { usuario, marca: leerLaMarca(req, usuario) };
  PERSONAS_POR_PETICION.set(req, resolucion);
  return resolucion;
}

/**
 * Si quien hace la petición tiene que elegir su contraseña nueva antes de cualquier otra cosa. Es el
 * único lector de la marca para decidir el acceso de una petición: `resolverPersona`, el acceso al
 * panel y renovar la sesión la leen de acá.
 */
export async function debeCambiarSuClave(req: PayloadRequest): Promise<boolean> {
  return resolver(req).marca;
}

/**
 * La persona que hace la petición. Con la marca de elegir una contraseña nueva no hay persona: toda
 * regla del motor niega, como para quien no tiene sesión.
 */
export function resolverPersona(req: PayloadRequest): Promise<Persona | null> {
  const resolucion = resolver(req);
  resolucion.persona ??= resolucion.marca.then((marcada) => (marcada ? null : personaDe(req, resolucion.usuario)));
  return resolucion.persona;
}
