/**
 * Lo que comparten `armarManifiesto.mjs` y `traer.mjs`: cómo se lee la carpeta del material de lujo (diseño del molde de
 * perfumerías, sección 12) y cómo se comprueba. Sin dependencias: los encabezados de WebP y de MP4 se leen a mano, lo justo para
 * saber el tamaño en píxeles, la duración, el códec, si hay audio y si el índice va adelante (`+faststart`). `ffmpeg` y `cwebp` son
 * herramientas de la computadora de Axs para producir el material; ningún test ni build las pide.
 *
 * La carpeta tiene una subcarpeta por clave de material (`MATERIAL_DE_LUJO_CASA_BENITEZ`):
 *
 * - Una diapositiva de la pasarela: `poster-1440.webp`, `poster-720.webp` y los tres tramos en 1080 y 720
 *   (`entrada-1080.mp4`, `entrada-720.mp4`, `giro-1080.mp4`, `giro-720.mp4`, `salida-1080.mp4`, `salida-720.mp4`).
 * - La secuencia del producto estrella: `poster-1440.webp`, `poster-720.webp`, `grande/001.webp` a `grande/120.webp` (1080) y
 *   `chico/001.webp` a `chico/090.webp` (720).
 *
 * Los presupuestos son los de la sección 12, con 1 KB = 1000 bytes y 1 Mb/s = 1.000.000 bits por segundo.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const KB = 1000;
const MB_POR_SEGUNDO = 1_000_000;

/** Los tramos de la pasarela: cuánto dura cada uno, en segundos. */
export const DURACION_DE_LOS_TRAMOS = {
  entrada: [1.2, 1.6],
  giro: [4, 6],
  salida: [0.8, 1.2],
};

/** Lo más que pesa un segundo de video, por tamaño. */
export const PRESUPUESTO_DEL_VIDEO = { 1080: 2.5 * MB_POR_SEGUNDO, 720: 1.2 * MB_POR_SEGUNDO };

/** Lo más que pesa el póster, por tamaño. */
export const PRESUPUESTO_DEL_POSTER = { 1440: 180 * KB, 720: 70 * KB };

/** La secuencia: cuántos cuadros, de qué lado y cuánto pesa cada uno. */
export const SECUENCIA = {
  grande: { cuadros: 120, lado: 1080, presupuesto: 60 * KB },
  chico: { cuadros: 90, lado: 720, presupuesto: 25 * KB },
};

/** Lo más que baja el producto estrella en el celular: el póster chico y los cuadros chicos. */
export const PRESUPUESTO_DE_LA_SECUENCIA_EN_EL_CELULAR = 2.5 * 1000 * KB;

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
 * índice (`moov`) va antes de los datos (`mdat`), que es lo que deja `+faststart`. Nulo si no es un MP4 que se pueda leer.
 */
export function leerMp4(datos) {
  const raiz = cajas(datos);
  const indice = raiz.findIndex((caja) => caja.tipo === "moov");
  if (raiz[0]?.tipo !== "ftyp" || indice < 0) return null;
  const moov = raiz[indice];
  const mvhd = hija(datos, moov, "mvhd");
  if (mvhd === undefined) return null;
  const version = datos[mvhd.inicio];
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
      ancho: tkhd ? datos.readUInt32BE(tkhd.fin - 8) / 65536 : 0,
      alto: tkhd ? datos.readUInt32BE(tkhd.fin - 4) / 65536 : 0,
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
    indiceAdelante: datosDelVideo < 0 || indice < datosDelVideo,
  };
}

const sumaDe = (datos) => createHash("sha256").update(datos).digest("hex");
const enKb = (bytes) => `${Math.round(bytes / KB)} KB`;

/** Un archivo del material: lo lee, lo suma y devuelve su ruta en el manifiesto, con la versión. */
function leerArchivo(carpeta, ruta, faltas) {
  const completo = join(carpeta, ruta);
  if (!existsSync(completo) || !statSync(completo).isFile()) {
    faltas.push(`${ruta}: falta`);
    return null;
  }
  const datos = readFileSync(completo);
  const suma = sumaDe(datos);
  return { datos, suma, ruta, direccion: `${ruta}?v=${suma.slice(0, LARGO_DE_LA_VERSION)}` };
}

