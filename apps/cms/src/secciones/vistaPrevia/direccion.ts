import type { PayloadRequest } from "payload";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { urlDelSitioDe } from "../contrato/armarContenido";
import { puedeVerElSitioDe } from "./acceso";
import { firmarTokenDeVistaPrevia } from "./token";

/** La variable de entorno con la dirección del sitio donde se abre la vista previa (DP15). */
export const VARIABLE_DE_LA_URL_BASE = "URL_BASE_DE_VISTA_PREVIA";

/** Una dirección que alcanza para armar la de la vista previa: `http://` o `https://` y nada que la parta. */
const FORMA_DE_URL_BASE = /^https?:\/\/[^\s?#]+$/i;

/**
 * La dirección base del sitio donde se abre la vista previa (DP15): `URL_BASE_DE_VISTA_PREVIA` si está definida (en
 * desarrollo, `http://localhost:3100`) y, si no, el dominio del cliente. El token viaja en esa dirección: la del
 * dominio tiene que ser `https://` (`urlDelSitioDe` lo exige; sin dominio, o con uno que no lo es, no hay botón).
 * Lo que dice la variable lo decide quien instala el CMS, no una persona del panel.
 */
async function baseDeLaVistaPrevia(req: PayloadRequest, idClienta: number): Promise<string | null> {
  const dePlataforma = process.env[VARIABLE_DE_LA_URL_BASE]?.trim() ?? "";
  if (dePlataforma !== "") return FORMA_DE_URL_BASE.test(dePlataforma) ? dePlataforma.replace(/\/+$/, "") : null;
  // Solo el dominio, que es público, de un cliente que la persona ya puede ver (se comprobó antes de llegar acá).
  const clienta = await req.payload.findByID({
    collection: "clientas",
    id: idClienta,
    depth: 0,
    select: { dominio: true },
    overrideAccess: true,
    disableErrors: true,
  });
  const direccion = urlDelSitioDe(clienta?.dominio ?? null);
  return direccion === null ? null : direccion.replace(/\/+$/, "");
}

/**
 * `admin.preview` de `sitios` (sección 10 del diseño): la dirección para abrir el borrador del sitio en una
 * pestaña, con un token propio de vida corta, o `null` (y entonces el panel no muestra el botón).
 *
 * Solo la recibe quien puede `sitio.ver` sobre el cliente del sitio (la persona de la sesión; con la marca de la
 * contraseña provisoria no hay persona) y solo si hay a dónde mandarla. Nunca usa el token de sesión que Payload
 * le ofrece a `preview`: en una dirección sería una sesión entera. Lo que se firma es solo qué sitio, para quién y
 * hasta cuándo; el endpoint vuelve a decidir qué puede ver esa persona cada vez que se usa.
 */
export async function direccionDeLaVistaPrevia(doc: Record<string, unknown>, req: PayloadRequest): Promise<string | null> {
  const sitio = doc["id"];
  const idClienta = idDeRelacion(doc["clienta"]);
  if (typeof sitio !== "number" || !Number.isSafeInteger(sitio) || sitio <= 0 || idClienta === undefined) return null;

  const persona = await resolverPersona(req);
  if (persona === null || !Number.isSafeInteger(persona.id) || persona.id <= 0) return null;
  if (!puedeVerElSitioDe(persona, idClienta)) return null;

  const base = await baseDeLaVistaPrevia(req, idClienta);
  if (base === null) return null;
  const token = firmarTokenDeVistaPrevia({ sitio, persona: persona.id }, req.payload.secret, new Date());
  return `${base}/vista-previa?token=${token}`;
}
