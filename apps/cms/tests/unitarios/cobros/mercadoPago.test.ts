import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProveedorMercadoPago } from "@/cobros/adaptadores/mercadoPago";
import { ClienteDeMercadoPago, TIEMPO_DE_ESPERA_MS, URL_BASE_DE_MERCADO_PAGO, sinSecretos } from "@/cobros/adaptadores/mercadoPago/cliente";
import { firmarAviso } from "@/cobros/adaptadores/mercadoPago/firma";
import { pesos } from "@/cobros/dominio/dinero";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO, ProveedorNoRespondio } from "@/cobros/puertos";
import type { AvisoCrudo, PedidoDeCobroUnico, PedidoDeDebito } from "@/cobros/puertos";

/**
 * El adaptador de Mercado Pago (tarea 10). Ningún test sale a la red: cada uno le pasa un `fetch` con una tabla de
 * «método URL» y sus respuestas, que lanza ante cualquier otra URL y la anota (al final de cada test se comprueba que no hubo
 * ninguna). Las respuestas son los ejemplos de `ejemplos/mercadoPago/`, armados de las páginas de la sección 2 del diseño, sin
 * datos reales.
 */

const TOKEN = "APP_USR-token-de-acceso-que-no-es-real-1234567890";
const SECRETO = "secreto-de-avisos-que-no-es-real";
const CORREO = "titular@ejemplo.test";
const ID_DEL_DEBITO = "2c9380849a1b2c3d4e5f60718293a4b5";
const REFERENCIA_DEL_DEBITO = "abcdefghijklmnopqrstuvwx";
const REFERENCIA_DEL_COBRO = "zyxwvutsrqponmlkjihgfedc";
const API = "https://api.mercadopago.com";

function ejemplo(nombre: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(`./ejemplos/mercadoPago/${nombre}.json`, import.meta.url), "utf8")) as Record<string, unknown>;
}

interface LlamadaAlFetch {
  metodo: string;
  url: string;
  cabeceras: Record<string, string>;
  cuerpo: unknown;
  senal: AbortSignal | null;
}

type Respuesta = { estado?: number; cuerpo: unknown } | ((init: RequestInit | undefined) => Promise<Response>);

const fuerasDeLaTabla: string[] = [];

/** El `fetch` de los tests: contesta solo lo que está en su tabla y lanza ante cualquier otra URL (salvaguarda: nada sale a la red). */
function fetchDeTabla(tabla: Record<string, Respuesta>) {
  const llamadas: LlamadaAlFetch[] = [];
  const fetch = async (entrada: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = entrada instanceof Request ? entrada.url : String(entrada);
    const metodo = init?.method ?? "GET";
    const clave = `${metodo} ${url}`;
    if (!Object.hasOwn(tabla, clave)) {
      fuerasDeLaTabla.push(clave);
      throw new Error(`URL fuera de la tabla del test: ${clave}`);
    }
    llamadas.push({
      metodo,
      url,
      cabeceras: Object.fromEntries(new Headers(init?.headers).entries()),
      cuerpo: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null,
      senal: init?.signal ?? null,
    });
    const respuesta = tabla[clave]!;
    if (typeof respuesta === "function") return respuesta(init);
    const texto = typeof respuesta.cuerpo === "string" ? respuesta.cuerpo : JSON.stringify(respuesta.cuerpo);
    return new Response(texto, { status: respuesta.estado ?? 200, headers: { "content-type": "application/json" } });
  };
  return { fetch: fetch as typeof globalThis.fetch, llamadas };
}

function armar(tabla: Record<string, Respuesta>) {
  const { fetch, llamadas } = fetchDeTabla(tabla);
  const lineas: Array<{ objeto: object; mensaje: string }> = [];
  const registro = { warn: (objeto: object, mensaje: string) => void lineas.push({ objeto, mensaje }) };
  const proveedor = new ProveedorMercadoPago({ token: TOKEN, secretoDeAvisos: SECRETO, fetch, registro });
  return { proveedor, llamadas, lineas };
}

function pedidoDeDebito(cambios: Partial<PedidoDeDebito> = {}): PedidoDeDebito {
  return {
    referencia: REFERENCIA_DEL_DEBITO,
    monto: pesos(25000),
    periodicidad: "mensual",
    correoDelPagador: CORREO,
    urlDeRetorno: "https://axs.ejemplo.test/panel/suscripcion",
    motivo: "Suscripción mensual de Axs",
    ...cambios,
  };
}

