import type { ClavePaleta } from "@axs/cms-client/claves";
import { PALETAS, type PaletaDelCatalogo } from "@axs/secciones/paletas";

/**
 * La paleta de prueba sin valores: una clave real del catálogo a la que se le sacan los valores mientras corre la prueba, como
 * una paleta que el CMS ya ofrece y que el código todavía no diseñó. Desde la tarea 7 del molde de perfumerías todas las claves
 * tienen valores, así que el caso ya no se arma buscando una clave que no los tenga. Es Oud, que ningún sitio de los tests usa.
 */
export const PALETA_SIN_VALORES: ClavePaleta = "oud";

/** Corre `prueba` con `PALETA_SIN_VALORES` fuera de `PALETAS`, y al terminar se la devuelve. */
export async function conLaPaletaSinValores<T>(prueba: () => T | Promise<T>): Promise<T> {
  const paletas = PALETAS as Partial<Record<ClavePaleta, PaletaDelCatalogo>>;
  const guardada = paletas[PALETA_SIN_VALORES];
  delete paletas[PALETA_SIN_VALORES];
  try {
    return await prueba();
  } finally {
    if (guardada !== undefined) paletas[PALETA_SIN_VALORES] = guardada;
  }
}
