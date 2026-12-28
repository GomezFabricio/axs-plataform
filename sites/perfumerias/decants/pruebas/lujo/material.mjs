/**
 * Lo que comparten `armarManifiesto.mjs`, `traer.mjs` y `verificar.mjs`: cómo se lee la carpeta del material de lujo (diseño del
 * sitio de decants, sección 18) y cómo se comprueba. Copiado de `sites/perfumerias/casa-benitez/pruebas/lujo/material.mjs` (D18,
 * D36), con tres cambios: solo la pasarela (la secuencia del producto estrella no la arma este script), las duraciones de los
 * tramos de la tabla de la sección 18 y el cuadro de inicio opcional; después se le sumó el material de giro (DP6 del rediseño de los
 * sitios). Sin dependencias: los encabezados de WebP y de MP4 se leen a
 * mano, lo justo para saber el tamaño en píxeles, la duración, el códec, si hay audio y si el índice va adelante (`+faststart`).
 * `ffmpeg` y `cwebp` son herramientas de la computadora de Axs para producir el material; ningún test ni build las pide.
 *
 * La carpeta tiene una subcarpeta por clave de material, una por botella. Según los nombres de sus archivos, es una diapositiva de la
 * pasarela (frame-sequence por tramos) o un giro (DP6 del rediseño: el bucle de ida y vuelta de un perfume); la clave no dice cuál.
 *
 * Una diapositiva de la pasarela lleva:
 *
 * - `poster-1440.webp` y `poster-720.webp`: el último cuadro del tramo central, el decant con su etiqueta junto a la botella.
 * - `inicio-1440.webp` e `inicio-720.webp`, opcionales y los dos juntos: el primer cuadro de la entrada, la botella sellada. Con ellos,
 *   la pasarela no salta del póster a la botella al arrancar.
 * - los tres tramos en 1080 y 720: `entrada-1080.mp4`, `entrada-720.mp4`, `giro-1080.mp4` (el tramo central), `giro-720.mp4`,
 *   `salida-1080.mp4` y `salida-720.mp4`.
 *
 * Un giro lleva, sin ningún archivo más:
 *
 * - `bucle-1080.mp4`, `bucle-1080.webm`, `bucle-720.mp4` y `bucle-720.webm`: el bucle de ida y vuelta, de 9,5 a 10,5 s y sin audio.
 *   El MP4 es H.264 con `+faststart`; del WebM solo se lee la firma EBML y se pesa, porque el script no lee sus medidas.
 * - `inicio-1080.webp`, `inicio-720.webp`, `final-1080.webp` y `final-720.webp`: el primer cuadro del bucle y el que se ve quieto.
 *
 * Todo lo del giro es de 1080 × 1440 o de 720 × 960 (3:4). Es un giro la subcarpeta que tiene un `bucle-*`, un `final-*` o un
 * `inicio-1080.webp`: son nombres que la pasarela no usa (`inicio-720.webp` sí lo usan las dos, y no decide).
 *
 * Los presupuestos son los de la sección 12 del molde de perfumerías, con 1 KB = 1000 bytes y 1 Mb/s = 1.000.000 bits por
 * segundo, y el cuadro de inicio pesa como un póster. Los cuadros de un giro, por su ancho, como el póster del mismo ancho.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const KB = 1000;
const MB_POR_SEGUNDO = 1_000_000;

/**
 * Los tramos de la pasarela: cuánto dura cada uno, en segundos (tabla de la sección 18 del diseño): la entrada de 0,8 a 1 s, el
 * tramo central (`giro`) hasta 3,6 s y la salida de 0,6 a 1 s. Entrada y tramo central suman 4,6 s o menos, que con el fundido de
 * 400 ms entran en los 5 s de lo que arranca solo (D64 del molde de perfumerías): lo garantizan los dos máximos. El mínimo del tramo
 * central, 1,5 s, es de esta herramienta, no del diseño: evita un archivo cortado.
 */
export const DURACION_DE_LOS_TRAMOS = {
  entrada: [0.8, 1],
  giro: [1.5, 3.6],
  salida: [0.6, 1],
};

/** Lo más que pesa un segundo de video, por tamaño. */
export const PRESUPUESTO_DEL_VIDEO = { 1080: 2.5 * MB_POR_SEGUNDO, 720: 1.2 * MB_POR_SEGUNDO };

