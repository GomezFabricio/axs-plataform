import type { Molde } from "../moldes";

/**
 * El molde de Sabrina: sus exclusivas, las de catálogo, sus tres paletas (`sabrinaRosa`, la de su sitio, `sabrinaAlternativa`
 * y `sabrinaCacao`, la oscura que todo sitio ofrece, D86), sus dos variantes de preguntas (`acordeon`, la de su sitio, y
 * `abierta`) y sus estilos de animación (`suave` y `sin-animacion`). Es a medida: ofrece sus exclusivas y no la dibuja la
 * aplicación genérica. Lista de las secciones de catálogo las siete que dibuja hoy su sitio y, desde el molde de marca
 * personal, galería, contenidos, cifras y enlaces con todas sus variantes (no `portada` ni `propuestas`, que tienen su versión
 * exclusiva, diseño 12). Esas cuatro, y la paleta oscura, son opciones nuevas para su clienta: su sitio publicado no las usa y
 * no cambia. Lista cada cosa recién cuando el sitio la dibuja bien: ningún molde ofrece algo que no se ve bien. Su portada es
 * la única obligatoria y va primera. `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_SABRINA: Molde = {
  clave: "sabrina",
  plan: "aMedida",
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
    galeria: ["mosaico", "tira"],
    contenidos: ["tira", "cuadricula"],
    cifras: ["franja", "destacada"],
    enlaces: ["lista", "columnas"],
    faq: ["acordeon", "abierta"],
    contacto: ["formulario"],
  },
  paletas: ["sabrinaRosa", "sabrinaAlternativa", "sabrinaCacao"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["sabrinaHero"],
  alPrincipio: ["sabrinaHero"],
  minimoDeVisibles: 4,
};
