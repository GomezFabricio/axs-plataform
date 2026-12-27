import { DM_Serif_Display, Hanken_Grotesk } from "next/font/google";

/**
 * Las fuentes del sitio de decants (sección 13 del diseño), para los dos layouts raíz: el del sitio público (`app/(sitio)`) y el de la
 * vista previa (`app/(vista-previa)`). Se declaran una vez: Next carga cada una una sola vez para las dos. Ninguna está en la lista
 * prohibida de las reglas anti-IA.
 */

// Un serif de cartel para los títulos de 28 px o más y el nombre del perfume de la ficha. Tiene un solo peso y su itálica (para
// enfatizar una palabra de un título); `globals.css` apaga la negrita inventada por el navegador.
const titulos = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
});

// Una grotesca de cortes abiertos para el texto, los precios, las notas y los rótulos: se lee chica y no compite con el serif.
const texto = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
});

/** Las clases que declaran `--fuente-titulos` y `--fuente-texto`, para `<html>`. */
export const CLASES_DE_LAS_FUENTES = `${titulos.variable} ${texto.variable}`;
