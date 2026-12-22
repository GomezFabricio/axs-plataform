import type { Molde } from "../moldes";

/**
 * El molde de perfumes (diseño del molde de perfumerías, sección 5): el segundo del plan genérico. Nace con la portada
 * (obligatoria y primera) y las secciones de catálogo del proyecto 4 que le sirven a una perfumería y ya tienen componente,
 * cada una con todas sus variantes, la paleta `azahar` y los dos estilos de animación (DP3). Cada tarea le sumó lo suyo
 * (las claves de las secciones nuevas nacen en la 4): la 8, el catálogo; la 9, destacados y promociones; la 10, el local; la 7,
 * `enlaces` y las paletas `iris` y `oud`. Con eso queda completo: 14 tipos y tres paletas. Lista una sección recién cuando su
 * componente existe. `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_PERFUMES: Molde = {
  clave: "perfumes",
  plan: "generico",
  tipos: {
    portada: ["retratoAlCostado", "fotoCompleta"],
    sobreMi: ["fotoAlCostado"],
    galeria: ["mosaico", "tira"],
    testimonios: ["destacadoYLista"],
    comoTrabajo: ["pasos"],
    marcas: ["franja"],
    proposito: ["frase"],
    faq: ["acordeon", "abierta"],
    contacto: ["formulario"],
    catalogo: ["grilla", "lista"],
    destacados: ["protagonista", "tira"],
    promociones: ["precios", "vitrina"],
    local: ["fotoYDatos", "datos"],
    enlaces: ["lista", "columnas"],
  },
  paletas: ["azahar", "iris", "oud"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["portada"],
  alPrincipio: ["portada"],
  minimoDeVisibles: 3,
};
