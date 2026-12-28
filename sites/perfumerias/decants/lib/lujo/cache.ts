import type { ManifiestoDeLujo } from "@axs/secciones/lujo";

/**
 * La caché del material de lujo (D66, D67 y D68): cada archivo del manifiesto se guarda un año en el navegador, porque su dirección
 * lleva la versión de su contenido (`?v=`) y un archivo rehecho tiene otra. La regla va archivo por archivo, sin comodines: así solo la
 * llevan los archivos que el manifiesto nombra, que `pruebas/lujo/verificar.mjs` comprueba en `public/lujo/` antes de cada build, y
 * nunca la dirección de uno que falta. Con el manifiesto vacío no hay ninguna. Copiado de `sites/perfumerias/casa-benitez/lib/lujo/cache.ts` (D18, D36), con el cuadro de inicio y el giro.
 */
export const CACHE_DEL_MATERIAL = "public, max-age=31536000, immutable";

const enDosTamanos = (par: { grande: string; chico: string }) => [par.grande, par.chico];

/** Los archivos de un material, tal como los nombra el manifiesto (con la versión). */
function archivosDe(material: ManifiestoDeLujo[string]): string[] {
  switch (material.tipo) {
    case "pasarela":
      // El cuadro de inicio es opcional (tarea 17): con él, sus dos archivos también llevan la regla.
      return [material.poster, ...(material.inicio === undefined ? [] : [material.inicio]), material.entrada, material.giro, material.salida].flatMap(enDosTamanos);
    case "secuencia":
      return [...enDosTamanos(material.poster), ...material.cuadros.grande, ...material.cuadros.chico];
    case "giro":
      // Los dos cuadros quietos y el bucle en dos tamaños y dos formatos (DP6 del rediseño de los sitios).
      return [...[material.inicio, material.final].flatMap(enDosTamanos), ...[material.bucle.grande, material.bucle.chico].flatMap(({ mp4, webm }) => [mp4, webm])];
  }
}

/** Las rutas de un material, sin la versión: `lapacho/giro-1080.mp4`. */
function rutasDe(material: ManifiestoDeLujo[string]): string[] {
  return archivosDe(material).map((ruta) => ruta.replace(/\?.*$/, "").replace(/^\/+/, ""));
}

/** Las reglas de `headers()` de `next.config.ts` para el material del manifiesto. */
export function reglasDeLaCacheDelMaterial(manifiesto: ManifiestoDeLujo): Array<{ source: string; headers: Array<{ key: string; value: string }> }> {
  const rutas = [...new Set(Object.values(manifiesto).flatMap(rutasDe))].sort();
  return rutas.map((ruta) => ({ source: `/lujo/${ruta}`, headers: [{ key: "Cache-Control", value: CACHE_DEL_MATERIAL }] }));
}
