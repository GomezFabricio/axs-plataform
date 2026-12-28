import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ErrorDeDescifrado, cifrar, claveDeCifrado, descifrar } from "@/cobros/credenciales/cifrado";

/**
 * El cifrado de las credenciales y la lectura de la cuenta del token, vistos desde afuera (tarea 25): las pruebas de la verificación
 * independiente, guardadas como tests de regresión. Todo cifrado alterado, otra clave, el dato autenticado de la otra credencial y una clave
 * del entorno que no es la canónica de 32 bytes se rechazan; solo un 200 con un id entero positivo da una cuenta.
 */

const TOKEN = "APP_USR-7781230045519902-031012-4f0e8d2c6b1a9e7d3c5b8a0f2e4d6c81-301557390";

function voltearUnBit(parteBase64url: string, indice = 0): string {
  const bytes = Buffer.from(parteBase64url, "base64url");
  bytes[indice] = bytes[indice]! ^ 0x01;
  return bytes.toString("base64url");
}

describe("el cifrado de las credenciales, alterado", () => {
  const clave = randomBytes(32);
  const entorno = (texto: string) => ({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: texto });

  it("ciphertext, tag e IV alterados se rechazan con ErrorDeDescifrado sin el valor", () => {
    const cifrado = cifrar(TOKEN, clave, "accessToken");
    const [v, iv, tag, datos] = cifrado.split(".") as [string, string, string, string];
    for (const alterado of [
      [v, voltearUnBit(iv), tag, datos].join("."),
      [v, iv, voltearUnBit(tag), datos].join("."),
      [v, iv, tag, voltearUnBit(datos)].join("."),
      [v, iv, tag, voltearUnBit(datos, 10)].join("."),
      [v, iv, tag.slice(0, -2), datos].join("."),
      [v, iv, tag, datos.slice(0, -1)].join("."),
      ["v2", iv, tag, datos].join("."),
      [v, iv, tag, datos, ""].join("."),
      `${cifrado}=`,
      [v, iv, `${tag}==`, datos].join("."),
    ]) {
      let error: unknown;
      try {
        descifrar(alterado, clave, "accessToken");
      } catch (e) {
        error = e;
      }
      expect(error, alterado).toBeInstanceOf(ErrorDeDescifrado);
      expect(String((error as Error).message) + String((error as Error).stack)).not.toContain(TOKEN);
    }
  });

  it("otra clave, o el AAD de la otra credencial, se rechazan", () => {
    const cifrado = cifrar(TOKEN, clave, "accessToken");
    expect(() => descifrar(cifrado, randomBytes(32), "accessToken")).toThrow(ErrorDeDescifrado);
    expect(() => descifrar(cifrado, clave, "secretoDeAvisos")).toThrow(ErrorDeDescifrado);
    expect(() => descifrar(cifrado, randomBytes(31), "accessToken")).toThrow(ErrorDeDescifrado);
    expect(() => cifrar(TOKEN, randomBytes(31), "accessToken")).toThrow(RangeError);
    expect(() => cifrar(TOKEN, randomBytes(33), "accessToken")).toThrow(RangeError);
    expect(descifrar(cifrado, clave, "accessToken")).toBe(TOKEN);
  });

  it("dos cifrados del mismo valor son distintos y el IV tiene 12 bytes, la etiqueta 16", () => {
    const a = cifrar(TOKEN, clave, "accessToken");
    const b = cifrar(TOKEN, clave, "accessToken");
    expect(a).not.toBe(b);
    const [, iv, tag] = a.split(".") as [string, string, string];
    expect(Buffer.from(iv, "base64url")).toHaveLength(12);
    expect(Buffer.from(tag, "base64url")).toHaveLength(16);
    expect(a).not.toContain(TOKEN);
  });

  it("la clave del entorno: 32 bytes canónicos valen; 31, 33, no canónica, base64url, con espacios internos o vacía, no", () => {
    const buena = randomBytes(32).toString("base64");
    expect(claveDeCifrado(entorno(buena))?.toString("base64")).toBe(buena);
    expect(claveDeCifrado(entorno(` ${buena} `))?.toString("base64")).toBe(buena);
    expect(claveDeCifrado(entorno(randomBytes(31).toString("base64")))).toBeNull();
    expect(claveDeCifrado(entorno(randomBytes(33).toString("base64")))).toBeNull();
    expect(claveDeCifrado(entorno(""))).toBeNull();
    expect(claveDeCifrado({})).toBeNull();
    // No canónica: el último carácter antes del relleno con bits sobrantes distintos de cero.
    const sinRelleno = buena.replace(/=+$/, "");
    const ultimo = sinRelleno.at(-1)!;
    const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const otro = alfabeto[(alfabeto.indexOf(ultimo) ^ 1) % 64]!;
    const noCanonica = `${sinRelleno.slice(0, -1)}${otro}=`;
    expect(Buffer.from(noCanonica, "base64").equals(Buffer.from(buena, "base64"))).toBe(true);
    expect(claveDeCifrado(entorno(noCanonica))).toBeNull();
    expect(claveDeCifrado(entorno(sinRelleno))).toBeNull();
    expect(claveDeCifrado(entorno(`${buena}=`))).toBeNull();
    let url = "";
    while (!/[-_]/.test(url)) url = randomBytes(32).toString("base64url");
    expect(claveDeCifrado(entorno(url))).toBeNull();
    expect(claveDeCifrado(entorno(`${buena.slice(0, 10)} ${buena.slice(10)}`))).toBeNull();
  });
});

describe("la cuenta que da la prueba del token (regla 6)", () => {
  it("solo un 200 con un id entero positivo da cuenta; lo demás, null", async () => {
    const { cuentaDelToken } = await import("@/cobros/credenciales/credenciales");
    const con = (estado: number, cuerpo: string) => (async () => new Response(cuerpo, { status: estado })) as typeof fetch;
    const casos: [number, string, string | null][] = [
      [200, '{"id":123}', "123"],
      [200, '{"id":"00123"}', "123"],
      [200, "{}", null],
      [200, '{"id":0}', null],
      [200, '{"id":-5}', null],
      [200, '{"id":1.5}', null],
      [200, '{"id":"abc"}', null],
      [200, '{"id":99999999999999999999}', null],
      [200, "no es json", null],
      [201, '{"id":123}', null],
      [204, "", null],
      [302, '{"id":123}', null],
    ];
    for (const [estado, cuerpo, esperado] of casos) {
      expect(await cuentaDelToken("TEST-123456789012", con(estado, cuerpo)), `${estado} ${cuerpo}`).toBe(esperado);
    }
  });
});
