#!/usr/bin/env node
/**
 * Compara dos capturas PNG píxel a píxel, sin tolerancia y sin dependencias.
 *
 *   node compararCapturas.mjs <antes.png> <despues.png> [--mascaras <json>] [--diferencias <salida.png>]
 *
 * Imprime si las dimensiones coinciden, cuántos píxeles difieren fuera de las máscaras y los
 * rectángulos que los encierran. Sale con 0 si no hay diferencias, con 1 si las hay y con 2 si
 * no pudo comparar (argumentos, archivo o máscara inválidos).
 *
 * Una diferencia es otro tamaño de imagen o cualquier píxel con algún canal RGBA distinto. Las
 * máscaras (`[{ "x", "y", "ancho", "alto", "porque" }]`) dejan afuera zonas que difieren también
 * entre dos capturas del mismo código (ruido); cada una dice su porqué.
 *
 * Lee PNG de 8 bits por canal, RGB o RGBA, sin entrelazar: lo que entrega Chromium.
 *
 * Con `--veredicto` decide si una tanda de capturas de la rama cambió algo, midiendo el ruido de la captura
 * de página entera con capturas repetidas del punto de partida (ver `veredictoDeRuido`):
 *
 *   node compararCapturas.mjs --veredicto --bases a.png b.png [c.png ...] --ramas x.png [y.png ...]
 *
 * Sale con 0 si pasa, con 1 si la tarea se detiene y con 2 si no pudo decidir.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { crc32, deflateSync, inflateSync } from "node:zlib";

const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CANALES_POR_TIPO = { 2: 3, 6: 4 };
/** Filas con diferencias separadas por menos que esto se juntan en un mismo rectángulo. */
const SEPARACION_ENTRE_RECTANGULOS = 8;

export class ErrorDeComparacion extends Error {}

/**
 * Decodifica un PNG a píxeles RGBA (un byte por canal, fila por fila).
 * @param {Buffer} buffer
 * @returns {{ ancho: number, alto: number, pixeles: Buffer }}
 */
export function decodificarPng(buffer) {
  if (!buffer.subarray(0, 8).equals(FIRMA_PNG)) throw new ErrorDeComparacion("El archivo no es un PNG.");
  let posicion = 8;
  let cabecera = null;
  const datos = [];
  while (posicion < buffer.length) {
    const largo = buffer.readUInt32BE(posicion);
    const tipo = buffer.toString("latin1", posicion + 4, posicion + 8);
    const contenido = buffer.subarray(posicion + 8, posicion + 8 + largo);
    if (tipo === "IHDR") cabecera = contenido;
    else if (tipo === "IDAT") datos.push(contenido);
    else if (tipo === "IEND") break;
    posicion += 12 + largo;
  }
  if (!cabecera) throw new ErrorDeComparacion("El PNG no tiene cabecera.");
  const ancho = cabecera.readUInt32BE(0);
  const alto = cabecera.readUInt32BE(4);
  const [profundidad, tipoDeColor, , , entrelazado] = cabecera.subarray(8, 13);
  const canales = CANALES_POR_TIPO[tipoDeColor];
  if (profundidad !== 8 || !canales || entrelazado !== 0) {
    throw new ErrorDeComparacion("Solo se leen PNG RGB o RGBA de 8 bits sin entrelazar.");
  }

  const crudo = inflateSync(Buffer.concat(datos));
  const bytesPorFila = ancho * canales;
  const filtrado = Buffer.alloc(alto * bytesPorFila);
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (bytesPorFila + 1)];
    const origen = y * (bytesPorFila + 1) + 1;
    const destino = y * bytesPorFila;
    for (let i = 0; i < bytesPorFila; i++) {
      const valor = crudo[origen + i];
      const izquierda = i >= canales ? filtrado[destino + i - canales] : 0;
      const arriba = y > 0 ? filtrado[destino - bytesPorFila + i] : 0;
      const arribaIzquierda = y > 0 && i >= canales ? filtrado[destino - bytesPorFila + i - canales] : 0;
      filtrado[destino + i] = (valor + predecir(filtro, izquierda, arriba, arribaIzquierda)) & 0xff;
    }
  }

  if (canales === 4) return { ancho, alto, pixeles: filtrado };
  const pixeles = Buffer.alloc(ancho * alto * 4);
  for (let p = 0; p < ancho * alto; p++) {
    pixeles[p * 4] = filtrado[p * 3];
    pixeles[p * 4 + 1] = filtrado[p * 3 + 1];
    pixeles[p * 4 + 2] = filtrado[p * 3 + 2];
    pixeles[p * 4 + 3] = 255;
  }
  return { ancho, alto, pixeles };
}