function revisarPoster(carpeta, clave, lado, faltas, archivos) {
  const archivo = leerArchivo(carpeta, `${clave}/poster-${lado}.webp`, faltas);
  if (archivo === null) return null;
  archivos.push(archivo);
  const medidas = leerWebp(archivo.datos);
  if (medidas === null) faltas.push(`${archivo.ruta}: no es un WebP`);
  else if (medidas.ancho !== lado || medidas.alto !== lado) faltas.push(`${archivo.ruta}: mide ${medidas.ancho} × ${medidas.alto} y tiene que medir ${lado} × ${lado}`);
  if (archivo.datos.length > PRESUPUESTO_DEL_POSTER[lado]) faltas.push(`${archivo.ruta}: pesa ${enKb(archivo.datos.length)} y el presupuesto es de ${enKb(PRESUPUESTO_DEL_POSTER[lado])}`);
  return archivo.direccion;
}

function revisarTramo(carpeta, clave, tramo, lado, faltas, archivos) {
  const archivo = leerArchivo(carpeta, `${clave}/${tramo}-${lado}.mp4`, faltas);
  if (archivo === null) return null;
  archivos.push(archivo);
  const video = leerMp4(archivo.datos);
  if (video === null) {
    faltas.push(`${archivo.ruta}: no es un MP4`);
    return archivo.direccion;
  }
  const [minimo, maximo] = DURACION_DE_LOS_TRAMOS[tramo];
  if (video.codec !== "avc1") faltas.push(`${archivo.ruta}: el video tiene que ser H.264 (avc1), y es ${video.codec ?? "ninguno"}`);
  if (video.audio) faltas.push(`${archivo.ruta}: tiene audio, y va sin audio`);
  if (!video.indiceAdelante) faltas.push(`${archivo.ruta}: el índice va al final; codificalo con +faststart`);
  if (video.ancho !== lado || video.alto !== lado) faltas.push(`${archivo.ruta}: mide ${video.ancho} × ${video.alto} y tiene que medir ${lado} × ${lado}`);
  if (video.segundos < minimo || video.segundos > maximo) faltas.push(`${archivo.ruta}: dura ${video.segundos.toFixed(2)} s y tiene que durar de ${minimo} a ${maximo} s`);
  const porSegundo = video.segundos > 0 ? (archivo.datos.length * 8) / video.segundos : Infinity;
  if (porSegundo > PRESUPUESTO_DEL_VIDEO[lado]) {
    faltas.push(`${archivo.ruta}: va a ${(porSegundo / MB_POR_SEGUNDO).toFixed(2)} Mb/s y el presupuesto es de ${PRESUPUESTO_DEL_VIDEO[lado] / MB_POR_SEGUNDO} Mb/s`);
  }
  return archivo.direccion;
}

const ARCHIVOS_DE_LA_PASARELA = ["poster-1440.webp", "poster-720.webp", ...["entrada", "giro", "salida"].flatMap((tramo) => [`${tramo}-1080.mp4`, `${tramo}-720.mp4`])];
const nombreDelCuadro = (numero) => `${String(numero).padStart(3, "0")}.webp`;

/** Lo que hay en una carpeta, sin los archivos ocultos del sistema (`.DS_Store`). */
const contenidoDe = (carpeta) => readdirSync(carpeta, { withFileTypes: true }).filter((entrada) => !entrada.name.startsWith("."));

function revisarPasarela(carpeta, clave, faltas, archivos) {
  for (const entrada of contenidoDe(join(carpeta, clave))) {
    if (!ARCHIVOS_DE_LA_PASARELA.includes(entrada.name)) faltas.push(`${clave}/${entrada.name}: sobra (una diapositiva lleva ${ARCHIVOS_DE_LA_PASARELA.join(", ")})`);
  }
  const tramo = (nombre) => ({ grande: revisarTramo(carpeta, clave, nombre, 1080, faltas, archivos), chico: revisarTramo(carpeta, clave, nombre, 720, faltas, archivos) });
  return {
    tipo: "pasarela",
    poster: { grande: revisarPoster(carpeta, clave, 1440, faltas, archivos), chico: revisarPoster(carpeta, clave, 720, faltas, archivos) },
    entrada: tramo("entrada"),
    giro: tramo("giro"),
    salida: tramo("salida"),
  };
}

