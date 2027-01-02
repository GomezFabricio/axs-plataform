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

/**
 * Una imagen del material en sus dos tamaños: 1440 y 720. El póster es la imagen en la que la pasarela queda quieta. En el material
 * que se hizo para Casa Benítez (que se quitó) era el primer cuadro del giro (y, como el giro es un bucle, también su último). En el
 * de decants es el último cuadro del tramo central: el decant con su etiqueta junto a la botella, que es la prueba (sección 18 del
 * diseño del sitio de decants). El cuadro de inicio de `MaterialDePasarela` tiene el mismo formato.
 */
export interface PosterDeLujo {
  readonly grande: string;
  readonly chico: string;
}

/** El material de una diapositiva de la pasarela: el póster y los tres tramos (la entrada, el giro y la salida), y, si el póster no es el primer cuadro, el cuadro de inicio. En el material de Casa Benítez, que se quitó, el giro se producía como bucle sin salto (su último cuadro es el primero, el póster), aunque la pasarela lo corre una sola vez (D64). */
export interface MaterialDePasarela {
  readonly tipo: "pasarela";
  readonly poster: PosterDeLujo;
  /**
   * El primer cuadro de la entrada, opcional. Sirve cuando el póster no es el primer cuadro del video (el material de decants: el póster
   * es el final, la botella sellada es el principio). La pasarela lo muestra desde que pasa al video hasta que termina la entrada, así no
   * salta del póster a la botella sellada al arrancar. Sin él, todo sigue como siempre: lo que se ve antes de arrancar es el póster. La
   * versión estática nunca lo muestra: es la prueba la que tiene que verse.
   */
  readonly inicio?: PosterDeLujo;
  readonly entrada: VideoDeLujo;
  readonly giro: VideoDeLujo;
  readonly salida: VideoDeLujo;
}

/**
 * El material del producto estrella: el póster y los cuadros de la secuencia, en orden, en sus dos tamaños. Los grandes (1080, unos
 * 120) son para escritorio; los chicos (720, unos 90: tres de cada cuatro) para pantallas de menos de 768 px. Las dos listas cubren
 * el mismo recorrido, así que pueden tener distinta cantidad. El póster es el primer cuadro.
 */
export interface MaterialDeSecuencia {
  readonly tipo: "secuencia";
  readonly poster: PosterDeLujo;
  readonly cuadros: { readonly grande: readonly string[]; readonly chico: readonly string[] };
}

/** Un cuadro quieto del giro en sus dos tamaños: 1080 y 720 de ancho, los dos 3:4 (1080×1440 y 720×960). */
export interface CuadroDeGiro {
  readonly grande: string;
  readonly chico: string;
}

/** Un video del giro en sus dos formatos: MP4 (H.264, con `+faststart`) y WebM (VP9). Ninguno lleva audio. */
export interface FuentesDelGiro {
  readonly mp4: string;
  readonly webm: string;
}

/**
 * El giro de un perfume (DP6 del rediseño de los sitios): un bucle de ida y vuelta de unos 10 segundos (el giro y el mismo giro al
 * revés, así el último cuadro empalma con el primero), en 1080 y 720, y sus dos cuadros quietos: el de inicio, que es el primer cuadro
 * del bucle (lo que se ve mientras el video llega, sin salto), y el final, el que se ve cuando no hay movimiento. Lo usan la portada con
 * giro y la pasarela de giros.
 */
export interface MaterialDeGiro {
  readonly tipo: "giro";
  readonly inicio: CuadroDeGiro;
  readonly final: CuadroDeGiro;
  readonly bucle: { readonly grande: FuentesDelGiro; readonly chico: FuentesDelGiro };
}

/**
 * El manifiesto de un sitio a medida: cada clave de material con lo que tiene. Lo escribe `armarManifiesto.mjs` del sitio a partir
 * de la carpeta del material (tarea 13). `tipo` separa el de la pasarela, el de la secuencia del producto estrella y el del giro: una
 * clave con el material de otra sección cuenta como una clave sin material.
 */
export type ManifiestoDeLujo = Readonly<Record<string, MaterialDePasarela | MaterialDeSecuencia | MaterialDeGiro>>;

/** La carpeta donde el sitio sirve el material. */
export const CARPETA_DEL_MATERIAL = "/lujo/";

/** La dirección de un archivo del material a partir de su ruta en el manifiesto. */
export function rutaDelMaterial(ruta: string): string {
  return CARPETA_DEL_MATERIAL + ruta.replace(/^\/+/, "");
}

function materialDeLaClave(manifiesto: ManifiestoDeLujo, clave: string): ManifiestoDeLujo[string] | undefined {
  return Object.hasOwn(manifiesto, clave) ? manifiesto[clave] : undefined;
}

/** El material de la pasarela que corresponde a una clave, o nulo si el manifiesto no lo tiene (todavía no se produjo). */
export function materialDePasarela(manifiesto: ManifiestoDeLujo, clave: string): MaterialDePasarela | null {
  const material = materialDeLaClave(manifiesto, clave);
  return material?.tipo === "pasarela" ? material : null;
}

/** La secuencia del producto estrella que corresponde a una clave, o nulo si el manifiesto no la tiene. */
export function materialDeSecuencia(manifiesto: ManifiestoDeLujo, clave: string): MaterialDeSecuencia | null {
  const material = materialDeLaClave(manifiesto, clave);
  return material?.tipo === "secuencia" ? material : null;
}

/** El giro que corresponde a una clave, o nulo si el manifiesto no lo tiene (o tiene para esa clave el material de otra sección). */
export function materialDeGiro(manifiesto: ManifiestoDeLujo, clave: string): MaterialDeGiro | null {
  const material = materialDeLaClave(manifiesto, clave);
  return material?.tipo === "giro" ? material : null;
}

/** El póster en sus dos tamaños, para que el navegador elija según el ancho de la caja donde va. */
export function srcSetDelPoster(poster: PosterDeLujo): string {
  return `${rutaDelMaterial(poster.chico)} 720w, ${rutaDelMaterial(poster.grande)} 1440w`;
}

/** Un cuadro del giro en sus dos tamaños, para que el navegador elija según el ancho de la caja donde va. */
export function srcSetDelCuadroDeGiro(cuadro: CuadroDeGiro): string {
  return `${rutaDelMaterial(cuadro.chico)} 720w, ${rutaDelMaterial(cuadro.grande)} 1080w`;
}
