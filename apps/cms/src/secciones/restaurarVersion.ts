import { headersWithCors, parseParams, restoreVersionOperation, type Endpoint, type PayloadRequest } from "payload";

/**
 * Restaurar una versión de un sitio por REST (`POST /api/sitios/versions/<id>`), en lugar del de Payload. Hace lo mismo
 * que `restoreVersionHandler` de Payload 3.93.0 (`collections/endpoints/restoreVersion.js`) con una diferencia: **una
 * versión que es un borrador se restaura siempre como borrador**, se pida o no el modo borrador.
 *
 * Por qué: el botón «Restaurar esta versión» del panel no ofrece «restaurar como borrador» para una versión en borrador
 * y manda `?draft=false` (`@payloadcms/next/dist/views/Version/Restore/index.js:46,53`). Así, escribiría la tabla
 * principal como borrador y bajaría el sitio sin que nadie lo pida, que se rechaza para toda persona (D70): nadie
 * podía restaurar un borrador desde el panel, y quien edita su sitio guarda casi siempre borradores. Restaurarla como
 * borrador solo escribe una versión nueva y deja lo publicado como está: es lo único que puede querer quien la restaura,
 * y nunca hace más que lo pedido. Una versión publicada sigue como antes: sin el modo borrador la publica (pide
 * `sitio.publicar`) y con él, no.
 *
 * El acceso no cambia: para una versión en borrador Payload autoriza el mismo estado (`draft`) con y sin el modo
 * borrador (`restoreVersion.js:63-84`), así que quien no puede tocar ese sitio recibe la misma respuesta que antes. La
 * API local (`payload.restoreVersion`, que no tiene `draft`) sigue rechazando restaurar un borrador sin pedirlo.
 */

/** Si la versión es un borrador. Leída de la base sin acceso: solo decide el modo; el acceso lo decide la operación. */
async function esUnBorrador(req: PayloadRequest, id: number | string): Promise<boolean> {
  try {
    const { docs } = await req.payload.db.findVersions({ collection: "sitios", limit: 1, pagination: false, req, where: { id: { equals: id } } });
    const version = (docs[0] as { version?: { _status?: unknown } } | undefined)?.version;
    return version?._status === "draft";
  } catch {
    // Un id que la base no entiende: decide la operación, con su mismo error.
    return false;
  }
}

export const restaurarVersionDelSitio: Endpoint = {
  path: "/versions/:id",
  method: "post",
  handler: async (req) => {
    const crudo = req.routeParams?.["id"];
    // El mismo saneamiento del id que Payload (`getRequestCollectionWithID`): con ids numéricos, un número.
    const id = typeof crudo === "string" && req.payload.db.defaultIDType === "number" ? parseFloat(crudo) : (crudo as string);
    const { depth, draft, populate } = parseParams(req.query);
    const result = await restoreVersionOperation({
      id,
      collection: req.payload.collections["sitios"],
      depth,
      draft: draft === true || (await esUnBorrador(req, id)),
      populate,
      req,
    });
    return Response.json(
      { ...result, message: req.t("version:restoredSuccessfully") },
      { headers: headersWithCors({ headers: new Headers(), req }), status: 200 },
    );
  },
};
