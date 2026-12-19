import type { CollectionBeforeChangeHook } from "payload";
import { PLANTILLAS, aplicarPlantilla, type ClaveMolde, type GeneracionDelSitio, type Plantilla } from "@axs/cms-client";
import { moldeDe } from "./reglas/cadaGuardado";

/**
 * Un sitio nuevo nace de la plantilla de su molde (diseño, sección 7). Lo usa hoy Axs al crear el sitio desde el panel y
 * mañana el alta (proyecto 6), con el mismo hook.
 */

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Un valor del contrato en la forma de Payload: cada texto suelto de una lista como la fila `{ texto }` (`listaDeTextos`) y
 * sin los `null`, que Payload no acepta en un grupo (un campo que no viaja queda vacío). La plantilla no trae fotos.
 */
function enFormaDePayload(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map((elemento) => (typeof elemento === "string" ? { texto: elemento } : enFormaDePayload(elemento)));
  if (!esRegistro(valor)) return valor;
  return Object.fromEntries(Object.entries(valor).filter(([, hijo]) => hijo !== null).map(([clave, hijo]) => [clave, enFormaDePayload(hijo)]));
}

/**
 * La plantilla aplicada, como la guarda Payload: los ajustes en el primer nivel del documento (las pestañas del editor no
 * tienen nombre) y cada sección como un bloque, con su tipo en `blockType`.
 */
export function datosDeLaPlantilla(plantilla: Plantilla, generacion: GeneracionDelSitio): Registro {
  const { ajustes, secciones } = aplicarPlantilla(plantilla, generacion);
  return {
    ...(enFormaDePayload(ajustes) as Registro),
    secciones: secciones.map(({ tipo, ...resto }) => ({ blockType: tipo, ...(enFormaDePayload(resto) as Registro) })),
  };
}

function textoNoVacio(valor: unknown): string | undefined {
  return typeof valor === "string" && valor !== "" ? valor : undefined;
}

/**
 * Al crear un sitio sin secciones con un molde que tiene plantilla, lo llena con ella: las secciones y los ajustes de la
 * plantilla, con `{nombre}` (el nombre del sitio) y `{marca}` (la de `generacion`, o el nombre si no viene) puestos, y
 * guarda esos dos datos en `generacion` para que la regla del texto de ejemplo compare. La paleta y el estilo que eligió
 * quien crea el sitio se respetan si el molde los ofrece; el resto de los ajustes de la plantilla pisa lo que llegó.
 *
 * Solo en `create`: vaciar las secciones de un sitio que ya existe no lo vuelve a llenar. No toca `_status` (D38): Axs crea
 * el sitio con «Guardar borrador», y crearlo publicando lo rechazan las reglas de publicación por los textos de ejemplo y
 * las fotos que faltan. Va después de `soloAxsCambiaMoldeYClienta` y antes de `reglasDeCadaGuardado`, así las reglas de cada
 * guardado juzgan el sitio ya lleno. Corre después del acceso de campo (que Payload resuelve antes de los hooks de la
 * colección), así que escribe `generacion` también cuando quien crea no podría.
 */
export const llenarConLaPlantilla: CollectionBeforeChangeHook = ({ data, operation }) => {
  if (operation !== "create") return data;
  const secciones = data["secciones"];
  if (secciones !== undefined && secciones !== null && !(Array.isArray(secciones) && secciones.length === 0)) return data;
  const clave = data["molde"];
  const plantilla = typeof clave === "string" && Object.hasOwn(PLANTILLAS, clave) ? PLANTILLAS[clave as ClaveMolde] : undefined;
  const molde = moldeDe(clave);
  if (!plantilla || !molde) return data;

  const nombre = typeof data["nombre"] === "string" ? data["nombre"] : "";
  const marca = textoNoVacio(esRegistro(data["generacion"]) ? data["generacion"]["marca"] : undefined) ?? nombre;
  const llena = datosDeLaPlantilla(plantilla, { nombre, marca });
  const paleta = molde.paletas.includes(data["paleta"] as never) ? data["paleta"] : llena["paleta"];
  const estiloDeAnimacion = molde.estilos.includes(data["estiloDeAnimacion"] as never) ? data["estiloDeAnimacion"] : llena["estiloDeAnimacion"];
  return { ...data, ...llena, paleta, estiloDeAnimacion, generacion: { nombre, marca } };
};
