import type { Molde } from "../moldes";

/**
 * El molde de marca personal (diseño, sección 3): el primero del plan genérico. Nació con las siete secciones de
 * catálogo que ya tenían componente, cada una con todas sus variantes, la paleta `lapacho` y los dos estilos de
 * animación (DP3). Cada tarea de diseño le suma lo suyo: la tarea 12, la portada (obligatoria y primera) y la galería;
 * las tareas 13 y 14, las otras cuatro secciones nuevas; la 10, las otras tres paletas (`banado`, `laguna` y `noche`, la
 * oscura). Lista una sección recién cuando su componente existe. `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al
 * cargarse.
 */
export const MOLDE_MARCA_PERSONAL: Molde = {
  clave: "marcaPersonal",
  plan: "generico",
  tipos: {
    portada: ["retratoAlCostado", "fotoCompleta"],
    sobreMi: ["fotoAlCostado"],
    galeria: ["mosaico", "tira"],
    faq: ["acordeon", "abierta"],
    testimonios: ["destacadoYLista"],
    contacto: ["formulario"],
    marcas: ["franja"],
    comoTrabajo: ["pasos"],
    proposito: ["frase"],
  },
  paletas: ["lapacho", "banado", "laguna", "noche"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["portada"],
  alPrincipio: ["portada"],
  minimoDeVisibles: 3,
};