/** Lo más que pesa el póster, o un cuadro de un giro, por su ancho (el de 1080 es el del giro: el cuadro más pesado que se midió pesa 79 KB). */
export const PRESUPUESTO_DEL_POSTER = { 1440: 180 * KB, 1080: 180 * KB, 720: 70 * KB };

/** Cuánto dura el bucle de un giro, en segundos: unos 10 s de ida y vuelta (DP6 del rediseño). */
export const DURACION_DEL_BUCLE = [9.5, 10.5];

/**
 * Lo menos que pesa un MP4 del bucle de un giro, por ancho, y un WebM de cualquier tamaño: un piso, el 10 % de lo que pesaría el bucle
 * de 10 s al presupuesto (312 y 150 KB, redondeados), para que un archivo vacío o cortado no pase solo porque el presupuesto es un tope.
 * El WebM no se lee, así que su piso es fijo y más bajo. Ver D17 del rediseño de los sitios (nota de la tarea 13).
 */
export const PESO_MINIMO_DEL_BUCLE = { 1080: 300 * KB, 720: 150 * KB };
export const PESO_MINIMO_DEL_WEBM = 50 * KB;

/** Las medidas de lo que lleva un giro, por ancho: los dos 3:4. */
export const ALTO_DEL_GIRO = { 1080: 1440, 720: 960 };

/** Una clave de material: minúsculas, números y guiones, como el `slug` de un producto. */
const CLAVE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Cuántos caracteres de la suma van en la dirección de cada archivo (`?v=`), así el navegador lo guarda sin miedo a uno viejo. */
const LARGO_DE_LA_VERSION = 12;

