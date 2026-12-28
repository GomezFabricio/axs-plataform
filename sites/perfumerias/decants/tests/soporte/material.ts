import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Material de lujo de prueba para los tests de `armarManifiesto.mjs` y `traer.mjs`: archivos que tienen solo los encabezados que lee
 * `material.mjs` (el tamaño de un WebP; la duración, el tamaño, el códec, el audio y el orden de las cajas de un MP4; la firma de un WebM), con el peso
 * que pida cada test. No son imágenes ni videos que se puedan ver: el script no decodifica nada.
 */

/** Un WebP extendido (`VP8X`) del ancho pedido (y del alto, que por omisión es el mismo), relleno hasta pesar `bytes`. */
export function webp(lado: number, bytes = 2000, alto = lado): Buffer {
  const cabecera = Buffer.alloc(30);
  cabecera.write("RIFF", 0, "ascii");
  cabecera.writeUInt32LE(Math.max(bytes, 30) - 8, 4);
  cabecera.write("WEBP", 8, "ascii");
  cabecera.write("VP8X", 12, "ascii");
  cabecera.writeUInt32LE(10, 16);
  cabecera.writeUIntLE(lado - 1, 24, 3);
  cabecera.writeUIntLE(alto - 1, 27, 3);
  return Buffer.concat([cabecera, Buffer.alloc(Math.max(0, bytes - cabecera.length), 7)]);
}

function caja(tipo: string, ...contenido: Buffer[]): Buffer {
  const cuerpo = Buffer.concat(contenido);
  const cabecera = Buffer.alloc(8);
  cabecera.writeUInt32BE(cuerpo.length + 8, 0);
  cabecera.write(tipo, 4, "ascii");
  return Buffer.concat([cabecera, cuerpo]);
}

function pista(manejo: "vide" | "soun", ancho: number, alto: number, codec: string): Buffer {
  const tkhd = Buffer.alloc(84);
  tkhd.writeUInt32BE(ancho * 65536, 76);
  tkhd.writeUInt32BE(alto * 65536, 80);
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
  /** El alto del video; por omisión, el mismo que el ancho. */
  alto?: number;
  /** Sin la caja de datos (`mdat`): lo que queda de un archivo al que solo le llegó el encabezado. */
  sinDatos?: boolean;
  /** Con una caja `mvhd` más corta de lo que dice el formato. */
  mvhdCorto?: boolean;
}

/** Un MP4 del ancho pedido (cuadrado, o del `alto` que pida), con lo que pidan las opciones, relleno hasta pesar `bytes`. */
export function mp4(lado: number, { segundos = 0.9, bytes = 20_000, codec = "avc1", audio = false, indiceAdelante = true, alto = lado, sinDatos = false, mvhdCorto = false }: OpcionesDelVideo = {}): Buffer {
  const ftyp = caja("ftyp", Buffer.from("isom\0\0\x02\0isomavc1", "binary"));
  const mvhd = Buffer.alloc(100);
  mvhd.writeUInt32BE(1000, 12);
  mvhd.writeUInt32BE(Math.round(segundos * 1000), 16);
  const moov = caja("moov", caja("mvhd", mvhdCorto ? mvhd.subarray(0, 8) : mvhd), pista("vide", lado, alto, codec), ...(audio ? [pista("soun", 0, 0, "mp4a")] : []));
  const relleno = Math.max(0, bytes - ftyp.length - moov.length - 8);
  const mdat = caja("mdat", Buffer.alloc(relleno, 1));
  if (sinDatos) return Buffer.concat([ftyp, moov]);
  return Buffer.concat(indiceAdelante ? [ftyp, moov, mdat] : [ftyp, mdat, moov]);
}

/** Los tramos de una diapositiva de la pasarela, con duraciones que cumplen la tabla de la sección 18 del diseño (entrada, tramo central y salida). */
export const TRAMOS = { entrada: 0.9, giro: 3.2, salida: 0.8 } as const;

/**
 * Escribe una diapositiva de la pasarela que cumple todo en `<carpeta>/<clave>/`. Con `conInicio`, suma el cuadro de inicio opcional
 * (`inicio-1440.webp` e `inicio-720.webp`), con el mismo peso que el póster.
 */
export function escribirDiapositiva(carpeta: string, clave: string, { conInicio = false }: { conInicio?: boolean } = {}): void {
  const destino = join(carpeta, clave);
  mkdirSync(destino, { recursive: true });
  writeFileSync(join(destino, "poster-1440.webp"), webp(1440, 120_000));
  writeFileSync(join(destino, "poster-720.webp"), webp(720, 50_000));
  if (conInicio) {
    writeFileSync(join(destino, "inicio-1440.webp"), webp(1440, 110_000));
    writeFileSync(join(destino, "inicio-720.webp"), webp(720, 45_000));
  }
  for (const [tramo, segundos] of Object.entries(TRAMOS)) {
    writeFileSync(join(destino, `${tramo}-1080.mp4`), mp4(1080, { segundos, bytes: Math.round((segundos * 2_000_000) / 8) }));
    writeFileSync(join(destino, `${tramo}-720.mp4`), mp4(720, { segundos, bytes: Math.round((segundos * 1_000_000) / 8) }));
  }
}

/** Un WebM de prueba: la firma EBML con que empieza todo Matroska y relleno hasta pesar `bytes`. El script no lee más que eso. */
export function webm(bytes = 100_000, { firma = true }: { firma?: boolean } = {}): Buffer {
  const cabecera = firma ? Buffer.from([0x1a, 0x45, 0xdf, 0xa3]) : Buffer.from("not-ebml");
  return Buffer.concat([cabecera, Buffer.alloc(Math.max(0, bytes - cabecera.length), 9)]);
}

/** Cuánto dura el bucle de un giro de prueba, en segundos: entra en los 9,5 a 10,5 s que pide el material. */
export const SEGUNDOS_DEL_GIRO = 10;

/**
 * Escribe un giro que cumple todo en `<carpeta>/<clave>/` (DP6 del rediseño): los dos cuadros quietos y el bucle en dos tamaños y dos
 * formatos, de 1080 × 1440 y 720 × 960, con el peso mínimo que haga falta (nada de esto se puede ver).
 */
export function escribirGiro(carpeta: string, clave: string): void {
  const destino = join(carpeta, clave);
  mkdirSync(destino, { recursive: true });
  for (const [nombre, bytes1080, bytes720] of [["inicio", 120_000, 50_000], ["final", 110_000, 45_000]] as const) {
    writeFileSync(join(destino, `${nombre}-1080.webp`), webp(1080, bytes1080, 1440));
    writeFileSync(join(destino, `${nombre}-720.webp`), webp(720, bytes720, 960));
  }
  writeFileSync(join(destino, "bucle-1080.mp4"), mp4(1080, { segundos: SEGUNDOS_DEL_GIRO, bytes: 400_000, alto: 1440 }));
  writeFileSync(join(destino, "bucle-720.mp4"), mp4(720, { segundos: SEGUNDOS_DEL_GIRO, bytes: 200_000, alto: 960 }));
  writeFileSync(join(destino, "bucle-1080.webm"), webm(300_000));
  writeFileSync(join(destino, "bucle-720.webm"), webm(150_000));
}

/** Una carpeta temporal fuera del repo. */
export function carpetaTemporal(prefijo: string): string {
  return mkdtempSync(join(tmpdir(), `decants-${prefijo}-`));
}
