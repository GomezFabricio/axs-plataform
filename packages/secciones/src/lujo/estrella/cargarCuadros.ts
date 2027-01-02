/**
 * Cómo baja y se elige cada cuadro del producto estrella (diseño del molde de perfumerías, sección 8.2). Puro y sin React, salvo
 * `crearCargaDeCuadros`, que pide las imágenes al navegador.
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

/** Lo que la carga necesita de una imagen: una `HTMLImageElement` en el navegador, una de mentira en los tests. */
export interface ImagenQueCarga {
  src: string;
  decoding: "async" | "sync" | "auto";
  decode(): Promise<void>;
}

export interface OpcionesDeLaCarga<I extends ImagenQueCarga> {
  /** Llegó un cuadro y ya está decodificado: se puede dibujar sin trabar el cuadro de animación. */
  alCargar: (indice: number, imagen: I) => void;
  /** Un cuadro no llegó o no se pudo decodificar. No se vuelve a pedir, y la carga sigue con los demás. */
  alFallar: (indice: number) => void;
  /** Cuántos cuadros se piden a la vez. */
  simultaneos?: number;
  /** Cuántos cuadros puede haber decodificados (o bajando) a la vez. */
  tope?: number;
  crearImagen?: () => I;
}

/** Cuántos cuadros se piden a la vez si no se dice: los tres primeros de la primera pasada y uno más. */
export const CUADROS_A_LA_VEZ = 4;

/**
 * Lo más que se tiene decodificado de una secuencia (D66): un cuadro de 1080 ocupa 1080 × 1080 × 4 B, unos 4,7 MB, y uno de 720
 * unos 2,1 MB. Con 40, como mucho unos 187 MB con los grandes y unos 83 MB con los chicos, en vez de los 560 MB y 187 MB de la
 * secuencia entera.
 */
export const TOPE_DE_CUADROS_DECODIFICADOS = 40;

/** Los cuadros de la primera pasada: el 0 y uno de cada ocho. */
export function primeraPasada(cantidad: number): number[] {
  return ordenDeCarga(cantidad).filter((indice) => indice % PASO_DE_LA_PRIMERA_PASADA === 0);
}

/** La carga de una secuencia: lo que ya está decodificado y cómo moverla. */
export interface CargaDeCuadros<I extends ImagenQueCarga> {
  /** Los cuadros decodificados ahora. Nunca son más que el tope. */
  readonly listos: ReadonlySet<number>;
  imagen(indice: number): I | undefined;
  /** Centra la ventana en un cuadro: pide los que faltan, del más cercano al más lejano, y suelta los que quedaron afuera. */
  centrar(cuadro: number): void;
  /** Suelta todo salvo la primera pasada (la sección salió de la pantalla). Un `centrar` vuelve a armar la ventana. */
  soltar(): void;
  /** No pide nada más, corta lo que está bajando y no avisa lo que llegue después. */
  cancelar(): void;
}

/**
 * Carga una secuencia con un tope de memoria (D66). La primera pasada (el 0 y uno de cada ocho) se pide primero y queda siempre: así
 * hay un cuadro cerca de cualquier avance. El resto del tope es una ventana con los cuadros más cercanos al que se ve; al moverse,
 * lo que sale de la ventana se suelta (`src = ""` y sin referencias) y, si vuelve a hacer falta, se pide otra vez: llega de la caché
 * del navegador. Cada cuadro se avisa recién decodificado (`decode()`), así dibujarlo no traba el scroll. Al empezar, la ventana está
 * centrada en el 0: si entra la secuencia entera, el orden es el de `ordenDeCarga`.
 */
export function crearCargaDeCuadros<I extends ImagenQueCarga = HTMLImageElement>(
  rutas: readonly string[],
  {
    alCargar,
    alFallar,
    simultaneos = CUADROS_A_LA_VEZ,
    tope = TOPE_DE_CUADROS_DECODIFICADOS,
    crearImagen = () => new Image() as unknown as I,
  }: OpcionesDeLaCarga<I>,
): CargaDeCuadros<I> {
  const primera = primeraPasada(rutas.length);
  const deLaPrimera = new Set(primera);
  const listos = new Set<number>();
  const imagenes = new Map<number, I>();
  const bajando = new Map<number, I>();
  const fallidos = new Set<number>();
  let deseados = new Set<number>();
  let cola: number[] = [];
  let centro: number | null = 0;
  let cancelada = false;

  const cortar = (imagen: I) => {
    imagen.src = "";
  };

  const ventana = (): number[] => {
    if (centro === null) return [];
    const desde = centro;
    const lugar = Math.max(0, tope - primera.length);
    return ordenDeCarga(rutas.length)
      .filter((indice) => !deLaPrimera.has(indice) && !fallidos.has(indice))
      .sort((a, b) => Math.abs(a - desde) - Math.abs(b - desde) || a - b)
      .slice(0, lugar);
  };

  const pedirLosQueSiguen = (): void => {
    while (!cancelada && bajando.size < Math.max(1, simultaneos) && cola.length > 0) {
      const indice = cola.shift()!;
      const imagen = crearImagen();
      imagen.decoding = "async";
      imagen.src = rutas[indice]!;
      bajando.set(indice, imagen);
      imagen.decode().then(
        () => {
          if (cancelada || bajando.get(indice) !== imagen) return;
          bajando.delete(indice);
          if (deseados.has(indice)) {
            imagenes.set(indice, imagen);
            listos.add(indice);
            alCargar(indice, imagen);
          } else {
            cortar(imagen);
          }
          pedirLosQueSiguen();
        },
        () => {
          if (cancelada || bajando.get(indice) !== imagen) return;
          bajando.delete(indice);
          fallidos.add(indice);
          alFallar(indice);
          pedirLosQueSiguen();
        },
      );
    }
  };

  const rearmar = (): void => {
    const cercanos = ventana();
    deseados = new Set([...primera.filter((indice) => !fallidos.has(indice)), ...cercanos]);
    for (const indice of [...listos]) {
      if (deseados.has(indice)) continue;
      cortar(imagenes.get(indice)!);
      imagenes.delete(indice);
      listos.delete(indice);
    }
    for (const [indice, imagen] of [...bajando]) {
      if (deseados.has(indice)) continue;
      cortar(imagen);
      bajando.delete(indice);
    }
    cola = [...primera, ...cercanos].filter((indice) => deseados.has(indice) && !listos.has(indice) && !bajando.has(indice));
    pedirLosQueSiguen();
  };

  rearmar();
  return {
    listos,
    imagen: (indice) => imagenes.get(indice),
    centrar(cuadro) {
      if (cancelada || cuadro === centro) return;
      centro = cuadro;
      rearmar();
    },
    soltar() {
      if (cancelada || centro === null) return;
      centro = null;
      rearmar();
    },
    cancelar() {
      cancelada = true;
      for (const imagen of bajando.values()) cortar(imagen);
      bajando.clear();
      cola = [];
    },
  };
}
