import type { Molde } from "../moldes";

/**
 * El molde de marca personal (diseño, sección 3): el primero del plan genérico. Nace con las siete secciones de
 * catálogo que ya tienen componente, cada una con todas sus variantes, la paleta `lapacho` y los dos estilos de
 * animación (DP3). Cada tarea de diseño le suma lo suyo: las seis secciones nuevas (la portada entra obligatoria y
 * primera en la tarea 12) y las otras tres paletas (tarea 10). Lista una sección recién cuando su componente existe.
 * `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_MARCA_PERSONAL: Molde = {
  clave: "marcaPersonal",
  plan: "generico",
  tipos: {
    faq: ["acordeon", "abierta"],
    testimonios: ["destacadoYLista"],
    sobreMi: ["fotoAlCostado"],
    contacto: ["formulario"],
    marcas: ["franja"],
    comoTrabajo: ["pasos"],
    proposito: ["frase"],
  },
  paletas: ["lapacho"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: [],
  alPrincipio: [],
  minimoDeVisibles: 3,
};
