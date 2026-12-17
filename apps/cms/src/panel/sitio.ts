import { Forbidden } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ETIQUETAS_DE_TIPO, type TipoDeSeccion } from "@axs/cms-client";
import type { Sitio, SitiosSelect } from "../payload-types";
import { BLOQUES } from "../secciones/bloques";
import { rutasDeArchivo, rutasQueUsanDe, type Biblioteca } from "../secciones/archivosEnUso";
import { rutaDelPanel } from "./rutas";
import { TEXTOS_DEL_PANEL } from "./textos";

/**
 * Cómo el panel encuentra el sitio de una clienta (su documento en `sitios`) y dice en qué secciones se
 * usa un archivo. Solo presentación: lo que cada persona puede leer del sitio lo sigue decidiendo el
 * acceso de la colección. `globalDelSitio` y `etiquetaDeSeccion` son del global `sitio-sabrina`, que ya
 * no usa el panel: se quitan con él (tarea 19).
 */

const PREFIJO_DEL_GLOBAL = "sitio-";

/** El global del sitio de una clienta (`sitio-<slug>`) si existe en la configuración; si no, `null`. */
export function globalDelSitio(payload: Payload, slugDeLaClienta: string | null): string | null {
  if (!slugDeLaClienta) return null;
  const slug = `${PREFIJO_DEL_GLOBAL}${slugDeLaClienta}`;
  return payload.config.globals.some((global) => global.slug === slug) ? slug : null;
}

function conMayusculaInicial(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Cómo se llama una sección del sitio: la etiqueta del campo de primer nivel si es un texto; si no
 * la tiene (o no es un texto, como una etiqueta por idioma), la clave con mayúscula inicial.
 */
export function etiquetaDeSeccion(payload: Payload, slugDelGlobal: string, clave: string): string {
  const global = payload.config.globals.find((candidato) => candidato.slug === slugDelGlobal);
  const campo = global?.fields.find((candidato) => "name" in candidato && candidato.name === clave);
  const etiqueta = campo && "label" in campo ? campo.label : undefined;
  return typeof etiqueta === "string" && etiqueta !== "" ? etiqueta : conMayusculaInicial(clave);
}

/** Dónde se usa un archivo: las etiquetas de las secciones del sitio (o de sus ajustes) que lo usan. */
export type UsosEnElSitio = (biblioteca: Biblioteca, idArchivo: number | string) => string[];

const SIN_USOS: UsosEnElSitio = () => [];

/** Lo que el panel sabe del sitio de una clienta: dónde se edita, cuándo se editó y lo que tiene. */
export interface SitioDelPanel {
  id: number;
  /** Cuándo se guardó por última vez, en ISO: lo último que escribió la clienta, publicado o no. */
  actualizado: string | null;
  /** El último borrador (o lo publicado, si no hay uno más nuevo), con las fotos y los videos como id. */
  contenido: Sitio;
}

/**
 * El sitio de una clienta con el acceso de quien mira (`overrideAccess: false`, el `req`): lo publicado
 * (`draft: false`) o el último borrador (`draft: true`). `null` si no hay sitio, si quien mira no puede
 * verlo (`sitio.ver`, o el sitio es de otro cliente, o no hay sesión) o si el acceso se niega con un
 * error `Forbidden`: el panel lo trata como "no hay sitio", no como una falla. Cualquier otro error se
 * propaga. Se busca por la clienta y no por el id: un cliente tiene un solo sitio.
 */
async function buscarSitio(req: PayloadRequest, idClienta: number, draft: boolean): Promise<Sitio | null>;
async function buscarSitio(req: PayloadRequest, idClienta: number, draft: boolean, soloElId: true): Promise<Pick<Sitio, "id"> | null>;
async function buscarSitio(req: PayloadRequest, idClienta: number, draft: boolean, soloElId = false): Promise<Pick<Sitio, "id"> | null> {
  try {
    const { docs } = await req.payload.find({
      collection: "sitios",
      where: { clienta: { equals: idClienta } },
      draft,
      depth: 0,
      limit: 1,
      pagination: false,
      overrideAccess: false,
      // El `id` va siempre en la respuesta; el tipo de `select` de Payload no lo nombra, pero la API lo acepta.
      ...(soloElId ? { select: { id: true } as unknown as SitiosSelect } : {}),
      req,
    });
    return docs[0] ?? null;
  } catch (error) {
    if (error instanceof Forbidden) return null;
    throw error;
  }
}

/**
 * El sitio de la clienta para el menú y el resumen: el documento de `sitios` con su última edición. Lee
 * el último borrador, que es lo que la clienta encuentra al abrir el editor. `null` si no tiene sitio o
 * quien mira no puede verlo.
 */
export async function sitioDeLaClienta(req: PayloadRequest, idClienta: number): Promise<SitioDelPanel | null> {
  const sitio = await buscarSitio(req, idClienta, true);
  return sitio === null ? null : { id: sitio.id, actualizado: sitio.updatedAt ?? null, contenido: sitio };
}

/**
 * El id del documento de `sitios` de la clienta, para el ítem del menú: lee solo el id, no el contenido del
 * sitio. Con el acceso de quien mira, como `sitioDeLaClienta`.
 */
export async function idDelSitioDeLaClienta(req: PayloadRequest, idClienta: number): Promise<number | null> {
  return (await buscarSitio(req, idClienta, true, true))?.id ?? null;
}

/** El editor del sitio en el panel: el documento de `sitios`, bajo la ruta del panel. */
export function rutaDelEditorDelSitio(rutaDelAdmin: string, sitio: Pick<SitioDelPanel, "id">): string {
  return rutaDelPanel(rutaDelAdmin, `/collections/sitios/${sitio.id}`);
}

/** La ruta de un campo de archivo que está dentro de una sección: `secciones[<tipo>].…`. */
const SECCION_DE_LA_RUTA = /^secciones\[([^\]]+)\]/;

