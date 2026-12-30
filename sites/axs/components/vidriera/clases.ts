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

/**
 * La grilla de la página: 12 columnas con un solo hueco entre columnas (`--hueco`, en `app/globals.css`), así las columnas de todas las
 * secciones caen sobre las mismas líneas y la de la derecha arranca en la misma x en todas. Las filas se arman con las columnas de abajo,
 * que se reparten las 12 sin dejar ninguna vacía entre dos cosas de la misma fila (D120, lo mide `pruebas/simetriaDeLasFilas.mjs`); hasta
 * 1080 px cada una ocupa el ancho entero, una debajo de la otra, a 40 px.
 */
export const GRILLA = "grid grid-cols-12 gap-x-[var(--hueco)] gap-y-10";

/**
 * La misma grilla sin el hueco entre filas, para la fila que pone el suyo (una captura y su leyenda, D98; una lista con filetes). Un
 * `gap-y-*` sumado a `GRILLA` no le gana a su `gap-y-10`: Tailwind ordena las dos utilidades por su valor, no por el orden de las clases.
 */
export const COLUMNAS_DE_LA_GRILLA = "grid grid-cols-12 gap-x-[var(--hueco)]";

/**
 * La columna ancha a la izquierda: de la 1 a la 8, pegada a la angosta por el hueco de la grilla y nada más (D120). Antes iba de la 1 a la
 * 7 y la 8 quedaba de aire: entre dos cosas de la misma fila se veía una columna vacía, mucho más ancha que el hueco de todas las demás.
 */
export const COLUMNA_ANCHA = "col-span-8 max-[1080px]:col-span-full";

/** La columna angosta a la derecha: de la 9 a la 12. Es la misma línea en toda fila con una captura y su texto al costado. */
export const COLUMNA_ANGOSTA = "col-start-9 col-span-4 max-[1080px]:col-span-full";

/**
 * Las dos de una fila al revés, el espejo de las de arriba: la angosta de la 1 a la 4 y la ancha de la 5 a la 12, sin columna de aire
 * entre las dos (D120). Las dos van en la primera fila de la grilla (sin eso, la que está después en el documento bajaría a otra fila);
 * hasta 1080 px, en el orden del documento.
 */
export const COLUMNA_ANGOSTA_A_LA_IZQUIERDA = "col-span-4 row-start-1 max-[1080px]:col-span-full max-[1080px]:row-auto";
export const COLUMNA_ANCHA_A_LA_DERECHA = "col-start-5 col-span-8 row-start-1 max-[1080px]:col-span-full max-[1080px]:row-auto";

/** Media página: dos cosas que pesan lo mismo en la misma fila (los dos planes). */
export const MITAD = "col-span-6 max-[1080px]:col-span-full";

/**
 * El aire arriba y abajo de una sección, el mismo en todas. Cada sección declara su fondo en `data-fondo`: `base` (el de la página),
 * `alterno` o `superficie`. `vidriera.css` saca el aire de arriba de una sección `base` que sigue a otra `base`, así no se suman dos aires
 * sin un cambio de color que los justifique (D102). El orden lo elige Axs en el panel: por eso es una regla y no un relleno fijo.
 */
export const AIRE_DE_SECCION = "py-[clamp(80px,9vw,132px)]";

/** Lo mismo, solo abajo: la portada, que arranca pegada a la cabecera. */
export const AIRE_DE_SECCION_ABAJO = "pb-[clamp(80px,9vw,132px)]";

/**
 * Un grupo de botones (la portada, la página del rubro): en una fila y, hasta 760 px, uno debajo del otro y todos al ancho entero, así
 * los del mismo grupo miden lo mismo (D102).
 */
export const GRUPO_DE_BOTONES = "flex flex-wrap items-center gap-3 max-[760px]:flex-col max-[760px]:items-stretch";

/**
 * La caja de un plan (D99): los dos planes en la misma, con la misma altura (la fila se estira) y los botones al pie, en la misma línea.
 * El genérico se destaca por su precio más grande y su botón lleno, no por la caja.
 */
export const CAJA_DEL_PLAN = "flex h-full flex-col rounded-[var(--radio-lg)] bg-[var(--superficie)] p-[clamp(28px,3.4vw,52px)]";

/** Lo que va al pie de la caja de un plan: los botones. */
export const PIE_DEL_PLAN = "mt-auto flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-8";

/** La distancia entre la introducción de una sección (el título y su texto) y lo que muestra. La misma en todas. */
export const DEBAJO_DE_LA_INTRO = "mt-[clamp(40px,4vw,56px)]";

/**
 * El aire arriba de la primera sección de una página propia (los planes, el a medida, un rubro, el contacto, un documento legal): menos
 * que el de una sección, porque arranca debajo de la cabecera. El mismo en todas, así cada `h1` queda a la misma distancia de la cabecera.
 */
export const CABEZA_DE_PAGINA = "pt-[clamp(32px,5vw,72px)]";

/** El título de una página propia (`h1`): el mismo en todas, salvo la portada del inicio, que tiene el suyo. */
export const TITULO_DE_PAGINA =
  "m-0 max-w-[20ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2.5rem,4.8vw,4.25rem)] leading-none font-bold tracking-[-0.035em] text-balance text-[var(--texto)]";

/** El título de una sección (`h2`). */
export const TITULO_DE_SECCION =
  "m-0 max-w-[24ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-[var(--texto)]";

/** El texto que sigue al título de una sección. */
export const INTRO_DE_SECCION = "mt-4 mb-0 max-w-[54ch] text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]";

/** La sombra corta y teñida de una captura (sin borde: anti-IA, sección 3). */
export const SOMBRA_DE_CAPTURA = "shadow-[var(--sombra-tarjeta-de-texto)]";

/** Lo que `Reveal` envuelve: con el JavaScript apagado, `vidriera.css` lo muestra igual (la entrada no puede esconder nada). */
export const REVELAR = "revelar";

/** La subida y la duración de las entradas de la maqueta aprobada: 14 px, una vez, en 520 ms (D63). */
export const ENTRADA = { desplazamiento: 14, duracion: 0.52 } as const;