function pedidoDeCobroUnico(): PedidoDeCobroUnico {
  return {
    referencia: REFERENCIA_DEL_COBRO,
    titulo: "Diseño del sitio",
    monto: pesos(450000),
    cuotasMaximas: 3,
    vigenteDesde: new Date("2027-01-10T18:00:00.000Z"),
    venceEl: new Date("2027-01-13T18:00:00.000Z"),
    urlDeRetorno: "https://axs.ejemplo.test/panel/cobros",
    correoDelPagador: CORREO,
  };
}

afterEach(() => {
  const fuera = fuerasDeLaTabla.splice(0);
  expect(fuera, "un test pidió una URL fuera de su tabla").toEqual([]);
});

describe("el fetch de los tests", () => {
  it("el fetch de los tests lanza ante una URL que no está en su tabla", async () => {
    const { fetch } = fetchDeTabla({ [`GET ${API}/v1/payments/1`]: { cuerpo: ejemplo("pago") } });
    await expect(fetch(`${API}/v1/payments/2`)).rejects.toThrow(/fuera de la tabla/);
    await expect(fetch(`${API}/v1/payments/1`, { method: "POST" })).rejects.toThrow(/fuera de la tabla/);
    expect(fuerasDeLaTabla.splice(0)).toEqual([`GET ${API}/v1/payments/2`, `POST ${API}/v1/payments/1`]);
  });

  it("la URL base por omisión es la de la API de Mercado Pago", () => {
    expect(URL_BASE_DE_MERCADO_PAGO).toBe(API);
  });
});

describe("crearSuscripcion", () => {
  it("arma la llamada como dice la documentación", async () => {
    const { proveedor, llamadas } = armar({ [`POST ${API}/preapproval`]: { estado: 201, cuerpo: ejemplo("debito-creado") } });
    await proveedor.crearSuscripcion(pedidoDeDebito(), `${REFERENCIA_DEL_DEBITO}-1`);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0]).toMatchObject({ metodo: "POST", url: `${API}/preapproval` });
    expect(llamadas[0]!.cabeceras).toEqual({
      authorization: `Bearer ${TOKEN}`,
      "content-type": "application/json",
      "x-idempotency-key": `${REFERENCIA_DEL_DEBITO}-1`,
    });
    expect(llamadas[0]!.cuerpo).toEqual({
      reason: "Suscripción mensual de Axs",
      external_reference: REFERENCIA_DEL_DEBITO,
      payer_email: CORREO,
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: 25000, currency_id: "ARS" },
      back_url: "https://axs.ejemplo.test/panel/suscripcion",
      status: "pending",
    });
  });

  it("el anual se cobra cada 12 meses y, si viene, manda start_date", async () => {
    const { proveedor, llamadas } = armar({ [`POST ${API}/preapproval`]: { estado: 201, cuerpo: ejemplo("debito-creado") } });
    const inicio = new Date("2027-02-10T18:20:00.000Z");
    await proveedor.crearSuscripcion(pedidoDeDebito({ periodicidad: "anual", monto: pesos(250000), inicio }), "clave-2");
    expect(llamadas[0]!.cuerpo).toMatchObject({
      auto_recurring: {
        frequency: 12,
        frequency_type: "months",
        transaction_amount: 250000,
        currency_id: "ARS",
        start_date: "2027-02-10T18:20:00.000Z",
      },
    });
  });

  it("lee la respuesta de ejemplo", async () => {
    const { proveedor } = armar({ [`POST ${API}/preapproval`]: { estado: 201, cuerpo: ejemplo("debito-creado") } });
    await expect(proveedor.crearSuscripcion(pedidoDeDebito(), "clave-1")).resolves.toEqual({
      id: ID_DEL_DEBITO,
      urlDePago: `https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_id=${ID_DEL_DEBITO}`,
    });
  });
});

