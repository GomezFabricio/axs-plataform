import type { Field } from "payload";
import { idDeRelacion } from "../../permisos/persona";
import { CAMPOS_DE_AJUSTES } from "../ajustes";
import { BLOQUES, SLUGS_DE_BLOQUE } from "../bloques";
import { etiquetaDelCampo, recorrerCampos } from "./recorrer";

/**
 * Los archivos de la biblioteca que usa un documento de `sitios`, leídos de la configuración. Los usan la regla de
 * archivos de cada guardado (`hooks.ts`) y la vista al costado (`vistaPrevia/enVivo.ts`): los dos tienen que ver los
 * mismos campos.
 */

export type Biblioteca = "medios" | "videos";

/**
 * Lo que dice el rechazo al guardar un archivo que no existe o que es de otro cliente (`hooks.ts`). La vista al costado
 * (`vistaPrevia/avisos.ts`) avisa lo mismo para el archivo que deja afuera: un aviso de lo que impediría publicar tiene que
 * decir lo que diría el rechazo, no otra cosa («Falta la foto»).
 */
export const MENSAJE_DEL_ARCHIVO_AJENO = "Ese archivo no es del cliente de este sitio.";

/** El id más alto que guarda la base (`serial`, 4 bytes). */
export const ID_MAXIMO = 2_147_483_647;

export const BIBLIOTECAS: readonly Biblioteca[] = ["medios", "videos"];

/**
 * Los campos de un documento de `sitios` donde la persona guarda contenido: los ajustes y la lista de secciones. Es lo que
 * `collections/Sitios.ts` ofrece, sin la identidad del documento (cliente, molde y generación, que no guardan archivos), y
 * sirve a las reglas puras, que no tienen la colección a mano. Un test fija que sus campos de foto son los de la colección.
 */
export const CAMPOS_DEL_SITIO: Field[] = [
  ...CAMPOS_DE_AJUSTES,
  { name: "secciones", type: "blocks", blocks: [], blockReferences: [...SLUGS_DE_BLOQUE] },
];

/** Un archivo que el documento usa, y el campo donde lo usa. Un valor que no es un id da `NaN`: no existe. */
export interface Referencia {
  ruta: string;
  /** Cómo se llama el campo en el panel: con qué nombrar el lugar cuando la ruta no dice en qué grupo está. */
  etiqueta: string;
  biblioteca: Biblioteca;
  id: number;
}

/**
 * Los archivos que usa el documento, leídos de la configuración (los campos `upload`) y no del nombre
 * del campo. Un campo de una sola biblioteca guarda el id; uno que admite varias guarda
 * `{ relationTo, value }`.
 */
export function referenciasDe(datos: Record<string, unknown>, campos: Field[]): Referencia[] {
  const referencias: Referencia[] = [];
  for (const { ruta, campo, valor } of recorrerCampos(campos, BLOQUES, datos)) {
    if (campo.type !== "upload" || valor === null) continue;
    const deVarias = typeof campo.relationTo !== "string";
    const registro = deVarias && typeof valor === "object" ? (valor as Record<string, unknown>) : undefined;
    const biblioteca = BIBLIOTECAS.find((candidata) => candidata === (registro ? registro["relationTo"] : campo.relationTo));
    if (!biblioteca) continue;
    const id = idDeRelacion(registro ? registro["value"] : valor);
    // Solo un entero que cabe en la columna es un id posible: otro (1.5, un número enorme) no existe, y
    // preguntarle a la base por él rompe con un 500.
    referencias.push({ ruta, etiqueta: etiquetaDelCampo(campo), biblioteca, id: id !== undefined && Number.isInteger(id) && id > 0 && id <= ID_MAXIMO ? id : Number.NaN });
  }
  return referencias;
}

/** Un producto que el documento nombra (los destacados), y el campo donde lo nombra. Un valor que no es un id da `NaN`. */
export interface ReferenciaAProducto {
  ruta: string;
  id: number;
}

/**
 * Los productos que nombra un documento de `sitios`, leídos de la configuración (los campos `relationship` con la colección de
 * productos) y no del nombre del campo. Los usa la regla de los productos de cada guardado (`hooks.ts`).
 */
export function productosQueNombra(datos: Record<string, unknown>, campos: Field[]): ReferenciaAProducto[] {
  const referencias: ReferenciaAProducto[] = [];
  for (const { ruta, campo, valor } of recorrerCampos(campos, BLOQUES, datos)) {
    if (campo.type !== "relationship" || campo.relationTo !== "productos" || valor === null) continue;
    for (const elemento of Array.isArray(valor) ? valor : [valor]) {
      const id = idDeRelacion(elemento);
      referencias.push({ ruta, id: id !== undefined && Number.isInteger(id) && id > 0 && id <= ID_MAXIMO ? id : Number.NaN });
    }
  }
  return referencias;
}
