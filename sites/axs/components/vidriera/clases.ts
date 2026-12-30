/**
 * Las clases de Tailwind que repiten las secciones de la vidriera (la maqueta aprobada, D63): el ancho de la página, el aire de cada
 * sección y los títulos. Solo forma y medida: los colores son variables de la paleta y las fuentes, `--fuente-titulos` y
 * `--fuente-texto`.
 */

/**
 * El ancho de la página: 1328 px de contenido como máximo, con el mismo relleno que la cabecera del marco a los costados, así el texto
 * empieza donde empieza la marca. El ancho máximo ya suma el relleno: `* { box-sizing: border-box }` de `app/globals.css` está fuera de
 * toda capa y le gana a una utilidad como `box-content` (D91).
 */
export const CONTENEDOR = "mx-auto w-full max-w-[calc(1328px+2*clamp(20px,5vw,56px))] px-[clamp(20px,5vw,56px)]";

/** El aire arriba y abajo de una sección. */
export const AIRE_DE_SECCION = "py-[clamp(80px,9vw,132px)]";

/** El título de una sección (`h2`). */
export const TITULO_DE_SECCION =
  "m-0 max-w-[24ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-[var(--texto)]";

/** El texto que sigue al título de una sección. */
export const INTRO_DE_SECCION = "mt-4 mb-0 max-w-[56ch] text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]";

/** La sombra corta y teñida de una captura (sin borde: anti-IA, sección 3). */
export const SOMBRA_DE_CAPTURA = "shadow-[var(--sombra-tarjeta-de-texto)]";

/** Lo que `Reveal` envuelve: con el JavaScript apagado, `vidriera.css` lo muestra igual (la entrada no puede esconder nada). */
export const REVELAR = "revelar";

/** La subida y la duración de las entradas de la maqueta aprobada: 14 px, una vez, en 520 ms (D63). */
export const ENTRADA = { desplazamiento: 14, duracion: 0.52 } as const;
