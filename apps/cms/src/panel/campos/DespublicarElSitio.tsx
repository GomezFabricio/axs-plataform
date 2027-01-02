import { UnpublishButton } from "@payloadcms/ui";
import { createLocalReq, type UnpublishButtonServerProps } from "payload";
import React from "react";
import { resolverPersona } from "../../permisos/persona";
import { puedeBajarElSitio } from "../../secciones/publicacion";

/**
 * «Despublicar» en el menú «…» del documento de un sitio (`admin.components.edit.UnpublishButton` de `sitios`). Payload
 * 3.93.0 lo dibuja a quien puede publicar (`@payloadcms/ui/dist/elements/UnpublishButton/index.js`, `canUnpublish`), pero
 * bajar el sitio es solo de Axs: la Titular y la Editora, que publican, lo veían y el servidor les respondía 403. Este
 * componente de servidor dibuja el botón de Payload, sin cambios, solo a quien el servidor le deja bajar el sitio
 * (`puedeBajarElSitio`, la misma pregunta que hace `exigirPermisoDePublicar`); a los demás, nada.
 *
 * Payload le pasa el usuario de la sesión y no la petición (`renderDocumentSlots.js`): la persona se resuelve con una
 * petición local de ese usuario, como en `vistaPrevia/abrir.ts`. Es presentación: quien decide sigue siendo el servidor.
 */
export async function DespublicarElSitio({ payload, user }: UnpublishButtonServerProps): Promise<React.ReactElement | null> {
  if (!user) return null;
  const req = await createLocalReq({ user }, payload);
  return puedeBajarElSitio(await resolverPersona(req)) ? <UnpublishButton /> : null;
}
