import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bitsEnCeroAlComienzo, resolverDesafio, textoDeLaPrueba } from "@axs/cms-client/claves";
import {
  DIFICULTADES_DEL_DESAFIO,
  LARGO_MAXIMO_DEL_DESAFIO,
  MAXIMO_DEL_DESAFIO_MS,
  MINIMO_DEL_DESAFIO_MS,
  dificultadPara,
  emitirDesafio,
  verificarSolucion,
} from "@/altas/dominio/desafio";
import { ETIQUETA_DE_LA_VISTA_PREVIA, ETIQUETA_DEL_DESAFIO, firmarConEtiqueta } from "@/altas/dominio/firma";

const SECRETO = "secreto-de-prueba-con-largo-suficiente";
const EMITIDO = new Date("2027-01-15T12:00:00.000Z");

function despues(milisegundos: number): Date {
  return new Date(EMITIDO.getTime() + milisegundos);
}

/** Cuántos bits en cero tiene al principio el SHA-256 de la prueba, calculado aparte del código que se prueba. */
function bitsDeLaPrueba(desafio: string, solucion: string): number {
  const hash = createHash("sha256").update(`${desafio}:${solucion}`).digest();
  let bits = 0;
  for (const byte of hash) {
    if (byte === 0) {
      bits += 8;
      continue;
    }
    bits += Math.clz32(byte) - 24;
    break;
  }
  return bits;
}

/** La primera solución cuyos bits en cero están en `[desde, hasta)`, buscada con SHA-256 de Node (síncrono, rápido). */
function solucionConBits(desafio: string, desde: number, hasta: number): string {
  for (let numero = 0; numero < 50_000_000; numero++) {
    const bits = bitsDeLaPrueba(desafio, String(numero));
    if (bits >= desde && bits < hasta) return String(numero);
  }
  throw new Error("No apareció una solución del largo pedido.");
}

describe("dificultadPara (DP4, D46)", () => {
  it("da 16 por debajo de 0,5, 18 hasta 0,8 y 20 arriba", () => {
    expect(dificultadPara(0)).toBe(16);
    expect(dificultadPara(0.49)).toBe(16);
    expect(dificultadPara(0.5)).toBe(18);
    expect(dificultadPara(0.79)).toBe(18);
    expect(dificultadPara(0.8)).toBe(20);
    expect(dificultadPara(1)).toBe(20);
    expect(dificultadPara(2)).toBe(20);
  });

  it("un valor que no es un número da la dificultad más alta", () => {
    expect(dificultadPara(Number.NaN)).toBe(20);
  });

  it("las constantes de DP4 son las del diseño", () => {
    expect(DIFICULTADES_DEL_DESAFIO).toEqual([
      { hasta: 0.5, bits: 16 },
      { hasta: 0.8, bits: 18 },
      { hasta: Infinity, bits: 20 },
    ]);
    expect(MINIMO_DEL_DESAFIO_MS).toBe(3_000);
    expect(MAXIMO_DEL_DESAFIO_MS).toBe(2 * 60 * 60_000);
    expect(LARGO_MAXIMO_DEL_DESAFIO).toBe(600);
  });
});

