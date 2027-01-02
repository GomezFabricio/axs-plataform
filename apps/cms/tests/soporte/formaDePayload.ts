import type { Field } from "payload";
import type { Medio, Seccion } from "@axs/cms-client";

/**
 * Lo que comparten los tests de los bloques del molde de marca personal: pasar una sección del contrato (un fixture de
 * `@axs/cms-client/fixtures`) a la forma en que la guarda Payload, y recorrer sus textos y sus listas junto con los
 * campos del bloque, para comparar cada uno con su tope.
 */

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Una foto del contrato: `url` y `textoAlternativo` (una acción de enlace tiene `url`, pero no texto alternativo). */
export function esFoto(valor: unknown): valor is Medio {
  return esObjeto(valor) && typeof valor["url"] === "string" && typeof valor["textoAlternativo"] === "string";
}

/**
 * Un valor del contrato en la forma de Payload: cada foto como lo que devuelve `foto` (el id de un archivo subido, o lo
 * que el test quiera), cada lista de textos sueltos como filas `{ texto }`, y sin los `null` (Payload rechaza un grupo
 * en `null`, y un campo que no viaja se guarda vacío). `id` y `tipo` no viajan: `blockType` dice el tipo.
 */
export async function aFormaDePayload(valor: unknown, foto: (medio: Medio) => Promise<unknown> | unknown): Promise<unknown> {
  if (Array.isArray(valor)) {
    const filas: unknown[] = [];
    for (const elemento of valor) filas.push(typeof elemento === "string" ? { texto: elemento } : await aFormaDePayload(elemento, foto));
    return filas;
  }
  if (!esObjeto(valor)) return valor;
  if (esFoto(valor)) return foto(valor);
  const campos: Record<string, unknown> = {};
  for (const [clave, hijo] of Object.entries(valor)) {
    if (hijo === null) continue;
    campos[clave] = await aFormaDePayload(hijo, foto);
  }
  return campos;
}

/** Una sección del contrato como un bloque de Payload: su tipo pasa a `blockType` y queda visible. */
export async function bloqueDesde(seccion: Seccion, foto: (medio: Medio) => Promise<unknown> | unknown): Promise<Record<string, unknown>> {
  const { id: _id, tipo, ...resto } = seccion;
  return { blockType: tipo, visible: true, ...((await aFormaDePayload(resto, foto)) as Record<string, unknown>) };
}

/** Lo que tiene un tope, con su ruta: un texto y su `maxLength`, o una lista y su `maxRows` (`undefined` si no tiene). */
export type ConTope =
  | { clase: "texto"; ruta: string; valor: unknown; maximo: number | undefined }
  | { clase: "lista"; ruta: string; filas: unknown; maximo: number | undefined };

/**
 * La acción de un botón o de un elemento (`campoAccion`): su dirección y su mensaje viajan dentro de un enlace y no se
 * dibujan, así que no cuentan para los topes de lo que se ve.
 */
function esGrupoDeAccion(campo: Field): boolean {
  if (campo.type !== "group") return false;
  const nombres = campo.fields.map((hijo) => ("name" in hijo ? hijo.name : undefined));
  return nombres.includes("tipo") && nombres.every((nombre) => nombre !== undefined && ["tipo", "mensaje", "url", "destino"].includes(nombre));
}

const CAMPOS_DE_PAYLOAD = ["id", "blockName"];

/**
 * Cada texto y cada lista de `datos` (en la forma de Payload) con su tope, recorridos con los campos del bloque. Un texto
 * que no llegó se informa igual, con `valor` `undefined`: el test decide si falta. Las acciones no se recorren
 * (`esGrupoDeAccion`).
 */
export function conTopes(campos: Field[], datos: unknown, ruta: string): ConTope[] {
  const registro = esObjeto(datos) ? datos : {};
  return campos.flatMap((campo): ConTope[] => {
    if (!("name" in campo) || !campo.name) return [];
    // Los que suma Payload al iniciar (el `id` de cada fila y el `blockName` de cada bloque): no son del bloque.
    if (CAMPOS_DE_PAYLOAD.includes(campo.name)) return [];
    // Un campo virtual no se guarda ni lo trae ningún contenido (el molde del cliente en el panel del producto): no tiene tope.
    if ("virtual" in campo && campo.virtual) return [];
    const aca = `${ruta}.${campo.name}`;
    const valor = registro[campo.name];
    if (campo.type === "text" || campo.type === "textarea") return [{ clase: "texto", ruta: aca, valor, maximo: campo.maxLength }];
    if (campo.type === "group" && !esGrupoDeAccion(campo)) return conTopes(campo.fields, valor, aca);
    // Una relación con varios (los destacados) es una lista de lo elegido, con su `maxRows`.
    if (campo.type === "relationship" && campo.hasMany === true) return [{ clase: "lista", ruta: aca, filas: valor, maximo: campo.maxRows }];
    if (campo.type === "array") {
      const filas = Array.isArray(valor) ? valor : [];
      return [
        { clase: "lista", ruta: aca, filas: valor, maximo: campo.maxRows },
        ...filas.flatMap((fila, indice) => conTopes(campo.fields, fila, `${aca}.${indice}`)),
      ];
    }
    return [];
  });
}
