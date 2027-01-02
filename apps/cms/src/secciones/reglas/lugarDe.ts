import type { Field } from "payload";
import { etiquetaDe } from "./cadaGuardado";
import { camposDeArriba, etiquetaDelCampo } from "./recorrer";

/**
 * Dónde está un campo del sitio, dicho como lo ve la persona: la sección (por su etiqueta) o el grupo de los ajustes (por la
 * suya). Es una hoja: la usan la vista previa, la guardia de la marca de las fotos y la regla de publicación, y ninguna de ellas
 * puede importar a otra sin un ciclo. Solo importa del recorrido de los campos y de las etiquetas de los tipos.
 */

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Dónde falta algo o dónde se usa algo: la sección (por su etiqueta) o el grupo de los ajustes (por la suya). `ruta` es la de
 * Payload (`secciones.2.imagen`, `seo.imagen`). Un campo suelto de los ajustes no lleva lugar.
 */
export function lugarDe(ruta: string, datos: Registro, campos: Field[]): string | undefined {
  const [primero, indice] = ruta.split(".");
  if (primero === "secciones" && indice !== undefined) {
    const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
    const fila: unknown = secciones[Number(indice)];
    return esRegistro(fila) ? etiquetaDe(fila["blockType"]) : undefined;
  }
  if (!ruta.includes(".")) return undefined;
  const contenedor = camposDeArriba(campos).find((campo) => "name" in campo && campo.name === primero);
  return contenedor ? etiquetaDelCampo(contenedor) : undefined;
}
