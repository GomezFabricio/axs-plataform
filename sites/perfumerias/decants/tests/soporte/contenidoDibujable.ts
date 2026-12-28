import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import type { ContenidoDeSitio } from "@axs/cms-client";

/**
 * El sitio de muestra de decants como el sitio lo puede dibujar hoy. `contenidoDeDecants` usa las variantes del rediseño (el catálogo
 * en `vitrina` y los enlaces en `conFoto`, tarea 5). La vitrina ya tiene su componente (tarea 10); el de los enlaces con foto llega con
 * la tarea 12 y hasta entonces el renderizador lanza «Sin componente»: acá, los enlaces vuelven a `lista`, que ya se dibuja. Cuando la
 * tarea 12 traiga su componente, se borra este archivo y los tests importan `contenidoDeDecants` directo.
 */
export const contenidoDibujableDeDecants: ContenidoDeSitio = {
  ...contenidoDeDecants,
  secciones: contenidoDeDecants.secciones.map((seccion) => {
    if (seccion.tipo === "enlaces") return { ...seccion, variante: "lista" };
    return seccion;
  }),
};
