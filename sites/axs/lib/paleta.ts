import { BASE_AXS_DIA, PALETA_AXS_DIA } from "@axs/secciones/paletas";

/**
 * La paleta del marco de Axs (D30 del 6): azul cobalto sobre gris frío, un solo acento. Sus 24 valores viven en el paquete como `axsDia`
 * (`packages/secciones/src/paletas/axs.ts`), la paleta clara del molde de la vidriera, que la tarea 2 del proyecto 7 subió entera y sin
 * cambiar un valor (D56 y D63 del sitio de Axs). El alta, la página de arrepentimiento y el 404 la usan siempre: no leen el CMS, así que
 * no siguen la paleta que Axs elige para la vidriera (D35). `tests/paleta.test.ts` fija sus valores y su AA.
 */
export const BASE_DE_AXS = BASE_AXS_DIA;

export const PALETA_DE_AXS = PALETA_AXS_DIA;
