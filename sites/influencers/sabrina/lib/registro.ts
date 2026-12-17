import type { Registro } from "@axs/secciones";
import { ComoTrabajo } from "@/components/ComoTrabajo";
import { Contacto } from "@/components/Contacto";
import { Experiencias } from "@/components/Experiencias";
import { Faq } from "@/components/Faq";
import { Hero } from "@/components/Hero";
import { Marcas } from "@/components/Marcas";
import { Pack } from "@/components/Pack";
import { Pilares } from "@/components/Pilares";
import { Proposito } from "@/components/Proposito";
import { Reels } from "@/components/Reels";
import { SobreMi } from "@/components/SobreMi";
import { Testimonios } from "@/components/Testimonios";

/**
 * Qué componente dibuja cada tipo y variante del molde de Sabrina (diseño, sección 2). Las secciones de catálogo
 * se mudan a `packages/secciones` en la tarea 14; las exclusivas (portada, lo que hago, experiencias, pack y
 * reels) se quedan acá, en el registro de este sitio.
 */
export const REGISTRO_DE_SABRINA: Registro = {
  sabrinaHero: { escenas: Hero },
  sobreMi: { fotoAlCostado: SobreMi },
  proposito: { frase: Proposito },
  sabrinaPilares: { mosaico: Pilares },
  sabrinaReels: { pasarela: Reels },
  sabrinaPack: { destacado: Pack },
  comoTrabajo: { pasos: ComoTrabajo },
  sabrinaExperiencias: { galeria: Experiencias },
  testimonios: { destacadoYLista: Testimonios },
  marcas: { franja: Marcas },
  faq: { acordeon: Faq },
  contacto: { formulario: Contacto },
};
