import type { Molde } from "../moldes";

/**
 * El molde de Sabrina: sus exclusivas, las de catálogo, sus dos paletas (`sabrinaRosa`, la de su sitio, y
 * `sabrinaAlternativa`), sus dos variantes de preguntas (`acordeon`, la de su sitio, y `abierta`) y sus estilos de
 * animación (`suave` y `sin-animacion`). Lista cada cosa recién cuando el sitio la dibuja bien: ningún molde ofrece
 * algo que no se ve bien. Su portada es la única obligatoria y va primera. `MOLDES` (en `moldes.ts`) lo valida con
 * `armarMolde` al cargarse.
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
    faq: ["acordeon", "abierta"],
    contacto: ["formulario"],
  },
  paletas: ["sabrinaRosa", "sabrinaAlternativa"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["sabrinaHero"],
  alPrincipio: ["sabrinaHero"],
  minimoDeVisibles: 4,
};