describe("consultarSuscripcion", () => {
  it("arma la llamada como dice la documentación y lee la respuesta de ejemplo", async () => {
    const { proveedor, llamadas } = armar({ [`GET ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: ejemplo("debito") } });
    await expect(proveedor.consultarSuscripcion(ID_DEL_DEBITO)).resolves.toEqual({
      id: ID_DEL_DEBITO,
      estado: "autorizado",
      referencia: REFERENCIA_DEL_DEBITO,
      monto: 25000,
    });
    expect(llamadas[0]).toMatchObject({ metodo: "GET", cuerpo: null, cabeceras: { authorization: `Bearer ${TOKEN}` } });
    expect(Object.keys(llamadas[0]!.cabeceras)).toEqual(["authorization"]);
  });

  it.each([
    ["pending", "pendiente"],
    ["authorized", "autorizado"],
    ["paused", "pausado"],
    ["cancelled", "cancelado"],
  ])("el estado %s del débito es %s", async (status, estado) => {
    const { proveedor } = armar({ [`GET ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: { ...ejemplo("debito"), status } } });
    await expect(proveedor.consultarSuscripcion(ID_DEL_DEBITO)).resolves.toMatchObject({ estado });
  });

  it("un estado del débito que no se conoce falla con ErrorDelProveedor", async () => {
    const { proveedor } = armar({ [`GET ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: { ...ejemplo("debito"), status: "finished" } } });
    await expect(proveedor.consultarSuscripcion(ID_DEL_DEBITO)).rejects.toBeInstanceOf(ErrorDelProveedor);
  });

  it("el id va escapado en la ruta", async () => {
    const { proveedor } = armar({ [`GET ${API}/preapproval/a%2F..%2Fb`]: { cuerpo: ejemplo("debito") } });
    await expect(proveedor.consultarSuscripcion("a/../b")).resolves.toMatchObject({ id: ID_DEL_DEBITO });
  });
});

describe("cambiarMontoDeSuscripcion", () => {
  it("arma la llamada como dice la documentación y lee la respuesta de ejemplo", async () => {
    const { proveedor, llamadas } = armar({ [`PUT ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: ejemplo("debito-con-monto-nuevo") } });
    await expect(proveedor.cambiarMontoDeSuscripcion(ID_DEL_DEBITO, pesos(28750))).resolves.toBeUndefined();
    expect(llamadas[0]!.cabeceras).toEqual({ authorization: `Bearer ${TOKEN}`, "content-type": "application/json" });
    expect(llamadas[0]!.cuerpo).toEqual({ auto_recurring: { transaction_amount: 28750, currency_id: "ARS" } });
  });
});

describe("cancelarSuscripcion", () => {
  it("arma la llamada como dice la documentación y devuelve el estado que quedó", async () => {
    const { proveedor, llamadas } = armar({ [`PUT ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: ejemplo("debito-cancelado") } });
    await expect(proveedor.cancelarSuscripcion(ID_DEL_DEBITO)).resolves.toEqual({
      id: ID_DEL_DEBITO,
      estado: "cancelado",
      referencia: REFERENCIA_DEL_DEBITO,
      monto: 25000,
    });
    expect(llamadas[0]!.cabeceras).toEqual({ authorization: `Bearer ${TOKEN}`, "content-type": "application/json" });
    expect(llamadas[0]!.cuerpo).toEqual({ status: "cancelled" });
  });

  it("si Mercado Pago no lo dejó cancelado, devuelve el estado en que quedó", async () => {
    const { proveedor } = armar({ [`PUT ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: ejemplo("debito") } });
    await expect(proveedor.cancelarSuscripcion(ID_DEL_DEBITO)).resolves.toMatchObject({ estado: "autorizado" });
  });
});

