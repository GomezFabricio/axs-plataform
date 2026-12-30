import { afterEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import * as barril from "../src";
import {
  ErrorCms,
  CotizacionSchema,
  EstadoDelPagoSchema,
  PedidoDeArrepentimientoSchema,
  PedidoDeCotizacionSchema,
  PreciosPublicosSchema,
  RUTA_DEL_ARREPENTIMIENTO,
  consultarEstadoDelPago,
  cotizar,
  obtenerPrecios,
  pedirArrepentimiento,
} from "../src";
import type { PreciosPublicos } from "../src";

const BASE = "http://cms.prueba";

const PRECIOS: PreciosPublicos = {
  moneda: "ARS",
  vigenteDesde: "2026-12-01",
  proximaLista: { vigenteDesde: "2027-04-01" },
  descuentoAnual: 20,
  planes: [
    { clave: "generico", nombre: "Plan genérico", descripcion: "Para empezar.", pagoInicial: 0, cuotasDelPagoInicial: 1, mensual: 29900, anual: 287040 },
    { clave: "aMedida", nombre: "Plan a medida", descripcion: "Diseño propio.", pagoInicial: 300000, cuotasDelPagoInicial: 3, mensual: 49900, anual: 479040 },
  ],
  extras: [{ clave: "seccionAdicional", nombre: "Sección adicional", descripcion: "Una más.", monto: 25000, desde: false }],
};

const COTIZACION = {
  plan: "generico",
  periodicidad: "mensual",
  moneda: "ARS",
  precioDeLista: 29900,
  descuentoAnual: 20,
  cupon: { codigo: "AMIGA10", descuento: 2990, periodos: 1 },
  total: 26910,
  totalSiguiente: 29900,
} as const;

function respuesta(cuerpo: unknown, estado = 200, cabeceras: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { "content-type": "application/json", ...cabeceras } });
}

