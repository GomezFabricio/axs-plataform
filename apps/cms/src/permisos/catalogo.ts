import { PERMISOS_CLIENTAS } from "./modulos/clientas";
import { PERMISOS_FOTOS } from "./modulos/fotos";
import { PERMISOS_PERFILES } from "./modulos/perfiles";
import { PERMISOS_PERSONAS } from "./modulos/personas";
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
  | (typeof PERMISOS_REGISTRO)[number]["clave"];

export interface Catalogo {
  readonly permisos: ReadonlyMap<string, Permiso>;
  claves(): string[];
  delNivel(nivel: Nivel): string[];
  reservados(): string[];
}

/** Junta los permisos de cada módulo y falla al cargar si el conjunto no es coherente. */
export function armarCatalogo(modulos: ReadonlyArray<ReadonlyArray<Permiso>>): Catalogo {
  const permisos = new Map<string, Permiso>();
  for (const modulo of modulos) {
    for (const permiso of modulo) {
      if (permisos.has(permiso.clave)) throw new Error(`Permiso duplicado: ${permiso.clave}`);
      permisos.set(permiso.clave, permiso);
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
  const filtrar = (condicion: (permiso: Permiso) => boolean) =>
    [...permisos.values()].filter(condicion).map((permiso) => permiso.clave);
  return {
    permisos,
    claves: () => [...permisos.keys()],
    delNivel: (nivel) => filtrar((permiso) => permiso.nivel === nivel),
    reservados: () => filtrar((permiso) => permiso.reservado),
  };
}

export const CATALOGO: Catalogo = armarCatalogo([
  PERMISOS_CLIENTAS,
  PERMISOS_PERSONAS,
  PERMISOS_PERFILES,
  PERMISOS_FOTOS,
  PERMISOS_VIDEOS,
  PERMISOS_SITIO,
  PERMISOS_REGISTRO,
]);
