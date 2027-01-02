import { Forbidden } from "payload";
import type { PayloadRequest } from "payload";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { urlDelSitioDe } from "../contrato/armarContenido";
import { puedeVerElSitioDe } from "./acceso";
import { VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS, firmarTokenDeVistaPrevia } from "./token";

/** La variable de entorno con la dirección del sitio donde se abre la vista previa (DP15). */
export const VARIABLE_DE_LA_URL_BASE = "URL_BASE_DE_VISTA_PREVIA";

/** Los únicos nombres para los que se acepta `http://`: el token viaja en la dirección y no sale sin cifrar a otro lado. */
const SERVIDORES_LOCALES = new Set(["localhost", "127.0.0.1"]);

/**
 * Lo que dice `URL_BASE_DE_VISTA_PREVIA`, o `null` si no está definida o no sirve. Sirve una dirección `https://` o una
 * `http://` de `localhost` o `127.0.0.1` (el desarrollo), sin usuario, parámetros ni fragmento. La variable reemplaza
 * el dominio de todos los clientes, así que una `http://` de cualquier otro lado (un error de despliegue) se ignora, con un
 * aviso en el registro que no repite su valor, y vale el dominio del cliente.
 */
function baseDeLaPlataforma(): string | null {
  const dicha = process.env[VARIABLE_DE_LA_URL_BASE]?.trim() ?? "";
  if (dicha === "") return null;
  let url: URL | undefined;
  try {
    url = new URL(dicha);
  } catch {
    url = undefined;
  }
  const sirve =
    url !== undefined &&
    url.username === "" &&
    url.password === "" &&
    url.search === "" &&
    url.hash === "" &&
    (url.protocol === "https:" || (url.protocol === "http:" && SERVIDORES_LOCALES.has(url.hostname)));
  if (url === undefined || !sirve) {
    console.error(`[vista previa] ${VARIABLE_DE_LA_URL_BASE} se ignora: tiene que ser https:// (o http:// de localhost o 127.0.0.1).`);
    return null;
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

/**
 * La dirección base del sitio donde se abre la vista previa de un cliente (DP15): la variable si sirve y, si no, el
 * dominio del cliente, que tiene que ser `https://` (`urlDelSitioDe` lo exige). Sin ninguna de las dos no hay vista
 * previa. Lo que dice la variable lo decide quien instala el CMS, no una persona del panel.
 */
export function baseDeLaVistaPrevia(dominioDelCliente: string | null): string | null {
  const dePlataforma = baseDeLaPlataforma();
  if (dePlataforma !== null) return dePlataforma;
  const direccion = urlDelSitioDe(dominioDelCliente);
  return direccion === null ? null : direccion.replace(/\/+$/, "");
}

/** La dirección del CMS que abre la vista previa de un cliente: firma el token al hacer clic (`abrir.ts`). */
export function direccionParaAbrirLaVistaPrevia(slugDelCliente: string): string {
  return `/api/sitios/${encodeURIComponent(slugDelCliente)}/abrir-vista-previa`;
}

/**
 * `admin.preview` de `sitios` (sección 10 del diseño): la dirección del botón «Vista previa» del panel, o `null` (y
 * entonces el panel no muestra el botón).
 *
 * **No lleva ningún token.** Payload calcula `preview` cuando dibuja la vista del documento y después de cada
 * guardado, no al hacer clic: un token firmado acá envejecería mientras se escribe y la pestaña abriría con uno vencido.
 * La dirección es la de una ruta del CMS (`abrir-vista-previa`) que mira la sesión, firma un token nuevo y redirige al
 * sitio. Así el HTML del panel nunca guarda un token y el de la sesión de Payload tampoco se usa.
 *
 * Solo hay botón para quien `puedeVerElSitioDe` sobre el cliente del documento (la persona de la sesión; con la marca de
 * la contraseña provisoria no hay persona) y si hay a dónde mandarla. La ruta vuelve a decidirlo al hacer clic.
 */
export async function direccionDeLaVistaPrevia(doc: Record<string, unknown>, req: PayloadRequest): Promise<string | null> {
  const sitio = doc["id"];
  const idClienta = idDeRelacion(doc["clienta"]);
  if (typeof sitio !== "number" || !Number.isSafeInteger(sitio) || sitio <= 0 || idClienta === undefined) return null;

  const persona = await resolverPersona(req);
  if (!puedeVerElSitioDe(persona, idClienta)) return null;

  // Solo el identificador público y el dominio de un cliente que la persona ya puede ver (se comprobó recién).
  const clienta = await req.payload.findByID({
    collection: "clientas",
    id: idClienta,
    depth: 0,
    select: { slug: true, dominio: true },
    overrideAccess: true,
    disableErrors: true,
  });
  if (!clienta || baseDeLaVistaPrevia(clienta.dominio ?? null) === null) return null;
  return direccionParaAbrirLaVistaPrevia(clienta.slug);
}

/**
 * `admin.livePreview.url` de `sitios` (DP26): la dirección que Payload pone en el marco al costado del editor, o `null`
 * (y entonces el panel no ofrece la vista en vivo).
 *
 * A diferencia del botón de la pestaña, acá el token **sí va en la dirección**: es el `src` de un marco dentro del panel
 * y no hay otro camino para dárselo (sin cookies de terceros: Safari las bloquea en un marco). Por eso vive más
 * (`VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS`) y, como Payload vuelve a calcular esta dirección en cada guardado, se renueva con
 * cada uno. Lo vuelve a juzgar el CMS en cada pedido.
 *
 * `doc` puede venir del formulario del navegador (Payload arma `data` con el estado del formulario): de él solo se mira el
 * `id`. El sitio se lee de la base con el acceso de la persona (`overrideAccess: false`) y de ahí sale el cliente: quien
 * no puede leer ese sitio no recibe dirección, y el token es siempre de un sitio que esa persona puede leer.
 *
 * Solo hay vista para quien `puedeVerElSitioDe` sobre el cliente de ese sitio, para un documento ya guardado (Payload no
 * llama a esta función al crear) y si hay a dónde mandarla.
 */
export async function direccionDeLaVistaEnVivo(doc: Record<string, unknown>, req: PayloadRequest): Promise<string | null> {
  const sitio = doc["id"];
  if (typeof sitio !== "number" || !Number.isSafeInteger(sitio) || sitio <= 0 || !req.user) return null;

  const persona = await resolverPersona(req);
  if (persona === null) return null;
  // El sitio de la base, con el acceso de la persona: el cliente sale de acá y no de lo que mandó el navegador.
  let guardado;
  try {
    guardado = await req.payload.findByID({ collection: "sitios", id: sitio, depth: 0, select: { clienta: true }, overrideAccess: false, disableErrors: true, req });
  } catch (error) {
    if (error instanceof Forbidden) return null;
    throw error;
  }
  const idClienta = idDeRelacion(guardado?.clienta);
  if (idClienta === undefined || !puedeVerElSitioDe(persona, idClienta)) return null;

  // Solo el dominio de un cliente que la persona ya puede ver (se comprobó recién): es público.
  const clienta = await req.payload.findByID({
    collection: "clientas",
    id: idClienta,
    depth: 0,
    select: { dominio: true },
    overrideAccess: true,
    disableErrors: true,
  });
  if (!clienta) return null;
  const base = baseDeLaVistaPrevia(clienta.dominio ?? null);
  if (base === null) return null;

  const token = firmarTokenDeVistaPrevia({ sitio, persona: req.user.id }, req.payload.secret, new Date(), VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS);
  return `${base}/vista-previa/en-vivo?token=${token}`;
}
