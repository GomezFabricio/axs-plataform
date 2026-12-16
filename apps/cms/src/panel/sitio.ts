import { Forbidden } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { seccionesQueUsan } from "../collections/archivosDeClienta";

/**
 * Cómo el panel encuentra el sitio de una clienta y dice en qué secciones se usa un archivo. Solo
 * presentación: lo que cada persona puede leer del sitio lo sigue decidiendo el acceso del global.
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

/** Dónde se usa un archivo: las etiquetas de las secciones del sitio que lo usan en `campo`. */
export type UsosEnElSitio = (campo: string, idArchivo: number | string) => string[];

const SIN_USOS: UsosEnElSitio = () => [];

/**
 * Lee el sitio de una clienta una sola vez y devuelve cómo preguntarle por cada archivo. Se lee con
 * el acceso de quien mira (`overrideAccess: false`): quien no puede ver el sitio (no tiene
 * `sitio.ver`, o el sitio es de otra clienta, o no hay sesión) no lo lee y recibe usos vacíos, en
 * lugar del 403 del global. Que alguien pueda ver las fotos no le da derecho a ver el sitio. Una
 * clienta sin sitio tampoco tiene usos. Cualquier otro error se propaga.
 */
export async function usosEnElSitio(req: PayloadRequest, slugDeLaClienta: string | null): Promise<UsosEnElSitio> {
  const payload = req.payload;
  const slugDelGlobal = globalDelSitio(payload, slugDeLaClienta);
  if (!slugDelGlobal) return SIN_USOS;
  let sitio: unknown;
  try {
    sitio = await payload.findGlobal({ slug: slugDelGlobal as "sitio-sabrina", depth: 0, overrideAccess: false, req });
  } catch (error) {
    if (error instanceof Forbidden) return SIN_USOS;
    throw error;
  }
  return (campo, idArchivo) =>
    seccionesQueUsan(sitio, campo, idArchivo).map((clave) => etiquetaDeSeccion(payload, slugDelGlobal, clave));
}

/** El id que guarda un campo de foto: suelto, o el `id` del documento si llegó poblado. */
function idDeFoto(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isInteger(valor)) return valor;
  if (typeof valor === "object" && valor !== null && "id" in valor) return idDeFoto(valor.id);
  return null;
}

/**
 * La primera foto que usa el sitio (un campo `imagen`), en el orden en que el global guarda sus
 * secciones: para la tarjeta del resumen de la clienta. `null` si no usa ninguna.
 */
export function primeraFotoDelSitio(sitio: unknown): number | null {
  if (Array.isArray(sitio)) {
    for (const item of sitio) {
      const id = primeraFotoDelSitio(item);
      if (id !== null) return id;
    }
    return null;
  }
  if (typeof sitio !== "object" || sitio === null) return null;
  for (const [clave, contenido] of Object.entries(sitio)) {
    const id = clave === "imagen" ? idDeFoto(contenido) : primeraFotoDelSitio(contenido);
    if (id !== null) return id;
  }
  return null;
}

/**
 * La dirección pública del sitio de una clienta, desde su dominio (DP17): `https://<dominio>`. Sin
 * dominio (el adaptador guarda `""` tal cual) no hay dirección. Un dominio que ya trae el protocolo se
 * usa como está.
 */
export function direccionPublicaDelSitio(dominio: string | null): string | null {
  const limpio = dominio?.trim() ?? "";
  if (limpio === "") return null;
  return /^https?:\/\//i.test(limpio) ? limpio : `https://${limpio}`;
}
