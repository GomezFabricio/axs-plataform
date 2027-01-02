import { CATALOGO, type Catalogo, type ClavePermiso } from "./catalogo";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS, TIPO_DEL_DUENO } from "./perfilesDuenos";
import type { Alcance, FiltroDeClientas, PerfilDePersona, Persona } from "./tipos";

/** Un perfil dueño: su clave está en `TIPO_DEL_DUENO` y coincide con su tipo. */
function esPerfilDueno(perfil: PerfilDePersona): boolean {
  return (
    perfil.clave !== null &&
    Object.hasOwn(TIPO_DEL_DUENO, perfil.clave) &&
    TIPO_DEL_DUENO[perfil.clave] === perfil.tipo
  );
}

/** Suma a `claves` todo lo que requieren, con ciclos tolerados. Solo conserva claves del catálogo. */
function conLoRequerido(claves: Iterable<string>, catalogo: Catalogo): Set<string> {
  const resultado = new Set<string>();
  const pendientes = [...claves];
  for (let clave = pendientes.pop(); clave !== undefined; clave = pendientes.pop()) {
    const permiso = catalogo.permisos.get(clave);
    if (!permiso || resultado.has(clave)) continue;
    resultado.add(clave);
    pendientes.push(...permiso.requiere);
  }
  return resultado;
}

/** Lo que un perfil aporta por sí solo, sin mirar a la persona (reglas b, c y d). */
function aportesDelPerfil(perfil: PerfilDePersona, catalogo: Catalogo): Set<string> {
  if (esPerfilDueno(perfil)) {
    return new Set(perfil.tipo === "axs" ? catalogo.claves() : catalogo.delNivel("clienta"));
  }
  // Una clave que el catálogo no tiene la descarta `conLoRequerido`; acá solo se filtra por nivel.
  const propios = perfil.permisos.filter(
    (clave) => perfil.tipo === "axs" || catalogo.permisos.get(clave)?.nivel === "clienta",
  );
  return conLoRequerido(propios, catalogo);
}

export function permisosEfectivos(persona: Persona, catalogo: Catalogo = CATALOGO): ReadonlySet<ClavePermiso> {
  const efectivos = new Set<string>();
  for (const perfil of persona.perfiles) {
    if (perfil.tipo !== persona.tipo) continue;
    for (const clave of aportesDelPerfil(perfil, catalogo)) efectivos.add(clave);
  }
  if (persona.alcance !== "todas") {
    for (const clave of catalogo.delNivel("plataforma")) efectivos.delete(clave);
  }
  return efectivos as ReadonlySet<ClavePermiso>;
}

/** Una persona inactiva (sin perfiles o sin clientas) no puede nada, aunque sus perfiles lo den. */
export function puede(persona: Persona | null, permiso: ClavePermiso, catalogo: Catalogo = CATALOGO): boolean {
  return persona !== null && estaActiva(persona) && permisosEfectivos(persona, catalogo).has(permiso);
}

/** El aislamiento sale del alcance de la persona y nunca mira sus perfiles. */
export function filtroDeClientas(persona: Persona): FiltroDeClientas {
  if (persona.tipo === "axs" && persona.alcance === "todas") return { todas: true };
  return { todas: false, ids: persona.clientas };
}

/** Activa: al menos un perfil y alguna clienta a la que pertenecer (o todas). */
export function estaActiva(persona: Persona): boolean {
  if (persona.perfiles.length === 0) return false;
  const filtro = filtroDeClientas(persona);
  return filtro.todas || filtro.ids.length > 0;
}

/** Cierre de lo requerido, ordenado y sin repetidos. Descarta claves que el catálogo no tiene. */
export function completarPermisos(claves: readonly string[], catalogo: Catalogo = CATALOGO): ClavePermiso[] {
  return [...conLoRequerido(claves, catalogo)].sort() as ClavePermiso[];
}

/** Lo que el actor no tiene entre `claves` y lo que estas requieren. Solo la usa `puedeAdministrar`. */
export function permisosQueSobran(actor: Persona, claves: Iterable<string>): ClavePermiso[] {
  const propios = permisosEfectivos(actor);
  return completarPermisos([...claves]).filter((clave) => !propios.has(clave));
}

