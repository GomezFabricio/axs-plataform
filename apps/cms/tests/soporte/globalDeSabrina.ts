import { sitioSabrina } from "@axs/cms-client/fixtures";
import type { SitioSabrina as SitioSabrinaGlobal } from "@/payload-types";

/**
 * El global `sitio-sabrina` con el contenido de referencia, como lo devuelve Payload sin poblar
 * (`depth: 0`): cada foto y cada video es el id de su archivo. Sin base: lo usan los tests unitarios de la
 * copia. `idDeArchivo` es el id que lleva cada archivo, o una función que lo da según el orden en que
 * aparecen (la portada y el sobre mí, los reels, el pack, las experiencias).
 */
export function globalDeSabrina(idDeArchivo: number | (() => number) = 1): SitioSabrinaGlobal {
  const siguiente = typeof idDeArchivo === "function" ? idDeArchivo : () => idDeArchivo;
  const { config, hero, sobreMi, proposito, pilares, reels, pack, comoTrabajo, experiencias, testimonios, marcas, faq, contacto, redes } =
    structuredClone(sitioSabrina);
  return {
    id: 1,
    config,
    hero: { ...hero, escenas: hero.escenas.map((escena) => ({ ...escena, imagen: siguiente() })) },
    sobreMi: { ...sobreMi, parrafos: sobreMi.parrafos.map((texto) => ({ texto })), imagen: siguiente() },
    proposito,
    pilares: {
      ...pilares,
      pilares: pilares.pilares.map((pilar) => ({ ...pilar, variante: pilar.variante ?? "compacto" })),
    },
    reels: {
      ...reels,
      reels: reels.reels.map((reel) => ({ ...reel, video: siguiente(), imagen: siguiente() })),
    },
    pack: { ...pack, incluye: pack.incluye.map((item) => ({ item })), imagen: siguiente() },
    comoTrabajo,
    experiencias: {
      ...experiencias,
      experiencias: experiencias.experiencias.map((experiencia) => ({ ...experiencia, imagen: siguiente() })),
    },
    testimonios: {
      ...testimonios,
      testimonios: testimonios.testimonios.map((testimonio) => ({ ...testimonio, destacado: testimonio.destacado ?? false })),
    },
    marcas: { ...marcas, marcas: marcas.marcas.map((nombre) => ({ nombre })) },
    faq,
    contacto,
    redes,
  } as SitioSabrinaGlobal;
}