function revisarCuadros(carpeta, clave, medida, faltas, archivos) {
  const { cuadros, lado, presupuesto } = SECUENCIA[medida];
  const subcarpeta = join(carpeta, clave, medida);
  const esperados = Array.from({ length: cuadros }, (_, indice) => nombreDelCuadro(indice + 1));
  const hay = existsSync(subcarpeta) ? contenidoDe(subcarpeta).map((entrada) => entrada.name) : [];
  for (const nombre of hay) if (!esperados.includes(nombre)) faltas.push(`${clave}/${medida}/${nombre}: sobra (van ${cuadros} cuadros, de ${esperados[0]} a ${esperados.at(-1)})`);
  if (hay.length !== cuadros) faltas.push(`${clave}/${medida}: tiene ${hay.length} cuadros y tienen que ser ${cuadros}`);
  const direcciones = [];
  let peso = 0;
  for (const nombre of esperados) {
    const archivo = leerArchivo(carpeta, `${clave}/${medida}/${nombre}`, faltas);
    if (archivo === null) continue;
    archivos.push(archivo);
    peso += archivo.datos.length;
    const medidas = leerWebp(archivo.datos);
    if (medidas === null) faltas.push(`${archivo.ruta}: no es un WebP`);
    else if (medidas.ancho !== lado || medidas.alto !== lado) faltas.push(`${archivo.ruta}: mide ${medidas.ancho} × ${medidas.alto} y tiene que medir ${lado} × ${lado}`);
    if (archivo.datos.length > presupuesto) faltas.push(`${archivo.ruta}: pesa ${enKb(archivo.datos.length)} y el presupuesto de un cuadro es de ${enKb(presupuesto)}`);
    direcciones.push(archivo.direccion);
  }
  return { direcciones, peso };
}

function revisarSecuencia(carpeta, clave, faltas, archivos) {
  for (const entrada of contenidoDe(join(carpeta, clave))) {
    const esperado = entrada.isDirectory() ? ["grande", "chico"].includes(entrada.name) : ["poster-1440.webp", "poster-720.webp"].includes(entrada.name);
    if (!esperado) faltas.push(`${clave}/${entrada.name}: sobra (una secuencia lleva poster-1440.webp, poster-720.webp, grande/ y chico/)`);
  }
  const poster = { grande: revisarPoster(carpeta, clave, 1440, faltas, archivos), chico: revisarPoster(carpeta, clave, 720, faltas, archivos) };
  const grande = revisarCuadros(carpeta, clave, "grande", faltas, archivos);
  const chico = revisarCuadros(carpeta, clave, "chico", faltas, archivos);
  const posterChico = archivos.find((archivo) => archivo.ruta === `${clave}/poster-720.webp`);
  const enElCelular = chico.peso + (posterChico?.datos.length ?? 0);
  if (enElCelular > PRESUPUESTO_DE_LA_SECUENCIA_EN_EL_CELULAR) {
    faltas.push(`${clave}: en el celular baja ${enKb(enElCelular)} y el presupuesto es de ${enKb(PRESUPUESTO_DE_LA_SECUENCIA_EN_EL_CELULAR)}`);
  }
  return { tipo: "secuencia", poster, cuadros: { grande: grande.direcciones, chico: chico.direcciones } };
}

/**
 * Revisa la carpeta del material y arma el manifiesto y las sumas. `faltas` lista todo lo que no cumple (vacía si todo está bien).
 * El tipo de cada clave sale de su contenido: con `grande/` o `chico/` es una secuencia; si no, una diapositiva de la pasarela.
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
    const esSecuencia = existsSync(join(carpeta, clave, "grande")) || existsSync(join(carpeta, clave, "chico"));
    manifiesto[clave] = esSecuencia ? revisarSecuencia(carpeta, clave, faltas, archivos) : revisarPasarela(carpeta, clave, faltas, archivos);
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
