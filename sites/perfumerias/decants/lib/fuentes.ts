import { Archivo, Piazzolla } from "next/font/google";

/**
 * Las fuentes del sitio de decants (DP11 del rediseño de los sitios, maqueta v5), para los dos layouts raíz: el del sitio público
 * (`app/(sitio)`) y el de la vista previa (`app/(vista-previa)`). Se declaran una vez: Next carga cada una una sola vez para las dos, la
 * baja en el build y la sirve desde el sitio. Las dos son variables (OFL) y ninguna está en la lista prohibida de las reglas anti-IA.
 */

// Un serif de libro con eje óptico (`opsz`, de 8 a 30): el mismo archivo se dibuja más abierto en el texto chico y más fino en los
// títulos grandes, y lleva todos los pesos (los títulos van en 560, el logotipo en 640). La itálica es el énfasis de un título. Es
// la fuente de lo primero que se ve (el logotipo y el título de la portada): se precarga.
const titulos = Piazzolla({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
});

// Una grotesca con eje de ancho (`wdth`, de 62 a 125 %): el texto va en su ancho normal y las cifras de etiqueta (los precios, los
// «5 ml», los números de botella) se angostan con `font-stretch` sin cambiar de fuente (`[data-cifra]` en `app/globals.css`). No se
// precarga: con `display: swap` el texto se lee desde el primer momento en la fuente de respaldo, que Next ajusta a sus medidas.
const texto = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--fuente-texto",
  display: "swap",
  preload: false,
});

/** Las clases que declaran `--fuente-titulos` y `--fuente-texto`, para `<html>`. */
export const CLASES_DE_LAS_FUENTES = `${titulos.variable} ${texto.variable}`;
