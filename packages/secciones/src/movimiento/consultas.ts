/**
 * Las consultas del pedido de movimiento del dispositivo, en un archivo sin `"use client"`: las hojas de las secciones las escriben
 * en su CSS, y una sección de servidor (`enlaces.conFoto`) no puede tomar una constante de un archivo de cliente, porque en el
 * servidor le llega como una referencia que lanza al llamarla (tarea 17). `seMueve.ts` las reexporta.
 */

/**
 * La consulta del pedido de menos movimiento. Se exporta para lo que la decide sin JavaScript (el `<source media>` del cuadro quieto
 * del giro): así la consulta se escribe en un solo lugar, y nadie más le pregunta al dispositivo desde JavaScript.
 */
export const MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

/**
 * La consulta de quien no pidió menos movimiento: la usa la CSS que solo anima entonces (la entrada de la portada con giro), así toda
 * animación vive dentro de ella y no hay nada que cancelar con menos movimiento. Se escribe acá por lo mismo que `MENOS_MOVIMIENTO`.
 */
export const CON_MOVIMIENTO = "(prefers-reduced-motion: no-preference)";