function predecir(filtro, izquierda, arriba, arribaIzquierda) {
  switch (filtro) {
    case 0:
      return 0;
    case 1:
      return izquierda;
    case 2:
      return arriba;
    case 3:
      return (izquierda + arriba) >> 1;
    case 4: {
      const estimado = izquierda + arriba - arribaIzquierda;
      const a = Math.abs(estimado - izquierda);
      const b = Math.abs(estimado - arriba);
      const c = Math.abs(estimado - arribaIzquierda);
      if (a <= b && a <= c) return izquierda;
      return b <= c ? arriba : arribaIzquierda;
    }
    default:
      throw new ErrorDeComparacion(`Filtro de PNG desconocido: ${filtro}.`);
  }
}

/**
 * Codifica píxeles RGBA como PNG (filtro 0, sin entrelazar).
 * @param {{ ancho: number, alto: number, pixeles: Buffer }} imagen
 * @returns {Buffer}
 */
export function codificarPng({ ancho, alto, pixeles }) {
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera[8] = 8;
  cabecera[9] = 6;
  const crudo = Buffer.alloc(alto * (ancho * 4 + 1));
  for (let y = 0; y < alto; y++) {
    pixeles.copy(crudo, y * (ancho * 4 + 1) + 1, y * ancho * 4, (y + 1) * ancho * 4);
  }
  return Buffer.concat([FIRMA_PNG, trozo("IHDR", cabecera), trozo("IDAT", deflateSync(crudo)), trozo("IEND", Buffer.alloc(0))]);
}

function trozo(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const tipoYDatos = Buffer.concat([Buffer.from(tipo, "latin1"), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tipoYDatos));
  return Buffer.concat([largo, tipoYDatos, crc]);
}

/**
 * Valida la lista de máscaras: cada una con números enteros no negativos y un porqué escrito.
 * @param {unknown} mascaras
 * @returns {{ x: number, y: number, ancho: number, alto: number, porque: string }[]}
 */
export function validarMascaras(mascaras) {
  if (!Array.isArray(mascaras)) throw new ErrorDeComparacion("Las máscaras tienen que ser una lista.");
  return mascaras.map((mascara, i) => {
    for (const campo of ["x", "y", "ancho", "alto"]) {
      if (!Number.isInteger(mascara?.[campo]) || mascara[campo] < 0) {
        throw new ErrorDeComparacion(`La máscara ${i} necesita "${campo}" como entero no negativo.`);
      }
    }
    if (typeof mascara.porque !== "string" || mascara.porque.trim() === "") {
      throw new ErrorDeComparacion(`La máscara ${i} necesita "porque": qué ruido tapa y por qué.`);
    }
    return mascara;
  });
}

function enMascara(mascaras, x, y) {
  return mascaras.some((m) => x >= m.x && x < m.x + m.ancho && y >= m.y && y < m.y + m.alto);
}

/**
 * Compara dos PNG. Con otro tamaño compara la zona común y cuenta como diferencia.
 * @param {Buffer} antes
 * @param {Buffer} despues
 * @param {readonly { x: number, y: number, ancho: number, alto: number, porque: string }[]} [mascaras]
 */
