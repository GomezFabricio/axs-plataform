import type { Molde } from "../moldes";

/**
 * El molde de Sabrina: sus exclusivas, las de catálogo, su paleta y sus estilos de animación (`suave` y
 * `sin-animacion`, que el sitio ya respeta). La variante `abierta` de las preguntas y la paleta
 * `sabrinaAlternativa` existen en el catálogo pero este molde los lista recién cuando están diseñados:
 * ningún molde ofrece algo que no se ve bien. Su portada es la única obligatoria y va primera. `MOLDES` (en
 * `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_SABRINA: Molde = {
  clave: "sabrina",
  tipos: {
    sabrinaHero: ["escenas"],
    sobreMi: ["fotoAlCostado"],
    proposito: ["frase"],
    sabrinaPilares: ["mosaico"],
    sabrinaReels: ["pasarela"],
    sabrinaPack: ["destacado"],
    comoTrabajo: ["pasos"],
    sabrinaExperiencias: ["galeria"],
    testimonios: ["destacadoYLista"],
    marcas: ["franja"],
    faq: ["acordeon"],
    contacto: ["formulario"],
  },
  paletas: ["sabrinaRosa"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["sabrinaHero"],
  alPrincipio: ["sabrinaHero"],
  minimoDeVisibles: 4,
};
