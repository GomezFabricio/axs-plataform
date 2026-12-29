import { describe, expect, it } from "vitest";
import {
  ETIQUETA_DE_LA_CLAVE,
  ETIQUETA_DE_LA_DIRECCION,
  ETIQUETA_DE_LA_VISTA_PREVIA,
  ETIQUETA_DEL_DESAFIO,
  firmarConEtiqueta,
  huellaConEtiqueta,
  leerFirmado,
} from "@/altas/dominio/firma";

const SECRETO = "secreto-de-prueba-con-largo-suficiente";
const MAXIMO = 600;

describe("las etiquetas del alta (DP3)", () => {
  it("son las cuatro del diseño y ninguna se repite", () => {
    expect([ETIQUETA_DE_LA_CLAVE, ETIQUETA_DE_LA_DIRECCION, ETIQUETA_DEL_DESAFIO, ETIQUETA_DE_LA_VISTA_PREVIA]).toEqual([
      "alta-clave",
      "alta-direccion",
      "alta-desafio",
      "alta-vista-previa",
    ]);
  });
});

describe("firmarConEtiqueta y leerFirmado", () => {
  it("lo firmado se lee con el mismo secreto y la misma etiqueta, tal cual, también con tildes y emojis", () => {
    for (const datos of ['{"a":1}', "", "ñandú ✨ 日本"]) {
      const firmado = firmarConEtiqueta(datos, SECRETO, ETIQUETA_DEL_DESAFIO);
      expect(leerFirmado(firmado, SECRETO, ETIQUETA_DEL_DESAFIO, MAXIMO)).toBe(datos);
    }
  });

  it("lo firmado con una etiqueta no se lee con otra", () => {
    const firmado = firmarConEtiqueta("datos", SECRETO, ETIQUETA_DEL_DESAFIO);
    expect(leerFirmado(firmado, SECRETO, ETIQUETA_DE_LA_VISTA_PREVIA, MAXIMO)).toBeNull();
    expect(leerFirmado(firmado, SECRETO, ETIQUETA_DE_LA_CLAVE, MAXIMO)).toBeNull();
  });

  it("lo firmado con otro secreto no se lee", () => {
    const firmado = firmarConEtiqueta("datos", SECRETO, ETIQUETA_DEL_DESAFIO);
    expect(leerFirmado(firmado, `${SECRETO}-otro`, ETIQUETA_DEL_DESAFIO, MAXIMO)).toBeNull();
  });

  it("un byte cambiado no se lee, ni en los datos ni en la firma", () => {
    const firmado = firmarConEtiqueta("datos importantes", SECRETO, ETIQUETA_DEL_DESAFIO);
    const [datos, firma] = firmado.split(".") as [string, string];
    const cambiar = (texto: string): string => `${texto.slice(0, 3)}${texto[3] === "A" ? "B" : "A"}${texto.slice(4)}`;
    expect(leerFirmado(`${cambiar(datos)}.${firma}`, SECRETO, ETIQUETA_DEL_DESAFIO, MAXIMO)).toBeNull();
    expect(leerFirmado(`${datos}.${cambiar(firma)}`, SECRETO, ETIQUETA_DEL_DESAFIO, MAXIMO)).toBeNull();
  });

  it("la firma no se puede escribir de otra forma: las otras ortografías de su último carácter no se leen", () => {
    const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    const firmado = firmarConEtiqueta("datos", SECRETO, ETIQUETA_DEL_DESAFIO);
    const [datos, firma] = firmado.split(".") as [string, string];
    const igualesEnBytes = [...alfabeto].filter((letra) => Buffer.from(`${firma.slice(0, -1)}${letra}`, "base64url").equals(Buffer.from(firma, "base64url")));
    // Los 2 bits que sobran en el último carácter de una firma de 32 bytes dejan cuatro formas de escribir los mismos bytes.
    expect(igualesEnBytes).toHaveLength(4);
    let aceptadas = 0;
    for (const letra of igualesEnBytes) {
      if (leerFirmado(`${datos}.${firma.slice(0, -1)}${letra}`, SECRETO, ETIQUETA_DEL_DESAFIO, MAXIMO) !== null) aceptadas++;
    }
    expect(aceptadas).toBe(1);
    expect(leerFirmado(firmado, SECRETO, ETIQUETA_DEL_DESAFIO, MAXIMO)).toBe("datos");
  });

  it("un texto más largo que el máximo no se decodifica, aunque esté bien firmado", () => {
    const firmado = firmarConEtiqueta("x".repeat(100), SECRETO, ETIQUETA_DEL_DESAFIO);
    expect(leerFirmado(firmado, SECRETO, ETIQUETA_DEL_DESAFIO, firmado.length)).toBe("x".repeat(100));
    expect(leerFirmado(firmado, SECRETO, ETIQUETA_DEL_DESAFIO, firmado.length - 1)).toBeNull();
  });

  it("lo que no tiene la forma de lo firmado da null y nunca lanza", () => {
    const firmado = firmarConEtiqueta("datos", SECRETO, ETIQUETA_DEL_DESAFIO);
    const [datos, firma] = firmado.split(".") as [string, string];
    const raros = ["", ".", "..", "sin-punto", `${datos}.`, `.${firma}`, `${datos}.${firma}.extra`, `${datos}.${firma.slice(1)}`, `${datos}.${firma}A`, "ñ.ñ"];
    for (const texto of raros) expect(leerFirmado(texto, SECRETO, ETIQUETA_DEL_DESAFIO, MAXIMO)).toBeNull();
  });

  it("sin secreto no se firma ni se lee", () => {
    expect(() => firmarConEtiqueta("datos", "", ETIQUETA_DEL_DESAFIO)).toThrow();
    const firmado = firmarConEtiqueta("datos", SECRETO, ETIQUETA_DEL_DESAFIO);
    expect(leerFirmado(firmado, "", ETIQUETA_DEL_DESAFIO, MAXIMO)).toBeNull();
  });

  it("un token de la vista previa del panel (otra derivación de la clave) no vale como firmado del alta", () => {
    // Misma forma `datos.firma`, firmado con la etiqueta `vista-previa` del panel: no es ninguna del alta.
    const delPanel = firmarConEtiqueta("datos", SECRETO, "vista-previa");
    for (const etiqueta of [ETIQUETA_DE_LA_CLAVE, ETIQUETA_DE_LA_DIRECCION, ETIQUETA_DEL_DESAFIO, ETIQUETA_DE_LA_VISTA_PREVIA]) {
      expect(leerFirmado(delPanel, SECRETO, etiqueta, MAXIMO)).toBeNull();
    }
  });
});