export function compararPngs(antes, despues, mascaras = []) {
  const a = decodificarPng(antes);
  const b = decodificarPng(despues);
  const validas = validarMascaras(mascaras);
  const dimensionesIguales = a.ancho === b.ancho && a.alto === b.alto;
  const ancho = Math.min(a.ancho, b.ancho);
  const alto = Math.min(a.alto, b.alto);

  let pixelesDistintos = 0;
  /** Por fila con diferencias: la menor y la mayor columna. */
  const filas = new Map();
  const distintos = new Uint8Array(ancho * alto);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const ia = (y * a.ancho + x) * 4;
      const ib = (y * b.ancho + x) * 4;
      if (
        a.pixeles[ia] === b.pixeles[ib] &&
        a.pixeles[ia + 1] === b.pixeles[ib + 1] &&
        a.pixeles[ia + 2] === b.pixeles[ib + 2] &&
        a.pixeles[ia + 3] === b.pixeles[ib + 3]
      ) {
        continue;
      }
      if (enMascara(validas, x, y)) continue;
      pixelesDistintos++;
      distintos[y * ancho + x] = 1;
      const fila = filas.get(y);
      if (fila) {
        fila.min = Math.min(fila.min, x);
        fila.max = Math.max(fila.max, x);
      } else {
        filas.set(y, { min: x, max: x });
      }
    }
  }

  const rectangulos = [];
  let actual = null;
  for (const [y, { min, max }] of filas) {
    if (actual && y - actual.yFin <= SEPARACION_ENTRE_RECTANGULOS) {
      actual.xMin = Math.min(actual.xMin, min);
      actual.xMax = Math.max(actual.xMax, max);
      actual.yFin = y;
    } else {
      if (actual) rectangulos.push(actual);
      actual = { xMin: min, xMax: max, yInicio: y, yFin: y };
    }
  }
  if (actual) rectangulos.push(actual);

  return {
    dimensionesIguales,
    dimensiones: { antes: { ancho: a.ancho, alto: a.alto }, despues: { ancho: b.ancho, alto: b.alto } },
    pixelesDistintos,
    rectangulos: rectangulos.map((r) => ({ x: r.xMin, y: r.yInicio, ancho: r.xMax - r.xMin + 1, alto: r.yFin - r.yInicio + 1 })),
    hayDiferencias: !dimensionesIguales || pixelesDistintos > 0,
    imagenDeDiferencias: () => imagenDeDiferencias(b, ancho, alto, distintos),
  };
}

/** Las columnas del RGBA que cuentan para decidir si dos píxeles difieren. */
const CANALES = 4;

/**
 * La diferencia entre dos capturas del mismo tamaño: qué píxeles difieren (fuera de las máscaras) y el mayor
 * cambio de un canal.
 * @param {{ ancho: number, alto: number, pixeles: Buffer }} a
 * @param {{ ancho: number, alto: number, pixeles: Buffer }} b
 * @param {readonly { x: number, y: number, ancho: number, alto: number }[]} mascaras
 */
function diferenciaEntre(a, b, mascaras) {
  const distintos = new Uint8Array(a.ancho * a.alto);
  let pixeles = 0;
  let deltaMaximo = 0;
  for (let y = 0; y < a.alto; y++) {
    for (let x = 0; x < a.ancho; x++) {
      const i = (y * a.ancho + x) * CANALES;
      let delta = 0;
      for (let canal = 0; canal < CANALES; canal++) delta = Math.max(delta, Math.abs(a.pixeles[i + canal] - b.pixeles[i + canal]));
      if (delta === 0 || enMascara(mascaras, x, y)) continue;
      distintos[y * a.ancho + x] = 1;
      pixeles++;
      deltaMaximo = Math.max(deltaMaximo, delta);
    }
  }
  return { distintos, pixeles, deltaMaximo };
}

/**
 * Decide, con el criterio de D80, si la rama cambió algo a la vista: se miden `k >= 2` capturas del punto de
 * partida y `m >= 1` de la rama, todas en una misma sesión y al mismo ancho. Pasa si alguna captura de la rama es
 * idéntica, píxel por píxel, a alguna del punto de partida. Si no, una captura de la rama está dentro del ruido
 * si, contra cada captura del punto de partida, los píxeles que difieren están todos entre los que difieren
 * entre dos capturas del punto de partida y el mayor cambio de un canal no pasa del mayor que se ve entre ellas;
 * pasa si alguna lo está. Otro tamaño, o un píxel fuera del ruido, detiene la tarea. La comparación es siempre
 * contra el punto de partida, nunca contra la tarea anterior.
 * @param {Buffer[]} bases PNG del punto de partida
 * @param {Buffer[]} ramas PNG de la rama
 * @param {readonly { x: number, y: number, ancho: number, alto: number, porque: string }[]} [mascaras]
 */
