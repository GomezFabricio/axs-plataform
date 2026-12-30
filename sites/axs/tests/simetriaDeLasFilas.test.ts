import { describe, expect, it } from "vitest";
import { filasDe, revisarFilas, RUTAS_POR_OMISION } from "../pruebas/simetriaDeLasFilas.mjs";

/**
 * Lo que decide `pruebas/simetriaDeLasFilas.mjs` con las medidas del navegador (D120): qué hijos de una grilla van en la misma fila y cuándo
 * una fila falla. Las medidas son las de `/a-medida` a 1600 px (contenido de 136 a 1464, columnas de 74 px y hueco de 40).
 */

const HUECO = 40;

function caja(izquierda: number, ancho: number, arriba = 0, alto = 100) {
  return { izquierda, arriba, ancho, alto };
}

function hijo(nombre: string, lugar: ReturnType<typeof caja>, visual: ReturnType<typeof caja> | null = null) {
  return { nombre, caja: lugar, tipo: visual === null ? null : "imagen", visual };
}

function grilla(hijos: ReturnType<typeof hijo>[], deLaPagina = true) {
  return { nombre: "fila", deLaPagina, hijos };
}

describe("las filas de una grilla", () => {
  it("dos hijos que comparten alto van en la misma fila, ordenados de izquierda a derecha; uno debajo del otro, en filas distintas", () => {
    const derecha = hijo("derecha", caja(1048, 416, 0, 100));
    const izquierda = hijo("izquierda", caja(136, 872, 10, 80));
    const abajo = hijo("abajo", caja(136, 872, 140, 50));

    expect(filasDe([derecha, izquierda, abajo]).map((fila) => fila.map(({ nombre }) => nombre))).toEqual([["izquierda", "derecha"], ["abajo"]]);
  });

  it("un hijo alto junta en su fila a los dos que tiene al costado, uno encima del otro", () => {
    const alto = hijo("alto", caja(136, 872, 0, 400));
    const arriba = hijo("arriba", caja(1048, 416, 0, 150));
    const abajo = hijo("abajo", caja(1048, 416, 200, 150));

    expect(filasDe([arriba, abajo, alto])).toHaveLength(1);
  });
});

describe("cuándo falla una fila", () => {
  it("los ejemplos del a medida de antes: 154 px entre las dos capturas, la columna 8 vacía, fallan", () => {
    const decants = hijo("decants", caja(136, 758), caja(136, 758, 0, 474));
    const sabrina = hijo("sabrina", caja(1048, 416), caja(1048, 416, 0, 474));

    const fallas = revisarFilas({ hueco: HUECO, grillas: [grilla([decants, sabrina])] });

    expect(fallas).toHaveLength(1);
    expect(fallas[0]).toContain("154 px");
  });

  it("los de ahora, pegados por el hueco de la grilla y con las capturas a la misma altura, pasan", () => {
    const decants = hijo("decants", caja(136, 872), caja(136, 872, 0, 545));
    const sabrina = hijo("sabrina", caja(1048, 416), caja(1048, 416, 0, 545));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([decants, sabrina])] })).toEqual([]);
  });

  it("dos imágenes de la misma fila que terminan a alturas distintas fallan, aunque el hueco esté bien", () => {
    const grande = hijo("grande", caja(136, 872), caja(136, 872, 0, 545));
    const chica = hijo("chica", caja(1048, 416), caja(1048, 416, 0, 700));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([grande, chica])] })).toEqual([expect.stringContaining("no terminan a la misma altura")]);
  });

  it("dos imágenes que empiezan a alturas distintas fallan", () => {
    const grande = hijo("grande", caja(136, 872, 0, 545), caja(136, 872, 0, 545));
    const corrida = hijo("corrida", caja(1048, 416, 72, 473), caja(1048, 416, 72, 473));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([grande, corrida])] })).toEqual([expect.stringContaining("no empiezan a la misma altura")]);
  });

  it("un texto al costado de una imagen no tiene que medir lo que ella: solo se mira el hueco", () => {
    const captura = hijo("captura", caja(136, 872, 0, 545), caja(136, 872, 0, 545));
    const texto = hijo("texto", caja(1048, 416, 0, 220));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([captura, texto])] })).toEqual([]);
  });

  it("dentro de la tolerancia del redondeo, un píxel de más no es una columna vacía", () => {
    const uno = hijo("uno", caja(136, 872));
    const otro = hijo("otro", caja(1049, 415));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([uno, otro])] })).toEqual([]);
  });

  it("una grilla chica de adentro (el nombre de un extra y su precio a la derecha) no se mide por el hueco", () => {
    const descripcion = hijo("descripción", caja(136, 600));
    const precio = hijo("precio", caja(1000, 116));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([descripcion, precio], false)] })).toEqual([]);
    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([descripcion, precio], true)] })).toHaveLength(1);
  });

  it("mide todas las páginas de la vidriera: el inicio, los planes, el a medida, los dos rubros, el contacto y los dos documentos legales", () => {
    expect(RUTAS_POR_OMISION).toEqual(["/", "/planes", "/a-medida", "/rubros/marca-personal", "/rubros/perfumerias", "/contacto", "/legales/privacidad", "/legales/arrepentimiento"]);
  });
});