describe("cobrosDeLaSuscripcion", () => {
  const URL_DE_LA_BUSQUEDA = `${API}/authorized_payments/search?preapproval_id=${ID_DEL_DEBITO}&offset=0&limit=50`;

  it("arma la llamada como dice la documentación y lee la respuesta de ejemplo", async () => {
    const { proveedor, llamadas } = armar({ [`GET ${URL_DE_LA_BUSQUEDA}`]: { cuerpo: ejemplo("cobros-del-debito") } });
    await expect(proveedor.cobrosDeLaSuscripcion(ID_DEL_DEBITO)).resolves.toEqual([
      {
        id: "7001002003",
        idDelDebito: ID_DEL_DEBITO,
        idDelPago: "9001002003",
        estado: "processed",
        fecha: new Date("2027-02-10T15:21:00.000-03:00"),
      },
      {
        id: "7001002004",
        idDelDebito: ID_DEL_DEBITO,
        idDelPago: null,
        estado: "scheduled",
        fecha: new Date("2027-03-10T15:20:00.000-03:00"),
      },
    ]);
    expect(Object.keys(llamadas[0]!.cabeceras)).toEqual(["authorization"]);
  });

  it("pide las páginas que siguen hasta tener todos", async () => {
    const pagina = ejemplo("cobros-del-debito") as { results: Array<Record<string, unknown>> };
    const primera = { paging: { offset: 0, limit: 50, total: 51 }, results: Array.from({ length: 50 }, (_, i) => ({ ...pagina.results[0], id: 1000 + i })) };
    const segunda = { paging: { offset: 50, limit: 50, total: 51 }, results: [{ ...pagina.results[1], id: 2000 }] };
    const { proveedor, llamadas } = armar({
      [`GET ${URL_DE_LA_BUSQUEDA}`]: { cuerpo: primera },
      [`GET ${API}/authorized_payments/search?preapproval_id=${ID_DEL_DEBITO}&offset=50&limit=50`]: { cuerpo: segunda },
    });
    const cobros = await proveedor.cobrosDeLaSuscripcion(ID_DEL_DEBITO);
    expect(cobros).toHaveLength(51);
    expect(cobros.at(-1)?.id).toBe("2000");
    expect(llamadas).toHaveLength(2);
  });
});

describe("consultarCobroDelDebito", () => {
  it("arma la llamada como dice la documentación y lee la respuesta de ejemplo", async () => {
    const { proveedor, llamadas } = armar({ [`GET ${API}/authorized_payments/7001002003`]: { cuerpo: ejemplo("cobro-del-debito") } });
    await expect(proveedor.consultarCobroDelDebito("7001002003")).resolves.toEqual({
      id: "7001002003",
      idDelDebito: ID_DEL_DEBITO,
      idDelPago: "9001002003",
      estado: "processed",
      fecha: new Date("2027-02-10T15:21:00.000-03:00"),
    });
    expect(llamadas[0]).toMatchObject({ metodo: "GET", cuerpo: null });
    expect(Object.keys(llamadas[0]!.cabeceras)).toEqual(["authorization"]);
  });
});

describe("crearCobroUnico", () => {
  it("arma la llamada como dice la documentación", async () => {
    const { proveedor, llamadas } = armar({ [`POST ${API}/checkout/preferences`]: { estado: 201, cuerpo: ejemplo("preferencia-creada") } });
    await proveedor.crearCobroUnico(pedidoDeCobroUnico(), `${REFERENCIA_DEL_COBRO}-1`);
    expect(llamadas[0]).toMatchObject({ metodo: "POST", url: `${API}/checkout/preferences` });
    expect(llamadas[0]!.cabeceras).toEqual({
      authorization: `Bearer ${TOKEN}`,
      "content-type": "application/json",
      "x-idempotency-key": `${REFERENCIA_DEL_COBRO}-1`,
    });
    expect(llamadas[0]!.cuerpo).toEqual({
      items: [{ id: REFERENCIA_DEL_COBRO, title: "Diseño del sitio", quantity: 1, unit_price: 450000, currency_id: "ARS" }],
      payer: { email: CORREO },
      payment_methods: { installments: 3, excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] },
      external_reference: REFERENCIA_DEL_COBRO,
      back_urls: {
        success: "https://axs.ejemplo.test/panel/cobros",
        pending: "https://axs.ejemplo.test/panel/cobros",
        failure: "https://axs.ejemplo.test/panel/cobros",
      },
      expires: true,
      expiration_date_from: "2027-01-10T18:00:00.000Z",
      expiration_date_to: "2027-01-13T18:00:00.000Z",
    });
  });

  it("una preferencia no lleva notification_url ni date_of_expiration y excluye ticket y atm", async () => {
    const { proveedor, llamadas } = armar({ [`POST ${API}/checkout/preferences`]: { estado: 201, cuerpo: ejemplo("preferencia-creada") } });
    await proveedor.crearCobroUnico(pedidoDeCobroUnico(), "clave-1");
    const cuerpo = llamadas[0]!.cuerpo as Record<string, unknown>;
    expect(cuerpo).not.toHaveProperty("notification_url");
    expect(cuerpo).not.toHaveProperty("date_of_expiration");
    expect(cuerpo["payment_methods"]).toMatchObject({ excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] });
    expect(cuerpo).toMatchObject({ expires: true });
  });

  it("lee la respuesta de ejemplo", async () => {
    const { proveedor } = armar({ [`POST ${API}/checkout/preferences`]: { estado: 201, cuerpo: ejemplo("preferencia-creada") } });
    await expect(proveedor.crearCobroUnico(pedidoDeCobroUnico(), "clave-1")).resolves.toEqual({
      id: "400500600-1a2b3c4d-5e6f-7081-92a3-b4c5d6e7f809",
      urlDePago: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=400500600-1a2b3c4d-5e6f-7081-92a3-b4c5d6e7f809",
    });
  });
});

