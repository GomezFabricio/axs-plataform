import { createLocalReq, Forbidden } from "payload";
import type { Payload } from "payload";
import { resolverPersona } from "../../permisos/persona";
import { puedeVerElSitioDe } from "./acceso";
import { baseDeLaVistaPrevia } from "./direccion";
import { firmarTokenDeVistaPrevia } from "./token";

/**
 * Lo que hace el clic en «Vista previa» del panel: la dirección del sitio con un token **nuevo**, o `null` si esa
 * persona no puede abrirla. Es el único lugar donde se firma el token de una pestaña (DP14), así el token nace en el
 * clic y no cuando Payload dibuja la vista del documento.
 *
 * Las reglas son las del endpoint con token: hay sesión, la persona `puedeVerElSitioDe` sobre el cliente (sin la marca
 * de la contraseña provisoria, con la que `resolverPersona` da `null`), el cliente tiene sitio (leído con el acceso de
 * la persona) y hay a dónde mandarla. Todo rechazo es `null`: quien pregunta no se entera de qué falló ni de si el
 * sitio existe.
 */
export async function abrirVistaPrevia(payload: Payload, headers: Headers, slug: string, ahora: Date): Promise<string | null> {
  const { user } = await payload.auth({ headers });
  if (!user) return null;
  const req = await createLocalReq({ user }, payload);

  const clientas = await payload.find({
    collection: "clientas",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const clienta = clientas.docs[0];
  if (!clienta) return null;
  if (!puedeVerElSitioDe(await resolverPersona(req), clienta.id)) return null;

  let sitios;
  try {
    sitios = await payload.find({
      collection: "sitios",
      where: { clienta: { equals: clienta.id } },
      draft: true,
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      req,
    });
  } catch (error) {
    if (error instanceof Forbidden) return null;
    throw error;
  }
  const sitio = sitios.docs[0];
  const persona = req.user;
  if (!sitio || !persona) return null;

  // El molde es el del sitio leído de la base: de él depende si la dirección es un subdominio o el sitio a medida.
  const base = baseDeLaVistaPrevia(clienta, sitio.molde);
  if (base === null) return null;
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, ahora);
  return `${base}/vista-previa?token=${token}`;
}