export function veredictoDeRuido(bases, ramas, mascaras = []) {
  if (bases.length < 2) {
    throw new ErrorDeComparacion("Hacen falta al menos 2 capturas del punto de partida para medir el ruido.");
  }
  if (ramas.length < 1) throw new ErrorDeComparacion("Hace falta al menos 1 captura de la rama.");
  const validas = validarMascaras(mascaras);
  const delPunto = bases.map(decodificarPng);
  const dimensiones = (c) => `${c.ancho}x${c.alto}`;
  if (delPunto.some((c) => dimensiones(c) !== dimensiones(delPunto[0]))) {
    throw new ErrorDeComparacion("Las capturas del punto de partida no tienen el mismo tamaño entre sí: no hay con qué medir el ruido.");
  }
  const ruido = new Uint8Array(delPunto[0].ancho * delPunto[0].alto);
  let deltaDelRuido = 0;
  let pixelesDelRuido = 0;
  for (let i = 0; i < delPunto.length; i++) {
    for (let j = i + 1; j < delPunto.length; j++) {
      const { distintos, deltaMaximo } = diferenciaEntre(delPunto[i], delPunto[j], validas);
      deltaDelRuido = Math.max(deltaDelRuido, deltaMaximo);
      for (let k = 0; k < distintos.length; k++) ruido[k] |= distintos[k];
    }
  }
  for (const marca of ruido) pixelesDelRuido += marca;

  const resultados = ramas.map(decodificarPng).map((rama) => {
    if (dimensiones(rama) !== dimensiones(delPunto[0])) {
      return { identicaA: null, dentroDelRuido: false, pixelesFueraDelRuido: null, deltaMaximo: null, motivo: "otro tamaño" };
    }
    let identicaA = null;
    let fuera = 0;
    let deltaMaximo = 0;
    delPunto.forEach((base, indice) => {
      const diferencia = diferenciaEntre(base, rama, validas);
      if (diferencia.pixeles === 0 && identicaA === null) identicaA = indice;
      deltaMaximo = Math.max(deltaMaximo, diferencia.deltaMaximo);
      for (let k = 0; k < diferencia.distintos.length; k++) if (diferencia.distintos[k] && !ruido[k]) fuera++;
    });
    const dentroDelRuido = fuera === 0 && deltaMaximo <= deltaDelRuido;
    return { identicaA, dentroDelRuido, pixelesFueraDelRuido: fuera, deltaMaximo, motivo: null };
  });
  const pasa = resultados.some((r) => r.identicaA !== null || r.dentroDelRuido);
  return { pasa, ruido: { pixeles: pixelesDelRuido, deltaMaximo: deltaDelRuido }, ramas: resultados };
}

/** La captura de después, apagada, con cada píxel distinto pintado de rojo pleno. */
function imagenDeDiferencias(despues, ancho, alto, distintos) {
  const pixeles = Buffer.alloc(ancho * alto * 4);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = (y * ancho + x) * 4;
      const j = (y * despues.ancho + x) * 4;
      if (distintos[y * ancho + x]) {
        pixeles[i] = 255;
        pixeles[i + 1] = 0;
        pixeles[i + 2] = 0;
      } else {
        const gris = Math.round((despues.pixeles[j] + despues.pixeles[j + 1] + despues.pixeles[j + 2]) / 3);
        const apagado = 200 + Math.round(gris * 0.2);
        pixeles[i] = apagado;
        pixeles[i + 1] = apagado;
        pixeles[i + 2] = apagado;
      }
      pixeles[i + 3] = 255;
    }
  }
  return codificarPng({ ancho, alto, pixeles });
}

