import type { Block, Field } from "payload";
import { bloquesDelCampo } from "./reglas/recorrer";

/**
 * Qué archivos de la biblioteca usa un sitio. Se busca por la configuración (los campos `upload` que
 * apuntan a la biblioteca, dentro de grupos, listas y bloques) y no por el nombre del campo: así
 * cuenta también la imagen del SEO, y un campo que se llame `imagen` sin ser un archivo no cuenta.
 * No usa Payload más que sus tipos: la guardia de `archivosDeClienta.ts` le pasa los campos y los
 * bloques.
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