describe("consultarPago", () => {
  it("arma la llamada como dice la documentación y lee la respuesta de ejemplo", async () => {
    const { proveedor, llamadas } = armar({ [`GET ${API}/v1/payments/9001002003`]: { cuerpo: ejemplo("pago") } });
    await expect(proveedor.consultarPago("9001002003")).resolves.toEqual({
      id: "9001002003",
      estado: "approved",
      referencia: REFERENCIA_DEL_DEBITO,
      idDelDebito: ID_DEL_DEBITO,
      monto: 25000,
      fecha: new Date("2027-02-10T15:21:30.000-03:00"),
    });
    expect(llamadas[0]).toMatchObject({ metodo: "GET", cuerpo: null });
    expect(Object.keys(llamadas[0]!.cabeceras)).toEqual(["authorization"]);
  });

  it("un transaction_amount que no es un número falla con ErrorDelProveedor", async () => {
    const { proveedor } = armar({ [`GET ${API}/v1/payments/9001002003`]: { cuerpo: { ...ejemplo("pago"), transaction_amount: "25000" } } });
    await expect(proveedor.consultarPago("9001002003")).rejects.toBeInstanceOf(ErrorDelProveedor);
  });

  it("un transaction_amount con centavos falla con ErrorDelProveedor: los montos son pesos enteros", async () => {
    const { proveedor } = armar({ [`GET ${API}/v1/payments/9001002003`]: { cuerpo: { ...ejemplo("pago"), transaction_amount: 25000.5 } } });
    await expect(proveedor.consultarPago("9001002003")).rejects.toBeInstanceOf(ErrorDelProveedor);
  });
});

describe("pagosPorReferencia", () => {
  it("arma la llamada como dice la documentación y lee la respuesta de ejemplo", async () => {
    const url = `${API}/v1/payments/search?external_reference=${REFERENCIA_DEL_COBRO}&sort=date_created&criteria=asc&offset=0&limit=50`;
    const { proveedor, llamadas } = armar({ [`GET ${url}`]: { cuerpo: ejemplo("pagos-por-referencia") } });
    await expect(proveedor.pagosPorReferencia(REFERENCIA_DEL_COBRO)).resolves.toEqual([
      {
        id: "9001002100",
        estado: "rejected",
        referencia: REFERENCIA_DEL_COBRO,
        idDelDebito: null,
        monto: 450000,
        fecha: new Date("2027-01-10T15:05:00.000-03:00"),
      },
      {
        id: "9001002101",
        estado: "approved",
        referencia: REFERENCIA_DEL_COBRO,
        idDelDebito: null,
        monto: 450000,
        fecha: new Date("2027-01-10T15:09:10.000-03:00"),
      },
    ]);
    expect(Object.keys(llamadas[0]!.cabeceras)).toEqual(["authorization"]);
  });
});

