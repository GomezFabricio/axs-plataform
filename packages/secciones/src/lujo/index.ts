/**
 * La entrada `@axs/secciones/lujo` (D46): las secciones de lujo del plan a medida (video por tramos, y desde la tarea 12 la secuencia
 * de cuadros), fuera de `src/index.ts` y de `REGISTRO_DE_CATALOGO`. Solo la importa un sitio a medida; un test de la aplicación
 * genérica falla si algo suyo la trae.
 */
export { CONEXIONES_LENTAS, debeSerEstatica, ESPERA_DEL_PRIMER_VIDEO, LIMITE_DEL_MOVIMIENTO_SOLO, type EntradaDeLaVersionEstatica } from "./estatica";
export { crearRegistroDeLujo } from "./registro";
export { CARPETA_DEL_MATERIAL, materialDePasarela, rutaDelMaterial, type ManifiestoDeLujo, type MaterialDePasarela, type PosterDeLujo, type VideoDeLujo } from "./tipos";
