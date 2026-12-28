/**
 * Las consultas de pantalla del lujo, en un archivo sin `"use client"`: las usan los `sizes` de las fotos (`pasarela/medidas.ts`), y
 * un archivo sin `"use client"` no puede tomar una constante de uno de cliente, porque en el servidor le llegaría como una referencia
 * que lanza al llamarla (tarea 17). `navegador.ts` las reexporta.
 */

/** Desde este ancho, el material grande y las columnas de escritorio; debajo, el chico y una columna. */
export const ANCHO_DE_ESCRITORIO = 768;
export const CONSULTA_DE_ESCRITORIO = `(min-width: ${ANCHO_DE_ESCRITORIO}px)`;

/**
 * Cuándo el producto estrella usa los cuadros grandes (D66): desde 1024 px de ancho o con un puntero fino (un mouse). Debajo de eso y
 * con el dedo (un celular, un iPad en vertical) usa los chicos, que ocupan la mitad de memoria.
 */
export const CONSULTA_DE_CUADROS_GRANDES = "(min-width: 1024px), (pointer: fine)";
