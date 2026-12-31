import { Archivo, Bodoni_Moda, Jost, Libre_Franklin, Newsreader, Schibsted_Grotesk } from "next/font/google";
import type { ClaveMoldeGenerico } from "@axs/cms-client/moldes";

/**
 * La tipografía de cada molde genérico (diseño, sección 5): una pareja para todo el molde, que el cliente no elige. Las dos
 * fuentes quedan en `--fuente-titulos` y `--fuente-texto`, lo que piden las secciones del paquete. Se declaran una vez (Next
 * carga cada una una sola vez para todos los layouts) y un molde genérico nuevo sin su tipografía no compila.
 */

// Marca personal: una serif de texto con cortes ópticos e itálica real para los títulos, y una grotesca para el texto. Ninguna
// de la lista prohibida del proyecto (Inter, Fraunces, Instrument Serif) y distintas de las de Sabrina (Cormorant Garamond y
// Mulish). Newsreader sí está en la lista de reflejos de la skill de diseño: la pareja alternativa para comparar está en
// `tipografiaAlternativa.ts` y la decisión, en D83, es de Fabricio.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
  preload: false,
});

const schibstedGrotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
  preload: false,
});

// Perfumes: un didone de contraste alto para los títulos, el lenguaje de la perfumería, y una geométrica limpia para el
// texto, los precios y las notas. Ninguna de la lista prohibida y distintas de las de marca personal. Las cuatro fuentes
// quedan declaradas juntas y cada página usa dos: ninguna se precarga (S5 de la revisión final, D104). Con la precarga, toda
// página bajaba también las dos del otro molde; sin ella, la LCP mediana en modo celular quedó igual (1,81 s en Rocío y en
// Acosta) y cada página baja cuatro archivos de fuentes menos (de 145 a 197 KiB).
const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
  preload: false,
});

const jost = Jost({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
  preload: false,
});

// Comercios (DP7 del molde de comercios): una grotesca con el eje de ancho para los títulos, que en una vidriera de ropa o de
// calzado se lee como el cartel de un local, y una grotesca de texto clara para los precios, los talles y las opciones. Ninguna de la
// lista prohibida del proyecto ni de la de reflejos de la skill de diseño, y distintas de las de los otros moldes. Sin precarga, como las
// demás.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--fuente-titulos",
  display: "swap",
  preload: false,
});

const libreFranklin = Libre_Franklin({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
  preload: false,
});

export const TIPOGRAFIAS: Readonly<Record<ClaveMoldeGenerico, { clases: string }>> = {
  marcaPersonal: { clases: `${newsreader.variable} ${schibstedGrotesk.variable}` },
  perfumes: { clases: `${bodoniModa.variable} ${jost.variable}` },
  comercios: { clases: `${archivo.variable} ${libreFranklin.variable}` },
};