function leerArgumentos(argumentos) {
  const posicionales = [];
  const opciones = {};
  for (let i = 0; i < argumentos.length; i++) {
    const argumento = argumentos[i];
    if (argumento === "--mascaras" || argumento === "--diferencias") {
      const valor = argumentos[++i];
      if (!valor) throw new ErrorDeComparacion(`Falta el archivo después de ${argumento}.`);
      opciones[argumento.slice(2)] = valor;
    } else if (argumento.startsWith("--")) {
      throw new ErrorDeComparacion(`Opción desconocida: ${argumento}.`);
    } else {
      posicionales.push(argumento);
    }
  }
  if (posicionales.length !== 2) {
    throw new ErrorDeComparacion(
      "Uso: node compararCapturas.mjs <antes.png> <despues.png> [--mascaras <json>] [--diferencias <salida.png>]",
    );
  }
  return { antes: posicionales[0], despues: posicionales[1], ...opciones };
}

function veredicto(argumentos) {
  const grupos = { "--bases": [], "--ramas": [] };
  const mascaras = [];
  let grupo = null;
  for (let i = 0; i < argumentos.length; i++) {
    const argumento = argumentos[i];
    if (argumento === "--veredicto") continue;
    if (argumento === "--mascaras") {
      const valor = argumentos[++i];
      if (!valor) throw new ErrorDeComparacion("Falta el archivo después de --mascaras.");
      mascaras.push(...JSON.parse(readFileSync(valor, "utf8")));
    } else if (argumento in grupos) {
      grupo = argumento;
    } else if (argumento.startsWith("--") || grupo === null) {
      throw new ErrorDeComparacion("Uso: node compararCapturas.mjs --veredicto --bases a.png b.png [...] --ramas x.png [...]");
    } else {
      grupos[grupo].push(argumento);
    }
  }
  const resultado = veredictoDeRuido(grupos["--bases"].map((r) => readFileSync(r)), grupos["--ramas"].map((r) => readFileSync(r)), mascaras);
  console.log(`Ruido entre las capturas del punto de partida: ${resultado.ruido.pixeles} píxeles, cambio máximo de un canal ${resultado.ruido.deltaMaximo}`);
  resultado.ramas.forEach((rama, i) => {
    const parte = rama.motivo
      ? rama.motivo
      : rama.identicaA !== null
        ? `idéntica a la captura ${rama.identicaA + 1} del punto de partida`
        : `${rama.pixelesFueraDelRuido} píxeles fuera del ruido, cambio máximo ${rama.deltaMaximo}${rama.dentroDelRuido ? " (dentro del ruido)" : ""}`;
    console.log(`Captura ${i + 1} de la rama: ${parte}`);
  });
  console.log(resultado.pasa ? "Pasa." : "La tarea se detiene.");
  return resultado.pasa ? 0 : 1;
}

function principal(argumentos) {
  try {
    if (argumentos.includes("--veredicto")) return veredicto(argumentos);
    const opciones = leerArgumentos(argumentos);
    const mascaras = opciones.mascaras ? JSON.parse(readFileSync(opciones.mascaras, "utf8")) : [];
    const resultado = compararPngs(readFileSync(opciones.antes), readFileSync(opciones.despues), mascaras);
    const { antes, despues } = resultado.dimensiones;
    console.log(
      resultado.dimensionesIguales
        ? `Dimensiones: iguales (${antes.ancho}x${antes.alto})`
        : `Dimensiones: distintas (${antes.ancho}x${antes.alto} contra ${despues.ancho}x${despues.alto})`,
    );
    console.log(`Píxeles distintos fuera de las máscaras: ${resultado.pixelesDistintos}`);
    for (const r of resultado.rectangulos) console.log(`  x=${r.x} y=${r.y} ancho=${r.ancho} alto=${r.alto}`);
    if (opciones.diferencias) {
      writeFileSync(opciones.diferencias, resultado.imagenDeDiferencias());
      console.log(`Imagen de diferencias: ${opciones.diferencias}`);
    }
    return resultado.hayDiferencias ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = principal(process.argv.slice(2));
}
