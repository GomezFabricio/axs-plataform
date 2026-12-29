import type { Molde } from "../moldes";

/**
 * El molde del sitio de Axs (sección 7 del diseño del sitio de Axs): la vidriera de la plataforma. Es a medida: tiene sus
 * exclusivas (`TIPOS_DE_AXS`) y su propio sitio, con dos paletas (`axsDia`, la clara de partida, y `axsNoche`, la oscura que exige
 * la regla de que todo molde ofrezca una) y los dos estilos de animación. La clave es la del producto, no cambia.
 *
 * **Hasta la tarea 4 lista sus cinco tipos de catálogo** (`proposito`, `comoTrabajo`, `testimonios`, `faq` y `contacto`) y las cinco
 * exclusivas que ya tienen bloque (`axsPortada`, `axsPanel`, `axsAMedida`, `axsLujo` y `axsCierre`), con la portada obligatoria y
 * primera, y un mínimo de 3 visibles: una exclusiva entra al molde recién con su bloque (una que `armarMolde` acepta pero el panel no
 * sabe dibujar rompería la edición). La tarea 4 lo deja como la tabla de la sección 7: los trece tipos, sus cuatro obligatorias y un
 * mínimo de 6.
 *
 * `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_AXS: Molde = {
  clave: "axs",
  plan: "aMedida",
  tipos: {
    axsPortada: ["muestrario"],
    proposito: ["frase"],
    comoTrabajo: ["pasos"],
    testimonios: ["destacadoYLista"],
    faq: ["acordeon", "abierta"],
    contacto: ["formulario"],
    axsPanel: ["celulares"],
    axsAMedida: ["encargo"],
    axsLujo: ["grabacion"],
    axsCierre: ["llamado"],
  },
  paletas: ["axsDia", "axsNoche"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["axsPortada"],
  alPrincipio: ["axsPortada"],
  minimoDeVisibles: 3,
};
