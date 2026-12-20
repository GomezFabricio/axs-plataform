/**
 * Cómo baja y se elige cada cuadro del producto estrella (diseño del molde de perfumerías, sección 8.2). Puro y sin React, salvo
 * `cargarCuadros`, que pide las imágenes al navegador.
 *
 * La carga es progresiva: el primer cuadro, después uno de cada ocho (así enseguida hay un cuadro cerca de cualquier avance) y
 * después el resto. Mientras el cuadro que pide el avance no llegó, se dibuja el más cercano que haya.
 */

/** Cada cuánto se pide un cuadro en la primera pasada. */
const PASO_DE_LA_PRIMERA_PASADA = 8;

/** El orden en que se piden los cuadros: el 0, después uno de cada ocho, después el resto, cada uno una sola vez. */
export function ordenDeCarga(cantidad: number): number[] {
  const total = Number.isFinite(cantidad) ? Math.max(0, Math.floor(cantidad)) : 0;
  const primeros: number[] = [];
  const resto: number[] = [];
  for (let indice = 0; indice < total; indice++) (indice % PASO_DE_LA_PRIMERA_PASADA === 0 ? primeros : resto).push(indice);
  return [...primeros, ...resto];
}

/** El cuadro que corresponde a un avance del scroll: de 0 a 1 va del primero al último; fuera de rango, el borde. */
export function cuadroParaAvance(avance: number, cantidad: number): number {
  if (cantidad <= 1 || Number.isNaN(avance)) return 0;
  const dentro = Math.min(1, Math.max(0, avance));
  return Math.round(dentro * (cantidad - 1));
}

/** El pedido si ya llegó; si no, el que llegó más cerca (a la misma distancia, el de antes); sin ninguno, nulo. */
export function cuadroMasCercano(pedido: number, cargados: ReadonlySet<number>): number | null {
  if (cargados.has(pedido)) return pedido;
  let mejor: number | null = null;
  for (const cuadro of cargados) {
    if (mejor === null) {
      mejor = cuadro;
      continue;
    }
    const distancia = Math.abs(cuadro - pedido);
    const mejorDistancia = Math.abs(mejor - pedido);
    if (distancia < mejorDistancia || (distancia === mejorDistancia && cuadro < mejor)) mejor = cuadro;
  }
  return mejor;
}

/** Lo que `cargarCuadros` necesita de una imagen: una `HTMLImageElement` en el navegador, una de mentira en los tests. */
export interface ImagenQueCarga {
  src: string;
  decoding: "async" | "sync" | "auto";
  decode(): Promise<void>;
}

export interface OpcionesDeLaCarga<I extends ImagenQueCarga> {
  /** Llegó un cuadro y ya está decodificado: se puede dibujar sin trabar el cuadro de animación. */
  alCargar: (indice: number, imagen: I) => void;
  /** Un cuadro no llegó o no se pudo decodificar. La carga sigue con los demás. */
  alFallar: (indice: number) => void;
  /** Cuántos cuadros se piden a la vez. */
  simultaneos?: number;
  crearImagen?: () => I;
}

/** Cuántos cuadros se piden a la vez si no se dice: los tres primeros de la primera pasada y uno más. */
export const CUADROS_A_LA_VEZ = 4;

/**
 * Pide los cuadros en el orden de carga, unos pocos a la vez, y avisa cada uno que llega ya decodificado (`decode()`), así
 * dibujarlo no traba el scroll. Devuelve la forma de cancelar: no se pide ninguno más y lo que llegue después no se avisa.
 */
export function cargarCuadros<I extends ImagenQueCarga = HTMLImageElement>(
  rutas: readonly string[],
  { alCargar, alFallar, simultaneos = CUADROS_A_LA_VEZ, crearImagen = () => new Image() as unknown as I }: OpcionesDeLaCarga<I>,
): () => void {
  const pendientes = ordenDeCarga(rutas.length);
  let cancelada = false;

  const pedirElQueSigue = (): void => {
    const indice = pendientes.shift();
    if (indice === undefined || cancelada) return;
    const imagen = crearImagen();
    imagen.decoding = "async";
    imagen.src = rutas[indice]!;
    imagen.decode().then(
      () => {
        if (cancelada) return;
        alCargar(indice, imagen);
        pedirElQueSigue();
      },
      () => {
        if (cancelada) return;
        alFallar(indice);
        pedirElQueSigue();
      },
    );
  };

  for (let vez = 0; vez < Math.max(1, simultaneos); vez++) pedirElQueSigue();
  return () => {
    cancelada = true;
  };
}
