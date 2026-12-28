import type { Block, Field, PayloadRequest } from "payload";
import { BLOQUES } from "./bloques";
import { moldeDe } from "./reglas/cadaGuardado";
import { lugarDe } from "./reglas/lugarDe";
import { bloquesDelCampo, etiquetaDelCampo, recorrerCampos } from "./reglas/recorrer";

/**
 * Qué archivos de la biblioteca usa un sitio. Se busca por la configuración (los campos `upload` que
 * apuntan a la biblioteca, dentro de grupos, listas y bloques) y no por el nombre del campo: así
 * cuenta también la imagen del SEO, y un campo que se llame `imagen` sin ser un archivo no cuenta.
 * Salvo `lugaresDondeSeUsaLaFoto`, que lee con la petición que recibe, no usa Payload más que sus tipos: la guardia de
 * `archivosDeClienta.ts` le pasa los campos y los bloques.
 */

export type Biblioteca = "medios" | "videos";

/** Un campo `upload` apunta a la biblioteca si la nombra, sola o entre varias. */
function apuntaA(relationTo: string | string[], biblioteca: Biblioteca): boolean {
  return Array.isArray(relationTo) ? relationTo.includes(biblioteca) : relationTo === biblioteca;
}

function recorrer(campos: Field[], bloques: Block[], biblioteca: Biblioteca, prefijo: string, rutas: string[]): void {
  for (const campo of campos) {
    switch (campo.type) {
      case "upload":
        if (apuntaA(campo.relationTo, biblioteca)) rutas.push(`${prefijo}${campo.name}`);
        break;
      case "group":
        recorrer(campo.fields, bloques, biblioteca, "name" in campo && campo.name ? `${prefijo}${campo.name}.` : prefijo, rutas);
        break;
      case "array":
        recorrer(campo.fields, bloques, biblioteca, `${prefijo}${campo.name}[].`, rutas);
        break;
      case "blocks":
        for (const bloque of bloquesDelCampo(campo, bloques)) {
          recorrer(bloque.fields, bloques, biblioteca, `${prefijo}${campo.name}[${bloque.slug}].`, rutas);
        }
        break;
      case "row":
      case "collapsible":
        recorrer(campo.fields, bloques, biblioteca, prefijo, rutas);
        break;
      case "tabs":
        for (const pestana of campo.tabs) {
          recorrer(pestana.fields, bloques, biblioteca, "name" in pestana && pestana.name ? `${prefijo}${pestana.name}.` : prefijo, rutas);
        }
        break;
      default:
        break;
    }
  }
}

/**
 * Las rutas de los campos que guardan un archivo de esa biblioteca, por ejemplo `seo.imagen` o
 * `secciones[sabrinaHero].escenas[].imagen`: `[]` es cada elemento de una lista y `[tipo]` cada
 * sección de ese tipo. `bloques` resuelve los `blockReferences`.
 */
export function rutasDeArchivo(campos: Field[], bloques: Block[], biblioteca: Biblioteca): string[] {
  const rutas: string[] = [];
  recorrer(campos, bloques, biblioteca, "", rutas);
  return rutas;
}

