import type { Block, Field } from "payload";
import type { Molde } from "@axs/cms-client";
import { SOLO_SI_LA_SECCION_SE_VE } from "../bloques/comunes";
import type { Incumplimiento } from "../reglas/cadaGuardado";
import { reglasDeAxsAlGuardar } from "../reglas/axs";
import type { ContextoDePublicacion } from "../reglas/contexto";
import { incumplimientosDePublicacion } from "../reglas/publicacion";
import { lugarDe } from "../reglas/lugarDe";
import { MENSAJE_DEL_ARCHIVO_AJENO } from "../reglas/referencias";
import { etiquetaDelCampo, recorrerCampos } from "../reglas/recorrer";

/**
 * Lo que la vista previa le avisa a quien la mira (DP21, sección 6 del diseño): la vista previa muestra el
 * borrador tal cual, y arriba lista lo que impediría publicarlo, para que no se descubra recién al apretar
 * «Publicar». Son dos cosas:
 * - los mensajes de las reglas de publicación (`incumplimientosDePublicacion`);
 * - los de las reglas de cada guardado del sitio de Axs (`reglasDeAxsAlGuardar`): la vista al costado muestra lo que la persona está
 *   escribiendo, todavía sin guardar, y una marca que el texto no admite se avisa acá y no recién con el rechazo del guardado;
 * - un aviso por cada campo obligatorio vacío, porque Payload no valida los campos de un borrador y lo
 *   reclama recién al publicar. Se miran todas las secciones, también las ocultas: Payload exige los
 *   obligatorios de toda sección, se vea o no, salvo la foto de una sección de catálogo, que Payload no pide si la sección
 *   está oculta. Si una regla ya nombró ese campo, el aviso no se repite.
 */

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

// Vive con el recorrido de los campos: también la usa la regla del texto de ejemplo, que esta vista importa.
export { etiquetaDelCampo };
// Vive en una hoja (`reglas/lugarDe.ts`) para que la regla de publicación y la guardia de las fotos no importen esta vista.
export { lugarDe };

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
 * que no se puede evaluar no cuenta: es mejor callar que avisar de algo que el panel ni muestra. Las condiciones que miran la
 * sección (`blockData`) la ven: la variante de la sección decide qué campos de sus listas se muestran.
 */
function seMuestra(campo: Field, documento: Registro, hermanos: Registro, bloque: Registro): boolean {
  const condicion = "admin" in campo ? campo.admin?.condition : undefined;
  if (condicion === undefined) return true;
  try {
    return Boolean(condicion(documento, hermanos, { blockData: bloque, operation: "update", path: [], user: null }));
  } catch {
    return false;
  }
}

/**
 * La sección donde está un campo: lo que Payload le da a una condición como `blockData`. Un campo dentro de una lista de la sección
 * (el ícono de un enlace) no ve la variante en sus hermanos, solo en la sección. Fuera de las secciones, ninguna.
 */
function seccionDe(ruta: string, datos: Registro): Registro {
  const [primero, indice] = ruta.split(".");
  if (primero !== "secciones" || indice === undefined) return {};
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  const fila: unknown = secciones[Number(indice)];
  return esRegistro(fila) ? fila : {};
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
    if (!seMuestra(campo, datos, hermanos, seccionDe(ruta, datos))) {
      ocultos.push(ruta);
      return [];
    }
    if (!("required" in campo) || campo.required !== true || !estaVacio(campo, valor)) return [];
    // La foto de una sección de catálogo oculta no se pide (`campoFotoDeCatalogo`): publicar no la reclama.
    if (campo.custom?.[SOLO_SI_LA_SECCION_SE_VE] === true && estaEnUnaSeccionOculta(ruta, datos)) return [];
    const lugar = lugarDe(ruta, datos, campos);
    return [{ ruta, mensaje: `Falta completar «${etiquetaDelCampo(campo)}»${lugar === undefined ? "" : ` en «${lugar}»`}.`, regla: "campoObligatorio" as const }];
  });
}

/** Un aviso por cada archivo ajeno: lo que diría el rechazo al publicar y, si se sabe, dónde está. */
export function avisosDeArchivosAjenos(datos: Record<string, unknown>, campos: Field[], rutas: readonly string[]): string[] {
  return rutas.map((ruta) => {
    const lugar = lugarDe(ruta, datos, campos);
    return lugar === undefined ? MENSAJE_DEL_ARCHIVO_AJENO : `${MENSAJE_DEL_ARCHIVO_AJENO} Está en «${lugar}».`;
  });
}

/**
 * Los avisos de un borrador, sin repetir. `datos` es el documento tal como está guardado (con la forma de
 * Payload: `blockType`, `variante`, `visible`), `molde` el de su sitio, `campos` y `bloques` la configuración
 * de la colección, de donde salen las etiquetas y qué campos son obligatorios, y `contexto` lo que las reglas
 * necesitan y no está en el documento (los lugares del plan).
 *
 * `archivosAjenos` son las rutas de los archivos que la vista al costado dejó en `null` porque no existen, no son del cliente
 * del sitio o la persona no puede leerlos. Al publicar, ese id lo rechaza la regla de los archivos
 * (`MENSAJE_DEL_ARCHIVO_AJENO`) y no la de la foto: el aviso dice lo mismo, con el lugar, y la regla de la foto no avisa «Falta
 * la foto» de un campo que no está vacío sino ajeno. Vale se vea la sección o no: publicar lo rechaza igual.
 */
export function avisosDeVistaPrevia(
  datos: Record<string, unknown>,
  molde: Molde,
  campos: Field[],
  bloques: Block[],
  contexto: ContextoDePublicacion,
  archivosAjenos: readonly string[] = [],
): string[] {
  const ajenos = new Set(archivosAjenos);
  const deLasReglas = [...incumplimientosDePublicacion(datos, molde, contexto), ...reglasDeAxsAlGuardar(datos)].filter(({ ruta }) => !ajenos.has(ruta));
  // Un campo, un aviso: si una regla ya dice lo que falta en un campo (la foto de una sección de catálogo), el aviso
  // genérico del campo obligatorio vacío no se repite. Un archivo ajeno es un campo que ya tiene su aviso.
  const yaDichas = new Set([...deLasReglas.map(({ ruta }) => ruta), ...ajenos]);
  const avisos = [
    ...deLasReglas.map(({ mensaje }) => mensaje),
    ...avisosDeArchivosAjenos(datos, campos, archivosAjenos),
    ...avisosDeObligatorios(datos, campos, bloques)
      .filter(({ ruta }) => !yaDichas.has(ruta))
      .map(({ mensaje }) => mensaje),
  ];
  return [...new Set(avisos)];
}
