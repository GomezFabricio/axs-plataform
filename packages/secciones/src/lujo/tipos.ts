/**
 * El material de las secciones de lujo (diseño del molde de perfumerías, sección 12, y DP7). El CMS manda, por cada diapositiva,
 * una clave de material (`lapacho`, `midad-noir`); el sitio a medida busca esa clave en su manifiesto, que dice dónde están los
 * archivos. Las rutas son relativas a `/lujo/` (la carpeta `public/lujo/` del sitio, fuera de git): el manifiesto no sabe en qué
 * dominio vive el sitio.
 */

/** Un tramo de video en sus dos tamaños: 1080 (escritorio) y 720 (celular), los dos cuadrados. */
export interface VideoDeLujo {
  readonly grande: string;
  readonly chico: string;
}

/** El póster en sus dos tamaños: 1440 y 720. Es el primer cuadro del giro. */
export interface PosterDeLujo {
  readonly grande: string;
  readonly chico: string;
}

/** El material de una diapositiva de la pasarela: el póster y los tres tramos (la entrada, el giro y la salida). El giro se produce como bucle sin salto (su último cuadro es el primero, el póster), aunque la pasarela lo corre una sola vez (D64). */
export interface MaterialDePasarela {
  readonly tipo: "pasarela";
  readonly poster: PosterDeLujo;
  readonly entrada: VideoDeLujo;
  readonly giro: VideoDeLujo;
  readonly salida: VideoDeLujo;
}

/**
 * El manifiesto de un sitio a medida: cada clave de material con lo que tiene. Lo escribe `armarManifiesto.mjs` del sitio a partir
 * de la carpeta del material (tarea 13). `tipo` separa el de la pasarela del de la secuencia del producto estrella, que suma la
 * tarea 12 a esta misma unión.
 */
export type ManifiestoDeLujo = Readonly<Record<string, MaterialDePasarela>>;

/** La carpeta donde el sitio sirve el material. */
export const CARPETA_DEL_MATERIAL = "/lujo/";

/** La dirección de un archivo del material a partir de su ruta en el manifiesto. */
export function rutaDelMaterial(ruta: string): string {
  return CARPETA_DEL_MATERIAL + ruta.replace(/^\/+/, "");
}

/** El material de la pasarela que corresponde a una clave, o nulo si el manifiesto no lo tiene (todavía no se produjo). */
export function materialDePasarela(manifiesto: ManifiestoDeLujo, clave: string): MaterialDePasarela | null {
  const material = Object.hasOwn(manifiesto, clave) ? manifiesto[clave] : undefined;
  return material?.tipo === "pasarela" ? material : null;
}
