import { Bricolage_Grotesque } from "next/font/google";

/**
 * La tipografía del sitio de Axs (D30): una sola familia, Bricolage Grotesque, en todos sus pesos (es una fuente variable), para
 * títulos y texto. No es ninguna de las que prohíbe `docs/anti-ia-principios.md` ni se parece a la de un molde. Las
 * variables son las que piden las secciones del paquete, `--fuente-titulos` y `--fuente-texto`. `next/font` las sirve desde el
 * propio sitio: ninguna fuente viene de otro servidor. Las usan todos los layouts raíz (`app/(marco)` y `app/global-not-found.tsx`;
 * el proyecto 7 suma los suyos).
 */
const titulos = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--fuente-titulos",
  display: "swap",
});

const texto = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
});

/** Las clases que declaran `--fuente-titulos` y `--fuente-texto`, para el `<html>` de cada layout raíz. */
export const FUENTES_DE_AXS = `${titulos.variable} ${texto.variable}`;
