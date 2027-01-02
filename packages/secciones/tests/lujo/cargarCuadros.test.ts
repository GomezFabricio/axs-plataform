import { describe, expect, it, vi } from "vitest";
import {
  crearCargaDeCuadros,
  cuadroMasCercano,
  cuadroParaAvance,
  ordenDeCarga,
  primeraPasada,
  TOPE_DE_CUADROS_DECODIFICADOS,
  type ImagenQueCarga,
} from "../../src/lujo/estrella/cargarCuadros";
import { dibujarCuadro } from "../../src/lujo/estrella/dibujarCuadro";

/**
 * Las piezas puras del producto estrella (diseño del molde de perfumerías, sección 8.2): en qué orden se piden los cuadros, cuál
 * se dibuja si el pedido todavía no llegó, qué cuadro corresponde a un avance del scroll y cómo se dibuja uno cubriendo el lienzo.
 */

describe("ordenDeCarga", () => {
  it("el 0, después uno de cada ocho, después el resto", () => {
    expect(ordenDeCarga(24)).toEqual([0, 8, 16, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23]);
    expect(ordenDeCarga(9)).toEqual([0, 8, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("cada cuadro una sola vez, también con 120", () => {
    const orden = ordenDeCarga(120);

    expect(orden).toHaveLength(120);
    expect(new Set(orden).size).toBe(120);
    expect(orden.slice(0, 15)).toEqual([0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112]);
  });

  it("en los bordes: uno, ninguno, o una cantidad que no es un entero positivo", () => {
    expect(ordenDeCarga(1)).toEqual([0]);
    expect(ordenDeCarga(0)).toEqual([]);
    expect(ordenDeCarga(-3)).toEqual([]);
    expect(ordenDeCarga(Number.NaN)).toEqual([]);
    expect(ordenDeCarga(2.7)).toEqual([0, 1]);
  });
});

describe("cuadroParaAvance", () => {
  it("el avance de 0 a 1 va del primer cuadro al último", () => {
    expect(cuadroParaAvance(0, 24)).toBe(0);
    expect(cuadroParaAvance(1, 24)).toBe(23);
    expect(cuadroParaAvance(0.5, 24)).toBe(12);
    expect(cuadroParaAvance(0.25, 120)).toBe(30);
  });

  it("fuera de rango se queda en el borde, y sin un número, en el primero", () => {
    expect(cuadroParaAvance(-0.2, 24)).toBe(0);
    expect(cuadroParaAvance(1.4, 24)).toBe(23);
    expect(cuadroParaAvance(Number.NaN, 24)).toBe(0);
  });

  it("con un solo cuadro, o ninguno, el 0", () => {
    expect(cuadroParaAvance(0.7, 1)).toBe(0);
    expect(cuadroParaAvance(0.7, 0)).toBe(0);
  });
});

describe("cuadroMasCercano", () => {
  it("el pedido, si ya llegó", () => {
    expect(cuadroMasCercano(12, new Set([0, 8, 12, 16]))).toBe(12);
  });

  it("si no llegó, el más cercano que haya, para los dos lados", () => {
    expect(cuadroMasCercano(10, new Set([0, 8, 16]))).toBe(8);
    expect(cuadroMasCercano(14, new Set([0, 8, 16]))).toBe(16);
    expect(cuadroMasCercano(23, new Set([0, 8, 16]))).toBe(16);
  });

  it("a la misma distancia de dos, el de antes", () => {
    expect(cuadroMasCercano(12, new Set([16, 8]))).toBe(8);
  });

  it("sin cuadros cargados, ninguno", () => {
    expect(cuadroMasCercano(5, new Set())).toBeNull();
  });
});

describe("dibujarCuadro", () => {
  /** Un contexto de mentira: guarda lo que se dibuja y el tamaño en que queda el lienzo. */
  function contextoDePrueba() {
    const lienzo = { width: 300, height: 150 };
    const dibujos: Array<[number, number, number, number]> = [];
    const contexto = {
      canvas: lienzo,
      imageSmoothingQuality: "low",
      drawImage: vi.fn((_imagen: unknown, x: number, y: number, ancho: number, alto: number) => void dibujos.push([x, y, ancho, alto])),
    };
    return { contexto: contexto as unknown as CanvasRenderingContext2D, lienzo, dibujos };
  }
  const cuadrada = { naturalWidth: 1080, naturalHeight: 1080, width: 1080, height: 1080 } as unknown as HTMLImageElement;

  it("cubre una caja más ancha que alta: llena el ancho y recorta arriba y abajo, centrado", () => {
    const { contexto, lienzo, dibujos } = contextoDePrueba();

    dibujarCuadro(contexto, cuadrada, { ancho: 800, alto: 600 }, 1);

    expect(lienzo).toEqual({ width: 800, height: 600 });
    expect(dibujos).toEqual([[0, -100, 800, 800]]);
  });

  it("cubre una caja más alta que ancha: llena el alto y recorta a los lados", () => {
    const { contexto, dibujos } = contextoDePrueba();

    dibujarCuadro(contexto, cuadrada, { ancho: 390, alto: 520 }, 1);

    expect(dibujos).toEqual([[-65, 0, 520, 520]]);
  });

  it("respeta la densidad de la pantalla hasta 2", () => {
    for (const [densidad, esperada] of [
      [2, 2],
      [3, 2],
      [1.5, 1.5],
      [0, 1],
      [Number.NaN, 1],
    ] as const) {
      const { contexto, lienzo, dibujos } = contextoDePrueba();

      dibujarCuadro(contexto, cuadrada, { ancho: 400, alto: 400 }, densidad);

      expect(lienzo, `densidad ${densidad}`).toEqual({ width: 400 * esperada, height: 400 * esperada });
      expect(dibujos, `densidad ${densidad}`).toEqual([[0, 0, 400 * esperada, 400 * esperada]]);
    }
  });

  it("no cambia el tamaño del lienzo si ya es el que va: cambiarlo lo borra y cuesta", () => {
    const { contexto, lienzo } = contextoDePrueba();
    dibujarCuadro(contexto, cuadrada, { ancho: 400, alto: 300 }, 1);
    let cambios = 0;
    const { width, height } = lienzo;
    Object.defineProperty(lienzo, "width", { get: () => width, set: () => void cambios++ });
    Object.defineProperty(lienzo, "height", { get: () => height, set: () => void cambios++ });

    dibujarCuadro(contexto, cuadrada, { ancho: 400, alto: 300 }, 1);

    expect(cambios).toBe(0);
  });

  it("una caja sin tamaño no dibuja nada", () => {
    const { contexto, dibujos } = contextoDePrueba();

    dibujarCuadro(contexto, cuadrada, { ancho: 0, alto: 600 }, 1);

    expect(dibujos).toEqual([]);
  });
});

describe("crearCargaDeCuadros", () => {
  /** Imágenes de mentira: el test decide cuándo termina de bajar y decodificarse cada una. */
  function imagenesDePrueba() {
    const pedidas: Array<{ imagen: { src: string; decodificada: boolean }; src: string; terminar: () => void; fallar: () => void }> = [];
    const crearImagen = (): ImagenQueCarga => {
      const imagen = {
        src: "",
        decoding: "auto",
        decodificada: false,
        decode: () =>
          new Promise<void>((resolver, rechazar) => {
            pedidas.push({
              imagen,
              src: imagen.src,
              terminar: () => {
                imagen.decodificada = true;
                resolver();
              },
              fallar: () => rechazar(new Error("no llegó")),
            });
          }),
      };
      return imagen as unknown as ImagenQueCarga;
    };
    /** Las imágenes decodificadas que la carga no soltó: lo que ocupa memoria. */
    const decodificadas = () => pedidas.filter(({ imagen }) => imagen.decodificada && imagen.src !== "").map(({ imagen }) => Number(imagen.src.slice(1)));
    const lleganTodas = async () => {
      for (let vuelta = 0; vuelta < 400; vuelta++) {
        const antes = pedidas.length;
        for (const pedida of pedidas) pedida.terminar();
        await esperar();
        if (pedidas.length === antes) return;
      }
    };
    return { pedidas, crearImagen, decodificadas, lleganTodas };
  }
  const rutas = Array.from({ length: 24 }, (_, indice) => `c${indice}`);
  const esperar = () => new Promise((resolver) => setTimeout(resolver, 0));
  const nada = () => {};

  it("pide los cuadros en el orden de carga, unos pocos a la vez, y avisa cada uno que llega", async () => {
    const { pedidas, crearImagen } = imagenesDePrueba();
    const llegados: number[] = [];

    crearCargaDeCuadros(rutas, { alCargar: (indice) => llegados.push(indice), alFallar: nada, simultaneos: 3, crearImagen });

    expect(pedidas.map(({ src }) => src)).toEqual(["c0", "c8", "c16"]);
    pedidas[1]!.terminar();
    await esperar();
    expect(llegados).toEqual([8]);
    expect(pedidas.map(({ src }) => src)).toEqual(["c0", "c8", "c16", "c1"]);
    pedidas[0]!.terminar();
    await esperar();
    expect(llegados).toEqual([8, 0]);
    expect(pedidas).toHaveLength(5);
  });

  it("un cuadro que no llega se avisa, no se vuelve a pedir y la carga sigue con los demás", async () => {
    const { pedidas, crearImagen, lleganTodas } = imagenesDePrueba();
    const fallados: number[] = [];

    const carga = crearCargaDeCuadros(rutas, { alCargar: nada, alFallar: (indice) => fallados.push(indice), simultaneos: 1, crearImagen });
    pedidas[0]!.fallar();
    await esperar();

    expect(fallados).toEqual([0]);
    expect(pedidas.map(({ src }) => src)).toEqual(["c0", "c8"]);
    await lleganTodas();
    carga.centrar(12);
    carga.centrar(0);
    await lleganTodas();
    expect(pedidas.filter(({ src }) => src === "c0")).toHaveLength(1);
    expect(carga.listos.has(0)).toBe(false);
  });

  it("al cancelar no pide más, corta lo que está bajando y no avisa lo que llega después", async () => {
    const { pedidas, crearImagen } = imagenesDePrueba();
    const llegados: number[] = [];

    const carga = crearCargaDeCuadros(rutas, { alCargar: (indice) => llegados.push(indice), alFallar: nada, simultaneos: 2, crearImagen });
    carga.cancelar();
    expect(pedidas.map(({ imagen }) => imagen.src)).toEqual(["", ""]);
    pedidas[0]!.terminar();
    pedidas[1]!.terminar();
    await esperar();

    expect(llegados).toEqual([]);
    expect(pedidas).toHaveLength(2);
    expect(carga.listos.size).toBe(0);
  });

  it(`con 120 cuadros, de ida y de vuelta, nunca hay más de ${TOPE_DE_CUADROS_DECODIFICADOS} decodificados y la primera pasada queda siempre`, async () => {
    const largas = Array.from({ length: 120 }, (_, indice) => `c${indice}`);
    const { crearImagen, decodificadas, lleganTodas } = imagenesDePrueba();
    const carga = crearCargaDeCuadros(largas, { alCargar: nada, alFallar: nada, crearImagen });
    const primera = primeraPasada(120);
    expect(primera).toHaveLength(15);
    let mayor = 0;

    for (const cuadro of [...Array.from({ length: 120 }, (_, indice) => indice), ...Array.from({ length: 120 }, (_, indice) => 119 - indice)]) {
      carga.centrar(cuadro);
      await lleganTodas();
      mayor = Math.max(mayor, decodificadas().length);
      expect(carga.listos.size).toBeLessThanOrEqual(TOPE_DE_CUADROS_DECODIFICADOS);
      expect(carga.listos.has(cuadro)).toBe(true);
      expect(primera.every((indice) => carga.listos.has(indice))).toBe(true);
    }

    expect(mayor).toBe(TOPE_DE_CUADROS_DECODIFICADOS);
    // Lo que la carga dice tener es lo que de verdad queda decodificado.
    expect(new Set(decodificadas())).toEqual(new Set(carga.listos));
  });

  it("la ventana se pide del más cercano al más lejano, y lo que sale de ella se suelta", async () => {
    const largas = Array.from({ length: 120 }, (_, indice) => `c${indice}`);
    const { pedidas, crearImagen, decodificadas, lleganTodas } = imagenesDePrueba();
    const carga = crearCargaDeCuadros(largas, { alCargar: nada, alFallar: nada, crearImagen });
    await lleganTodas();
    const antes = pedidas.length;

    carga.centrar(60);
    expect(pedidas.slice(antes, antes + 4).map(({ src }) => src)).toEqual(["c60", "c59", "c61", "c58"]);
    await lleganTodas();

    expect(decodificadas()).not.toContain(1);
    expect(decodificadas()).toContain(60);
  });

  it("al soltar quedan solo los de la primera pasada; al volver a centrar, la ventana se vuelve a pedir", async () => {
    const largas = Array.from({ length: 120 }, (_, indice) => `c${indice}`);
    const { crearImagen, decodificadas, lleganTodas } = imagenesDePrueba();
    const carga = crearCargaDeCuadros(largas, { alCargar: nada, alFallar: nada, crearImagen });
    carga.centrar(60);
    await lleganTodas();

    carga.soltar();
    await lleganTodas();
    expect([...carga.listos].sort((a, b) => a - b)).toEqual(primeraPasada(120));
    expect(decodificadas().sort((a, b) => a - b)).toEqual(primeraPasada(120));

    carga.centrar(60);
    await lleganTodas();
    expect(carga.listos.has(61)).toBe(true);
    expect(carga.listos.size).toBe(TOPE_DE_CUADROS_DECODIFICADOS);
  });
});
