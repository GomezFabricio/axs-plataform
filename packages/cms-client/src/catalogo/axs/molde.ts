import type { Molde } from "../moldes";

/**
 * El molde del sitio de Axs (sección 7 del diseño del sitio de Axs): la vidriera de la plataforma. Es a medida: tiene sus
 * exclusivas (`TIPOS_DE_AXS`) y su propio sitio, con dos paletas (`axsDia`, la clara de partida, y `axsNoche`, la oscura que exige
 * la regla de que todo molde ofrezca una) y los dos estilos de animación. La clave es la del producto, no cambia.
 *
 * Lista los trece tipos de la tabla de la sección 7: las ocho exclusivas y los cinco de catálogo (`proposito`, `comoTrabajo`,
 * `testimonios`, `faq` y `contacto`). Cuatro no se quitan ni se ocultan (la portada, los rubros, los planes y los legales), la portada
 * va primera y un sitio muestra al menos seis.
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
    axsRubros: ["filas"],
    axsPanel: ["celulares"],
    axsPlanes: ["dosPlanes"],
    axsAMedida: ["encargo"],
    testimonios: ["destacadoYLista"],
    axsCierre: ["llamado"],
    faq: ["acordeon", "abierta"],
    axsLujo: ["grabacion"],
    contacto: ["formulario"],
    axsLegales: ["documento"],
  },
  paletas: ["axsDia", "axsNoche"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["axsPortada", "axsRubros", "axsPlanes", "axsLegales"],
  alPrincipio: ["axsPortada"],
  minimoDeVisibles: 6,
};
