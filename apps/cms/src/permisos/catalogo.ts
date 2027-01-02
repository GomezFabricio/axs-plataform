import { PERMISOS_ALTAS } from "./modulos/altas";
import { PERMISOS_CLIENTAS } from "./modulos/clientas";
import { PERMISOS_COBROS } from "./modulos/cobros";
import { PERMISOS_FOTOS } from "./modulos/fotos";
import { PERMISOS_PARAMETROS } from "./modulos/parametros";
import { PERMISOS_PERFILES } from "./modulos/perfiles";
import { PERMISOS_PERSONAS } from "./modulos/personas";
import { PERMISOS_PRODUCTOS } from "./modulos/productos";
import { PERMISOS_REGISTRO } from "./modulos/registro";
import { PERMISOS_SITIO } from "./modulos/sitio";
import { PERMISOS_VIDEOS } from "./modulos/videos";
import type { Nivel, Permiso } from "./tipos";

export type ClavePermiso =
  | (typeof PERMISOS_CLIENTAS)[number]["clave"]
  | (typeof PERMISOS_PERSONAS)[number]["clave"]
  | (typeof PERMISOS_PERFILES)[number]["clave"]
  | (typeof PERMISOS_FOTOS)[number]["clave"]
  | (typeof PERMISOS_VIDEOS)[number]["clave"]
  | (typeof PERMISOS_SITIO)[number]["clave"]
  | (typeof PERMISOS_PRODUCTOS)[number]["clave"]
  | (typeof PERMISOS_REGISTRO)[number]["clave"]
  | (typeof PERMISOS_PARAMETROS)[number]["clave"]
  | (typeof PERMISOS_COBROS)[number]["clave"]
  | (typeof PERMISOS_ALTAS)[number]["clave"];

export interface Catalogo {
  readonly permisos: ReadonlyMap<string, Permiso>;
  claves(): string[];
  delNivel(nivel: Nivel): string[];
  reservados(): string[];
}

/** Un mapa que solo se puede leer: no tiene `set` ni `delete`, y el mapa de adentro no sale de acá. */
function soloLectura<K, V>(mapa: ReadonlyMap<K, V>): ReadonlyMap<K, V> {
  const vista: ReadonlyMap<K, V> = Object.freeze({
    get size() {
      return mapa.size;
    },
    get: (clave: K) => mapa.get(clave),
    has: (clave: K) => mapa.has(clave),
    forEach: (accion: (valor: V, clave: K, mapa: ReadonlyMap<K, V>) => void, contexto?: unknown) =>
      mapa.forEach((valor, clave) => accion.call(contexto, valor, clave, vista)),
    entries: () => mapa.entries(),
    keys: () => mapa.keys(),
    values: () => mapa.values(),
    [Symbol.iterator]: () => mapa[Symbol.iterator](),
  });
  return vista;
}

/**
 * Junta los permisos de cada módulo y falla al cargar si el conjunto no es coherente.
 * Congela los permisos que recibe: una decisión de seguridad no puede cambiar por una asignación suelta.
 */
export function armarCatalogo(modulos: ReadonlyArray<ReadonlyArray<Permiso>>): Catalogo {
  const permisos = new Map<string, Permiso>();
  for (const modulo of modulos) {
    Object.freeze(modulo);
    for (const permiso of modulo) {
      if (permisos.has(permiso.clave)) throw new Error(`Permiso duplicado: ${permiso.clave}`);
      Object.freeze(permiso.requiere);
      permisos.set(permiso.clave, Object.freeze(permiso));
    }
  }
  for (const permiso of permisos.values()) {
    for (const requerido of permiso.requiere) {
      const destino = permisos.get(requerido);
      if (!destino) throw new Error(`${permiso.clave} requiere ${requerido}, que no existe`);
      if (permiso.nivel === "clienta" && destino.nivel === "plataforma") {
        throw new Error(
          `${permiso.clave} es de nivel clienta y requiere ${requerido}, que es de nivel plataforma`,
        );
      }
    }
  }
  const clavesDe = (condicion: (permiso: Permiso) => boolean) =>
    [...permisos.values()].filter(condicion).map((permiso) => permiso.clave);
  // Se calculan una vez; cada llamada devuelve una copia para que nadie cambie la lista de adentro.
  const todas = [...permisos.keys()];
  const delNivel: Record<Nivel, string[]> = {
    clienta: clavesDe((permiso) => permiso.nivel === "clienta"),
    plataforma: clavesDe((permiso) => permiso.nivel === "plataforma"),
  };
  const reservados = clavesDe((permiso) => permiso.reservado);
  return {
    permisos: soloLectura(permisos),
    claves: () => [...todas],
    delNivel: (nivel) => [...delNivel[nivel]],
    reservados: () => [...reservados],
  };
}

export const CATALOGO: Catalogo = armarCatalogo([
  PERMISOS_CLIENTAS,
  PERMISOS_PERSONAS,
  PERMISOS_PERFILES,
  PERMISOS_FOTOS,
  PERMISOS_VIDEOS,
  PERMISOS_SITIO,
  PERMISOS_PRODUCTOS,
  PERMISOS_REGISTRO,
  PERMISOS_PARAMETROS,
  PERMISOS_COBROS,
  PERMISOS_ALTAS,
]);
