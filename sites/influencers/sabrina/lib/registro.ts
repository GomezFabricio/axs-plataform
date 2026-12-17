import { combinarRegistros, REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";
import { Experiencias } from "@/components/Experiencias";
import { Hero } from "@/components/Hero";
import { Pack } from "@/components/Pack";
import { Pilares } from "@/components/Pilares";
import { Reels } from "@/components/Reels";

/**
 * Las exclusivas de Sabrina: lo que solo este sitio dibuja (portada, lo que hago, experiencias, pack y reels). Cada
 * una vive en cuatro lugares (diseño, sección 4): su clave en el molde, su esquema, su bloque y este registro.
 */
const EXCLUSIVAS_DE_SABRINA: Registro = {
  sabrinaHero: { escenas: Hero },
  sabrinaPilares: { mosaico: Pilares },
  sabrinaReels: { pasarela: Reels },
  sabrinaPack: { destacado: Pack },
  sabrinaExperiencias: { galeria: Experiencias },
};

/**
 * Qué componente dibuja cada tipo y variante del molde de Sabrina (diseño, sección 2): las secciones de catálogo
 * que comparte con todo sitio (`@axs/secciones`) y sus exclusivas. `combinarRegistros` falla si las dos dibujan lo
 * mismo.
 */
export const REGISTRO_DE_SABRINA: Registro = combinarRegistros(REGISTRO_DE_CATALOGO, EXCLUSIVAS_DE_SABRINA);
