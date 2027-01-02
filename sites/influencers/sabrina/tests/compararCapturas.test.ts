import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { compararPngs, veredictoDeRuido } from "../pruebas/capturas/compararCapturas.mjs";

const SCRIPT = fileURLToPath(new URL("../pruebas/capturas/compararCapturas.mjs", import.meta.url));

type Pixel = readonly [number, number, number, number];

/** Un trozo de PNG: largo, tipo, datos y CRC del tipo más los datos. */
function trozo(tipo: string, datos: Buffer): Buffer {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const tipoYDatos = Buffer.concat([Buffer.from(tipo, "latin1"), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tipoYDatos));
  return Buffer.concat([largo, tipoYDatos, crc]);
}

/** Arma en memoria un PNG RGBA de 8 bits, sin entrelazar, con filtro 0 en cada fila. */
function png(filas: readonly (readonly Pixel[])[]): Buffer {
  const alto = filas.length;
  const ancho = filas[0]?.length ?? 0;
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera[8] = 8;
  cabecera[9] = 6;
  const crudo = Buffer.concat(filas.map((fila) => Buffer.from([0, ...fila.flat()])));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo("IHDR", cabecera),
    trozo("IDAT", deflateSync(crudo)),
    trozo("IEND", Buffer.alloc(0)),
  ]);
}

const A: Pixel = [10, 20, 30, 255];
const B: Pixel = [10, 20, 31, 255];

const DOS_POR_DOS = png([
  [A, A],
  [A, A],
]);

describe("compararCapturas", () => {
  it("dos imágenes iguales dan 0 píxeles distintos", () => {
    const resultado = compararPngs(DOS_POR_DOS, png([[A, A], [A, A]]));
    expect(resultado.dimensionesIguales).toBe(true);
    expect(resultado.pixelesDistintos).toBe(0);
    expect(resultado.rectangulos).toEqual([]);
    expect(resultado.hayDiferencias).toBe(false);
  });

  it("un píxel distinto da 1 y su rectángulo", () => {
    const resultado = compararPngs(DOS_POR_DOS, png([[A, A], [A, B]]));
    expect(resultado.pixelesDistintos).toBe(1);
    expect(resultado.rectangulos).toEqual([{ x: 1, y: 1, ancho: 1, alto: 1 }]);
    expect(resultado.hayDiferencias).toBe(true);
  });

  it("otro alto cuenta como diferencia", () => {
    const resultado = compararPngs(DOS_POR_DOS, png([[A, A], [A, A], [A, A]]));
    expect(resultado.dimensionesIguales).toBe(false);
    expect(resultado.hayDiferencias).toBe(true);
  });

  it("una máscara deja afuera la zona", () => {
    const despues = png([[A, A], [A, B]]);
    const mascaras = [{ x: 1, y: 1, ancho: 1, alto: 1, porque: "el primer cuadro de un video" }];
    const resultado = compararPngs(DOS_POR_DOS, despues, mascaras);
    expect(resultado.pixelesDistintos).toBe(0);
    expect(resultado.hayDiferencias).toBe(false);
  });

  describe("desde la línea de comandos", () => {
    const carpeta = mkdtempSync(join(tmpdir(), "comparar-capturas-"));
    afterAll(() => rmSync(carpeta, { recursive: true, force: true }));

    function correr(...argumentos: string[]) {
      return spawnSync(process.execPath, [SCRIPT, ...argumentos], { encoding: "utf8" });
    }

    it("sale con 0 sin diferencias y con 1 con diferencias, y escribe la imagen de diferencias", () => {
      const antes = join(carpeta, "antes.png");
      const igual = join(carpeta, "igual.png");
      const distinta = join(carpeta, "distinta.png");
      const diferencias = join(carpeta, "diferencias.png");
      writeFileSync(antes, DOS_POR_DOS);
      writeFileSync(igual, png([[A, A], [A, A]]));
      writeFileSync(distinta, png([[B, A], [A, A]]));

      const sinCambios = correr(antes, igual);
      expect(sinCambios.status).toBe(0);
      expect(sinCambios.stdout).toContain("Píxeles distintos fuera de las máscaras: 0");

      const conCambios = correr(antes, distinta, "--diferencias", diferencias);
      expect(conCambios.status).toBe(1);
      expect(conCambios.stdout).toContain("Píxeles distintos fuera de las máscaras: 1");
      expect(conCambios.stdout).toContain("x=0 y=0 ancho=1 alto=1");
      expect(compararPngs(png([[A, A], [A, A]]), readFileSync(diferencias)).dimensionesIguales).toBe(true);
    });

    it("rechaza una máscara sin su porqué", () => {
      const antes = join(carpeta, "antes.png");
      const mascaras = join(carpeta, "mascaras.json");
      writeFileSync(antes, DOS_POR_DOS);
      writeFileSync(mascaras, JSON.stringify([{ x: 0, y: 0, ancho: 1, alto: 1 }]));
      const resultado = correr(antes, antes, "--mascaras", mascaras);
      expect(resultado.status).toBe(2);
      expect(resultado.stderr).toContain("porque");
    });
  });
});

