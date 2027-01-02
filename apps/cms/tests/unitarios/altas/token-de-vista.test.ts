import { describe, expect, it } from "vitest";
import { ETIQUETA_DE_LA_VISTA_PREVIA, firmarConEtiqueta } from "@/altas/dominio/firma";
import {
  LARGO_DE_LA_CLAVE_DEL_TOKEN,
  MINUTOS_PARA_CONTAR_COMO_REABIERTA,
  VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS,
  claveDelToken,
  firmarTokenDelAlta,
  leerTokenDelAlta,
} from "@/altas/dominio/tokenDeVista";
import { firmarTokenDeVistaPrevia, leerTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";

/**
 * El token de la vista del alta (diseño del alta con vista previa, sección 8; DP3, DP4, D59 y D72): `base64url({ alta, sitio, clave,
 * vence })`, un punto y su firma con la etiqueta `alta-vista-previa`. Dice qué alta, qué sitio y con qué clave se sacó; lo que se puede
 * ver lo decide el CMS cada vez que lo usa. Un token de la vista previa del panel no vale como del alta ni al revés.
 */

const SECRETO = "un-secreto-de-prueba-del-alta";
const AHORA = new Date("2027-03-10T12:00:00.000Z");
const MINUTO = 60_000;
const HUELLA = "0a1b2c3d456789abcdef0123456789abcdef0123456789abcdef0123456789ab";
const CLAVE = HUELLA.slice(0, 8);
const DATOS = { alta: 7, sitio: 21, clave: CLAVE };

function firmarDatos(datos: unknown, secreto = SECRETO): string {
  return firmarConEtiqueta(JSON.stringify(datos), secreto, ETIQUETA_DE_LA_VISTA_PREVIA);
}

describe("las constantes del token del alta (DP4)", () => {
  it("el token dura 30 minutos, la clave del token son los primeros 8 caracteres de la huella y una reapertura cuenta pasados 10", () => {
    expect(VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS).toBe(30);
    expect(LARGO_DE_LA_CLAVE_DEL_TOKEN).toBe(8);
    expect(MINUTOS_PARA_CONTAR_COMO_REABIERTA).toBe(10);
    expect(claveDelToken(HUELLA)).toBe(CLAVE);
  });
});

describe("firmarTokenDelAlta y leerTokenDelAlta", () => {
  it("un token recién firmado se lee, con su alta, su sitio, su clave y su vencimiento a los 30 minutos", () => {
    const token = firmarTokenDelAlta(DATOS, SECRETO, AHORA);

    expect(leerTokenDelAlta(token, SECRETO, AHORA)).toEqual({ ...DATOS, vence: AHORA.getTime() + 30 * MINUTO });
  });

  it("vale hasta un milisegundo antes de los 30 minutos y no vale desde ese instante", () => {
    const token = firmarTokenDelAlta(DATOS, SECRETO, AHORA);

    expect(leerTokenDelAlta(token, SECRETO, new Date(AHORA.getTime() + 30 * MINUTO - 1))).not.toBeNull();
    expect(leerTokenDelAlta(token, SECRETO, new Date(AHORA.getTime() + 30 * MINUTO))).toBeNull();
    expect(leerTokenDelAlta(token, SECRETO, new Date(AHORA.getTime() + 31 * MINUTO))).toBeNull();
  });

  it("firmado con otro secreto no se lee, y sin secreto ni se firma ni se lee", () => {
    const token = firmarTokenDelAlta(DATOS, SECRETO, AHORA);

    expect(leerTokenDelAlta(token, `${SECRETO}-otro`, AHORA)).toBeNull();
    expect(leerTokenDelAlta(token, "", AHORA)).toBeNull();
    expect(() => firmarTokenDelAlta(DATOS, "", AHORA)).toThrow();
  });

  it("un token de la vista previa del panel no vale como del alta (otra etiqueta)", () => {
    const delPanel = firmarTokenDeVistaPrevia({ sitio: 21, persona: 7 }, SECRETO, AHORA);

    expect(leerTokenDelAlta(delPanel, SECRETO, AHORA)).toBeNull();
  });

  it("lo firmado con los campos del alta pero con la etiqueta de la vista previa del panel no se lee: la etiqueta es parte de lo que se verifica", () => {
    const vence = AHORA.getTime() + MINUTO;
    const conLaDelPanel = firmarConEtiqueta(JSON.stringify({ ...DATOS, vence }), SECRETO, "vista-previa");

    expect(leerTokenDelAlta(conLaDelPanel, SECRETO, AHORA)).toBeNull();
    expect(leerTokenDelAlta(firmarDatos({ ...DATOS, vence }), SECRETO, AHORA)).not.toBeNull();
  });

  it("un token del alta no vale como de la vista previa del panel", () => {
    const delAlta = firmarTokenDelAlta(DATOS, SECRETO, AHORA);

    expect(leerTokenDeVistaPrevia(delAlta, SECRETO, AHORA)).toBeNull();
  });

  it("firmado con la etiqueta del alta pero con los campos del panel (sitio y persona) no se lee: faltan alta y clave", () => {
    const token = firmarDatos({ sitio: 21, persona: 7, vence: AHORA.getTime() + MINUTO });

    expect(leerTokenDelAlta(token, SECRETO, AHORA)).toBeNull();
  });

  it("un byte cambiado en los datos o en la firma no se lee", () => {
    const token = firmarTokenDelAlta(DATOS, SECRETO, AHORA);
    const [datos, firma] = token.split(".") as [string, string];
    const cambiar = (texto: string): string => `${texto.slice(0, 3)}${texto[3] === "A" ? "B" : "A"}${texto.slice(4)}`;

    expect(leerTokenDelAlta(`${cambiar(datos)}.${firma}`, SECRETO, AHORA)).toBeNull();
    expect(leerTokenDelAlta(`${datos}.${cambiar(firma)}`, SECRETO, AHORA)).toBeNull();
  });

  it("lo que no es un token no se lee y nunca lanza", () => {
    for (const texto of ["", ".", "a.b.c", "sin-punto", `${"x".repeat(600)}.${"y".repeat(10)}`, "%%%.%%%"]) {
      expect(leerTokenDelAlta(texto, SECRETO, AHORA), texto).toBeNull();
    }
  });

  it("no se lee si falta la clave o no es de 8 caracteres hexadecimales: sin ella no hay forma de saber si el enlace sigue siendo el mismo", () => {
    const vence = AHORA.getTime() + MINUTO;
    for (const clave of [undefined, null, 7, "", "0a1b2c3", "0a1b2c3d4", "0a1b2c3g", CLAVE.toUpperCase()]) {
      expect(leerTokenDelAlta(firmarDatos({ ...DATOS, clave, vence }), SECRETO, AHORA), String(clave)).toBeNull();
    }
  });

  it("no se lee si el alta o el sitio no son números enteros positivos", () => {
    const vence = AHORA.getTime() + MINUTO;
    for (const mala of [0, -1, 1.5, "7", null, undefined, Number.MAX_SAFE_INTEGER + 2, Number.NaN]) {
      expect(leerTokenDelAlta(firmarDatos({ ...DATOS, alta: mala, vence }), SECRETO, AHORA), `alta ${String(mala)}`).toBeNull();
      expect(leerTokenDelAlta(firmarDatos({ ...DATOS, sitio: mala, vence }), SECRETO, AHORA), `sitio ${String(mala)}`).toBeNull();
    }
  });

  it("no se lee si el vencimiento no es un número, o si los datos no son un objeto", () => {
    for (const vence of ["pronto", null, undefined, Number.POSITIVE_INFINITY]) {
      expect(leerTokenDelAlta(firmarDatos({ ...DATOS, vence }), SECRETO, AHORA), String(vence)).toBeNull();
    }
    for (const datos of [[1, 2], "texto", 7, null]) {
      expect(leerTokenDelAlta(firmarDatos(datos), SECRETO, AHORA), JSON.stringify(datos)).toBeNull();
    }
  });

  it("no se firma con una clave que no sea de 8 caracteres hexadecimales ni con ids que no sean enteros positivos", () => {
    expect(() => firmarTokenDelAlta({ ...DATOS, clave: "corta" }, SECRETO, AHORA)).toThrow();
    expect(() => firmarTokenDelAlta({ ...DATOS, alta: 0 }, SECRETO, AHORA)).toThrow();
    expect(() => firmarTokenDelAlta({ ...DATOS, sitio: 1.5 }, SECRETO, AHORA)).toThrow();
  });

  it("los campos de más no cambian lo que se lee: el token devuelve solo alta, sitio, clave y vence", () => {
    const vence = AHORA.getTime() + MINUTO;
    const leido = leerTokenDelAlta(firmarDatos({ ...DATOS, vence, persona: 3, huella: HUELLA }), SECRETO, AHORA);

    expect(leido).toEqual({ ...DATOS, vence });
  });
});
