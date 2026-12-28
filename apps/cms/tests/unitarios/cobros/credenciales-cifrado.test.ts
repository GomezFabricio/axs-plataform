import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  ErrorDeDescifrado,
  MENSAJE_SIN_CLAVE_DE_CIFRADO,
  claveDeCifrado,
  cifrar,
  descifrar,
} from "@/cobros/credenciales/cifrado";

/**
 * El cifrado de las credenciales de Mercado Pago de Axs (D92, regla 1): AES-256-GCM, un IV de 12 bytes al azar por valor y la etiqueta
 * de autenticación guardada con el cifrado. La clave sale de `CLAVE_DE_CIFRADO_DE_CREDENCIALES`, base64 de 32 bytes exactos.
 */

const CLAVE = randomBytes(32);
const OTRA_CLAVE = randomBytes(32);
const TOKEN = "APP_USR-1234567890123456-122812-abcdefabcdefabcdefabcdefabcdef12-987654321";

/** Las partes de un cifrado guardado: versión, IV, etiqueta y datos, cada una en base64url. */
function partes(cifrado: string): string[] {
  return cifrado.split(".");
}

describe("la clave de cifrado del entorno", () => {
  it("es el base64 de 32 bytes exactos", () => {
    const clave = claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: CLAVE.toString("base64") });
    expect(clave?.equals(CLAVE)).toBe(true);
  });

  it("sin la variable, en blanco, más corta, más larga o que no es base64, no hay clave", () => {
    expect(claveDeCifrado({})).toBeNull();
    expect(claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: "" })).toBeNull();
    expect(claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: "   " })).toBeNull();
    expect(claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: randomBytes(16).toString("base64") })).toBeNull();
    expect(claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: randomBytes(31).toString("base64") })).toBeNull();
    expect(claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: randomBytes(33).toString("base64") })).toBeNull();
    // 44 caracteres como un base64 de 32 bytes, pero con uno que el base64 no tiene: Buffer lo saltearía en silencio.
    expect(claveDeCifrado({ CLAVE_DE_CIFRADO_DE_CREDENCIALES: `${CLAVE.toString("base64").slice(0, 42)}*=` })).toBeNull();
  });

  it("el mensaje de la clave que falta es el de D92", () => {
    expect(MENSAJE_SIN_CLAVE_DE_CIFRADO).toBe("Falta configurar la clave de cifrado del servidor: sin ella no se pueden guardar las credenciales.");
  });
});

describe("cifrar y descifrar", () => {
  it("lo cifrado se descifra igual, y el cifrado no lleva el valor", () => {
    const cifrado = cifrar(TOKEN, CLAVE, "accessToken");
    expect(cifrado).not.toContain(TOKEN);
    expect(cifrado).not.toContain(TOKEN.slice(-12));
    expect(descifrar(cifrado, CLAVE, "accessToken")).toBe(TOKEN);
  });

  it("lleva la versión, un IV de 12 bytes y la etiqueta de 16 junto a los datos", () => {
    const [version, iv, etiqueta, datos] = partes(cifrar(TOKEN, CLAVE, "accessToken"));
    expect(version).toBe("v1");
    expect(Buffer.from(iv!, "base64url")).toHaveLength(12);
    expect(Buffer.from(etiqueta!, "base64url")).toHaveLength(16);
    expect(Buffer.from(datos!, "base64url")).toHaveLength(Buffer.byteLength(TOKEN));
  });

  it("dos guardados del mismo valor llevan IV distintos y cifrados distintos", () => {
    const uno = cifrar(TOKEN, CLAVE, "accessToken");
    const otro = cifrar(TOKEN, CLAVE, "accessToken");
    expect(partes(uno)[1]).not.toBe(partes(otro)[1]);
    expect(uno).not.toBe(otro);
  });

  it("con la etiqueta alterada, los datos alterados o el IV alterado, descifrar se niega", () => {
    const [version, iv, etiqueta, datos] = partes(cifrar(TOKEN, CLAVE, "accessToken"));
    const alterar = (texto: string): string => {
      const bytes = Buffer.from(texto, "base64url");
      bytes[0] = bytes[0]! ^ 0x01;
      return bytes.toString("base64url");
    };
    expect(() => descifrar([version, iv, alterar(etiqueta!), datos].join("."), CLAVE, "accessToken")).toThrow(ErrorDeDescifrado);
    expect(() => descifrar([version, iv, etiqueta, alterar(datos!)].join("."), CLAVE, "accessToken")).toThrow(ErrorDeDescifrado);
    expect(() => descifrar([version, alterar(iv!), etiqueta, datos].join("."), CLAVE, "accessToken")).toThrow(ErrorDeDescifrado);
  });

  it("con otra clave, o el cifrado de la otra credencial, descifrar se niega", () => {
    const cifrado = cifrar(TOKEN, CLAVE, "accessToken");
    expect(() => descifrar(cifrado, OTRA_CLAVE, "accessToken")).toThrow(ErrorDeDescifrado);
    // El token pegado en el lugar del secreto de avisos no pasa: cada cifrado va atado a su credencial.
    expect(() => descifrar(cifrado, CLAVE, "secretoDeAvisos")).toThrow(ErrorDeDescifrado);
  });

  it("un cifrado sin forma se niega sin decir el valor", () => {
    for (const malo of ["", "v1", "v2.a.b.c", "v1.a.b", "v1.!!.!!.!!", "v1..."]) {
      expect(() => descifrar(malo, CLAVE, "accessToken"), malo).toThrow(ErrorDeDescifrado);
    }
    try {
      descifrar(cifrar(TOKEN, CLAVE, "accessToken"), OTRA_CLAVE, "accessToken");
    } catch (error) {
      expect(String((error as Error).message)).not.toContain(TOKEN);
      expect(JSON.stringify(error)).not.toContain(TOKEN);
    }
  });

  it("una clave de otro largo no cifra", () => {
    expect(() => cifrar(TOKEN, randomBytes(16), "accessToken")).toThrow(RangeError);
  });
});
