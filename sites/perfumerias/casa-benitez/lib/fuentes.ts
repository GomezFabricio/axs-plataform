import { Hanken_Grotesk, Libre_Caslon_Display } from "next/font/google";

/**
 * Las fuentes de la demo (diseño del molde de perfumerías, sección 11), para los dos layouts raíz: el del sitio público
 * (`app/(sitio)`) y el de la vista previa (`app/(vista-previa)`). Se declaran una vez: Next carga cada una una sola vez para las dos.
 * Son distintas de las de los moldes genéricos (Bodoni Moda y Jost en perfumes; Newsreader y Schibsted Grotesk en marca personal) y
 * de las de Sabrina, y ninguna está en la lista prohibida de las reglas anti-IA.
 */

// Un Caslon de cartel para los títulos: el contraste de la tinta de una etiqueta impresa, sin el didone de los genéricos. Tiene un
// solo peso; `globals.css` apaga la negrita y la itálica inventadas por el navegador.
const titulos = Libre_Caslon_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--fuente-titulos",
  display: "swap",
});

// Una grotesca de cortes abiertos para el texto, los precios y las notas: se lee chica y no compite con el Caslon.
const texto = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
});

/** Las clases que declaran `--fuente-titulos` y `--fuente-texto`, para `<html>`. */
export const CLASES_DE_LAS_FUENTES = `${titulos.variable} ${texto.variable}`;