describe("veredictoDeRuido", () => {
  const p = (v: number): Pixel => [v, v, v, 255];
  /** Una captura de dos píxeles de ancho y dos de alto con estos cuatro valores de gris. */
  const captura = (a: number, b: number, c: number, d: number) => png([[p(a), p(b)], [p(c), p(d)]]);
  const base1 = captura(10, 10, 20, 20);
  const base2 = captura(11, 10, 21, 20);

  it("pasa si una captura de la rama es idéntica a alguna del punto de partida", () => {
    const resultado = veredictoDeRuido([base1, base2], [captura(0, 0, 0, 0), captura(11, 10, 21, 20)]);

    expect(resultado.pasa).toBe(true);
    expect(resultado.ramas[1]?.identicaA).toBe(1);
    expect(resultado.ruido).toEqual({ pixeles: 2, deltaMaximo: 1 });
  });

  it("pasa si no es idéntica pero cada píxel que difiere ya difiere entre las del punto de partida, sin pasar su cambio", () => {
    const resultado = veredictoDeRuido([base1, base2], [captura(10, 10, 21, 20)]);

    expect(resultado.ramas[0]).toMatchObject({ identicaA: null, dentroDelRuido: true, pixelesFueraDelRuido: 0, deltaMaximo: 1 });
    expect(resultado.pasa).toBe(true);
  });

  it("se detiene si cambia un píxel que no cambia entre las del punto de partida", () => {
    const resultado = veredictoDeRuido([base1, base2], [captura(10, 11, 21, 20)]);

    expect(resultado.ramas[0]?.pixelesFueraDelRuido).toBe(2);
    expect(resultado.pasa).toBe(false);
  });

  it("se detiene si un píxel del ruido cambia más de lo que cambia entre las del punto de partida", () => {
    const resultado = veredictoDeRuido([base1, base2], [captura(13, 10, 21, 20)]);

    expect(resultado.ramas[0]).toMatchObject({ dentroDelRuido: false, deltaMaximo: 3 });
    expect(resultado.pasa).toBe(false);
  });

  it("otro tamaño se detiene", () => {
    const resultado = veredictoDeRuido([base1, base2], [png([[p(10), p(10)]])]);

    expect(resultado.pasa).toBe(false);
    expect(resultado.ramas[0]?.motivo).toBe("otro tamaño");
  });

  it("una máscara deja afuera la zona: ni el ruido ni la rama cuentan lo que cae adentro", () => {
    const mascara = [{ x: 0, y: 0, ancho: 1, alto: 2, porque: "la columna de la izquierda cambia sola" }];
    const rama = captura(15, 10, 20, 20);

    expect(veredictoDeRuido([base1, base2], [rama]).pasa).toBe(false);
    const conMascara = veredictoDeRuido([base1, base2], [rama], mascara);

    expect(conMascara.ruido).toEqual({ pixeles: 0, deltaMaximo: 0 });
    expect(conMascara.ramas[0]).toMatchObject({ identicaA: 0, pixelesFueraDelRuido: 0 });
    expect(conMascara.pasa).toBe(true);
  });

  it("una máscara sin su porqué se rechaza", () => {
    expect(() => veredictoDeRuido([base1, base2], [base1], [{ x: 0, y: 0, ancho: 1, alto: 1, porque: " " }])).toThrow(/porque/);
  });

  it("falla si las capturas del punto de partida no tienen el mismo tamaño entre sí: no hay con qué medir el ruido", () => {
    expect(() => veredictoDeRuido([base1, png([[p(10), p(10)]])], [base1])).toThrow(/mismo tamaño/);
  });

  it("pide al menos dos capturas del punto de partida y una de la rama", () => {
    expect(() => veredictoDeRuido([base1], [base1])).toThrow(/al menos 2/);
    expect(() => veredictoDeRuido([base1, base2], [])).toThrow(/al menos 1/);
  });

  it("desde la línea de comandos sale con 0 si pasa y con 1 si se detiene", () => {
    const carpeta = mkdtempSync(join(tmpdir(), "veredicto-"));
    try {
      const guardar = (nombre: string, contenido: Buffer) => {
        const ruta = join(carpeta, nombre);
        writeFileSync(ruta, contenido);
        return ruta;
      };
      const [a, b] = [guardar("a.png", base1), guardar("b.png", base2)];
      const buena = guardar("buena.png", base2);
      const mala = guardar("mala.png", captura(10, 11, 21, 20));

      const pasa = spawnSync(process.execPath, [SCRIPT, "--veredicto", "--bases", a, b, "--ramas", buena], { encoding: "utf8" });
      const sePara = spawnSync(process.execPath, [SCRIPT, "--veredicto", "--bases", a, b, "--ramas", mala], { encoding: "utf8" });

      expect(pasa.status).toBe(0);
      expect(pasa.stdout).toContain("Pasa.");
      expect(sePara.status).toBe(1);
      expect(sePara.stdout).toContain("La tarea se detiene.");
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});