/** El tamaño en píxeles de un WebP, o nulo si no lo es. Lee los tres formatos: con pérdida, sin pérdida y extendido. */
export function leerWebp(datos) {
  if (datos.length < 30 || datos.toString("ascii", 0, 4) !== "RIFF" || datos.toString("ascii", 8, 12) !== "WEBP") return null;
  const trozo = datos.toString("ascii", 12, 16);
  if (trozo === "VP8 ") {
    if (datos[23] !== 0x9d || datos[24] !== 0x01 || datos[25] !== 0x2a) return null;
    return { ancho: datos.readUInt16LE(26) & 0x3fff, alto: datos.readUInt16LE(28) & 0x3fff };
  }
  if (trozo === "VP8L") {
    if (datos[20] !== 0x2f) return null;
    const bits = datos.readUInt32LE(21);
    return { ancho: (bits & 0x3fff) + 1, alto: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (trozo === "VP8X") return { ancho: datos.readUIntLE(24, 3) + 1, alto: datos.readUIntLE(27, 3) + 1 };
  return null;
}

/** Las cajas de un MP4 entre `desde` y `hasta`: su tipo, dónde empieza su contenido y dónde termina. */
function cajas(datos, desde = 0, hasta = datos.length) {
  const lista = [];
  for (let posicion = desde; posicion + 8 <= hasta; ) {
    let tamano = datos.readUInt32BE(posicion);
    const tipo = datos.toString("ascii", posicion + 4, posicion + 8);
    let cabecera = 8;
    if (tamano === 1) {
      if (posicion + 16 > hasta) break;
      tamano = Number(datos.readBigUInt64BE(posicion + 8));
      cabecera = 16;
    } else if (tamano === 0) {
      tamano = hasta - posicion;
    }
    if (tamano < cabecera || posicion + tamano > hasta) break;
    lista.push({ tipo, inicio: posicion + cabecera, fin: posicion + tamano });
    posicion += tamano;
  }
  return lista;
}

const hija = (datos, caja, tipo) => cajas(datos, caja.inicio, caja.fin).find((otra) => otra.tipo === tipo);

/**
 * Lo que dice un MP4 de sí mismo: la duración en segundos, el tamaño del video, su códec (`avc1` es H.264), si tiene audio y si el
 * índice (`moov`) va antes de los datos (`mdat`), que es lo que deja `+faststart`. Nulo si no es un MP4 completo que se pueda leer:
 * falla cerrado ante un archivo cortado, así que pide los datos (`mdat`), que las cajas de la raíz cubran el archivo entero, sin un
 * byte de más ni de menos, y que `mvhd` tenga el largo que el formato le da (con menos se saldría del archivo al leerla).
 */
export function leerMp4(datos) {
  const raiz = cajas(datos);
  const indice = raiz.findIndex((caja) => caja.tipo === "moov");
  if (raiz[0]?.tipo !== "ftyp" || indice < 0) return null;
  if (raiz.at(-1).fin !== datos.length || !raiz.some((caja) => caja.tipo === "mdat")) return null;
  const moov = raiz[indice];
  const mvhd = hija(datos, moov, "mvhd");
  if (mvhd === undefined) return null;
  const version = datos[mvhd.inicio];
  if (mvhd.fin - mvhd.inicio < (version === 1 ? 32 : 20)) return null;
  const escala = datos.readUInt32BE(mvhd.inicio + (version === 1 ? 20 : 12));
  const duracion = version === 1 ? Number(datos.readBigUInt64BE(mvhd.inicio + 24)) : datos.readUInt32BE(mvhd.inicio + 16);
  let video = null;
  let audio = false;
  for (const trak of cajas(datos, moov.inicio, moov.fin).filter((caja) => caja.tipo === "trak")) {
    const mdia = hija(datos, trak, "mdia");
    const hdlr = mdia && hija(datos, mdia, "hdlr");
    const manejo = hdlr ? datos.toString("ascii", hdlr.inicio + 8, hdlr.inicio + 12) : null;
    if (manejo === "soun") audio = true;
    if (manejo !== "vide" || video !== null) continue;
    const tkhd = hija(datos, trak, "tkhd");
    const stsd = hija(datos, hija(datos, hija(datos, mdia, "minf") ?? mdia, "stbl") ?? mdia, "stsd");
    const codec = stsd ? datos.toString("ascii", stsd.inicio + 12, stsd.inicio + 16) : null;
    video = {
      ancho: tkhd && tkhd.fin - tkhd.inicio >= 84 ? datos.readUInt32BE(tkhd.fin - 8) / 65536 : 0,
      alto: tkhd && tkhd.fin - tkhd.inicio >= 84 ? datos.readUInt32BE(tkhd.fin - 4) / 65536 : 0,
      codec,
    };
  }
  const datosDelVideo = raiz.findIndex((caja) => caja.tipo === "mdat");
  return {
    segundos: escala > 0 ? duracion / escala : 0,
    ancho: video?.ancho ?? 0,
    alto: video?.alto ?? 0,
    codec: video?.codec ?? null,
    audio,
    indiceAdelante: indice < datosDelVideo,
  };
}

const sumaDe = (datos) => createHash("sha256").update(datos).digest("hex");
/** Los KB de un peso, redondeados hacia arriba para que un archivo que pasó el presupuesto no aparezca igual a él. */
const enKb = (bytes) => `${Math.ceil(bytes / KB)} KB`;
/** Los KB de un presupuesto, que es el número que se escribió. */
const presupuestoEnKb = (bytes) => `${Math.round(bytes / KB)} KB`;
/** Qué decir de un archivo que pesa menos que su piso: el piso es un número escrito, el peso se redondea para abajo para que no parezca igual. */
const pesaMenos = (bytes, piso) => `pesa ${Math.floor(bytes / KB)} KB y tiene que pesar al menos ${presupuestoEnKb(piso)} (un archivo tan liviano está cortado o vacío)`;

/** Un archivo del material: lo lee, lo suma y devuelve su ruta en el manifiesto, con la versión. */
function leerArchivo(carpeta, ruta, faltas, aclaracion = "") {
  const completo = join(carpeta, ruta);
  if (!existsSync(completo) || !statSync(completo).isFile()) {
    faltas.push(`${ruta}: falta${aclaracion}`);
    return null;
  }
  const datos = readFileSync(completo);
  const suma = sumaDe(datos);
  return { datos, suma, ruta, direccion: `${ruta}?v=${suma.slice(0, LARGO_DE_LA_VERSION)}` };
}

/**
 * Una imagen en un tamaño (`poster` o `inicio` de la pasarela; `inicio` o `final` del giro): que esté, sea un WebP del ancho pedido (y
 * del alto, que por omisión es el mismo) y no pase el presupuesto de su ancho.
 */
function revisarImagen(carpeta, clave, nombre, lado, faltas, archivos, aclaracion = "", alto = lado) {
  const archivo = leerArchivo(carpeta, `${clave}/${nombre}-${lado}.webp`, faltas, aclaracion);
  if (archivo === null) return null;
  archivos.push(archivo);
  const medidas = leerWebp(archivo.datos);
  if (medidas === null) faltas.push(`${archivo.ruta}: no es un WebP`);
  else if (medidas.ancho !== lado || medidas.alto !== alto) faltas.push(`${archivo.ruta}: mide ${medidas.ancho} × ${medidas.alto} y tiene que medir ${lado} × ${alto}`);
  if (archivo.datos.length > PRESUPUESTO_DEL_POSTER[lado]) faltas.push(`${archivo.ruta}: pesa ${enKb(archivo.datos.length)} y el presupuesto es de ${presupuestoEnKb(PRESUPUESTO_DEL_POSTER[lado])}`);
  return archivo.direccion;
}

/**
 * Un video MP4 en un tamaño: que esté, sea H.264 sin audio y con `+faststart`, mida lo pedido (el alto por omisión es el ancho), dure lo
 * que pide `duracion` (`[mínimo, máximo]` en segundos) y no pase el presupuesto por segundo. `nombre` es el archivo sin su extensión
 * (`entrada-1080`, `bucle-720`). Devuelve la dirección con la versión, o nulo si el archivo no está.
 */
function revisarVideo(carpeta, clave, nombre, lado, duracion, faltas, archivos, alto = lado, pesoMinimo = 0) {
  const archivo = leerArchivo(carpeta, `${clave}/${nombre}.mp4`, faltas);
  if (archivo === null) return null;
  archivos.push(archivo);
  const video = leerMp4(archivo.datos);
  if (video === null) {
    faltas.push(`${archivo.ruta}: no es un MP4 completo (¿se cortó la copia?)`);
    return archivo.direccion;
  }
  const [minimo, maximo] = duracion;
  if (archivo.datos.length < pesoMinimo) faltas.push(`${archivo.ruta}: ${pesaMenos(archivo.datos.length, pesoMinimo)}`);
  if (video.codec !== "avc1") faltas.push(`${archivo.ruta}: el video tiene que ser H.264 (avc1), y es ${video.codec ?? "ninguno"}`);
  if (video.audio) faltas.push(`${archivo.ruta}: tiene audio, y va sin audio`);
  if (!video.indiceAdelante) faltas.push(`${archivo.ruta}: el índice va al final; codificalo con +faststart`);
  if (video.ancho !== lado || video.alto !== alto) faltas.push(`${archivo.ruta}: mide ${video.ancho} × ${video.alto} y tiene que medir ${lado} × ${alto}`);
  if (video.segundos < minimo || video.segundos > maximo) faltas.push(`${archivo.ruta}: dura ${video.segundos.toFixed(2)} s y tiene que durar de ${minimo} a ${maximo} s`);
  const porSegundo = video.segundos > 0 ? (archivo.datos.length * 8) / video.segundos : Infinity;
  if (porSegundo > PRESUPUESTO_DEL_VIDEO[lado]) {
    faltas.push(`${archivo.ruta}: va a ${(porSegundo / MB_POR_SEGUNDO).toFixed(2)} Mb/s y el presupuesto es de ${PRESUPUESTO_DEL_VIDEO[lado] / MB_POR_SEGUNDO} Mb/s`);
  }
  return archivo.direccion;
}

/** La firma con que empieza todo archivo Matroska, WebM incluido (EBML). */
const FIRMA_EBML = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);

/**
 * Un WebM del bucle de un giro: que esté, tenga la firma EBML y no pese más que el presupuesto de su tamaño durante lo máximo que puede
 * durar el bucle. No lee sus medidas ni su duración: las del MP4 hermano son las que se comprueban.
 */
function revisarWebm(carpeta, clave, nombre, lado, faltas, archivos) {
  const archivo = leerArchivo(carpeta, `${clave}/${nombre}.webm`, faltas);
  if (archivo === null) return null;
  archivos.push(archivo);
  if (!archivo.datos.subarray(0, FIRMA_EBML.length).equals(FIRMA_EBML)) faltas.push(`${archivo.ruta}: no es un WebM (le falta la firma EBML)`);
  if (archivo.datos.length < PESO_MINIMO_DEL_WEBM) faltas.push(`${archivo.ruta}: ${pesaMenos(archivo.datos.length, PESO_MINIMO_DEL_WEBM)}`);
  const maximo = (PRESUPUESTO_DEL_VIDEO[lado] * DURACION_DEL_BUCLE[1]) / 8;
  if (archivo.datos.length > maximo) faltas.push(`${archivo.ruta}: pesa ${enKb(archivo.datos.length)} y el presupuesto es de ${presupuestoEnKb(maximo)}`);
  return archivo.direccion;
}

const revisarTramo = (carpeta, clave, tramo, lado, faltas, archivos) => revisarVideo(carpeta, clave, `${tramo}-${lado}`, lado, DURACION_DE_LOS_TRAMOS[tramo], faltas, archivos);

const ARCHIVOS_DE_LA_PASARELA = [
  "poster-1440.webp",
  "poster-720.webp",
  "inicio-1440.webp",
  "inicio-720.webp",
  ...["entrada", "giro", "salida"].flatMap((tramo) => [`${tramo}-1080.mp4`, `${tramo}-720.mp4`]),
];

/** Lo que hay en una carpeta, sin los archivos ocultos del sistema (`.DS_Store`). */
const contenidoDe = (carpeta) => readdirSync(carpeta, { withFileTypes: true }).filter((entrada) => !entrada.name.startsWith("."));

const SIN_EL_OTRO_TAMANO = " (el cuadro de inicio lleva los dos tamaños o ninguno)";

function revisarPasarela(carpeta, clave, faltas, archivos) {
  const hay = contenidoDe(join(carpeta, clave)).map((entrada) => entrada.name);
  for (const nombre of hay) {
    if (!ARCHIVOS_DE_LA_PASARELA.includes(nombre)) faltas.push(`${clave}/${nombre}: sobra (una diapositiva lleva ${ARCHIVOS_DE_LA_PASARELA.join(", ")})`);
  }
  const tramo = (nombre) => ({ grande: revisarTramo(carpeta, clave, nombre, 1080, faltas, archivos), chico: revisarTramo(carpeta, clave, nombre, 720, faltas, archivos) });
  const material = {
    tipo: "pasarela",
    poster: { grande: revisarImagen(carpeta, clave, "poster", 1440, faltas, archivos), chico: revisarImagen(carpeta, clave, "poster", 720, faltas, archivos) },
  };
  // El cuadro de inicio es opcional, pero con uno de sus dos tamaños el otro tiene que estar.
  if (hay.includes("inicio-1440.webp") || hay.includes("inicio-720.webp")) {
    material.inicio = {
      grande: revisarImagen(carpeta, clave, "inicio", 1440, faltas, archivos, SIN_EL_OTRO_TAMANO),
      chico: revisarImagen(carpeta, clave, "inicio", 720, faltas, archivos, SIN_EL_OTRO_TAMANO),
    };
  }
  return { ...material, entrada: tramo("entrada"), giro: tramo("giro"), salida: tramo("salida") };
}

const ARCHIVOS_DEL_GIRO = [
  ...[1080, 720].flatMap((lado) => [`bucle-${lado}.mp4`, `bucle-${lado}.webm`]),
  ...["inicio", "final"].flatMap((nombre) => [1080, 720].map((lado) => `${nombre}-${lado}.webp`)),
];

/** Si la subcarpeta es un giro y no una diapositiva de la pasarela: tiene un nombre que solo usa el giro (`inicio-720.webp` lo usan los dos). */
const esUnGiro = (hay) => hay.some((nombre) => /^(?:bucle|final)-/.test(nombre) || nombre === "inicio-1080.webp");

/** Si trae un nombre que solo es de la pasarela (los de la pasarela que el giro no usa: todos menos `inicio-720.webp`). */
const tieneNombresDeLaPasarela = (hay) => hay.some((nombre) => ARCHIVOS_DE_LA_PASARELA.includes(nombre) && !ARCHIVOS_DEL_GIRO.includes(nombre));

function revisarGiro(carpeta, clave, faltas, archivos) {
  const hay = contenidoDe(join(carpeta, clave)).map((entrada) => entrada.name);
  for (const nombre of hay) {
    if (!ARCHIVOS_DEL_GIRO.includes(nombre)) faltas.push(`${clave}/${nombre}: sobra (un giro lleva ${ARCHIVOS_DEL_GIRO.join(", ")})`);
  }
  const cuadro = (nombre) => ({
    grande: revisarImagen(carpeta, clave, nombre, 1080, faltas, archivos, "", ALTO_DEL_GIRO[1080]),
    chico: revisarImagen(carpeta, clave, nombre, 720, faltas, archivos, "", ALTO_DEL_GIRO[720]),
  });
  const bucle = (lado) => ({
    mp4: revisarVideo(carpeta, clave, `bucle-${lado}`, lado, DURACION_DEL_BUCLE, faltas, archivos, ALTO_DEL_GIRO[lado], PESO_MINIMO_DEL_BUCLE[lado]),
    webm: revisarWebm(carpeta, clave, `bucle-${lado}`, lado, faltas, archivos),
  });
  return { tipo: "giro", inicio: cuadro("inicio"), final: cuadro("final"), bucle: { grande: bucle(1080), chico: bucle(720) } };
}

/**
 * Revisa la carpeta del material y arma el manifiesto y las sumas. `faltas` lista todo lo que no cumple (vacía si todo está bien).
 * Cada clave es una diapositiva de la pasarela o un giro, según los nombres de sus archivos: la secuencia del producto estrella no la
 * arma este script, así que el producto estrella del sitio queda en su versión estática.
 */
export function revisarCarpeta(carpeta) {
  const faltas = [];
  const archivos = [];
  const manifiesto = {};
  if (!existsSync(carpeta) || !statSync(carpeta).isDirectory()) return { faltas: [`${carpeta}: no es una carpeta`], manifiesto, sumas: [] };
  for (const entrada of contenidoDe(carpeta).sort((uno, otro) => uno.name.localeCompare(otro.name))) {
    if (!entrada.isDirectory()) {
      faltas.push(`${entrada.name}: sobra (cada clave de material va en su carpeta)`);
      continue;
    }
    const clave = entrada.name;
    if (!CLAVE.test(clave)) {
      faltas.push(`${clave}: no es una clave de material (minúsculas, números y guiones)`);
      continue;
    }
    const hay = contenidoDe(join(carpeta, clave)).map((nombre) => nombre.name);
    if (esUnGiro(hay) && tieneNombresDeLaPasarela(hay)) {
      // Una sola falta: no se sabe cuál de las dos es, y una línea por archivo enterraría lo que importa.
      faltas.push(`${clave}: mezcla nombres de pasarela y de giro (una carpeta es una cosa o la otra)`);
      continue;
    }
    manifiesto[clave] = esUnGiro(hay) ? revisarGiro(carpeta, clave, faltas, archivos) : revisarPasarela(carpeta, clave, faltas, archivos);
  }
  if (Object.keys(manifiesto).length === 0 && faltas.length === 0) faltas.push(`${carpeta}: no tiene ninguna clave de material`);
  const sumas = archivos.map(({ suma, ruta }) => ({ suma, ruta })).sort((uno, otro) => uno.ruta.localeCompare(otro.ruta));
  return { faltas, manifiesto, sumas };
}

/** Las sumas en el formato de `sha256sum`: una línea por archivo, `<suma>  <ruta>`. */
export function sumasComoTexto(sumas) {
  return sumas.map(({ suma, ruta }) => `${suma}  ${ruta}\n`).join("");
}

/** Lee `material.sha256`: cada ruta con su suma. Una línea que no tiene esa forma se devuelve aparte. */
export function leerSumas(texto) {
  const sumas = [];
  const malas = [];
  for (const linea of texto.split("\n")) {
    if (linea.trim() === "") continue;
    const coincidencia = /^([0-9a-f]{64}) {2}([^\s].*)$/.exec(linea);
    if (coincidencia === null || coincidencia[2].split("/").some((parte) => parte === ".." || parte === "")) malas.push(linea);
    else sumas.push({ suma: coincidencia[1], ruta: coincidencia[2] });
  }
  return { sumas, malas };
}

/**
 * Compara `public/lujo/` con las sumas: cada archivo de `material.sha256` tiene que estar y tener su suma. Devuelve las faltas y
 * cuántos archivos miró. La usan `verificar.mjs` (antes de cada build) y, con otra carpeta de origen, `traer.mjs`.
 */
export function compararConLasSumas(carpeta, sumas, dondeFalta) {
  const faltas = [];
  for (const { suma, ruta } of sumas) {
    const archivo = join(carpeta, ruta);
    if (!existsSync(archivo)) faltas.push(`${ruta}: falta en ${dondeFalta}`);
    else if (sumaDe(readFileSync(archivo)) !== suma) faltas.push(`${ruta}: tiene otra suma que la del manifiesto`);
  }
  return faltas;
}

export { sumaDe };
