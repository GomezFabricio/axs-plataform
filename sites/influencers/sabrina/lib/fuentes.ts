import { Cormorant_Garamond, Mulish } from "next/font/google";

/**
 * Las fuentes del sitio, para los dos layouts raíz: el del sitio público (`app/(sitio)`) y el de la vista previa
 * (`app/(vista-previa)`). Se declaran una vez: Next carga cada una una sola vez para las dos.
 */

// Serif editorial especifico (no Fraunces ni Instrument Serif, regla anti-IA).
const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--fuente-titulos",
  display: "swap",
});

// Sans humanista (no Inter, regla anti-IA).
const sans = Mulish({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--fuente-texto",
  display: "swap",
});

/** Las clases que declaran `--fuente-titulos` y `--fuente-texto`, para `<html>`. */
export const CLASES_DE_LAS_FUENTES = `${serif.variable} ${sans.variable}`;
