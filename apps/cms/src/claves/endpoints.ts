import type { Endpoint, PayloadRequest } from "payload";
import { exigir } from "../permisos/acceso";
import { PermisoDenegado } from "../permisos/errores";
import { puedeAdministrar } from "../permisos/motor";
import { personaDe } from "../permisos/persona";
import type { Persona } from "../permisos/tipos";
import { aplicarClaveProvisoria } from "./claveProvisoria";

/**
 * Los endpoints propios de la contraseña provisoria, en `usuarios` (DP5 del plan).
 */

const MENSAJE_NO_SE_PUEDE = "No se puede restablecer la contraseña de esa persona.";

/** El id de la ruta, si es un número entero; si no, ninguno. */
function idDeLaRuta(valor: unknown): number | undefined {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) return undefined;
  const id = Number(valor);
  return Number.isSafeInteger(id) ? id : undefined;
}

/** La persona guardada con ese id, leída de la base dentro de la petición; sin fila, ninguna. */
async function personaGuardada(req: PayloadRequest, id: number): Promise<Persona | null> {
  const fila = await req.payload.db.findOne<Record<string, unknown> & { id: number }>({
    collection: "usuarios",
    where: { id: { equals: id } },
    req,
  });
  return fila ? personaDe(req, fila) : null;
}

/**
 * `POST /api/usuarios/:id/clave-provisoria`: le pone a esa persona una contraseña provisoria y la
 * devuelve una sola vez, con `Cache-Control: no-store`, junto con cuándo vence y cuántas horas dura.
 * Lo pide quien tiene `personas.editar` (regla de `exigir`, con su propio mensaje) y puede administrar
 * a esa persona (regla 7; `puedeAdministrar` no mira el permiso de la acción, por eso va con
 * `exigir`). Nunca sobre sí misma: quién es "ella misma" sale de la sesión y del id de la ruta, no del
 * dato. Un id que no es un número, uno que no existe, uno fuera del alcance, uno que puede más y el
 * propio reciben el mismo 403 (DP6): la respuesta no dice si la persona existe.
 */
export const restablecerClave: Endpoint = {
  path: "/:id/clave-provisoria",
  method: "post",
  handler: async (req) => {
    const actor = await exigir(req, "personas.editar");
    const id = idDeLaRuta(req.routeParams?.["id"]);
    const objetivo = id === undefined ? null : await personaGuardada(req, id);
    if (!objetivo || objetivo.id === actor.id || !puedeAdministrar(actor, objetivo)) {
      throw new PermisoDenegado(MENSAJE_NO_SE_PUEDE);
    }
    const { clave, vence, horas } = await aplicarClaveProvisoria(req, objetivo.id);
    return Response.json({ clave, vence: vence.toISOString(), horas }, { headers: { "Cache-Control": "no-store" } });
  },
};
