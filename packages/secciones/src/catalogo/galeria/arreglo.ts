/**
 * Dónde va cada foto del mosaico (diseño, sección 8.2): una grilla editorial asimétrica de tres columnas en escritorio, que
 * nunca deja un hueco. Las fotos van de a cinco: la primera grande ocupa dos columnas y dos filas, y las demás alternan
 * proporciones (dos chicas apiladas, una chica y una ancha). Cada grupo de cinco se dibuja al revés que el anterior (la grande
 * a la derecha), así el patrón se repite sin verse calcado. Lo que sobra después de los grupos de cinco tiene su propio
 * arreglo, pensado para 1, 2, 3 o 4 fotos. En el celular, dos columnas que se llenan en orden, con la primera a lo ancho; si
 * después de la primera queda una cantidad impar, la última también va a lo ancho.
 */

/** Un lugar en la grilla: la columna y la fila donde empieza (desde 1) y cuántas ocupa de cada una. */
export interface Lugar {
  columna: number;
  ancho: number;
  fila: number;
  alto: number;
}

const COLUMNAS = 3;

/** El arreglo de un grupo, con las filas contadas desde el principio del grupo. */
interface Arreglo {
  filas: number;
  lugares: readonly Lugar[];
}

const ARREGLOS: Record<1 | 2 | 3 | 4 | 5, Arreglo> = {
  // Una sola foto que sobra: a lo ancho, en dos filas.
  1: { filas: 2, lugares: [{ columna: 1, ancho: 3, fila: 1, alto: 2 }] },
  // Dos: una ancha y una chica, en una fila.
  2: {
    filas: 1,
    lugares: [
      { columna: 1, ancho: 2, fila: 1, alto: 1 },
      { columna: 3, ancho: 1, fila: 1, alto: 1 },
    ],
  },
  // Tres: una grande y dos apiladas.
  3: {
    filas: 2,
    lugares: [
      { columna: 1, ancho: 2, fila: 1, alto: 2 },
      { columna: 3, ancho: 1, fila: 1, alto: 1 },
      { columna: 3, ancho: 1, fila: 2, alto: 1 },
    ],
  },
  // Cuatro: una grande y una alta al costado; abajo, una chica y una ancha.
  4: {
    filas: 3,
    lugares: [
      { columna: 1, ancho: 2, fila: 1, alto: 2 },
      { columna: 3, ancho: 1, fila: 1, alto: 2 },
      { columna: 1, ancho: 1, fila: 3, alto: 1 },
      { columna: 2, ancho: 2, fila: 3, alto: 1 },
    ],
  },
  // Cinco: una grande y dos apiladas; abajo, una chica y una ancha.
  5: {
    filas: 3,
    lugares: [
      { columna: 1, ancho: 2, fila: 1, alto: 2 },
      { columna: 3, ancho: 1, fila: 1, alto: 1 },
      { columna: 3, ancho: 1, fila: 2, alto: 1 },
      { columna: 1, ancho: 1, fila: 3, alto: 1 },
      { columna: 2, ancho: 2, fila: 3, alto: 1 },
    ],
  },
};

/** El mismo lugar, del otro lado de la grilla. */
function espejado(lugar: Lugar): Lugar {
  return { ...lugar, columna: COLUMNAS + 2 - lugar.columna - lugar.ancho };
}

/**
 * Qué arreglo abre el mosaico según la cantidad: el de 3, el de 4 o, desde 5, el de los grupos de cinco (1 y 2 solo pasan en
 * la vista previa o si se perdió un archivo: lo publicado tiene al menos 3). Es la clase de la grilla.
 */
export function arregloDelMosaico(cantidad: number): `de-${1 | 2 | 3 | 4 | 5}` {
  return `de-${Math.min(Math.max(cantidad, 1), 5) as 1 | 2 | 3 | 4 | 5}`;
}

/** El lugar de cada una de `cantidad` fotos en escritorio (tres columnas). */
export function lugaresEnEscritorio(cantidad: number): Lugar[] {
  const lugares: Lugar[] = [];
  let filaDelGrupo = 1;
  for (let grupo = 0; lugares.length < cantidad; grupo++) {
    const quedan = cantidad - lugares.length;
    // Grupos de cinco mientras alcance; lo que sobra (de 1 a 4), con su arreglo. Con 3 o 4 fotos en total, ese es el único.
    const arreglo = ARREGLOS[Math.min(quedan, 5) as 1 | 2 | 3 | 4 | 5];
    for (const lugar of arreglo.lugares) {
      const delGrupo = grupo % 2 === 1 ? espejado(lugar) : lugar;
      lugares.push({ ...delGrupo, fila: delGrupo.fila + filaDelGrupo - 1 });
    }
    filaDelGrupo += arreglo.filas;
  }
  return lugares;
}

/**
 * Si la foto en `indice` va a lo ancho en el celular (dos columnas, en el orden de la lista): la primera, y la última si
 * después de la primera queda una cantidad impar, así ninguna queda sola con un hueco al lado.
 */
export function vaALoAnchoEnElCelular(indice: number, cantidad: number): boolean {
  return indice === 0 || (indice === cantidad - 1 && (cantidad - 1) % 2 === 1);
}
