import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Material de lujo de prueba para los tests de `armarManifiesto.mjs` y `traer.mjs`: archivos que tienen solo los encabezados que lee
 * `material.mjs` (el tamaño de un WebP; la duración, el tamaño, el códec, el audio y el orden de las cajas de un MP4), con el peso
 * que pida cada test. No son imágenes ni videos que se puedan ver: el script no decodifica nada.
 */

/** Un WebP extendido (`VP8X`) del tamaño pedido, relleno hasta pesar `bytes`. */
export function webp(lado: number, bytes = 2000): Buffer {
  const cabecera = Buffer.alloc(30);
  cabecera.write("RIFF", 0, "ascii");
  cabecera.writeUInt32LE(Math.max(bytes, 30) - 8, 4);
  cabecera.write("WEBP", 8, "ascii");
  cabecera.write("VP8X", 12, "ascii");
  cabecera.writeUInt32LE(10, 16);
  cabecera.writeUIntLE(lado - 1, 24, 3);
  cabecera.writeUIntLE(lado - 1, 27, 3);
  return Buffer.concat([cabecera, Buffer.alloc(Math.max(0, bytes - cabecera.length), 7)]);
}

function caja(tipo: string, ...contenido: Buffer[]): Buffer {
  const cuerpo = Buffer.concat(contenido);
  const cabecera = Buffer.alloc(8);
  cabecera.writeUInt32BE(cuerpo.length + 8, 0);
  cabecera.write(tipo, 4, "ascii");
  return Buffer.concat([cabecera, cuerpo]);
}

function pista(manejo: "vide" | "soun", lado: number, codec: string): Buffer {
  const tkhd = Buffer.alloc(84);
  tkhd.writeUInt32BE(lado * 65536, 76);
  tkhd.writeUInt32BE(lado * 65536, 80);
  const hdlr = Buffer.alloc(24);
  hdlr.write(manejo, 8, "ascii");
  const stsd = Buffer.concat([Buffer.from([0, 0, 0, 0, 0, 0, 0, 1]), caja(codec, Buffer.alloc(78))]);
  return caja("trak", caja("tkhd", tkhd), caja("mdia", caja("hdlr", hdlr), caja("minf", caja("stbl", caja("stsd", stsd)))));
}

export interface OpcionesDelVideo {
  segundos?: number;
  bytes?: number;
  codec?: string;
  audio?: boolean;
  /** Con el índice (`moov`) antes de los datos, como lo deja `+faststart`. */
  indiceAdelante?: boolean;
}

/** Un MP4 cuadrado del lado pedido, con lo que pidan las opciones, relleno hasta pesar `bytes`. */
export function mp4(lado: number, { segundos = 1.4, bytes = 20_000, codec = "avc1", audio = false, indiceAdelante = true }: OpcionesDelVideo = {}): Buffer {
  const ftyp = caja("ftyp", Buffer.from("isom\0\0\x02\0isomavc1", "binary"));
  const mvhd = Buffer.alloc(100);
  mvhd.writeUInt32BE(1000, 12);
  mvhd.writeUInt32BE(Math.round(segundos * 1000), 16);
  const moov = caja("moov", caja("mvhd", mvhd), pista("vide", lado, codec), ...(audio ? [pista("soun", 0, "mp4a")] : []));
  const relleno = Math.max(0, bytes - ftyp.length - moov.length - 8);
  const mdat = caja("mdat", Buffer.alloc(relleno, 1));
  return Buffer.concat(indiceAdelante ? [ftyp, moov, mdat] : [ftyp, mdat, moov]);
}

/** Los tramos de una diapositiva de la pasarela, con duraciones que cumplen. */
export const TRAMOS = { entrada: 1.4, giro: 5, salida: 1 } as const;

/** Escribe una diapositiva de la pasarela que cumple todo en `<carpeta>/<clave>/`. */
export function escribirDiapositiva(carpeta: string, clave: string): void {
  const destino = join(carpeta, clave);
  mkdirSync(destino, { recursive: true });
  writeFileSync(join(destino, "poster-1440.webp"), webp(1440, 120_000));
  writeFileSync(join(destino, "poster-720.webp"), webp(720, 50_000));
  for (const [tramo, segundos] of Object.entries(TRAMOS)) {
    writeFileSync(join(destino, `${tramo}-1080.mp4`), mp4(1080, { segundos, bytes: Math.round((segundos * 2_000_000) / 8) }));
    writeFileSync(join(destino, `${tramo}-720.mp4`), mp4(720, { segundos, bytes: Math.round((segundos * 1_000_000) / 8) }));
  }
}

/** Escribe una secuencia del producto estrella que cumple todo en `<carpeta>/<clave>/`: 120 cuadros grandes y 90 chicos. */
export function escribirSecuencia(carpeta: string, clave: string): void {
  const destino = join(carpeta, clave);
  for (const medida of ["grande", "chico"]) mkdirSync(join(destino, medida), { recursive: true });
  writeFileSync(join(destino, "poster-1440.webp"), webp(1440, 120_000));
  writeFileSync(join(destino, "poster-720.webp"), webp(720, 50_000));
  for (let numero = 1; numero <= 120; numero += 1) writeFileSync(join(destino, "grande", `${String(numero).padStart(3, "0")}.webp`), webp(1080, 40_000));
  for (let numero = 1; numero <= 90; numero += 1) writeFileSync(join(destino, "chico", `${String(numero).padStart(3, "0")}.webp`), webp(720, 20_000));
}

/** Una carpeta temporal fuera del repo. */
export function carpetaTemporal(prefijo: string): string {
  return mkdtempSync(join(tmpdir(), `casa-benitez-${prefijo}-`));
}
