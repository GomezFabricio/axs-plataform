import { createLocalReq, Forbidden } from "payload";
import type { Payload } from "payload";
import { AjustesSchema, SeccionSchema, type ContenidoDeSitio, type Seccion } from "@axs/cms-client";
import type { Sitio } from "../../payload-types";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { BLOQUES, MAPEADORES } from "../bloques";
import { armarContenidoDeSitio, bloquesQueSeMuestran } from "../contrato/armarContenido";
import { etiquetaDe, moldeDe } from "../reglas/cadaGuardado";
import { puedeVerElSitioDe } from "./acceso";
import { avisosDeVistaPrevia } from "./avisos";
import { leerTokenDeVistaPrevia } from "./token";

/**
 * Lo que da leer el borrador de un sitio con un token de vista previa: el contenido (con sus avisos), que el token
 * no vale (por cualquier razón, sin decir cuál) o que el borrador todavía no se puede dibujar.
 */
export type LecturaDeLaVistaPrevia =
  | { estado: "encontrado"; contenido: ContenidoDeSitio }
  | { estado: "noValida" }
  | { estado: "incompleto"; avisos: string[] };

const NO_VALIDA: LecturaDeLaVistaPrevia = { estado: "noValida" };

/**
 * El último borrador de un sitio, en la forma del contrato, para quien trae un token de vista previa del CMS
 * (sección 10 del diseño, DP14, DP21).
 *
 * El token solo dice sitio, persona y vencimiento: acá se vuelve a decidir todo cada vez. La firma y el
 * vencimiento valen; el sitio del token es el del `slug`; la persona existe, no tiene la marca de la contraseña
 * provisoria (con ella no hay persona) y sigue pudiendo `sitio.ver` sobre el cliente del sitio. Cualquier falla es lo mismo (`noValida`):
 * quien pregunta no se entera de qué falló ni de si el sitio existe.
 *
 * El borrador se lee **con el acceso de esa persona** (`overrideAccess: false`, con su petición), nunca con el del
 * sistema: lo que ella no puede leer (el sitio, una foto) no se muestra. Es una segunda barrera aparte de la
 * comprobación de arriba. Lo único que se lee sin acceso es lo mínimo para saber de quién es el token: el cliente
 * por su `slug` (su identificador público) y la persona por su id.
 *
 * Muestra el borrador tal cual: las secciones que no cumplen su esquema quedan afuera y se nombran en `avisos`, junto
 * con lo que impediría publicar. Si lo que no se puede dibujar son los ajustes (no hay página sin ellos), es
 * `incompleto`, con los avisos.
 */
export async function leerContenidoDeVistaPrevia(
  payload: Payload,
  slug: string,
  token: string,
  ahora: Date,
): Promise<LecturaDeLaVistaPrevia> {
  const datos = leerTokenDeVistaPrevia(token, payload.secret, ahora);
  if (datos === null) return NO_VALIDA;

  const clientas = await payload.find({
    collection: "clientas",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const clienta = clientas.docs[0];
  if (!clienta) return NO_VALIDA;

  const usuario = await payload.findByID({ collection: "usuarios", id: datos.persona, depth: 0, overrideAccess: true, disableErrors: true });
  if (!usuario) return NO_VALIDA;
  // La petición de esa persona: `collection` en el usuario es lo que Payload le pone al de una sesión.
  const req = await createLocalReq({ user: { ...usuario, collection: "usuarios" } }, payload);

  // Con la marca de la contraseña provisoria `resolverPersona` da `null` (D8 del panel): no hay persona, nadie ve nada.
  if (!puedeVerElSitioDe(await resolverPersona(req), clienta.id)) return NO_VALIDA;

  let sitios;
  try {
    sitios = await payload.find({
      collection: "sitios",
      where: { and: [{ id: { equals: datos.sitio } }, { clienta: { equals: clienta.id } }] },
      draft: true,
      limit: 1,
      pagination: false,
      depth: 1,
      overrideAccess: false,
      req,
    });
  } catch (error) {
    // La regla de lectura niega con un error, no con una lista vacía: para quien pregunta es lo mismo que cualquier otro rechazo.
    if (error instanceof Forbidden) return NO_VALIDA;
    throw error;
  }
  const sitio = sitios.docs[0];
  if (!sitio || idDeRelacion(sitio.clienta) !== clienta.id) return NO_VALIDA;

  return armarVistaPrevia(payload, sitio, clienta, ahora);
}

type Clienta = Parameters<typeof armarContenidoDeSitio>[1];

/** El borrador en la forma del contrato, con las secciones que no se pueden dibujar afuera y los avisos. */
function armarVistaPrevia(payload: Payload, sitio: Sitio, clienta: Clienta, ahora: Date): LecturaDeLaVistaPrevia {
  const molde = moldeDe(sitio.molde);
  const avisos = molde ? avisosDeVistaPrevia(sitio as unknown as Record<string, unknown>, molde, payload.collections["sitios"].config.fields, BLOQUES) : [];

  const contexto = { ahora, vistaPrevia: true, clientaId: clienta.id };
  const secciones: Seccion[] = [];
  const fuera: string[] = [];
  for (const bloque of bloquesQueSeMuestran(sitio)) {
    // Un borrador puede estar a mitad de camino: un campo que falta hace fallar al armado de esa sección, no al sitio.
    let armada: unknown;
    try {
      armada = MAPEADORES[bloque.blockType](bloque, contexto);
    } catch {
      armada = undefined;
    }
    const valida = SeccionSchema.safeParse(armada);
    if (valida.success) secciones.push(valida.data);
    else fuera.push(`«${etiquetaDe(bloque.blockType)}» está incompleta y no se muestra todavía.`);
  }

  let ajustes: unknown;
  try {
    ajustes = armarContenidoDeSitio({ ...sitio, secciones: [] }, clienta, { ahora, vistaPrevia: true }).ajustes;
  } catch {
    ajustes = undefined;
  }
  const validos = AjustesSchema.safeParse(ajustes);
  const todos = [...new Set([...fuera, ...avisos])];
  if (!validos.success) return { estado: "incompleto", avisos: todos };
  return { estado: "encontrado", contenido: { slug: clienta.slug, ajustes: validos.data, secciones, ...(todos.length > 0 ? { avisos: todos } : {}) } };
}
