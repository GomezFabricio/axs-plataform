import { claveDeComparacion } from "@axs/cms-client/claves";

/**
 * Las notas de una capa de la pirámide olfativa (DP3 del rediseño de los sitios): la capa se guarda en los campos de hoy
 * (`notas.salida`, `notas.corazon` y `notas.fondo`, un texto de hasta 80) con las notas separadas por comas, y la ficha de la vitrina
 * las muestra una por una. Como el cliente las escribe a mano, se parte por comas, se quitan los espacios de los lados y las vacías
 * («Manzana,, canela ,» son dos), y una repetida con otra forma («manzana, Manzana») queda una vez, con la primera escritura: se
 * comparan con `claveDeComparacion`, sin mayúsculas ni tildes, como las casas de los filtros. Sin texto, ninguna.
 */
export function notasDeLaCapa(texto: string | null): string[] {
  if (texto === null) return [];
  const vistas = new Set<string>();
  const notas: string[] = [];
  for (const parte of texto.split(",")) {
    const nota = parte.trim();
    const clave = claveDeComparacion(nota);
    if (clave === "" || vistas.has(clave)) continue;
    vistas.add(clave);
    notas.push(nota);
  }
  return notas;
}