describe("verificarAviso", () => {
  function avisoFirmado(secreto: string): AvisoCrudo {
    const ts = "1798898400";
    const v1 = firmarAviso({ dataId: "9001002003", idDeLaPeticion: "peticion-1", ts }, secreto);
    return {
      consulta: new URLSearchParams({ "data.id": "9001002003", type: "payment" }),
      cabeceras: new Headers({ "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "peticion-1" }),
      cuerpo: JSON.stringify({ type: "payment", data: { id: "9001002003" } }),
    };
  }

  it("verifica con el secreto de avisos, no con el token, y no llama a nadie", () => {
    const { proveedor, llamadas } = armar({});
    expect(proveedor.verificarAviso(avisoFirmado(SECRETO))).toMatchObject({
      topico: "payment",
      idDelRecurso: "9001002003",
      idDeLaPeticion: "peticion-1",
      cuerpo: JSON.stringify({ type: "payment", data: { id: "9001002003" } }),
    });
    expect(proveedor.verificarAviso(avisoFirmado(TOKEN))).toBeNull();
    expect(proveedor.verificarAviso(avisoFirmado("otro-secreto"))).toBeNull();
    expect(llamadas).toEqual([]);
  });

  it("dice cuánto se aleja el ts de su reloj, sin rechazar uno de hace una hora (D45)", () => {
    const { fetch } = fetchDeTabla({});
    const ahora = { ahora: () => new Date(1_798_898_400_000) };
    const alDia = new ProveedorMercadoPago({ token: TOKEN, secretoDeAvisos: SECRETO, fetch, reloj: ahora });
    expect(alDia.verificarAviso(avisoFirmado(SECRETO))?.diferenciaDeTs).toBe(0);

    const unaHoraDespues = { ahora: () => new Date(1_798_898_400_000 + 3_600_000) };
    const tarde = new ProveedorMercadoPago({ token: TOKEN, secretoDeAvisos: SECRETO, fetch, reloj: unaHoraDespues });
    expect(tarde.verificarAviso(avisoFirmado(SECRETO))?.diferenciaDeTs).toBe(3_600_000);
  });
});

describe("las cabeceras", () => {
  it("un POST lleva X-Idempotency-Key y un GET no", async () => {
    const { proveedor, llamadas } = armar({
      [`POST ${API}/preapproval`]: { estado: 201, cuerpo: ejemplo("debito-creado") },
      [`POST ${API}/checkout/preferences`]: { estado: 201, cuerpo: ejemplo("preferencia-creada") },
      [`GET ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: ejemplo("debito") },
      [`PUT ${API}/preapproval/${ID_DEL_DEBITO}`]: { cuerpo: ejemplo("debito-cancelado") },
      [`GET ${API}/v1/payments/9001002003`]: { cuerpo: ejemplo("pago") },
    });
    await proveedor.crearSuscripcion(pedidoDeDebito(), "clave-del-debito");
    await proveedor.crearCobroUnico(pedidoDeCobroUnico(), "clave-del-link");
    await proveedor.consultarSuscripcion(ID_DEL_DEBITO);
    await proveedor.cancelarSuscripcion(ID_DEL_DEBITO);
    await proveedor.consultarPago("9001002003");

    const claves = llamadas.map((llamada) => [llamada.metodo, llamada.cabeceras["x-idempotency-key"] ?? null]);
    expect(claves).toEqual([
      ["POST", "clave-del-debito"],
      ["POST", "clave-del-link"],
      ["GET", null],
      ["PUT", null],
      ["GET", null],
    ]);
  });

  it(`cada llamada se corta a los ${TIEMPO_DE_ESPERA_MS} ms`, async () => {
    expect(TIEMPO_DE_ESPERA_MS).toBe(10_000);
    const tiempo = vi.spyOn(AbortSignal, "timeout");
    try {
      const { proveedor, llamadas } = armar({ [`GET ${API}/v1/payments/9001002003`]: { cuerpo: ejemplo("pago") } });
      await proveedor.consultarPago("9001002003");
      expect(tiempo).toHaveBeenCalledWith(10_000);
      expect(llamadas[0]!.senal).toBe(tiempo.mock.results[0]!.value);
    } finally {
      tiempo.mockRestore();
    }
  });
});

describe("los errores", () => {
  it("una respuesta con un campo que falta falla con ErrorDelProveedor", async () => {
    const { init_point: _sinLink, ...sinLink } = ejemplo("preferencia-creada");
    const { transaction_amount: _sinMonto, ...sinMonto } = ejemplo("pago");
    const { proveedor } = armar({
      [`POST ${API}/checkout/preferences`]: { estado: 201, cuerpo: sinLink },
      [`GET ${API}/v1/payments/9001002003`]: { cuerpo: sinMonto },
    });
    const sinElLink = await proveedor.crearCobroUnico(pedidoDeCobroUnico(), "clave-1").catch((error: unknown) => error);
    expect(sinElLink).toBeInstanceOf(ErrorDelProveedor);
    expect(sinElLink).toMatchObject({ message: MENSAJE_PROVEEDOR_NO_RESPONDIO, operacion: "crearCobroUnico" });
    await expect(proveedor.consultarPago("9001002003")).rejects.toBeInstanceOf(ErrorDelProveedor);
  });

  it("una respuesta que no es JSON falla con ErrorDelProveedor", async () => {
    const { proveedor } = armar({ [`GET ${API}/v1/payments/9001002003`]: { cuerpo: "<html>mantenimiento</html>" } });
    await expect(proveedor.consultarPago("9001002003")).rejects.toBeInstanceOf(ErrorDelProveedor);
  });

  it("un 500 y un tiempo agotado dan ErrorDelProveedor con el mensaje de la tabla", async () => {
    const { proveedor } = armar({
      [`GET ${API}/v1/payments/1`]: { estado: 500, cuerpo: { message: "internal_error", error: "internal_error", status: 500 } },
      [`GET ${API}/v1/payments/2`]: async () => {
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      },
      [`POST ${API}/preapproval`]: { estado: 400, cuerpo: ejemplo("error-400") },
    });

    const delQuinientos = await proveedor.consultarPago("1").catch((error: unknown) => error);
    expect(delQuinientos).toBeInstanceOf(ErrorDelProveedor);
    expect(delQuinientos).toMatchObject({ message: MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp: 500, operacion: "consultarPago" });

    const agotado = await proveedor.consultarPago("2").catch((error: unknown) => error);
    // Un tiempo agotado es `ProveedorNoRespondio`: quien llama deja la fila pendiente y reintenta con la misma clave (D58).
    expect(agotado).toBeInstanceOf(ProveedorNoRespondio);
    expect(agotado).toBeInstanceOf(ErrorDelProveedor);
    expect(agotado).toMatchObject({ message: MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp: null, operacion: "consultarPago" });

    const delCuatrocientos = await proveedor.crearSuscripcion(pedidoDeDebito(), "clave-1").catch((error: unknown) => error);
    expect(delCuatrocientos).toBeInstanceOf(ErrorDelProveedor);
    expect(delCuatrocientos).not.toBeInstanceOf(ProveedorNoRespondio);
    expect(delCuatrocientos).toMatchObject({ message: MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp: 400, operacion: "crearSuscripcion" });
  });

  it("cada error deja una línea en el log con la operación y el estado, sin el cuerpo de la petición", async () => {
    const { proveedor, lineas } = armar({ [`POST ${API}/preapproval`]: { estado: 400, cuerpo: ejemplo("error-400") } });
    await proveedor.crearSuscripcion(pedidoDeDebito(), "clave-1").catch(() => undefined);
    expect(lineas).toHaveLength(1);
    expect(lineas[0]!.objeto).toMatchObject({
      operacion: "crearSuscripcion",
      metodo: "POST",
      url: `${API}/preapproval`,
      estadoHttp: 400,
      respuesta: { error: "bad_request", message: "Invalid value for auto_recurring.transaction_amount" },
    });
    const registrado = JSON.stringify(lineas);
    expect(registrado).not.toContain("Suscripción mensual de Axs");
    expect(registrado).not.toContain(REFERENCIA_DEL_DEBITO);
  });

  it("ningún mensaje de error ni línea del log contiene el token", async () => {
    // Mercado Pago repite en su error el token y el correo del pagador: ni así llegan al log.
    const eco = { message: `invalid access token ${TOKEN} for ${CORREO}`, error: `Bearer ${TOKEN}`, status: 401 };
    const { transaction_amount: _sinMonto, ...sinMonto } = ejemplo("pago");
    const { proveedor, lineas } = armar({
      [`POST ${API}/preapproval`]: { estado: 401, cuerpo: eco },
      [`POST ${API}/checkout/preferences`]: { estado: 500, cuerpo: eco },
      [`GET ${API}/v1/payments/1`]: async () => {
        throw new TypeError(`fetch failed: ${TOKEN}`);
      },
      [`GET ${API}/v1/payments/2`]: { cuerpo: sinMonto },
      [`GET ${API}/preapproval/${ID_DEL_DEBITO}`]: { estado: 503, cuerpo: `servicio no disponible ${TOKEN}` },
    });

    const errores = [
      await proveedor.crearSuscripcion(pedidoDeDebito(), "clave-1").catch((error: unknown) => error),
      await proveedor.crearCobroUnico(pedidoDeCobroUnico(), "clave-2").catch((error: unknown) => error),
      await proveedor.consultarPago("1").catch((error: unknown) => error),
      await proveedor.consultarPago("2").catch((error: unknown) => error),
      await proveedor.consultarSuscripcion(ID_DEL_DEBITO).catch((error: unknown) => error),
    ];
    expect(errores.every((error) => error instanceof ErrorDelProveedor)).toBe(true);
    expect(lineas).toHaveLength(errores.length);

    const capturado = [
      ...errores.map((error) => `${String(error)} ${JSON.stringify(error)} ${(error as Error).stack ?? ""}`),
      ...errores.map((error) => JSON.stringify(Object.entries(error as object))),
      JSON.stringify(lineas),
    ].join("\n");
    expect(capturado).not.toContain(TOKEN);
    expect(capturado).not.toContain(SECRETO);
    expect(capturado).not.toContain(CORREO);
    // Las cabeceras se anotan, sin la autorización; de un error de red, solo su nombre.
    expect(lineas[0]!.objeto).toMatchObject({ cabeceras: { authorization: "[oculto]" } });
    expect(lineas[2]!.objeto).toMatchObject({ estadoHttp: null, causa: "TypeError" });
  });

  it("el token que Mercado Pago repite justo donde se corta su mensaje tampoco llega al log, ni un pedazo", async () => {
    // El mensaje se corta a 500 caracteres y el código a 200: el token empieza antes del corte y termina después.
    const mensaje = `${"x".repeat(500 - 10)}${TOKEN}`;
    const codigo = `${"y".repeat(200 - 10)}${TOKEN}`;
    const { proveedor, lineas } = armar({ [`GET ${API}/v1/payments/1`]: { estado: 401, cuerpo: { message: mensaje, error: codigo } } });
    await proveedor.consultarPago("1").catch(() => undefined);
    expect(lineas).toHaveLength(1);
    const registrado = JSON.stringify(lineas);
    expect(registrado).not.toContain(TOKEN.slice(0, 10));
    expect(registrado).toContain("[oculto]");
  });

  it.each([
    ["el token vacío", { token: "" }],
    ["el token en blanco", { token: "   " }],
    ["el secreto de avisos vacío", { secretoDeAvisos: "" }],
    ["el secreto de avisos en blanco", { secretoDeAvisos: " \t " }],
  ])("no se arma con %s", (_caso, cambio) => {
    const { fetch } = fetchDeTabla({});
    expect(() => new ProveedorMercadoPago({ token: TOKEN, secretoDeAvisos: SECRETO, fetch, ...cambio })).toThrow(
      /Mercado Pago necesita/,
    );
  });

  it("el adaptador no guarda el token ni el secreto donde se enumeren o se serialicen", () => {
    const { proveedor } = armar({});
    const { fetch } = fetchDeTabla({});
    const cliente = new ClienteDeMercadoPago({ token: TOKEN, fetch, urlBase: API, registro: { warn: () => undefined }, secretos: [TOKEN] });
    const serializado = [proveedor, cliente].map((objeto) => `${JSON.stringify(objeto)} ${JSON.stringify(Object.entries(objeto))}`).join(" ");
    expect(serializado).not.toContain(TOKEN);
    expect(serializado).not.toContain(SECRETO);
  });
});

describe("sinSecretos", () => {
  it("quita la autorización, tapa los secretos dondequiera que estén y los correos", () => {
    const limpio = sinSecretos(
      {
        cabeceras: { Authorization: `Bearer ${TOKEN}`, "x-idempotency-key": "clave-1" },
        anidado: [{ texto: `token ${TOKEN} y secreto ${SECRETO}`, correo: CORREO }],
        numero: 400,
        nulo: null,
      },
      [TOKEN, SECRETO],
    );
    expect(limpio).toEqual({
      cabeceras: { Authorization: "[oculto]", "x-idempotency-key": "clave-1" },
      anidado: [{ texto: "token [oculto] y secreto [oculto]", correo: "[correo]" }],
      numero: 400,
      nulo: null,
    });
  });

  it("un secreto vacío no tapa nada", () => {
    expect(sinSecretos({ texto: "sin secretos" }, [""])).toEqual({ texto: "sin secretos" });
  });
});
