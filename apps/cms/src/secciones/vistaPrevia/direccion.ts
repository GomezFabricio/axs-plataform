import { Forbidden } from "payload";
import type { PayloadRequest } from "payload";
import { esMoldeGenerico, type ClaveMolde } from "@axs/cms-client";
import type { Clienta } from "../../payload-types";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { urlDelSitioDe, urlDelSitioDeLaClienta } from "../contrato/armarContenido";
import { esSlugDeSubdominio } from "../contrato/subdominio";
import { puedeVerElSitioDe } from "./acceso";
import { VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS, firmarTokenDeVistaPrevia } from "./token";

/** La variable de entorno con la dirección del sitio donde se abre la vista previa de los sitios a medida (DP15). */
export const VARIABLE_DE_LA_URL_BASE = "URL_BASE_DE_VISTA_PREVIA";

/**
 * La de los sitios genéricos (DP12): lleva `{slug}`, que se reemplaza por el del cliente (en desarrollo,
 * `http://{slug}.localhost:3102`). Una sola base no sirve a todos los genéricos: cada uno vive en su subdominio.
 */
export const VARIABLE_DE_LA_URL_BASE_DE_LOS_GENERICOS = "URL_BASE_DE_VISTA_PREVIA_GENERICOS";

const MARCA_DEL_SLUG = "{slug}";

/** Los únicos nombres para los que se acepta `http://`: el token viaja en la dirección y no sale sin cifrar a otro lado. */
const SERVIDORES_LOCALES = new Set(["localhost", "127.0.0.1"]);

/** Los sitios genéricos suman `<algo>.localhost` (`ana.localhost:3102`): un navegador lo resuelve a la propia máquina. */
const esServidorLocalDeLosGenericos = (nombre: string): boolean => SERVIDORES_LOCALES.has(nombre) || nombre.endsWith(".localhost");

/**
 * Lo que dice una variable con la base de la vista previa, o `null` si no está definida o no sirve. Sirve una dirección
 * `https://` o una `http://` de un servidor local, sin usuario, parámetros ni fragmento. La variable reemplaza el dominio
 * de los clientes, así que una `http://` de cualquier otro lado (un error de despliegue) se ignora, con un aviso en el
 * registro que no repite su valor, y vale el dominio del cliente.
 */