/**
 * Las clientas de una persona están dentro del alcance de quien opera. Quien tiene `todas` cubre
 * cualquier lista, también la vacía; quien tiene una lista nunca cubre una vacía (una persona sin
 * clientas no es de nadie, como quien quedó sin clienta al borrarla).
 */
function dentroDelAlcance(filtro: FiltroDeClientas, clientas: readonly number[]): boolean {
  if (filtro.todas) return true;
  return clientas.length > 0 && clientas.every((id) => filtro.ids.includes(id));
}

export function cubreClientas(actor: Persona, alcance: Alcance, clientas: readonly number[]): boolean {
  const filtro = filtroDeClientas(actor);
  if (filtro.todas) return true;
  return alcance === "asignadas" && dentroDelAlcance(filtro, clientas);
}

/** Regla 7, primera mitad: el tipo y las clientas. No mira permisos. */
export function cubrePersona(actor: Persona, objetivo: Persona): boolean {
  if (actor.tipo === "clienta" && objetivo.tipo === "axs") return false;
  return cubreClientas(actor, objetivo.alcance, objetivo.clientas);
}

/**
 * Ser dueño cuenta como poder más, aunque no sea un permiso: al Dueño de Axs lo administra solo otro
 * Dueño de Axs, y a una Dueña, solo el Dueño de Axs u otra Dueña (que, si la cubre, es Dueña de todas
 * sus clientas). Sin esto, quien arma un perfil con todas las claves de su tipo le cambia la clave a un
 * dueño y se queda con lo que el dueño reparte.
 */
function noEsMenosDueno(actor: Persona, objetivo: Persona): boolean {
  if (esDuenoDeAxs(objetivo)) return esDuenoDeAxs(actor);
  if (esDuenaDeClienta(objetivo)) return esDuenoDeAxs(actor) || esDuenaDeClienta(actor);
  return true;
}

/**
 * Regla 7: cubrirla, no poder menos que ella y no ser menos dueño. No mira si el actor tiene el permiso
 * de la acción.
 */
export function puedeAdministrar(actor: Persona, objetivo: Persona): boolean {
  return (
    cubrePersona(actor, objetivo) &&
    permisosQueSobran(actor, permisosEfectivos(objetivo)).length === 0 &&
    noEsMenosDueno(actor, objetivo)
  );
}

export function esDuenoDeAxs(persona: Persona): boolean {
  return (
    persona.tipo === "axs" &&
    persona.alcance === "todas" &&
    persona.perfiles.some((perfil) => perfil.tipo === "axs" && perfil.clave === CLAVE_DUENO_AXS)
  );
}

export function esDuenaDeClienta(persona: Persona): boolean {
  return (
    persona.tipo === "clienta" &&
    persona.perfiles.some((perfil) => perfil.tipo === "clienta" && perfil.clave === CLAVE_DUENA_CLIENTA)
  );
}

/** Los permisos reservados que el perfil aporta por sí solo, ordenados. */
export function reservadosDelPerfil(perfil: PerfilDePersona, catalogo: Catalogo = CATALOGO): ClavePermiso[] {
  return [...aportesDelPerfil(perfil, catalogo)]
    .filter((clave) => catalogo.permisos.get(clave)?.reservado === true)
    .sort() as ClavePermiso[];
}

/** Los perfiles dueños cuentan siempre, aunque el catálogo no tenga reservados de su tipo. */
export function tieneReservados(perfil: PerfilDePersona, catalogo: Catalogo = CATALOGO): boolean {
  return esPerfilDueno(perfil) || reservadosDelPerfil(perfil, catalogo).length > 0;
}

/** Regla 3: un perfil sin reservados lo reparte cualquiera; con reservados, solo un dueño. */
export function puedeRepartir(
  actor: Persona,
  perfil: PerfilDePersona,
  clientasDeLaPersona: readonly number[],
  catalogo: Catalogo = CATALOGO,
): boolean {
  if (!tieneReservados(perfil, catalogo)) return true;
  if (esDuenoDeAxs(actor)) return true;
  if (!esDuenaDeClienta(actor)) return false;
  return perfil.tipo === "clienta" && dentroDelAlcance(filtroDeClientas(actor), clientasDeLaPersona);
}
