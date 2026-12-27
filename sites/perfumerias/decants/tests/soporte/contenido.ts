import type { ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { REGISTRO_DE_DECANTS } from "@/lib/registro";

/**
 * El sitio de prueba («Botella Abierta») sin las secciones que el registro todavía no dibuja. Las tres exclusivas del molde («Qué es un
 * decant», «Cómo pedir» y «Combos») llegan con la tarea 15 y, mientras no tienen componente, el renderizador lanza (un tipo sin
 * componente es un defecto del registro). Cuando el registro las tenga, este es el mismo contenido que `contenidoDeDecants`: los
 * tests que lo usan pasan a dibujar la página entera sin cambiar una línea.
 */
export const contenidoDibujable: ContenidoDeSitio = {
  ...contenidoDeDecants,
  secciones: contenidoDeDecants.secciones.filter((seccion) => Object.hasOwn(REGISTRO_DE_DECANTS, seccion.tipo)),
};
