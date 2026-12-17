import type { Access, FieldAccess, FilterOptionsProps, PayloadRequest, Where } from "payload";
import { esActorDeSistema } from "./actorDeSistema";
import type { ClavePermiso } from "./catalogo";
import { PermisoDenegado } from "./errores";
import { estaActiva, filtroDeClientas, puede } from "./motor";
import { personaDesdeUsuarioPoblado, resolverPersona } from "./persona";
import type { Persona } from "./tipos";

/**
 * La fábrica de reglas de acceso: la única puerta por la que pasan las colecciones, los campos,
 * los globales y el menú del panel. Combina `puede` (los perfiles) con el filtro por clientas (el
 * alcance), que nunca mira los perfiles. Lo que no reconoce lo rechaza.
 */

export interface OpcionesDeRegla {
  /** Campo con las clientas del documento: con alcance de lista, solo las propias. */
  campoClienta?: string;
  /** Además de lo que permite el permiso, el documento de la propia persona (en `usuarios`). */
  incluirPropio?: boolean;
  /** Campo con el tipo del documento: una persona de clienta solo alcanza los de tipo `clienta` (DP5). */
  campoTipo?: string;
  /** Deja afuera los perfiles protegidos. */
  sinProtegidos?: boolean;
}

/** Ninguna restricción: todo. Una: esa. Varias: todas juntas. */
function juntar(restricciones: Where[]): true | Where {
  if (restricciones.length === 0) return true;
  if (restricciones.length === 1) return restricciones[0]!;
  return { and: restricciones };
}

function restriccionesDe(persona: Persona, opciones: OpcionesDeRegla): Where[] {
  const restricciones: Where[] = [];
  const filtro = filtroDeClientas(persona);
  if (opciones.campoClienta && !filtro.todas) {
    restricciones.push({ [opciones.campoClienta]: { in: [...filtro.ids] } });
  }
  if (opciones.campoTipo && persona.tipo === "clienta") {
    restricciones.push({ [opciones.campoTipo]: { equals: "clienta" } });
  }
  if (opciones.sinProtegidos) {
    restricciones.push({ protegido: { not_equals: true } });
  }
  return restricciones;
}

/**
 * Regla de acceso de una colección. Devuelve `true` solo cuando no aplica ninguna restricción.
 * El primer paso niega a la persona inactiva también donde `puede` no decide: con `incluirPropio`,
 * sin él se alcanzaría a sí misma (DP4).
 */
export function regla(permiso: ClavePermiso, opciones: OpcionesDeRegla = {}): Access {
  return async ({ req }) => {
    const persona = await resolverPersona(req);
    if (!persona || !estaActiva(persona)) return false;
    const propio: Where = { id: { equals: persona.id } };
    if (!puede(persona, permiso)) return opciones.incluirPropio ? propio : false;
    const permitido = juntar(restriccionesDe(persona, opciones));
    if (!opciones.incluirPropio || permitido === true) return permitido;
    return { or: [permitido, propio] };
  };
}

/**
 * La regla de `base` que, cuando `cuando` lo dice, pide además el permiso `extra` (el mismo filtro por
 * clientas, con las mismas opciones). Si alguna de las dos da `false`, `false`; si las dos dan un filtro, los
 * dos unidos con `and`; si una pasa sin restricción, queda la otra. Sin la condición, vale solo la base. La
 * usa `update` de `sitios`: guardar como publicado pide `sitio.publicar` además de `sitio.editar`.
 */
export function reglaConPermisoExtra(
  base: ClavePermiso,
  extra: ClavePermiso,
  cuando: (args: Parameters<Access>[0]) => boolean,
  opciones: OpcionesDeRegla = {},
): Access {
  const reglaBase = regla(base, opciones);
  const reglaExtra = regla(extra, opciones);
  return async (args) => {
    const delPermisoBase = await reglaBase(args);
    if (delPermisoBase === false || !cuando(args)) return delPermisoBase;
    const delPermisoExtra = await reglaExtra(args);
    if (delPermisoExtra === false) return false;
    if (delPermisoBase === true) return delPermisoExtra;
    if (delPermisoExtra === true) return delPermisoBase;
    return { and: [delPermisoBase, delPermisoExtra] };
  };
}

/** Acceso de campo: solo quien tiene el permiso. */
export function reglaDeCampo(permiso: ClavePermiso): FieldAccess {
  return async ({ req }) => puede(await resolverPersona(req), permiso);
}

/**
 * Acceso de un global atado a una clienta: el permiso y, con alcance de lista, que la clienta del
 * global sea de las propias. Si no se sabe de qué clienta es, solo pasa quien tiene todas.
 */
export function reglaDeGlobal(
  permiso: ClavePermiso,
  idClienta: (req: PayloadRequest) => Promise<number | undefined>,
): Access {
  return async ({ req }) => {
    const persona = await resolverPersona(req);
    if (!persona || !puede(persona, permiso)) return false;
    const filtro = filtroDeClientas(persona);
    if (filtro.todas) return true;
    const id = await idClienta(req);
    return id !== undefined && filtro.ids.includes(id);
  };
}

/**
 * Quién elige la clienta de un archivo (DP8): quien tiene todas o más de una, siempre que esté
 * activa. Es el único lugar donde se decide: el acceso de campo (`eligeClienta`) y los hooks de las
 * bibliotecas de archivos lo usan, así no pueden separarse. Acepta `null` (sin persona: nadie elige).
 */
export function puedeElegirClienta(persona: Persona | null): boolean {
  if (!persona || !estaActiva(persona)) return false;
  const filtro = filtroDeClientas(persona);
  return filtro.todas || filtro.ids.length > 1;
}

/**
 * Las opciones de un campo que elige clientas: las del alcance de quien opera (todas, para quien
 * administra todas). Una persona inactiva no tiene opciones: nunca `{ in: [] }`, que el adaptador
 * descartaría. Sin persona o con el actor de sistema no restringe: una petición sin persona no llega
 * a escribir (el acceso de la colección o los hooks la niegan). Decide lo que se ofrece; lo que se
 * acepta lo deciden las reglas y los hooks de cada colección.
 */
export async function clientasDelAlcance({ req }: FilterOptionsProps): Promise<boolean | Where> {
  if (!req.user || esActorDeSistema(req.user)) return true;
  const persona = await resolverPersona(req);
  if (!persona || !estaActiva(persona)) return false;
  const filtro = filtroDeClientas(persona);
  return filtro.todas ? true : { id: { in: [...filtro.ids] } };
}

/**
 * Acceso de campo para elegir la clienta de un archivo. Este camino no pasa por `puede`, así que
 * niega a la persona inactiva por su cuenta (`puedeElegirClienta`).
 */
export function eligeClienta(): FieldAccess {
  return async ({ req }) => puedeElegirClienta(await resolverPersona(req));
}

/**
 * Oculta del menú lo que la persona no puede ver. Es comodidad: la seguridad está en las reglas.
 * Payload no le pasa `req`, así que sin los perfiles poblados no se sabe qué tiene y se oculta.
 */
export function ocultarSinPermiso(permiso: ClavePermiso): (args: { user: unknown }) => boolean {
  return ({ user }) => !puede(personaDesdeUsuarioPoblado(user), permiso);
}

/** Para los hooks: la persona que opera, si tiene el permiso; si no, `PermisoDenegado`. */
export async function exigir(req: PayloadRequest, permiso: ClavePermiso): Promise<Persona> {
  const persona = await resolverPersona(req);
  if (!persona || !puede(persona, permiso)) throw new PermisoDenegado(`Hace falta el permiso "${permiso}".`);
  return persona;
}