describe("emitirDesafio", () => {
  it("es firmado, de largo razonable y distinto cada vez", () => {
    const uno = emitirDesafio(SECRETO, 16, EMITIDO);
    const otro = emitirDesafio(SECRETO, 16, EMITIDO);
    expect(uno).not.toBe(otro);
    expect(uno.length).toBeLessThan(LARGO_MAXIMO_DEL_DESAFIO);
    expect(uno).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it("con el azar inyectado sale siempre el mismo", () => {
    const azar = (largo: number): Uint8Array => new Uint8Array(largo).fill(7);
    expect(emitirDesafio(SECRETO, 16, EMITIDO, azar)).toBe(emitirDesafio(SECRETO, 16, EMITIDO, azar));
  });

  it("no emite sin secreto ni con una dificultad que no sirve", () => {
    expect(() => emitirDesafio("", 16, EMITIDO)).toThrow();
    for (const dificultad of [0, -1, 1.5, 33, Number.NaN, Infinity]) {
      expect(() => emitirDesafio(SECRETO, dificultad, EMITIDO)).toThrow();
    }
  });
});

describe("verificarSolucion", () => {
  it("una solución de resolverDesafio pasa verificarSolucion, y la huella es el SHA-256 del desafío", async () => {
    const desafio = emitirDesafio(SECRETO, 16, EMITIDO);
    const solucion = await resolverDesafio(desafio, 16);
    const resultado = verificarSolucion(desafio, solucion, SECRETO, despues(5_000));
    expect(resultado).toEqual({ ok: true, huella: createHash("sha256").update(desafio).digest("hex") });
    // El cliente y el servidor cuentan igual.
    expect(bitsDeLaPrueba(desafio, solucion)).toBeGreaterThanOrEqual(16);
  });

  it("una solución de 16 bits no pasa un desafío de 18, y una de 18 sí", () => {
    const desafio = emitirDesafio(SECRETO, 18, EMITIDO);
    const de16 = solucionConBits(desafio, 16, 17);
    expect(verificarSolucion(desafio, de16, SECRETO, despues(5_000))).toEqual({ ok: false });
    const de18 = solucionConBits(desafio, 18, 64);
    expect(verificarSolucion(desafio, de18, SECRETO, despues(5_000))).toMatchObject({ ok: true });
  });

  it("una solución con 15 bits en cero no vale en un desafío de 16, y la de 16 justos sí", () => {
    const desafio = emitirDesafio(SECRETO, 16, EMITIDO);
    const de15 = solucionConBits(desafio, 15, 16);
    expect(verificarSolucion(desafio, de15, SECRETO, despues(5_000))).toEqual({ ok: false });
    const de16 = solucionConBits(desafio, 16, 17);
    expect(verificarSolucion(desafio, de16, SECRETO, despues(5_000))).toMatchObject({ ok: true });
  });

  it("los bits en cero se cuentan también cuando el último byte es parcial (17 bits en un desafío de 17 y no de 18)", () => {
    const desafio = emitirDesafio(SECRETO, 17, EMITIDO);
    const de16 = solucionConBits(desafio, 16, 17);
    const de17 = solucionConBits(desafio, 17, 18);
    expect(verificarSolucion(desafio, de16, SECRETO, despues(5_000))).toEqual({ ok: false });
    expect(verificarSolucion(desafio, de17, SECRETO, despues(5_000))).toMatchObject({ ok: true });
  });

  it("una solución de otro desafío no vale", () => {
    const uno = emitirDesafio(SECRETO, 16, EMITIDO);
    const otro = emitirDesafio(SECRETO, 16, EMITIDO);
    // Una que resuelve `otro` y no resuelve `uno`: la sal de cada desafío entra en el hash.
    let deOtro: string | undefined;
    for (let numero = 0; deOtro === undefined; numero++) {
      if (bitsDeLaPrueba(otro, String(numero)) >= 16 && bitsDeLaPrueba(uno, String(numero)) < 16) deOtro = String(numero);
    }
    expect(verificarSolucion(otro, deOtro, SECRETO, despues(5_000))).toMatchObject({ ok: true });
    expect(verificarSolucion(uno, deOtro, SECRETO, despues(5_000))).toEqual({ ok: false });
  });

  it("a los 2 segundos no vale, a los 3 sí y a las 2 horas sí; a las 2 horas y 1 segundo, no", async () => {
    const desafio = emitirDesafio(SECRETO, 16, EMITIDO);
    const solucion = await resolverDesafio(desafio, 16);
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(0))).toEqual({ ok: false });
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(2_000))).toEqual({ ok: false });
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(MINIMO_DEL_DESAFIO_MS - 1))).toEqual({ ok: false });
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(MINIMO_DEL_DESAFIO_MS))).toMatchObject({ ok: true });
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(MAXIMO_DEL_DESAFIO_MS))).toMatchObject({ ok: true });
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(MAXIMO_DEL_DESAFIO_MS + 1_000))).toEqual({ ok: false });
    expect(verificarSolucion(desafio, solucion, SECRETO, despues(3 * 60 * 60_000))).toEqual({ ok: false });
  });

  it("con otro secreto no vale", async () => {
    const desafio = emitirDesafio(SECRETO, 16, EMITIDO);
    const solucion = await resolverDesafio(desafio, 16);
    expect(verificarSolucion(desafio, solucion, `${SECRETO}-otro`, despues(5_000))).toEqual({ ok: false });
    expect(verificarSolucion(desafio, solucion, "", despues(5_000))).toEqual({ ok: false });
  });

  it("un desafío firmado con la etiqueta de la vista previa no vale", async () => {
    const payload = JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido: EMITIDO.getTime(), bits: 16 });
    const bueno = firmarConEtiqueta(payload, SECRETO, ETIQUETA_DEL_DESAFIO);
    const malo = firmarConEtiqueta(payload, SECRETO, ETIQUETA_DE_LA_VISTA_PREVIA);
    const solucion = await resolverDesafio(bueno, 16);
    expect(verificarSolucion(bueno, solucion, SECRETO, despues(5_000))).toMatchObject({ ok: true });
    const solucionMala = await resolverDesafio(malo, 16);
    expect(verificarSolucion(malo, solucionMala, SECRETO, despues(5_000))).toEqual({ ok: false });
  });

  it("un desafío de más de 600 caracteres no se decodifica", () => {
    const relleno = "x".repeat(700);
    const payload = JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido: EMITIDO.getTime(), bits: 16, relleno });
    const largo = firmarConEtiqueta(payload, SECRETO, ETIQUETA_DEL_DESAFIO);
    expect(largo.length).toBeGreaterThan(LARGO_MAXIMO_DEL_DESAFIO);
    const solucion = solucionConBits(largo, 16, 64);
    expect(verificarSolucion(largo, solucion, SECRETO, despues(5_000))).toEqual({ ok: false });
  });

  it("un desafío con datos que no son los suyos no vale, aunque esté bien firmado", () => {
    // La solución se busca con `node:crypto`, síncrono: son muchos desafíos y `resolverDesafio` ya se probó en los demás tests.
    const solo = (payload: string): { ok: boolean } => {
      const desafio = firmarConEtiqueta(payload, SECRETO, ETIQUETA_DEL_DESAFIO);
      return verificarSolucion(desafio, solucionConBits(desafio, 16, 64), SECRETO, despues(5_000));
    };
    const emitido = EMITIDO.getTime();
    expect(solo(JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido, bits: 16 }))).toMatchObject({ ok: true });
    for (const payload of [
      "no es json",
      "[]",
      "null",
      JSON.stringify({ emitido, bits: 16 }),
      JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido: "ayer", bits: 16 }),
      JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido, bits: "16" }),
      JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido, bits: 0 }),
      JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido, bits: 99 }),
      JSON.stringify({ sal: "AAAAAAAAAAAAAAAAAAAAAA", emitido, bits: 16.5 }),
    ]) {
      expect(solo(payload)).toEqual({ ok: false });
    }
  });

  it("un desafío vale una sola vez: reescribir su firma con otra ortografía no da otro desafío ni otra huella", () => {
    const desafio = emitirDesafio(SECRETO, 16, EMITIDO);
    const solucion = solucionConBits(desafio, 16, 64);
    const original = verificarSolucion(desafio, solucion, SECRETO, despues(5_000));
    expect(original).toMatchObject({ ok: true });
    const [datos, firma] = desafio.split(".") as [string, string];
    const huellas = new Set<string>();
    const bytes = Buffer.from(firma, "base64url");
    const ortografias = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"].filter((letra) =>
      Buffer.from(`${firma.slice(0, -1)}${letra}`, "base64url").equals(bytes),
    );
    expect(ortografias).toHaveLength(4);
    for (const letra of ortografias) {
      const reescrito = `${datos}.${firma.slice(0, -1)}${letra}`;
      // La prueba se calcula sobre el texto del desafío: la búsqueda se rehace para cada ortografía.
      const resultado = verificarSolucion(reescrito, solucionConBits(reescrito, 16, 64), SECRETO, despues(5_000));
      if (resultado.ok) huellas.add(resultado.huella);
    }
    expect(huellas.size).toBe(1);
  });

  it("una solución que no es un número canónico no vale, aunque su hash tenga los bits", () => {
    const desafio = emitirDesafio(SECRETO, 16, EMITIDO);
    const buena = solucionConBits(desafio, 16, 64);
    expect(verificarSolucion(desafio, buena, SECRETO, despues(5_000))).toMatchObject({ ok: true });
    for (const mala of ["", " ", `0${buena}`, `${buena} `, `-${buena}`, `${buena}.0`, `${buena}e0`, "x".repeat(30), "9".repeat(30)]) {
      expect(verificarSolucion(desafio, mala, SECRETO, despues(5_000))).toEqual({ ok: false });
    }
  });

  it("lo que no tiene la forma de un desafío da { ok: false } y nunca lanza", () => {
    for (const desafio of ["", ".", "x.y", "ñ", "a".repeat(1_000), "a.b.c"]) {
      expect(verificarSolucion(desafio, "1", SECRETO, despues(5_000))).toEqual({ ok: false });
    }
    const valido = emitirDesafio(SECRETO, 16, EMITIDO);
    for (const solucion of ["", "ñ", "1".repeat(10_000)]) {
      expect(verificarSolucion(valido, solucion, SECRETO, despues(5_000))).toEqual({ ok: false });
    }
    expect(verificarSolucion(valido, "1", SECRETO, new Date(Number.NaN))).toEqual({ ok: false });
  });

  it("la huella de un desafío es siempre la misma y distinta de la de otro", async () => {
    const uno = emitirDesafio(SECRETO, 16, EMITIDO);
    const otro = emitirDesafio(SECRETO, 16, EMITIDO);
    const resultadoUno = verificarSolucion(uno, await resolverDesafio(uno, 16), SECRETO, despues(5_000));
    const resultadoOtro = verificarSolucion(otro, await resolverDesafio(otro, 16), SECRETO, despues(5_000));
    if (!resultadoUno.ok || !resultadoOtro.ok) throw new Error("Las dos soluciones tenían que valer.");
    expect(resultadoUno.huella).toMatch(/^[0-9a-f]{64}$/);
    expect(resultadoUno.huella).not.toBe(resultadoOtro.huella);
  });
});

describe("el formato de la prueba que comparten el navegador y el servidor", () => {
  it("es el desafío, dos puntos y el número", () => {
    expect(textoDeLaPrueba("abc.def", "42")).toBe("abc.def:42");
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0, 0b0001_0000]))).toBe(11);
  });
});
