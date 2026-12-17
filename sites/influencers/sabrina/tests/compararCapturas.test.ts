import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { compararPngs } from "../pruebas/capturas/compararCapturas.mjs";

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
