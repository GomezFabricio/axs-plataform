import { Newsreader, Schibsted_Grotesk } from "next/font/google";
import type { ClaveMoldeGenerico } from "@axs/cms-client/moldes";

/**
 * La tipografía de cada molde genérico (diseño, sección 5): una pareja para todo el molde, que el cliente no elige. Las dos
 * fuentes quedan en `--fuente-titulos` y `--fuente-texto`, lo que piden las secciones del paquete. Se declaran una vez (Next
 * carga cada una una sola vez para todos los layouts) y un molde genérico nuevo sin su tipografía no compila.
 */

// Marca personal: una serif de texto con cortes ópticos e itálica real para los títulos, y una grotesca para el texto. Ninguna
// de la lista prohibida (Inter, Fraunces, Instrument Serif) y distintas de las de Sabrina (Cormorant Garamond y Mulish).
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
});

const schibstedGrotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
});

export const TIPOGRAFIAS: Readonly<Record<ClaveMoldeGenerico, { clases: string }>> = {
  marcaPersonal: { clases: `${newsreader.variable} ${schibstedGrotesk.variable}` },
};