/** Los valores que hay en `datos` al final de los pasos de una ruta (`escenas[]`, `secciones[faq]`, `seo`). */
function valoresEn(datos: unknown, pasos: string[]): unknown[] {
  const [paso, ...resto] = pasos;
  if (paso === undefined) return [datos];
  if (typeof datos !== "object" || datos === null) return [];
  const [, nombre = "", corchetes] = /^([^[]+)(?:\[(.*)\])?$/.exec(paso) ?? [];
  const hijo = (datos as Record<string, unknown>)[nombre];
  if (corchetes === undefined) return valoresEn(hijo, resto);
  if (!Array.isArray(hijo)) return [];
  return hijo
    .filter((elemento) => corchetes === "" || (elemento as { blockType?: unknown } | null)?.blockType === corchetes)
    .flatMap((elemento) => valoresEn(elemento, resto));
}

/** El valor de un campo de archivo apunta a ese id: suelto, como texto, poblado o en una lista. */
function apunta(valor: unknown, idArchivo: number | string): boolean {
  if (Array.isArray(valor)) return valor.some((elemento) => apunta(elemento, idArchivo));
  if (typeof valor === "object" && valor !== null) {
    // Un campo que admite varias bibliotecas guarda `{ relationTo, value }`; uno poblado, el documento.
    const registro = valor as Record<string, unknown>;
    return apunta("value" in registro ? registro["value"] : registro["id"], idArchivo);
  }
  return (typeof valor === "number" || typeof valor === "string") && String(valor) === String(idArchivo);
}

/**
 * Las rutas, de entre las dadas (las de `rutasDeArchivo`), en que el documento de un sitio (leído con
 * `depth: 0`) usa ese archivo, en el mismo orden en que vienen. Sirve a quien pregunta por muchos archivos:
 * arma la lista de rutas una vez y no una por archivo.
 */
export function rutasQueUsanDe(datos: unknown, rutas: string[], idArchivo: number | string): string[] {
  return rutas.filter((ruta) => valoresEn(datos, ruta.split(".")).some((valor) => apunta(valor, idArchivo)));
}

/**
 * Las rutas de los campos de archivo de la biblioteca en que el documento de un sitio (leído con
 * `depth: 0`) usa ese archivo, en el orden de `rutasDeArchivo`, que es el de los campos de la configuración
 * (el de cada sección sigue el de sus bloques). Mostrar las secciones antes que los ajustes lo decide
 * `usosEnElSitio`, no esta función. Un campo que admite medios y videos cuenta para las dos bibliotecas: sin
 * distinguir cuál de las dos, así nunca deja pasar el borrado de un archivo en uso.
 */
export function rutasQueUsan(
  datos: unknown,
  campos: Field[],
  bloques: Block[],
  biblioteca: Biblioteca,
  idArchivo: number | string,
): string[] {
  return rutasQueUsanDe(datos, rutasDeArchivo(campos, bloques, biblioteca), idArchivo);
}

/** El documento de un sitio usa ese archivo en alguno de los campos de archivo de la biblioteca. */
export function sitioUsaArchivo(
  datos: unknown,
  campos: Field[],
  bloques: Block[],
  biblioteca: Biblioteca,
  idArchivo: number | string,
): boolean {
  return rutasQueUsan(datos, campos, bloques, biblioteca, idArchivo).length > 0;
}

/**
 * Los lugares donde se usa una foto, dichos como los ve la persona, sin repetir y en este orden: las secciones del sitio (por su
 * etiqueta, «Portada»), después los ajustes («Buscadores») y al final los productos que la tienen de foto de prueba («<nombre>,
 * foto de prueba»). La foto 1 de un producto no cuenta: puede llevar la marca de ilustrativa. La foto del decant tampoco (DP5 y M1 del
 * rediseño de los sitios): es una foto de producto como la foto 1 y puede ser ilustrativa, así que una foto en uso como foto del
 * decant se puede marcar después; solo la guardia de borrado la cuenta. Un sitio cuyo molde
 * acepta las ilustrativas en todo el sitio (`fotosIlustrativasEnTodoElSitio`, D8 del rediseño) tampoco cuenta: ahí la foto se
 * puede marcar después de usarla, y la regla de publicación de ese molde no la frena.
 *
 * Mira todos los sitios, lo publicado y el último borrador de cada uno (como la guardia de borrado), y lee con `overrideAccess`:
 * es una comprobación del dato, y el resultado no depende de lo que la persona que guarda puede ver del sitio (sin `sitio.ver`,
 * la biblioteca no dice dónde se usa una foto, pero marcarla en uso sigue sin pasar). Recorre los documentos por sus datos y no
 * por las rutas de `rutasDeArchivo`: el lugar sale del índice de cada sección y de cada ajuste (`lugarDe`), que esas rutas no
 * llevan. Cuenta los mismos campos que la guardia (los de archivo que apuntan a `medios`).
 */
export async function lugaresDondeSeUsaLaFoto(req: PayloadRequest, id: number): Promise<string[]> {
  const { payload } = req;
  const campos = payload.collections["sitios"].config.fields;
  const deLasSecciones: string[] = [];
  const deLosAjustes: string[] = [];
  for (const draft of [false, true]) {
    const { docs } = await payload.find({ collection: "sitios", draft, depth: 0, pagination: false, overrideAccess: true, req });
    for (const sitio of docs) {
      if (moldeDe(sitio.molde)?.fotosIlustrativasEnTodoElSitio === true) continue;
      for (const { ruta, campo, valor } of recorrerCampos(campos, BLOQUES, sitio)) {
        if (campo.type !== "upload" || !apuntaA(campo.relationTo, "medios") || !apunta(valor, id)) continue;
        const lugar = lugarDe(ruta, sitio as unknown as Record<string, unknown>, campos) ?? etiquetaDelCampo(campo);
        (ruta.startsWith("secciones.") ? deLasSecciones : deLosAjustes).push(lugar);
      }
    }
  }
  const { docs: productos } = await payload.find({
    collection: "productos",
    where: { imagenDePrueba: { equals: id } },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  const dePrueba = productos.map((producto) => `${producto.nombre}, foto de prueba`);
  return [...new Set([...deLasSecciones, ...deLosAjustes, ...dePrueba])];
}