/**
 * Cómo se nombra el uso de un archivo, dada la ruta de su campo (`rutasDeArchivo`): la etiqueta del tipo
 * de la sección que lo usa, o la del grupo de ajustes (`seo.imagen` dice «Buscadores»). Lo que el catálogo
 * y los textos no conocen cae a la clave con mayúscula inicial.
 */
export function etiquetaDelUso(ruta: string): string {
  const tipo = SECCION_DE_LA_RUTA.exec(ruta)?.[1];
  if (tipo !== undefined) return Object.hasOwn(ETIQUETAS_DE_TIPO, tipo) ? ETIQUETAS_DE_TIPO[tipo as TipoDeSeccion] : conMayusculaInicial(tipo);
  const ajuste = ruta.split(".")[0] ?? ruta;
  const etiquetas: Record<string, string> = TEXTOS_DEL_PANEL.axs.biblioteca.usoEnAjustes;
  return Object.hasOwn(etiquetas, ajuste) ? etiquetas[ajuste]! : conMayusculaInicial(ajuste);
}

/**
 * Lee el sitio de una clienta (lo publicado y el último borrador, como la guardia de borrado de la
 * biblioteca) y devuelve cómo preguntarle por cada archivo. Se lee con el acceso de quien mira: quien
 * no puede ver el sitio (no tiene `sitio.ver`, o el sitio es de otro cliente, o no hay sesión) y una
 * clienta sin sitio reciben usos vacíos, en lugar del 403. Que alguien pueda ver las fotos no le da
 * derecho a ver el sitio. Cualquier otro error se propaga. Primero van las secciones y después los
 * ajustes, sin repetir.
 */
export async function usosEnElSitio(req: PayloadRequest, idClienta: number | null): Promise<UsosEnElSitio> {
  if (idClienta === null) return SIN_USOS;
  const [publicado, borrador] = await Promise.all([buscarSitio(req, idClienta, false), buscarSitio(req, idClienta, true)]);
  const sitios = [publicado, borrador].filter((sitio) => sitio !== null);
  if (sitios.length === 0) return SIN_USOS;
  const campos = req.payload.collections["sitios"].config.fields;
  // Las rutas de cada biblioteca, con las secciones antes que los ajustes, se ordenan la primera vez que se
  // pregunta por ella y no una vez por archivo: la lista de archivos de la biblioteca pregunta por cada uno.
  const ordenadas = new Map<Biblioteca, string[]>();
  const rutasDe = (biblioteca: Biblioteca): string[] => {
    let rutas = ordenadas.get(biblioteca);
    if (rutas === undefined) {
      const todas = rutasDeArchivo(campos, BLOQUES, biblioteca);
      rutas = [...todas.filter((ruta) => SECCION_DE_LA_RUTA.test(ruta)), ...todas.filter((ruta) => !SECCION_DE_LA_RUTA.test(ruta))];
      ordenadas.set(biblioteca, rutas);
    }
    return rutas;
  };
  return (biblioteca, idArchivo) => {
    const usadas = new Set(sitios.flatMap((sitio) => rutasQueUsanDe(sitio, rutasDe(biblioteca), idArchivo)));
    return [...new Set(rutasDe(biblioteca).filter((ruta) => usadas.has(ruta)).map(etiquetaDelUso))];
  };
}

/** El id que guarda un campo de foto: suelto, o el `id` del documento si llegó poblado. */
function idDeFoto(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isInteger(valor)) return valor;
  if (typeof valor === "object" && valor !== null && "id" in valor) return idDeFoto(valor.id);
  return null;
}

/** La primera foto (un campo `imagen`) que hay en un trozo del sitio, o `null`. */
function primeraImagenEn(contenido: unknown): number | null {
  if (Array.isArray(contenido)) {
    for (const item of contenido) {
      const id = primeraImagenEn(item);
      if (id !== null) return id;
    }
    return null;
  }
  if (typeof contenido !== "object" || contenido === null) return null;
  for (const [clave, hijo] of Object.entries(contenido)) {
    const id = clave === "imagen" ? idDeFoto(hijo) : primeraImagenEn(hijo);
    if (id !== null) return id;
  }
  return null;
}

/**
 * La primera foto que usa el sitio, para la tarjeta del resumen de la clienta: la de la primera sección
 * visible que tenga una, en el orden de `secciones`; una sección oculta no cuenta, porque no se ve. Si
 * ninguna tiene, la imagen al compartir de los buscadores (`seo.imagen`). `null` si no usa ninguna.
 */
export function primeraFotoDelSitio(sitio: unknown): number | null {
  if (typeof sitio !== "object" || sitio === null) return null;
  const { secciones, seo } = sitio as { secciones?: unknown; seo?: { imagen?: unknown } | null };
  if (Array.isArray(secciones)) {
    for (const seccion of secciones) {
      if (typeof seccion !== "object" || seccion === null || (seccion as { visible?: unknown }).visible !== true) continue;
      const id = primeraImagenEn(seccion);
      if (id !== null) return id;
    }
  }
  return idDeFoto(seo?.imagen);
}