function simularFetch(res: Response) {
  const simulado = vi.fn(async (_url: string, _opciones?: RequestInit) => res);
  vi.stubGlobal("fetch", simulado);
  return simulado;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("obtenerPrecios", () => {
  it("pide los precios con revalidate 300 y valida la respuesta con Zod", async () => {
    const simulado = simularFetch(respuesta(PRECIOS));
    await expect(obtenerPrecios({ baseUrl: BASE })).resolves.toEqual(PRECIOS);
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/cobros/precios`);
    expect((simulado.mock.calls[0]![1] as unknown as Record<string, unknown>)["next"]).toEqual({ revalidate: 300 });
  });

  it("acepta que no haya próxima lista", async () => {
    simularFetch(respuesta({ ...PRECIOS, proximaLista: null }));
    await expect(obtenerPrecios({ baseUrl: BASE })).resolves.toMatchObject({ proximaLista: null });
  });

  it("rechaza una respuesta que no cumple el esquema", async () => {
    simularFetch(respuesta({ ...PRECIOS, planes: [{ ...PRECIOS.planes[0], clave: "premium" }] }));
    await expect(obtenerPrecios({ baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("un error del CMS lanza ErrorCms con el estado y lo que pide esperar un 429", async () => {
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "17" }));
    const error = await obtenerPrecios({ baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorCms);
    expect(error).toMatchObject({ estado: 429, reintentarEnSegundos: 17 });
  });
});

describe("cotizar", () => {
  it("manda solo el plan, la periodicidad y el código, por POST y sin cookies ni caché", async () => {
    const simulado = simularFetch(respuesta({ ok: true, cotizacion: COTIZACION }));
    await cotizar({ plan: "generico", periodicidad: "mensual", codigoDeCupon: "AMIGA10" }, { baseUrl: BASE });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/cobros/cotizar`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["credentials"]).toBe("omit");
    expect(opciones["cache"]).toBe("no-store");
    expect(JSON.parse(opciones["body"] as string)).toEqual({ plan: "generico", periodicidad: "mensual", codigoDeCupon: "AMIGA10" });
  });

  it("devuelve la cotización validada", async () => {
    simularFetch(respuesta({ ok: true, cotizacion: COTIZACION }));
    await expect(cotizar({ plan: "generico", periodicidad: "mensual" }, { baseUrl: BASE })).resolves.toEqual({ ok: true, cotizacion: COTIZACION });
  });

  it("devuelve el mensaje de un cupón que no vale, sin lanzar", async () => {
    simularFetch(respuesta({ ok: false, mensaje: "Ese cupón no existe o ya no vale." }));
    await expect(cotizar({ plan: "generico", periodicidad: "anual", codigoDeCupon: "NOEXISTE" }, { baseUrl: BASE })).resolves.toEqual({
      ok: false,
      mensaje: "Ese cupón no existe o ya no vale.",
    });
  });

  it("rechaza una cotización que no cumple el esquema", async () => {
    simularFetch(respuesta({ ok: true, cotizacion: { ...COTIZACION, total: 26910.5 } }));
    await expect(cotizar({ plan: "generico", periodicidad: "mensual" }, { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("un 429 lanza ErrorCms con los segundos que pide esperar", async () => {
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "42" }));
    const error = await cotizar({ plan: "generico", periodicidad: "mensual" }, { baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toMatchObject({ estado: 429, reintentarEnSegundos: 42 });
  });
});

describe("los esquemas", () => {
  it("la cotización exige enteros y un plan y una periodicidad conocidos", () => {
    expect(CotizacionSchema.safeParse(COTIZACION).success).toBe(true);
    expect(CotizacionSchema.safeParse({ ...COTIZACION, plan: "otro" }).success).toBe(false);
    expect(CotizacionSchema.safeParse({ ...COTIZACION, periodicidad: "semanal" }).success).toBe(false);
    expect(CotizacionSchema.safeParse({ ...COTIZACION, precioDeLista: 1.5 }).success).toBe(false);
  });

  it("el pedido de cotización ignora lo que no es suyo, un monto incluido", () => {
    const leido = PedidoDeCotizacionSchema.parse({ plan: "generico", periodicidad: "mensual", total: 1, monto: 1, codigoDeCupon: "AMIGA10" });
    expect(leido).toEqual({ plan: "generico", periodicidad: "mensual", codigoDeCupon: "AMIGA10" });
  });

  it("los precios públicos exigen la moneda ARS", () => {
    expect(PreciosPublicosSchema.safeParse(PRECIOS).success).toBe(true);
    expect(PreciosPublicosSchema.safeParse({ ...PRECIOS, moneda: "USD" }).success).toBe(false);
  });

  it("el plazo de arrepentimiento viene en días enteros, y sin él los precios siguen valiendo (un CMS de antes no lo manda)", () => {
    expect(PreciosPublicosSchema.parse({ ...PRECIOS, diasDeArrepentimiento: 10 }).diasDeArrepentimiento).toBe(10);
    expect(PreciosPublicosSchema.parse(PRECIOS).diasDeArrepentimiento).toBeUndefined();
    expect(PreciosPublicosSchema.safeParse({ ...PRECIOS, diasDeArrepentimiento: 10.5 }).success).toBe(false);
    expect(PreciosPublicosSchema.safeParse({ ...PRECIOS, diasDeArrepentimiento: 0 }).success).toBe(false);
    expect(PreciosPublicosSchema.safeParse({ ...PRECIOS, diasDeArrepentimiento: "10" }).success).toBe(false);
  });

  it("salen por el barril las funciones y los esquemas", () => {
    for (const nombre of [
      "obtenerPrecios",
      "cotizar",
      "consultarEstadoDelPago",
      "pedirArrepentimiento",
      "PedidoDeArrepentimientoSchema",
      "RespuestaDeArrepentimientoSchema",
      "PreciosPublicosSchema",
      "CotizacionSchema",
      "PedidoDeCotizacionSchema",
      "EstadoDelPagoSchema",
    ] as const) {
      expect(barril[nombre]).toBeDefined();
    }
  });
});

describe("consultarEstadoDelPago", () => {
  it("pide el estado de esa referencia sin caché ni cookies y devuelve solo el estado", async () => {
    const simulado = simularFetch(respuesta({ estado: "pagado", monto: 29900 }));

    await expect(consultarEstadoDelPago("abcdefghijklmnopqrstuvwx", { baseUrl: BASE })).resolves.toEqual({ estado: "pagado" });

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/cobros/estado/abcdefghijklmnopqrstuvwx`);
    expect(simulado.mock.calls[0]![1]).toMatchObject({ credentials: "omit", cache: "no-store" });
  });

  it("escapa la referencia en la dirección", async () => {
    const simulado = simularFetch(respuesta({ estado: "esperandoPago" }));
    await consultarEstadoDelPago("a/b?c", { baseUrl: BASE });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/cobros/estado/a%2Fb%3Fc`);
  });

  it("lanza ErrorCms con el estado ante un 404 o un 429, y los segundos que pide esperar", async () => {
    simularFetch(respuesta({ error: "No se puede consultar ese pago ahora." }, 404));
    await expect(consultarEstadoDelPago("x", { baseUrl: BASE })).rejects.toMatchObject({ estado: 404 });
    simularFetch(respuesta({ error: "No se puede consultar ese pago ahora." }, 429, { "Retry-After": "30" }));
    const error = await consultarEstadoDelPago("x", { baseUrl: BASE }).catch((motivo: unknown) => motivo);
    expect(error).toBeInstanceOf(ErrorCms);
    expect(error).toMatchObject({ estado: 429, reintentarEnSegundos: 30 });
  });

  it("el esquema acepta solo los cuatro estados", () => {
    for (const estado of ["esperandoPago", "pagado", "rechazado", "vencido"]) expect(EstadoDelPagoSchema.safeParse({ estado }).success, estado).toBe(true);
    expect(EstadoDelPagoSchema.safeParse({ estado: "aprobado" }).success).toBe(false);
  });
});

describe("pedirArrepentimiento", () => {
  const MENSAJE = "Recibimos tu pedido. Te mandamos un correo con el código del trámite.";

  it("manda el correo y el sitio por POST, como JSON, sin cookies ni caché, y devuelve el mensaje", async () => {
    const simulado = simularFetch(respuesta({ mensaje: MENSAJE }));
    const devuelto = await pedirArrepentimiento({ correo: "lucia@ejemplo.com.ar", sitio: "luciabenitez.com.ar" }, { baseUrl: BASE });
    expect(devuelto).toEqual({ mensaje: MENSAJE });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/cobros/arrepentimiento`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["credentials"]).toBe("omit");
    expect(opciones["cache"]).toBe("no-store");
    expect(opciones["headers"]).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(opciones["body"] as string)).toEqual({ correo: "lucia@ejemplo.com.ar", sitio: "luciabenitez.com.ar" });
  });

  it("un 429 lanza ErrorCms con los segundos que pide esperar", async () => {
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "retry-after": "1800" }));
    const error = await pedirArrepentimiento({ correo: "lucia@ejemplo.com.ar", sitio: "Lucía" }, { baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorCms);
    expect(error).toMatchObject({ estado: 429, reintentarEnSegundos: 1800 });
  });

  it("el pedido exige un correo con forma de correo y un sitio, recortados, y descarta lo demás", () => {
    expect(PedidoDeArrepentimientoSchema.parse({ correo: "  lucia@ejemplo.com.ar ", sitio: " Lucía ", monto: 1 })).toEqual({
      correo: "lucia@ejemplo.com.ar",
      sitio: "Lucía",
    });
    expect(PedidoDeArrepentimientoSchema.safeParse({ correo: "lucia", sitio: "Lucía" }).success).toBe(false);
    expect(PedidoDeArrepentimientoSchema.safeParse({ correo: "lucia@ejemplo.com.ar", sitio: "   " }).success).toBe(false);
    expect(PedidoDeArrepentimientoSchema.safeParse({ correo: `${"a".repeat(250)}@ejemplo.com.ar`, sitio: "Lucía" }).success).toBe(false);
  });

  it("la dirección del botón es la de los correos", () => {
    expect(RUTA_DEL_ARREPENTIMIENTO).toBe("/legales/arrepentimiento");
  });
});
