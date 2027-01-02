import type { Payload, PayloadRequest } from "payload";
import { CLAVES_DE_MOLDE_GENERICO, type ClaveMoldeGenerico } from "@axs/cms-client";
import { lugaresDeMolde } from "../globals/Parametros";

/**
 * Los lugares de cada molde genérico para el armado del contenido (sección 11 del diseño del sitio de Axs, D9): el texto de cada rubro de
 * la vidriera dice cuántas secciones trae, y eso es el parámetro `lugaresPorMolde`, no un número escrito en el CMS. Los busca quien arma,
 * antes de armar (el armado es síncrono y no lee la base), y viajan en `ContextoDeArmado.lugaresPorMolde`.
 *
 * Solo se buscan si una de las secciones que se van a mostrar es `axsRubros`, como los productos solo se buscan si una sección los muestra
 * (`productosParaLasSecciones`): ningún otro sitio lee el global de parámetros de más. Lee como sistema y con la petición de quien llama si
 * la hay, así comparte su transacción.
 */
export async function lugaresParaLasSecciones(
  payload: Payload,
  bloques: readonly { blockType: string }[],
  req?: PayloadRequest,
): Promise<Readonly<Record<ClaveMoldeGenerico, number>> | undefined> {
  if (!bloques.some((bloque) => bloque.blockType === "axsRubros")) return undefined;
  const lugares = {} as Record<ClaveMoldeGenerico, number>;
  // Uno tras otro: comparten la transacción de la petición.
  for (const molde of CLAVES_DE_MOLDE_GENERICO) lugares[molde] = await lugaresDeMolde(payload, molde, req);
  return lugares;
}
