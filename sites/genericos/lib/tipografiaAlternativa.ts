import { Bricolage_Grotesque, Literata } from "next/font/google";
import type { ClaveMoldeGenerico } from "@axs/cms-client/moldes";

/**
 * Una pareja alternativa para comparar con la del molde, solo en el muestrario (`&tipografia=alternativa`, D83): no la usa
 * ningún sitio, así que solo este archivo la declara y solo la página del muestrario lo importa. Next precarga una fuente en
 * las rutas que la importan, así que un sitio publicado no carga estas.
 *
 * Marca personal: Bricolage Grotesque para los títulos (una grotesca de cartel impreso, con eje óptico: a tamaño de título
 * cierra las tintas y gana carácter) y Literata para el texto (una serif hecha para leer en pantalla, con eje óptico e
 * itálica real). Invierte el reflejo de «serif para los títulos y grotesca para el texto». Ninguna de las dos está en la lista
 * prohibida del proyecto (Inter, Fraunces, Instrument Serif) ni en la de reflejos de la skill de diseño, y son distintas de las
 * de Sabrina, de perfumes y de Casa Benítez.
 */
const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--fuente-titulos",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--fuente-texto",
  display: "swap",
});

export const TIPOGRAFIAS_ALTERNATIVAS: Readonly<Partial<Record<ClaveMoldeGenerico, { clases: string }>>> = {
  marcaPersonal: { clases: `${bricolageGrotesque.variable} ${literata.variable}` },
};
