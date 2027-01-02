import { describe, expect, it } from "vitest";
import {
  DIFERENCIA_QUE_SE_ANOTA_MS,
  armarManifiesto,
  firmarAviso,
  leerTs,
  verificarFirma,
} from "@/cobros/adaptadores/mercadoPago/firma";
import type { AvisoCrudo } from "@/cobros/puertos";

/**
 * La parte pura de la firma de los avisos (M5 del preflight): el manifiesto, el HMAC, `leerTs` y `verificarFirma`. Las firmas de
 * los vectores se armaron a mano con `openssl dgst -sha256 -hmac '<secreto>'` sobre el manifiesto que se ve en cada caso y están
 * pegadas acá: así el test no usa el código que prueba para calcular lo que espera.
 */

const SECRETO = "clave-secreta-de-prueba-de-los-avisos";
const AHORA = new Date(1742505638683);

/** El ejemplo de la ayuda 51017 de Mercado Pago (manifiesto completo), firmado con el secreto de prueba. */
const VECTOR_51017 = {
  dataId: "123456",
  idDeLaPeticion: "bb56a2f1-6aae-46ac-982e-9dcd3581d08e",
  ts: "1742505638683",
  v1: "2678acb6321dba088a2274bbf9a53cfa81c859717074dc75540aec8dfb47d015",
};

const FIRMA_SIN_REQUEST_ID = "21b11f1124f5b039ddd6bec33ad42915158ace2130968a31036c6340f62f78dd";
const FIRMA_SIN_DATA_ID = "dbb550b1459a13dcd95a18221a91ceda0a2e3775da64e55c63dda01586e6bc40";

function aviso(partes: {
  dataId?: string;
  idDeLaPeticion?: string;
  xSignature?: string;
  topico?: string;
  cuerpo?: string;
}): AvisoCrudo {
  const consulta = new URLSearchParams();
  if (partes.dataId !== undefined) consulta.set("data.id", partes.dataId);
  consulta.set("type", partes.topico ?? "payment");
  const cabeceras = new Headers();
  if (partes.idDeLaPeticion !== undefined) cabeceras.set("x-request-id", partes.idDeLaPeticion);
  if (partes.xSignature !== undefined) cabeceras.set("x-signature", partes.xSignature);
  return { consulta, cabeceras, cuerpo: partes.cuerpo ?? "{}" };
}

function delVector(cambios: Parameters<typeof aviso>[0] = {}): AvisoCrudo {
  return aviso({
    dataId: VECTOR_51017.dataId,
    idDeLaPeticion: VECTOR_51017.idDeLaPeticion,
    xSignature: `ts=${VECTOR_51017.ts},v1=${VECTOR_51017.v1}`,
    ...cambios,
  });
}

describe("el manifiesto y la firma", () => {
  it("el vector de la ayuda 51017 verifica", () => {
    const verificado = verificarFirma(delVector(), SECRETO, AHORA);
    expect(verificado).toEqual({
      topico: "payment",
      idDelRecurso: "123456",
      idDeLaPeticion: "bb56a2f1-6aae-46ac-982e-9dcd3581d08e",
      cuerpo: "{}",
      diferenciaDeTs: 0,
      partesFirmadas: { ts: VECTOR_51017.ts, v1: VECTOR_51017.v1 },
    });
  });

  it("el manifiesto sale como lo pide Mercado Pago", () => {
    expect(armarManifiesto({ dataId: "123456", idDeLaPeticion: "bb56a2f1-6aae-46ac-982e-9dcd3581d08e", ts: "1742505638683" })).toBe(
      "id:123456;request-id:bb56a2f1-6aae-46ac-982e-9dcd3581d08e;ts:1742505638683;",
    );
  });

  it("firmarAviso da la misma firma que openssl para el manifiesto del vector", () => {
    expect(firmarAviso({ dataId: VECTOR_51017.dataId, idDeLaPeticion: VECTOR_51017.idDeLaPeticion, ts: VECTOR_51017.ts }, SECRETO)).toBe(
      VECTOR_51017.v1,
    );
  });

  it("sin data.id la parte id sale del manifiesto y el aviso verifica", () => {
    expect(armarManifiesto({ dataId: null, idDeLaPeticion: "r", ts: "1" })).toBe("request-id:r;ts:1;");
    const verificado = verificarFirma(
      delVector({ dataId: undefined as unknown as string, xSignature: `ts=${VECTOR_51017.ts},v1=${FIRMA_SIN_DATA_ID}` }),
      SECRETO,
      AHORA,
    );
    expect(verificado).not.toBeNull();
    expect(verificado?.idDelRecurso).toBeNull();
  });

  it("sin x-request-id la parte request-id sale del manifiesto y el aviso verifica", () => {
    expect(armarManifiesto({ dataId: "123456", idDeLaPeticion: null, ts: "1" })).toBe("id:123456;ts:1;");
    const verificado = verificarFirma(
      delVector({ idDeLaPeticion: undefined as unknown as string, xSignature: `ts=${VECTOR_51017.ts},v1=${FIRMA_SIN_REQUEST_ID}` }),
      SECRETO,
      AHORA,
    );
    expect(verificado).not.toBeNull();
    expect(verificado?.idDeLaPeticion).toBeNull();
  });

  it("el data.id va en minúsculas en el manifiesto: uno en mayúsculas firmado en minúsculas verifica y se devuelve en minúsculas", () => {
    const verificado = verificarFirma(
      aviso({
        dataId: "ABC123",
        idDeLaPeticion: "r2",
        xSignature: "ts=1704908010000,v1=47d7becb673e3e2ecc0acbdfc249e7c25757fb182bf5a7a1ba6f38768e47e398",
      }),
      SECRETO,
      new Date(1704908010000),
    );
    expect(verificado?.idDelRecurso).toBe("abc123");
  });
});

