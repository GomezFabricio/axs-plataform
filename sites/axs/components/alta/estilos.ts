/**
 * Las clases que comparten los formularios del alta. Cada tamaño de toque es de 48 px o más, el texto de los campos de 16 px o más (en iOS
 * menos hace zoom), y el único color de énfasis es el acento de la paleta. Ninguna transición anima otra cosa que `transform` u `opacity`.
 */

export const CLASE_DEL_CAMPO =
  "block w-full min-h-12 rounded-[var(--radio-sm)] border border-[var(--campo-borde)] bg-[var(--campo-fondo)] px-4 py-3 text-base text-[var(--texto)] placeholder:italic placeholder:text-[var(--texto-tenue)] aria-[invalid=true]:border-[var(--acento-texto)] aria-[invalid=true]:border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acento-texto)]";

export const CLASE_DE_LA_ETIQUETA = "mb-1.5 block text-sm font-medium text-[var(--texto)]";

export const CLASE_DEL_BOTON_PRINCIPAL =
  "inline-flex min-h-12 items-center justify-center rounded-[var(--radio-sm)] border-0 bg-[var(--acento)] px-6 text-base font-semibold text-[var(--texto-sobre-acento)] no-underline cursor-pointer transition-transform duration-150 ease-out active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acento-texto)] aria-busy:cursor-progress aria-busy:opacity-80";

export const CLASE_DEL_BOTON_SECUNDARIO =
  "inline-flex min-h-12 items-center justify-center rounded-[var(--radio-sm)] border border-[var(--boton-secundario-borde)] bg-transparent px-5 text-base font-medium text-[var(--texto)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acento-texto)]";

/** El texto de un error: en el acento, nunca solo por color (lleva su palabra y el campo su borde grueso). */
export const CLASE_DEL_ERROR = "m-0 mt-2 min-h-5 text-sm font-medium text-[var(--acento-texto)]";

/** La opción de una lista de radios o de colores. */
export const CLASE_DE_UNA_OPCION =
  "flex cursor-pointer items-start gap-3 rounded-[var(--radio-sm)] border border-[var(--borde)] bg-[var(--superficie)] p-4 has-[:checked]:border-[var(--acento)] has-[:checked]:bg-[var(--acento-suave)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--acento-texto)]";

/** La misma opción, más baja: la del pago, donde la pantalla tiene que entrar sin recorrerla. */
export const CLASE_DE_UNA_OPCION_COMPACTA =
  "flex cursor-pointer items-start gap-3 rounded-[var(--radio-sm)] border border-[var(--borde)] bg-[var(--superficie)] px-3.5 py-3 has-[:checked]:border-[var(--acento)] has-[:checked]:bg-[var(--acento-suave)] has-[:disabled]:cursor-default has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--acento-texto)]";
