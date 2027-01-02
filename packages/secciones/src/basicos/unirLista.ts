/**
 * Los textos de una lista unidos como los escribiría una persona: «ciruela, cacao y vainilla». La conjunción la pone la API de
 * formato del idioma (`Intl.ListFormat`, como `Intl.NumberFormat` pone los pesos), así ningún componente escribe una «y» ni una
 * «e»; un texto en blanco no cuenta. Sin nada que unir da una cadena vacía.
 */
const CONJUNCION = new Intl.ListFormat("es-AR", { type: "conjunction" });

export function unirLista(textos: readonly string[]): string {
  return CONJUNCION.format(textos.filter((texto) => texto.trim() !== ""));
}
