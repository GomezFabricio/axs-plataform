import type { ClaveMoldeGenerico, GeneracionDelSitio } from "@axs/cms-client";

/**
 * Qué nombre y qué marca lleva el sitio que arma el alta (diseño, sección 5, D4). Las plantillas ponen `{nombre}` (el nombre
 * del sitio) y `{marca}`: en marca personal el sitio es la persona; en perfumes y en comercios, el negocio. Es un `Record`: un molde genérico
 * nuevo no compila sin su entrada.
 *
 * `generacion` es lo que guarda el sitio (el hook `llenarConLaPlantilla` lo vuelve a escribir igual con el nombre del sitio): su
 * `nombre` es siempre el nombre del sitio, y una marca en blanco toma el nombre de la persona, como el hook.
 */

interface Respuestas {
  /** El nombre de la persona. */
  nombre: string;
  /** La marca que escribió, puede venir en blanco. */
  marca: string;
}

interface SitioAGenerar {
  nombreDelSitio: string;
  generacion: GeneracionDelSitio;
}

function marcaOPersona({ nombre, marca }: Respuestas): string {
  return marca.trim() === "" ? nombre : marca;
}

/** El sitio de un negocio: se llama como la marca (o como la persona, si la dejó en blanco). */
function elSitioEsLaMarca(respuestas: Respuestas): SitioAGenerar {
  const marca = marcaOPersona(respuestas);
  return { nombreDelSitio: marca, generacion: { nombre: marca, marca } };
}

export const generacionPara: Record<ClaveMoldeGenerico, (respuestas: Respuestas) => SitioAGenerar> = {
  marcaPersonal: (respuestas) => ({
    nombreDelSitio: respuestas.nombre,
    generacion: { nombre: respuestas.nombre, marca: marcaOPersona(respuestas) },
  }),
  perfumes: (respuestas) => elSitioEsLaMarca(respuestas),
  comercios: (respuestas) => elSitioEsLaMarca(respuestas),
};
