import type { BaseFilter, PayloadRequest, Where } from "payload";
import type { ClaveMolde } from "@axs/cms-client/claves";
import { espacioDeLaPeticion } from "./espacio";

/**
 * El filtro de las listas del panel por el espacio elegido (diseño del panel, sección 4; DP14) y la
 * clienta por defecto de un archivo nuevo (DP15). Todo es presentación:
 * - `admin.baseFilter` lo aplica solo el panel (la lista, los cajones de lista, los enlaces de
 *   Lexical), nunca la API. Lo que cada persona puede leer o tocar lo siguen decidiendo las reglas
 *   de acceso (`permisos/acceso.ts`) con su `campoClienta`.
 * - La clienta del espacio es un `defaultValue`: Payload lo usa al crear, cuando el pedido no trae
 *   la clienta o el acceso de campo la descarta, y después decide `asignarClientaDelArchivo`
 *   (regla 12), que la valida contra el alcance como a cualquier clienta elegida.
 *
 * El espacio llega de `espacioDeLaPeticion`, ya validado contra el alcance y las clientas que
 * existen: una preferencia que apunta a otra clienta, o a una borrada, no llega acá.
 */

/** Cómo guarda cada colección su clienta: `clienta` en los archivos, `clientas` en las personas. */
export type CampoDelEspacio = "clienta" | "clientas";

/** La clienta del espacio en que está quien pide, o `undefined` en el espacio Axs o sin espacio. */
export const clientaDelEspacio = async ({ req }: { req: PayloadRequest }): Promise<number | undefined> => {
  const espacio = await espacioDeLaPeticion(req);
  return espacio?.tipo === "clienta" ? espacio.clienta : undefined;
};

/**
 * El molde del sitio de la clienta del espacio en que está quien pide (DP6 del molde de comercios), o `undefined` en el espacio Axs, sin
 * espacio o si la clienta no tiene sitio. Es presentación: alimenta valores por defecto del panel (el molde de un producto nuevo,
 * `moldeDelCliente`), nunca una regla. Lee el sitio sin acceso: quien llega acá ya está en el espacio de esa clienta.
 */
export async function moldeDelSitioDelEspacio(req: PayloadRequest): Promise<ClaveMolde | undefined> {
  const clienta = await clientaDelEspacio({ req });
  if (clienta === undefined) return undefined;
  const { docs } = await req.payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta } },
    select: { molde: true },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return docs[0]?.molde ?? undefined;
}

/**
 * El `where` del espacio para ese campo: `{ [campo]: { equals: <id> } }` en el espacio de una
 * clienta; `null` (no filtra) en el espacio Axs o sin espacio. El id es siempre un entero positivo
 * (`leerEspacio`), así que nunca arma un valor que el adaptador descarte. Lo usan el `baseFilter`
 * de cada colección y las vistas propias que listan por espacio.
 */
export async function whereDelEspacio(req: PayloadRequest, campo: CampoDelEspacio): Promise<Where | null> {
  const clienta = await clientaDelEspacio({ req });
  return clienta === undefined ? null : { [campo]: { equals: clienta } };
}

/** El `admin.baseFilter` de una colección que guarda su clienta en `campo`. */
export function filtroDelEspacio(campo: CampoDelEspacio): BaseFilter {
  return ({ req }) => whereDelEspacio(req, campo);
}
