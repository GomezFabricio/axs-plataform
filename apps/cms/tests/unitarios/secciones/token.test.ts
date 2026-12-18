import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS,
  VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS,
  firmarTokenDeVistaPrevia,
  leerTokenDeVistaPrevia,
} from "@/secciones/vistaPrevia/token";

/**
 * El token de vista previa (DP14): `base64url(JSON {sitio, persona, vence})`, un punto y la firma HMAC-SHA256.
 * Solo dice qué sitio, de quién y hasta cuándo: lo que la persona puede ver se decide cada vez que se usa.
 */

const SECRETO = "un-secreto-de-prueba";
const AHORA = new Date("2026-12-17T12:00:00.000Z");
const MINUTO = 60_000;

const DATOS = { sitio: 7, persona: 21 };

function codificar(valor: unknown): string {
  return Buffer.from(JSON.stringify(valor)).toString("base64url");
}

function partes(token: string): [string, string] {
  const [datos, firma] = token.split(".") as [string, string];
  return [datos, firma];
}

describe("firmarTokenDeVistaPrevia y leerTokenDeVistaPrevia", () => {
  it("un token recién firmado se lee, con su sitio, su persona y su vencimiento", () => {
    const token = firmarTokenDeVistaPrevia(DATOS, SECRETO, AHORA);

    expect(leerTokenDeVistaPrevia(token, SECRETO, AHORA)).toEqual({
      sitio: 7,
      persona: 21,
      vence: AHORA.getTime() + VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS * MINUTO,
    });
  });

  it("la vida por omisión es de 10 minutos y la de la vista al costado de 120", () => {
    expect(VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS).toBe(10);
    expect(VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS).toBe(120);
  });

  it("con otra vida, vence cuando esa vida lo dice", () => {
    const token = firmarTokenDeVistaPrevia(DATOS, SECRETO, AHORA, VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS);

    expect(leerTokenDeVistaPrevia(token, SECRETO, AHORA)?.vence).toBe(AHORA.getTime() + 120 * MINUTO);
    expect(leerTokenDeVistaPrevia(token, SECRETO, new Date(AHORA.getTime() + 119 * MINUTO))).not.toBeNull();
    expect(leerTokenDeVistaPrevia(token, SECRETO, new Date(AHORA.getTime() + 121 * MINUTO))).toBeNull();
  });

  it("vencido da null", () => {
    const token = firmarTokenDeVistaPrevia(DATOS, SECRETO, AHORA);

    expect(leerTokenDeVistaPrevia(token, SECRETO, new Date(AHORA.getTime() + 9 * MINUTO + 59_000))).not.toBeNull();
    expect(leerTokenDeVistaPrevia(token, SECRETO, new Date(AHORA.getTime() + 10 * MINUTO))).toBeNull();
    expect(leerTokenDeVistaPrevia(token, SECRETO, new Date(AHORA.getTime() + 11 * MINUTO))).toBeNull();
  });

  it("con la firma cambiada da null", () => {
    const [datos, firma] = partes(firmarTokenDeVistaPrevia(DATOS, SECRETO, AHORA));
    const cambiada = `${firma.slice(0, -1)}${firma.endsWith("A") ? "B" : "A"}`;

    expect(leerTokenDeVistaPrevia(`${datos}.${cambiada}`, SECRETO, AHORA)).toBeNull();
    expect(leerTokenDeVistaPrevia(`${datos}.`, SECRETO, AHORA)).toBeNull();
  });

  it("con los datos cambiados y la firma vieja da null", () => {
    const [datos, firma] = partes(firmarTokenDeVistaPrevia(DATOS, SECRETO, AHORA));
    const original = JSON.parse(Buffer.from(datos, "base64url").toString("utf8")) as Record<string, unknown>;

    for (const cambio of [{ persona: 1 }, { sitio: 8 }, { vence: (original["vence"] as number) + 3_600_000 }]) {
      expect(leerTokenDeVistaPrevia(`${codificar({ ...original, ...cambio })}.${firma}`, SECRETO, AHORA)).toBeNull();
    }
  });

  it("mal formado da null", () => {
    for (const malo of ["", ".", "abc", "a.b.c", "sin punto", `${codificar(DATOS)}`, ".firma", `${codificar({})}.`]) {
      expect(leerTokenDeVistaPrevia(malo, SECRETO, AHORA), malo).toBeNull();
    }
  });

  it("con otro secreto da null", () => {
    const token = firmarTokenDeVistaPrevia(DATOS, SECRETO, AHORA);

    expect(leerTokenDeVistaPrevia(token, "otro-secreto", AHORA)).toBeNull();
  });

  it("un token firmado con el secreto a secas, sin la etiqueta de la vista previa, da null", () => {
    // La clave se deriva del secreto con la etiqueta: lo que se firma con el secreto crudo (por ejemplo, otro token
    // del mismo CMS) no sirve como token de vista previa.
    const datos = codificar({ ...DATOS, vence: AHORA.getTime() + MINUTO });
    const firma = createHmac("sha256", SECRETO).update(datos).digest("base64url");

    expect(leerTokenDeVistaPrevia(`${datos}.${firma}`, SECRETO, AHORA)).toBeNull();
  });

  it("firmado bien pero con datos que no son de un token da null", () => {
    // Se firma a mano con la derivación documentada (DP14): HMAC del secreto con la etiqueta, y con esa clave los datos.
    const firmar = (valor: unknown) => {
      const clave = createHmac("sha256", SECRETO).update("vista-previa").digest();
      const datos = codificar(valor);
      return `${datos}.${createHmac("sha256", clave).update(datos).digest("base64url")}`;
    };
    const vence = AHORA.getTime() + MINUTO;

    // Control: con la derivación documentada, el token a mano se lee.
    expect(leerTokenDeVistaPrevia(firmar({ ...DATOS, vence }), SECRETO, AHORA)).toEqual({ ...DATOS, vence });
    for (const malo of [
      { sitio: "7", persona: 21, vence },
      { sitio: 7, persona: 21.5, vence },
      { sitio: 0, persona: 21, vence },
      { sitio: 7, persona: -1, vence },
      { sitio: 7, persona: 21, vence: "mañana" },
      { sitio: 7, persona: 21 },
      [7, 21, vence],
      null,
    ]) {
      expect(leerTokenDeVistaPrevia(firmar(malo), SECRETO, AHORA), JSON.stringify(malo)).toBeNull();
    }
  });

  it("un token enorme da null sin trabajo de más", () => {
    expect(leerTokenDeVistaPrevia(`${"a".repeat(10_000)}.${"b".repeat(10_000)}`, SECRETO, AHORA)).toBeNull();
  });

  it("firmar sin secreto lanza, no firma con una clave vacía", () => {
    expect(() => firmarTokenDeVistaPrevia(DATOS, "", AHORA)).toThrow();
    expect(leerTokenDeVistaPrevia(firmarTokenDeVistaPrevia(DATOS, "x", AHORA), "", AHORA)).toBeNull();
  });
});
