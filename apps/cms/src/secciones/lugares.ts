import type { Payload, PayloadRequest } from "payload";
import { esMoldeGenerico } from "@axs/cms-client";
import { lugaresDeMolde } from "../globals/Parametros";
import { idDeRelacion } from "../permisos/persona";

/**
 * Los lugares de un sitio (diseño, sección 4): cuántas secciones puede mostrar a la vez. Un lugar es una sección
 * visible; la cabecera, el pie, la bandera y el botón flotante no ocupan lugar y las ocultas tampoco.
 */

/**
 * Los lugares del plan del sitio: los de su molde (el parámetro `lugaresPorMolde`) más los `lugaresAdicionales` de su
 * cliente. `null` si el molde no es genérico: un sitio a medida acuerda su cantidad al contratar y el código no la
 * limita. Lee como sistema y con la petición de quien llama, así comparte su transacción. Un cliente que no existe
 * no suma nada: la validación del campo `clienta` rechaza ese id después.
 */
export async function lugaresDelSitio(
  payload: Payload,
  sitio: { molde: unknown; clienta: unknown },
  req?: PayloadRequest,
): Promise<number | null> {
  if (!esMoldeGenerico(sitio.molde)) return null;
  const delMolde = await lugaresDeMolde(payload, sitio.molde, req);
  const id = idDeRelacion(sitio.clienta);
  if (id === undefined) return delMolde;
  const { docs } = await payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    pagination: false,
    overrideAccess: true,
    ...(req ? { req } : {}),
  });
  return delMolde + (docs[0]?.lugaresAdicionales ?? 0);
}

/** Cuántos lugares ocupan estas secciones: las que están visibles. */
export function contarLugaresUsados(secciones: ReadonlyArray<{ visible?: boolean | null }>): number {
  return secciones.filter((seccion) => seccion.visible === true).length;
}