function baseDeLaVariable(variable: string, dicha: string, esServidorLocal: (nombre: string) => boolean): string | null {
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
    (url.protocol === "https:" || (url.protocol === "http:" && esServidorLocal(url.hostname)));
  if (url === undefined || !sirve) {
    console.error(`[vista previa] ${variable} se ignora: tiene que ser https:// (o http:// de un servidor local).`);
    return null;
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

/** `URL_BASE_DE_VISTA_PREVIA`, o `null` si no está definida o no sirve. Es solo de los sitios a medida. */
function baseDeLaPlataforma(): string | null {
  const dicha = process.env[VARIABLE_DE_LA_URL_BASE]?.trim() ?? "";
  return dicha === "" ? null : baseDeLaVariable(VARIABLE_DE_LA_URL_BASE, dicha, (nombre) => SERVIDORES_LOCALES.has(nombre));
}

/**
 * `URL_BASE_DE_VISTA_PREVIA_GENERICOS` con el slug puesto, o `null`. Sin `{slug}` no sirve (todos los genéricos
 * caerían en el mismo sitio) y un slug que no es una etiqueta de dominio no se pone en una dirección. El `{slug}` se
 * reemplaza antes de juzgar la dirección, así el nombre que queda es el que se valida.
 */
function baseDeLosGenericos(slug: string): string | null {
  const dicha = process.env[VARIABLE_DE_LA_URL_BASE_DE_LOS_GENERICOS]?.trim() ?? "";
  if (dicha === "") return null;
  if (!dicha.includes(MARCA_DEL_SLUG)) {
    console.error(`[vista previa] ${VARIABLE_DE_LA_URL_BASE_DE_LOS_GENERICOS} se ignora: tiene que llevar ${MARCA_DEL_SLUG}.`);
    return null;
  }
  if (!esSlugDeSubdominio(slug)) return null;
  return baseDeLaVariable(VARIABLE_DE_LA_URL_BASE_DE_LOS_GENERICOS, dicha.replaceAll(MARCA_DEL_SLUG, slug), esServidorLocalDeLosGenericos);
}

const sinBarraFinal = (direccion: string): string => direccion.replace(/\/+$/, "");

/**
 * La dirección base del sitio donde se abre la vista previa de un cliente (DP15, DP12). Para un molde genérico:
 * `URL_BASE_DE_VISTA_PREVIA_GENERICOS` con el slug puesto si sirve y, si no, la dirección del sitio (su dominio propio o
 * `https://<slug>.<DOMINIO_DE_SITIOS>`). Para uno a medida: `URL_BASE_DE_VISTA_PREVIA` si sirve y, si no, el dominio del
 * cliente, que tiene que ser `https://` (`urlDelSitioDe` lo exige). Sin ninguna no hay vista previa. Cada variable es solo
 * de su plan. Lo que dicen lo decide quien instala el CMS, no una persona del panel.
 *
 * El molde es el del sitio guardado: quien llama lo lee de la base y nunca de lo que mandó el navegador (D49).
 */
export function baseDeLaVistaPrevia(clienta: Pick<Clienta, "dominio" | "slug">, molde: ClaveMolde): string | null {
  if (esMoldeGenerico(molde)) {
    const deLosGenericos = baseDeLosGenericos(clienta.slug);
    if (deLosGenericos !== null) return deLosGenericos;
    const direccion = urlDelSitioDeLaClienta(clienta, molde);
    return direccion === null ? null : sinBarraFinal(direccion);
  }
  const dePlataforma = baseDeLaPlataforma();
  if (dePlataforma !== null) return dePlataforma;
  const direccion = urlDelSitioDe(clienta.dominio ?? null);
  return direccion === null ? null : sinBarraFinal(direccion);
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
 * la contraseña provisoria no hay persona) y si hay a dónde mandarla. El molde, que decide a dónde, sale del sitio guardado y no de `doc`. La ruta vuelve a decidirlo al hacer clic.
 */
export async function direccionDeLaVistaPrevia(doc: Record<string, unknown>, req: PayloadRequest): Promise<string | null> {
  const sitio = doc["id"];
  const idClienta = idDeRelacion(doc["clienta"]);
  if (typeof sitio !== "number" || !Number.isSafeInteger(sitio) || sitio <= 0 || idClienta === undefined) return null;

  const persona = await resolverPersona(req);
  if (!puedeVerElSitioDe(persona, idClienta)) return null;

  // El molde sale del sitio guardado, nunca de `doc`; y tiene que ser un sitio de ese cliente.
  const guardado = await req.payload.findByID({ collection: "sitios", id: sitio, depth: 0, select: { clienta: true, molde: true }, overrideAccess: true, disableErrors: true });
  if (!guardado || idDeRelacion(guardado.clienta) !== idClienta) return null;

  // Solo el identificador público y el dominio de un cliente que la persona ya puede ver (se comprobó recién).
  const clienta = await req.payload.findByID({
    collection: "clientas",
    id: idClienta,
    depth: 0,
    select: { slug: true, dominio: true },
    overrideAccess: true,
    disableErrors: true,
  });
  if (!clienta || baseDeLaVistaPrevia(clienta, guardado.molde) === null) return null;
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
 * `id`. El sitio se lee de la base con el acceso de la persona (`overrideAccess: false`) y de ahí salen el cliente y el
 * molde (D49): quien no puede leer ese sitio no recibe dirección, y el token es siempre de un sitio que esa persona
 * puede leer.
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
    guardado = await req.payload.findByID({ collection: "sitios", id: sitio, depth: 0, select: { clienta: true, molde: true }, overrideAccess: false, disableErrors: true, req });
  } catch (error) {
    if (error instanceof Forbidden) return null;
    throw error;
  }
  const idClienta = idDeRelacion(guardado?.clienta);
  if (idClienta === undefined || !puedeVerElSitioDe(persona, idClienta)) return null;

  // Solo el identificador público y el dominio de un cliente que la persona ya puede ver (se comprobó recién): son públicos.
  const clienta = await req.payload.findByID({
    collection: "clientas",
    id: idClienta,
    depth: 0,
    select: { slug: true, dominio: true },
    overrideAccess: true,
    disableErrors: true,
  });
  if (!clienta || !guardado) return null;
  const base = baseDeLaVistaPrevia(clienta, guardado.molde);
  if (base === null) return null;

  const token = firmarTokenDeVistaPrevia({ sitio, persona: req.user.id }, req.payload.secret, new Date(), VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS);
  return `${base}/vista-previa/en-vivo?token=${token}`;
}
