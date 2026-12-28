import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import type { ContenidoDeSitio } from "@axs/cms-client";

/**
 * El sitio de muestra de decants como el sitio lo puede dibujar hoy. `contenidoDeDecants` usa las variantes del rediseño (el catálogo
 * en `vitrina` y los enlaces en `conFoto`, tarea 5), pero sus componentes llegan con las tareas 10 y 12 y hasta entonces el
 * renderizador lanza «Sin componente»: acá, esas dos secciones vuelven a `grilla` y `lista`, que ya se dibujan. Cuando cada tarea
 * traiga su componente, se saca su línea de acá y, con la última, este archivo, y los tests importan `contenidoDeDecants` directo.
 */
export const contenidoDibujableDeDecants: ContenidoDeSitio = {
  ...contenidoDeDecants,
  secciones: contenidoDeDecants.secciones.map((seccion) => {
    if (seccion.tipo === "catalogo") return { ...seccion, variante: "grilla" };
    if (seccion.tipo === "enlaces") return { ...seccion, variante: "lista" };
    return seccion;
  }),
};
