import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { ContenidoDeSitioSchema, type ContenidoDeSitio } from "@axs/cms-client";
import { servicioDisponible } from "../../cobros/servicios/servicioDisponible";
import { textoDelSitioNoDisponible } from "../../globals/Parametros";
import { lugaresParaLasSecciones } from "../lugaresDelArmado";
import { anclasDelSitio, productosParaLasSecciones } from "../productosDelSitio";
import { armarContenidoDeSitio, bloquesQueSeMuestran } from "./armarContenido";

/**
 * Lo que da leer el contenido publicado de un sitio por el slug de su cliente: el sitio, que no hay nada
 * publicado, que el cliente no tiene el servicio disponible (con el texto de la página neutra, nunca el contenido), o que
 * lo publicado no cumple el contrato (con las rutas de los campos, nunca su contenido).
 */
export type LecturaDelContenidoPublicado =
  | { estado: "encontrado"; contenido: ContenidoDeSitio }
  | { estado: "noEncontrado" }
  | { estado: "noDisponible"; mensaje: string }
  | { estado: "invalido"; rutas: string[] };

/**
 * El contenido publicado de un sitio, en la forma del contrato nuevo. Es la única lectura de lo publicado:
 * la comparten `GET /api/sitios/<slug>/contenido` y la ruta de Sabrina (que lo pasa por el adaptador al
 * contrato viejo), así las dos sirven siempre el mismo sitio.
 *
 * Busca el cliente por `slug` y su fila publicada (`_status: "published"`, sin `draft`): un borrador
 * posterior vive en las versiones y no la toca. Profundidad 1 para que las fotos y los videos lleguen
 * poblados; el contenido se arma campo por campo, así lo que traen esos archivos (el cliente, las fechas) no
 * sale. Se sirve lo que el contrato acepta, no lo que se armó: lo que el esquema no nombra no sale nunca.
 *
 * Los productos de las secciones se buscan antes de armar, con el cliente del sitio y como lo ve el público: activos, sin los
 * de ejemplo y con foto (`productosParaLasSecciones`). Los lugares de cada molde, solo si una sección visible es `axsRubros`
 * (`lugaresParaLasSecciones`).
 *
 * Un sitio publicado de un cliente sin el servicio disponible (`servicioDisponible`: sin suscripción viva, o pausada, vencida o
 * terminada) da `noDisponible` con el texto del parámetro `textoDelSitioNoDisponible` (diseño de cobros, sección 18), y no se arma
 * nada del contenido. Se pregunta después de encontrar lo publicado: un cliente sin nada publicado sigue siendo `noEncontrado`, así
 * el estado no le dice a nadie que ese cliente existe. La vista previa no pasa por acá.
 */
export async function leerContenidoPublicado(payload: Payload, slug: string): Promise<LecturaDelContenidoPublicado> {
  const clientas = await payload.find({
    collection: "clientas",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const clienta = clientas.docs[0];
  if (!clienta) return { estado: "noEncontrado" };

  const sitios = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta.id }, _status: { equals: "published" } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  const sitio = sitios.docs[0];
  if (!sitio) return { estado: "noEncontrado" };

  if (!(await servicioDisponible(payload, clienta.id))) {
    return { estado: "noDisponible", mensaje: await textoDelSitioNoDisponible(payload) };
  }

  const req = await createLocalReq({}, payload);
  const bloques = bloquesQueSeMuestran(sitio);
  const productos = await productosParaLasSecciones(req, sitio, bloques, { publico: true });
  const anclas = productos.length === 0 ? undefined : await anclasDelSitio(req, sitio);
  const lugaresPorMolde = await lugaresParaLasSecciones(payload, bloques, req);
  const validado = ContenidoDeSitioSchema.safeParse(armarContenidoDeSitio(sitio, clienta, { ahora: new Date(), vistaPrevia: false, productos, anclas, lugaresPorMolde }));
  if (!validado.success) {
    return { estado: "invalido", rutas: validado.error.issues.map((problema) => problema.path.join(".")) };
  }
  return { estado: "encontrado", contenido: validado.data };
}
