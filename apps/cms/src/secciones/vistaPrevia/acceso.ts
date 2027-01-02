import { cubreClientas, puede } from "../../permisos/motor";
import type { Persona } from "../../permisos/tipos";

/**
 * Quién puede ver el borrador de un sitio: `sitio.ver` y que el cliente del sitio esté entre los de la persona (o
 * que la persona los tenga todos). Es la misma regla que la de lectura de `sitios`, con el motor de permisos: la
 * usan `admin.preview` (para dar o no la dirección) y el endpoint (cada vez que se usa un token). Sin persona, o con
 * la marca de la contraseña provisoria (`resolverPersona` da `null`), nadie.
 */
export function puedeVerElSitioDe(persona: Persona | null, idClienta: number): boolean {
  return persona !== null && puede(persona, "sitio.ver") && cubreClientas(persona, "asignadas", [idClienta]);
}
