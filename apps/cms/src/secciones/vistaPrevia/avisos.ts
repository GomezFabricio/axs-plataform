import type { Block, Field } from "payload";
import type { Molde } from "@axs/cms-client";
import { SOLO_SI_LA_SECCION_SE_VE } from "../bloques/comunes";
import { etiquetaDe, type Incumplimiento } from "../reglas/cadaGuardado";
import type { ContextoDePublicacion } from "../reglas/contexto";
import { incumplimientosDePublicacion } from "../reglas/publicacion";
import { camposDeArriba, recorrerCampos } from "../reglas/recorrer";

/**
 * Lo que la vista previa le avisa a quien la mira (DP21, sección 6 del diseño): la vista previa muestra el
 * borrador tal cual, y arriba lista lo que impediría publicarlo, para que no se descubra recién al apretar
 * «Publicar». Son dos cosas:
 * - los mensajes de las reglas de publicación (`incumplimientosDePublicacion`);
 * - un aviso por cada campo obligatorio vacío, porque Payload no valida los campos de un borrador y lo
 *   reclama recién al publicar. Se miran todas las secciones, también las ocultas: Payload exige los
 *   obligatorios de toda sección, se vea o no, salvo la foto de una sección de catálogo, que Payload no pide si la sección
 *   está oculta. Si una regla ya nombró ese campo, el aviso no se repite.
 */

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** El nombre de un campo como lo ve la persona; sin etiqueta de texto, el nombre del campo. */
export function etiquetaDelCampo(campo: Field): string {
  const etiqueta = "label" in campo ? campo.label : undefined;
  if (typeof etiqueta === "string" && etiqueta !== "") return etiqueta;
  if (esRegistro(etiqueta)) {
    const texto = etiqueta["es"] ?? Object.values(etiqueta).find((valor) => typeof valor === "string");
    if (typeof texto === "string" && texto !== "") return texto;
  }
  return "name" in campo && campo.name ? campo.name : "campo";
}

/** ¿Falta el valor de un campo obligatorio? Una casilla sin tildar y un número en cero son valores. */
function estaVacio(campo: Field, valor: unknown): boolean {
  if (campo.type === "checkbox" || campo.type === "number") return valor === undefined || valor === null;
  if (valor === undefined || valor === null || valor === "") return true;
  if (Array.isArray(valor)) {
    const minimo = "minRows" in campo && typeof campo.minRows === "number" ? campo.minRows : 1;
    return valor.length < minimo;
  }
  return false;
}

/**
 * ¿El panel le muestra este campo a quien edita? Un campo con condición de visibilidad (la dirección de una
 * acción que no es un enlace) no se pide si la condición no se cumple, y Payload tampoco lo valida. Una condición
 * que no se puede evaluar no cuenta: es mejor callar que avisar de algo que el panel ni muestra.
 */
function seMuestra(campo: Field, documento: Registro, hermanos: Registro): boolean {
  const condicion = "admin" in campo ? campo.admin?.condition : undefined;
  if (condicion === undefined) return true;
  try {
    return Boolean(condicion(documento, hermanos, { blockData: {}, operation: "update", path: [], user: null }));
  } catch {
    return false;
  }
}

/**
 * Dónde falta algo: la sección (por su etiqueta) o el grupo de los ajustes (por la suya). Un campo suelto de
 * los ajustes no lleva lugar.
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

/** ¿La ruta es la de un campo de una sección que el sitio no muestra? */
function estaEnUnaSeccionOculta(ruta: string, datos: Registro): boolean {
  const [primero, indice] = ruta.split(".");
  if (primero !== "secciones" || indice === undefined) return false;
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  const fila: unknown = secciones[Number(indice)];
  return esRegistro(fila) && fila["visible"] === false;
}

function avisosDeObligatorios(datos: Registro, campos: Field[], bloques: Block[]): Incumplimiento[] {
  // Un campo de un grupo (o una lista) que el panel no muestra tampoco se pide: Payload no valida nada de adentro de un
  // campo cuya condición no se cumple (los textos de los precios en un molde sin propuestas). El recorrido da cada
  // contenedor antes que sus campos.
  const ocultos: string[] = [];
  const dentroDeUnOculto = (ruta: string) => ocultos.some((oculto) => ruta.startsWith(`${oculto}.`));
  return recorrerCampos(campos, bloques, datos, { ausentes: true, contenedores: true }).flatMap(({ ruta, campo, valor, hermanos }) => {
    if (dentroDeUnOculto(ruta)) return [];
    if (!seMuestra(campo, datos, hermanos)) {
      ocultos.push(ruta);
      return [];
    }
    if (!("required" in campo) || campo.required !== true || !estaVacio(campo, valor)) return [];
    // La foto de una sección de catálogo oculta no se pide (`campoFotoDeCatalogo`): publicar no la reclama.
    if (campo.custom?.[SOLO_SI_LA_SECCION_SE_VE] === true && estaEnUnaSeccionOculta(ruta, datos)) return [];
    const lugar = lugarDe(ruta, datos, campos);
    return [{ ruta, mensaje: `Falta completar «${etiquetaDelCampo(campo)}»${lugar === undefined ? "" : ` en «${lugar}»`}.` }];
  });
}

/**
 * Los avisos de un borrador, sin repetir. `datos` es el documento tal como está guardado (con la forma de
 * Payload: `blockType`, `variante`, `visible`), `molde` el de su sitio, `campos` y `bloques` la configuración
 * de la colección, de donde salen las etiquetas y qué campos son obligatorios, y `contexto` lo que las reglas
 * necesitan y no está en el documento (los lugares del plan).
 */
export function avisosDeVistaPrevia(
  datos: Record<string, unknown>,
  molde: Molde,
  campos: Field[],
  bloques: Block[],
  contexto: ContextoDePublicacion,
): string[] {
  const deLasReglas = incumplimientosDePublicacion(datos, molde, contexto);
  // Un campo, un aviso: si una regla ya dice lo que falta en un campo (la foto de una sección de catálogo), el aviso
  // genérico del campo obligatorio vacío no se repite.
  const yaDichas = new Set(deLasReglas.map(({ ruta }) => ruta));
  const avisos = [
    ...deLasReglas.map(({ mensaje }) => mensaje),
    ...avisosDeObligatorios(datos, campos, bloques)
      .filter(({ ruta }) => !yaDichas.has(ruta))
      .map(({ mensaje }) => mensaje),
  ];
  return [...new Set(avisos)];
}