describe("huellaConEtiqueta", () => {
  it("es estable y de 64 caracteres hexadecimales", () => {
    const huella = huellaConEtiqueta("valor", SECRETO, ETIQUETA_DE_LA_CLAVE);
    expect(huella).toMatch(/^[0-9a-f]{64}$/);
    expect(huellaConEtiqueta("valor", SECRETO, ETIQUETA_DE_LA_CLAVE)).toBe(huella);
  });

  it("cambia con el valor, con el secreto y con la etiqueta", () => {
    const base = huellaConEtiqueta("valor", SECRETO, ETIQUETA_DE_LA_CLAVE);
    expect(huellaConEtiqueta("otro", SECRETO, ETIQUETA_DE_LA_CLAVE)).not.toBe(base);
    expect(huellaConEtiqueta("valor", `${SECRETO}-otro`, ETIQUETA_DE_LA_CLAVE)).not.toBe(base);
    expect(huellaConEtiqueta("valor", SECRETO, ETIQUETA_DE_LA_DIRECCION)).not.toBe(base);
  });

  it("sin secreto lanza: una huella sin secreto se podría recalcular desde afuera", () => {
    expect(() => huellaConEtiqueta("valor", "", ETIQUETA_DE_LA_CLAVE)).toThrow();
  });
});
