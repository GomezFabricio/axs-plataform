import { describe, expect, it } from "vitest";
import { ALINEADOS, filasDe, revisarAlineados, revisarFiletes, revisarFilas, revisarMedidas, RUTAS_POR_OMISION } from "../pruebas/simetriaDeLasFilas.mjs";

/**
 * Lo que decide `pruebas/simetriaDeLasFilas.mjs` con las medidas del navegador (D120, D121): qué hijos de una grilla van en la misma fila,
 * cuándo una fila falla, cuándo un filete queda fuera de las líneas de la grilla y cuándo dos cosas que se repiten no van en el mismo lugar.
 * Las medidas son las de `/a-medida` a 1600 px (contenido de 136 a 1464, columnas de 74 px y hueco de 40).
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

describe("dos fotos de la misma fila en una grilla de adentro (D121)", () => {
  it("los ejemplos del a medida del inicio de antes: 20 px entre las dos capturas fallan, aunque no sean columnas de la grilla", () => {
    const decants = hijo("decants", caja(592, 607), caja(592, 607, 0, 380));
    const sabrina = hijo("sabrina", caja(1219, 245), caja(1219, 245, 0, 380));

    const fallas = revisarFilas({ hueco: HUECO, grillas: [grilla([decants, sabrina], false)] });

    expect(fallas).toEqual([expect.stringContaining("hay 20 px, no el hueco de la grilla (40 px)")]);
  });

  it("separadas por el hueco de la grilla pasan; una que se pisa con la otra (el celular sobre el escritorio) no se mide", () => {
    const grande = hijo("grande", caja(592, 644), caja(592, 644, 0, 400));
    const chica = hijo("chica", caja(1276, 188), caja(1276, 188, 0, 400));
    const encima = hijo("celular", caja(1100, 200), caja(1100, 200, 0, 400));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([grande, chica], false)] })).toEqual([]);
    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([grande, encima], false)] })).toEqual([]);
  });

  it("una foto y un texto de una grilla de adentro no se miden por el hueco", () => {
    const foto = hijo("foto", caja(136, 600), caja(136, 600, 0, 100));
    const texto = hijo("texto", caja(756, 200));

    expect(revisarFilas({ hueco: HUECO, grillas: [grilla([foto, texto], false)] })).toEqual([]);
  });
});

describe("los filetes, sobre las líneas de la grilla (D121)", () => {
  /** Las líneas de la grilla de 12 a 1600 px: columnas de 74 px desde la x 136, con 40 de hueco. */
  const inicios = Array.from({ length: 12 }, (_, columna) => 136 + columna * 114);
  const lineas = { inicios, finales: inicios.map((x) => x + 74) };
  const filete = (nombre: string, izquierda: number, ancho: number) => ({ nombre, caja: caja(izquierda, ancho, 0, 1) });

  it("la lista de extras de 980 px y las preguntas de 860 px de antes quedan entre dos columnas: fallan", () => {
    const fallas = revisarFiletes({ lineas, filetes: [filete("extras", 136, 980), filete("preguntas", 136, 860)] });

    expect(fallas).toEqual([expect.stringContaining("extras: el filete va de x 136 a 1116"), expect.stringContaining("preguntas: el filete va de x 136 a 996")]);
  });

  it("de la columna 1 a la 8, de la 5 a la 12 o al ancho entero, pasan", () => {
    expect(revisarFiletes({ lineas, filetes: [filete("ancha", 136, 872), filete("espejo", 592, 872), filete("entera", 136, 1328)] })).toEqual([]);
  });

  it("uno que empieza a mitad de una columna también falla, aunque termine sobre una línea", () => {
    expect(revisarFiletes({ lineas, filetes: [filete("corrido", 160, 848)] })).toHaveLength(1);
  });

  it("sin la grilla de 12 en la página no se mide nada", () => {
    expect(revisarFiletes({ lineas: null, filetes: [filete("extras", 136, 980)] })).toEqual([]);
  });
});

describe("lo que se repite, en el mismo lugar (D121)", () => {
  it("los dos botones al alta de /a-medida de antes, uno contra el borde derecho y otro en la columna 1, fallan", () => {
    const fallas = revisarAlineados([{ nombre: "los dos botones al alta del a medida", cajas: [caja(1255, 209), caja(136, 209)] }]);

    expect(fallas).toEqual(["los dos botones al alta del a medida: uno va de x 1255 a 1464 y el otro de x 136 a 345"]);
  });

  it("con el mismo borde derecho pero distinto ancho, también fallan: tienen que empezar y terminar en la misma x", () => {
    expect(revisarAlineados([{ nombre: "par", cajas: [caja(1255, 209), caja(1200, 264)] }])).toHaveLength(1);
    expect(revisarAlineados([{ nombre: "par", cajas: [caja(1255, 209), caja(1255, 300)] }])).toHaveLength(1);
  });

  it("en la misma x, pasan; un píxel de redondeo no cuenta", () => {
    expect(revisarAlineados([{ nombre: "par", cajas: [caja(1255, 209), caja(1256, 209)] }])).toEqual([]);
  });

  it("los pares que se miden: el botón del precio del a medida y el del llamado del final", () => {
    expect(ALINEADOS).toEqual([{ nombre: "los dos botones al alta del a medida", selectores: ["[data-precio-del-encargo] a[href]", "[data-llamado-del-encargo] a[href]"] }]);
  });

  it("la revisión de una página junta las filas, los filetes y los pares", () => {
    const medidas = {
      hueco: HUECO,
      grillas: [grilla([hijo("a", caja(136, 758)), hijo("b", caja(1048, 416))])],
      lineas: { inicios: [136], finales: [210] },
      filetes: [{ nombre: "extras", caja: caja(136, 980, 0, 1) }],
      alineados: [{ nombre: "par", cajas: [caja(1255, 209), caja(136, 209)] }],
    };

    expect(revisarMedidas(medidas)).toHaveLength(3);
  });
});
