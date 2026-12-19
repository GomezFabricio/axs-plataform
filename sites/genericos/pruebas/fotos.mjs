// Genera las seis fotos de prueba del muestrario y de los sitios de muestra (DP8): degradés suaves en tonos neutros, sin
// personas, de 800 x 1000 px (4:5, el formato de un retrato), en `public/muestrario/foto-1.png` a `foto-6.png`. Sirven para
// medir el diseño y nunca se publican (diseño, sección 13). Se generan una vez y se commitean; volver a correrlo da los mismos
// bytes. Sin dependencias: el PNG se arma a mano con `node:zlib`.
//
//   node sites/genericos/pruebas/fotos.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ANCHO = 800;
const ALTO = 1000;
const CARPETA = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "muestrario");

// Arriba y abajo de cada degradé, en RGB: piedra, arena, niebla, salvia, barro y humo. Tonos apagados que no compiten con
// ninguna paleta del molde.
const DEGRADES = [
  [[214, 208, 200], [150, 141, 131]],
  [[226, 217, 201], [170, 155, 133]],
  [[205, 211, 214], [128, 138, 145]],
  [[207, 212, 199], [139, 149, 131]],
  [[219, 203, 192], [158, 134, 120]],
  [[200, 199, 203], [118, 116, 124]],
];

const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(datos) {
  let c = 0xffffffff;
  for (const byte of datos) c = TABLA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function bloque(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const tipoYDatos = Buffer.concat([Buffer.from(tipo, "ascii"), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tipoYDatos));
  return Buffer.concat([largo, tipoYDatos, crc]);
}

/** Un PNG RGB de un degradé vertical: cada fila de un solo color, así comprime a pocos KB. */
function png([arriba, abajo]) {
  const fila = 1 + ANCHO * 3;
  const crudo = Buffer.alloc(fila * ALTO);
  for (let y = 0; y < ALTO; y++) {
    const t = y / (ALTO - 1);
    // Filtro «Sub» (1): el primer píxel va entero y los demás como diferencia con el de la izquierda (cero).
    crudo[y * fila] = 1;
    for (let canal = 0; canal < 3; canal++) crudo[y * fila + 1 + canal] = Math.round(arriba[canal] + (abajo[canal] - arriba[canal]) * t);
  }
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ANCHO, 0);
  cabecera.writeUInt32BE(ALTO, 4);
  cabecera.writeUInt8(8, 8); // bits por canal
  cabecera.writeUInt8(2, 9); // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque("IHDR", cabecera),
    bloque("IDAT", deflateSync(crudo, { level: 9 })),
    bloque("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync(CARPETA, { recursive: true });
DEGRADES.forEach((degrade, i) => {
  const archivo = join(CARPETA, `foto-${i + 1}.png`);
  const bytes = png(degrade);
  writeFileSync(archivo, bytes);
  console.log(`${archivo}: ${bytes.length} bytes`);
});
