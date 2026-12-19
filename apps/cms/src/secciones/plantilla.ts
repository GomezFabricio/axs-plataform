import type { CollectionBeforeChangeHook } from "payload";
import { PLANTILLAS, aplicarPlantilla, type ClaveMolde, type GeneracionDelSitio, type Plantilla } from "@axs/cms-client";
import { enFormaDePayload, esRegistro } from "./formaDePayload";

/**
 * Un sitio nuevo nace de la plantilla de su molde (diseño, sección 7). Lo usa hoy Axs al crear el sitio desde el panel y
 * mañana el alta (proyecto 6), con el mismo hook.
 */

type Registro = Record<string, unknown>;

/**
 * La plantilla aplicada, como la guarda Payload: los ajustes en el primer nivel del documento (las pestañas del editor no
 * tienen nombre) y cada sección como un bloque, con su tipo en `blockType`.
 */
export async function datosDeLaPlantilla(plantilla: Plantilla, generacion: GeneracionDelSitio): Promise<Registro> {
  const { ajustes, secciones } = aplicarPlantilla(plantilla, generacion);
  const bloques: Registro[] = [];
  for (const { tipo, ...resto } of secciones) bloques.push({ blockType: tipo, ...((await enFormaDePayload(resto)) as Registro) });
  return { ...((await enFormaDePayload(ajustes)) as Registro), secciones: bloques };
}

/** Lo que no trae valor: ausente, `null`, un texto sin nada más que espacios o una lista sin elementos. */
function estaVacio(valor: unknown): boolean {
  return valor === undefined || valor === null || (typeof valor === "string" && valor.trim() === "") || (Array.isArray(valor) && valor.length === 0);
}

/**
 * Lo que llegó, completado con la plantilla campo por campo: un grupo se completa adentro y cada valor vacío toma el de la
 * plantilla. Lo que llegó con valor se respeta, también lo que la plantilla no trae (una foto, la descripción al compartir).
 */
function completar(llego: unknown, plantilla: unknown): unknown {
  if (esRegistro(plantilla) && esRegistro(llego)) {
    const completo: Registro = { ...llego };
    for (const [clave, hijo] of Object.entries(plantilla)) completo[clave] = completar(llego[clave], hijo);
    return completo;
  }
  return estaVacio(llego) ? plantilla : llego;
}

/**
 * Al crear un sitio sin secciones con un molde que tiene plantilla, lo llena con ella: las secciones de la plantilla y, en
 * los ajustes, cada campo que llegó vacío (lo que llegó con valor se respeta: el WhatsApp real del cliente, su logo, la
 * paleta que eligió Axs; una paleta que el molde no ofrece la rechaza la regla 1 de cada guardado, como en cualquier sitio).
 * Pone `{nombre}` (el nombre del sitio) y `{marca}` (la de `generacion`, o el nombre si no viene o viene en blanco) y guarda
 * esos dos datos en `generacion` para que la regla del texto de ejemplo compare.
 *
 * Solo en `create`: vaciar las secciones de un sitio que ya existe no lo vuelve a llenar. No toca `_status` (D38): Axs crea
 * el sitio con «Guardar borrador», y crearlo publicando lo rechazan las reglas de publicación por los textos de ejemplo y
 * las fotos que faltan. Va después de `soloAxsCambiaMoldeYClienta` y antes de `reglasDeCadaGuardado`, así las reglas de cada
 * guardado juzgan el sitio ya lleno. Corre después del acceso de campo (que Payload resuelve antes de los hooks de la
 * colección), así que escribe `generacion` también cuando quien crea no podría.
 */
export const llenarConLaPlantilla: CollectionBeforeChangeHook = async ({ data, operation }) => {
  if (operation !== "create") return data;
  const secciones = data["secciones"];
  if (secciones !== undefined && secciones !== null && !(Array.isArray(secciones) && secciones.length === 0)) return data;
  const clave = data["molde"];
  const plantilla = typeof clave === "string" && Object.hasOwn(PLANTILLAS, clave) ? PLANTILLAS[clave as ClaveMolde] : undefined;
  if (!plantilla) return data;

  const nombre = typeof data["nombre"] === "string" ? data["nombre"] : "";
  const marcaQueLlego = esRegistro(data["generacion"]) ? data["generacion"]["marca"] : undefined;
  const marca = typeof marcaQueLlego === "string" && !estaVacio(marcaQueLlego) ? marcaQueLlego : nombre;
  const { secciones: deLaPlantilla, ...ajustes } = await datosDeLaPlantilla(plantilla, { nombre, marca });
  return { ...(completar(data, ajustes) as Registro), secciones: deLaPlantilla, generacion: { nombre, marca } };
};
