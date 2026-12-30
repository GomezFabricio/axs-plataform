import { combinarRegistros, REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";
import type { PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { OpcionesDeLaVidriera } from "./contenido";

/**
 * Lo que necesitan las exclusivas que muestran precios o botones al alta (D37, D39): los precios de la lista vigente (o `null` si no
 * llegaron), los textos de precio de `axsPlanes` (la sección es obligatoria, así que siempre están) y las opciones del alta.
 */
export interface DatosDelRegistro {
  precios: PreciosPublicos | null;
  textosDePrecio: SeccionDeAxsPlanes["textos"];
  opciones: OpcionesDeLaVidriera | null;
}

/**
 * Qué componente dibuja cada sección de la vidriera, con los datos atados a los componentes que los muestran, como
 * `crearRegistroDeLujo(manifiesto)` ata el material (sección 7 del diseño). `inicio` dibuja el resumen de las secciones que tienen
 * página propia; `completa`, la sección entera (su página y la vista previa, que las dibuja todas). Son componentes síncronos: la vista
 * al costado, que dibuja en el navegador, usa los mismos.
 *
 * Por ahora es el catálogo: las exclusivas entran en las tareas 8 a 12, cada una con su componente y los datos que usa.
 */
export function crearRegistroDeLaVidriera(_datos: DatosDelRegistro, _pagina: "inicio" | "completa"): Registro {
  return combinarRegistros(REGISTRO_DE_CATALOGO);
}