describe("lo que no vale", () => {
  it("sin x-signature no verifica", () => {
    expect(verificarFirma(delVector({ xSignature: undefined as unknown as string }), SECRETO, AHORA)).toBeNull();
  });

  it.each([
    ["sin ts", `v1=${VECTOR_51017.v1}`],
    ["sin v1", `ts=${VECTOR_51017.ts}`],
    ["con v1 vacío", `ts=${VECTOR_51017.ts},v1=`],
    ["con ts vacío", `ts=,v1=${VECTOR_51017.v1}`],
    ["que no es de la forma ts=...,v1=...", "cualquier cosa"],
  ])("una x-signature %s no verifica", (_caso, xSignature) => {
    expect(verificarFirma(delVector({ xSignature }), SECRETO, AHORA)).toBeNull();
  });

  it("la firma de otro secreto no verifica", () => {
    expect(verificarFirma(delVector(), "otro-secreto", AHORA)).toBeNull();
  });

  it("una firma de otro largo no verifica y no lanza", () => {
    for (const v1 of [VECTOR_51017.v1.slice(0, -2), `${VECTOR_51017.v1}00`, "ab"]) {
      expect(verificarFirma(delVector({ xSignature: `ts=${VECTOR_51017.ts},v1=${v1}` }), SECRETO, AHORA)).toBeNull();
    }
  });

  it("un aviso con otro data.id, otro x-request-id o otro ts que el firmado no verifica", () => {
    expect(verificarFirma(delVector({ dataId: "123457" }), SECRETO, AHORA)).toBeNull();
    expect(verificarFirma(delVector({ idDeLaPeticion: "otro" }), SECRETO, AHORA)).toBeNull();
    expect(verificarFirma(delVector({ xSignature: `ts=1742505638684,v1=${VECTOR_51017.v1}` }), SECRETO, AHORA)).toBeNull();
  });

  it("una firma con letras mayúsculas no verifica (el hexadecimal de Mercado Pago va en minúsculas)", () => {
    expect(verificarFirma(delVector({ xSignature: `ts=${VECTOR_51017.ts},v1=${VECTOR_51017.v1.toUpperCase()}` }), SECRETO, AHORA)).toBeNull();
  });
});

describe("el ts", () => {
  it("se lee en segundos y en milisegundos: 1704908010 y 1704908010000 dan la misma fecha", () => {
    expect(leerTs("1704908010")?.toISOString()).toBe("2024-01-10T17:33:30.000Z");
    expect(leerTs("1704908010000")?.toISOString()).toBe("2024-01-10T17:33:30.000Z");
  });

  it.each(["", "abc", "17049080", "17049080100000", "1704908010.5", "-1704908010"])("«%s» no es un ts", (valor) => {
    expect(leerTs(valor)).toBeNull();
  });

  it("no rechaza: un aviso de hace una hora, bien firmado, verifica y dice cuánto se aleja", () => {
    const unaHoraDespues = new Date(AHORA.getTime() + 3_600_000);
    const verificado = verificarFirma(delVector(), SECRETO, unaHoraDespues);
    expect(verificado).not.toBeNull();
    expect(verificado?.diferenciaDeTs).toBe(3_600_000);
    expect(verificado?.diferenciaDeTs).toBeGreaterThan(DIFERENCIA_QUE_SE_ANOTA_MS);
  });

  it("un ts que no se puede leer no rechaza y no da diferencia", () => {
    // Firmado con su manifiesto exacto: lo único raro es el ts.
    const v1 = firmarAviso({ dataId: "1", idDeLaPeticion: "r", ts: "ayer" }, SECRETO);
    const verificado = verificarFirma(aviso({ dataId: "1", idDeLaPeticion: "r", xSignature: `ts=ayer,v1=${v1}` }), SECRETO, AHORA);
    expect(verificado).not.toBeNull();
    expect(verificado?.diferenciaDeTs).toBeNull();
  });

  it("la tolerancia que se anota es de 10 minutos", () => {
    expect(DIFERENCIA_QUE_SE_ANOTA_MS).toBe(600_000);
  });
});

describe("el tópico y el cuerpo", () => {
  it("el tópico sale de type en la consulta, o de topic, o del cuerpo", () => {
    expect(verificarFirma(delVector({ topico: "subscription_preapproval" }), SECRETO, AHORA)?.topico).toBe("subscription_preapproval");

    const conTopic = delVector();
    conTopic.consulta.delete("type");
    conTopic.consulta.set("topic", "payment");
    expect(verificarFirma(conTopic, SECRETO, AHORA)?.topico).toBe("payment");

    const delCuerpo = delVector({ cuerpo: JSON.stringify({ type: "subscription_authorized_payment" }) });
    delCuerpo.consulta.delete("type");
    expect(verificarFirma(delCuerpo, SECRETO, AHORA)?.topico).toBe("subscription_authorized_payment");

    const sinNada = delVector({ cuerpo: "no es json" });
    sinNada.consulta.delete("type");
    expect(verificarFirma(sinNada, SECRETO, AHORA)?.topico).toBe("desconocido");
  });

  it("devuelve el cuerpo tal como llegó", () => {
    const cuerpo = '{"action":"payment.created","data":{"id":"123456"}}';
    expect(verificarFirma(delVector({ cuerpo }), SECRETO, AHORA)?.cuerpo).toBe(cuerpo);
  });
});
