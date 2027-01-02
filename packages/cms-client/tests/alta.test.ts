import { afterEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import * as barril from "../src";
import {
  AltaCreadaSchema,
  CABECERA_DE_LA_CLAVE_DEL_ALTA,
  CABECERA_DE_LA_SOLUCION_DEL_ALTA,
  CABECERA_DEL_DESAFIO_DEL_ALTA,
  CABECERA_DEL_TOKEN_DEL_ALTA,
  DesafioDelAltaSchema,
  ErrorCms,
  MENSAJES_DE_LOS_CAMPOS_DEL_ALTA,
  OpcionesDelAltaSchema,
  PaletaCambiadaSchema,
  PedidoDeAltaSchema,
  PagoIniciadoSchema,
  PedidoDeConsultaSchema,
  PedidoDePagoSchema,
  PedidoDePaletaSchema,
  PedidoDeTransferenciaSchema,
  ResumenDelAltaSchema,
  EstadoDelAltaSchema,
  TransferenciaInformadaSchema,
  cambiarPaletaDelAlta,
  consultarEstadoDelAlta,
  crearAlta,
  informarTransferenciaDelAlta,
  mandarConsulta,
  obtenerOpcionesDelAlta,
  obtenerResumenDelAlta,
  obtenerVistaPreviaDelAlta,
  pagarAlta,
  pedirDesafio,
} from "../src";
import { contenidoDeSabrina } from "../src/fixtures/contenidoDeSabrina";
import type { PedidoDeAlta, PedidoDeConsulta } from "../src";

const BASE = "http://cms.prueba";
const CLAVE = "A".repeat(43);
const REFERENCIA = "abcdefghijklmnopqrstuvwx";

const OPCIONES = {
  altaSolaAbierta: true,
  rubros: [{ clave: "marcaPersonal", etiqueta: "Marca personal" }],
  colores: [{ clave: "rosa", etiqueta: "Rosa", muestra: "#E0709A" }],
  transferenciaDisponible: false,
  condiciones: { version: "0123456789ab", texto: "Las condiciones del servicio." },
};

const PEDIDO: PedidoDeAlta = {
  rubro: "marcaPersonal",
  nombre: "Lucía",
  marca: "Lucía Benítez",
  colores: ["rosa", "verde"],
  prefiereOscuro: false,
  desafio: "datos.firma",
  solucion: "123",
};

const CONSULTA: PedidoDeConsulta = {
  plan: "aMedida",
  nombre: "Lucía",
  correo: "lucia@ejemplo.invalid",
  desafio: "datos.firma",
  solucion: "123",
};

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

describe("obtenerOpcionesDelAlta", () => {
  it("lee las opciones sin cookies y valida la respuesta con Zod", async () => {
    const simulado = simularFetch(respuesta(OPCIONES));
    await expect(obtenerOpcionesDelAlta({ baseUrl: BASE })).resolves.toEqual(OPCIONES);
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/opciones`);
    expect(simulado.mock.calls[0]![1]).toMatchObject({ credentials: "omit" });
  });

  it("rechaza una respuesta que no cumple el esquema", async () => {
    simularFetch(respuesta({ ...OPCIONES, rubros: [{ clave: "restaurantes", etiqueta: "Restaurantes" }] }));
    await expect(obtenerOpcionesDelAlta({ baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("un error del CMS lanza ErrorCms con el estado", async () => {
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "9" }));
    const error = await obtenerOpcionesDelAlta({ baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorCms);
    expect(error).toMatchObject({ estado: 429, reintentarEnSegundos: 9 });
  });
});

describe("pedirDesafio", () => {
  it("pide el desafío sin cookies ni caché y valida la respuesta", async () => {
    const simulado = simularFetch(respuesta({ desafio: "datos.firma", dificultad: 16 }));
    await expect(pedirDesafio({ baseUrl: BASE })).resolves.toEqual({ desafio: "datos.firma", dificultad: 16 });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/desafio`);
    expect(simulado.mock.calls[0]![1]).toMatchObject({ credentials: "omit", cache: "no-store" });
  });

  it("rechaza una dificultad que no es un entero positivo", async () => {
    simularFetch(respuesta({ desafio: "datos.firma", dificultad: 0 }));
    await expect(pedirDesafio({ baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });
});

describe("crearAlta", () => {
  it("manda el pedido por POST, sin cookies ni caché, y devuelve la clave y la referencia validadas", async () => {
    const simulado = simularFetch(respuesta({ clave: CLAVE, referencia: REFERENCIA }, 201));
    await expect(crearAlta(PEDIDO, { baseUrl: BASE })).resolves.toEqual({ clave: CLAVE, referencia: REFERENCIA });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/nueva`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["credentials"]).toBe("omit");
    expect(opciones["cache"]).toBe("no-store");
    expect(JSON.parse(opciones["body"] as string)).toEqual(PEDIDO);
  });

  it("rechaza una clave que no tiene la forma", async () => {
    simularFetch(respuesta({ clave: "corta", referencia: REFERENCIA }, 201));
    await expect(crearAlta(PEDIDO, { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("un rechazo lanza ErrorCms con el estado y el mensaje que escribió el CMS para la persona", async () => {
    simularFetch(respuesta({ error: "Escribí tu nombre, de 2 a 30 letras." }, 400));
    const error = await crearAlta(PEDIDO, { baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorCms);
    expect(error).toMatchObject({ estado: 400, message: "Escribí tu nombre, de 2 a 30 letras." });
  });

  it("un 429 lleva lo que pide esperar y un error sin mensaje usa el de siempre", async () => {
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "30" }));
    expect(await crearAlta(PEDIDO, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 429, reintentarEnSegundos: 30 });
    simularFetch(new Response("<html>caído</html>", { status: 502 }));
    expect(await crearAlta(PEDIDO, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 502, message: "No se pudo crear la vista previa" });
  });
});

describe("mandarConsulta", () => {
  it("manda la consulta por POST sin cookies y devuelve { ok: true }", async () => {
    const simulado = simularFetch(respuesta({ ok: true }));
    await expect(mandarConsulta(CONSULTA, { baseUrl: BASE })).resolves.toEqual({ ok: true });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/consultas`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["credentials"]).toBe("omit");
    expect(JSON.parse(opciones["body"] as string)).toEqual(CONSULTA);
  });

  it("rechaza una respuesta que no es { ok: true }", async () => {
    simularFetch(respuesta({ ok: false }));
    await expect(mandarConsulta(CONSULTA, { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("un rechazo lanza ErrorCms con su mensaje", async () => {
    simularFetch(respuesta({ error: "Ese correo no parece válido. Revisalo." }, 400));
    expect(await mandarConsulta(CONSULTA, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({
      estado: 400,
      message: "Ese correo no parece válido. Revisalo.",
    });
  });
});

describe("los esquemas", () => {
  it("el pedido de alta acepta el pedido completo y la trampa vacía", () => {
    expect(PedidoDeAltaSchema.safeParse(PEDIDO).success).toBe(true);
    expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, sitioWeb: "" }).success).toBe(true);
  });

  it("el pedido de alta es estricto: un campo que no es suyo lo rechaza, un monto o un cliente incluidos", () => {
    for (const intruso of [{ monto: 1 }, { clienta: 1 }, { sitio: 1 }, { molde: "perfumes" }, { persona: 1 }]) {
      expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, ...intruso }).success).toBe(false);
    }
  });

  it("el nombre y la marca van de 2 a 30 caracteres, sin contar los espacios de los costados, y cada uno con su mensaje", () => {
    const mensaje = (campo: "nombre" | "marca", valor: unknown) => {
      const leido = PedidoDeAltaSchema.safeParse({ ...PEDIDO, [campo]: valor });
      return leido.success ? null : leido.error.issues[0]!.message;
    };
    expect(mensaje("nombre", "A")).toBe("Escribí tu nombre, de 2 a 30 letras.");
    expect(mensaje("nombre", " A ")).toBe("Escribí tu nombre, de 2 a 30 letras.");
    expect(mensaje("nombre", "A".repeat(31))).toBe("Escribí tu nombre, de 2 a 30 letras.");
    expect(mensaje("nombre", 7)).toBe("Escribí tu nombre, de 2 a 30 letras.");
    expect(mensaje("nombre", "Ana\nPérez")).toBe("Escribí tu nombre, de 2 a 30 letras.");
    expect(mensaje("nombre", "Ana")).toBeNull();
    expect(mensaje("nombre", "A".repeat(30))).toBeNull();
    expect(mensaje("marca", "B")).toBe("El nombre de la marca va de 2 a 30 letras.");
    expect(mensaje("marca", "B".repeat(31))).toBe("El nombre de la marca va de 2 a 30 letras.");
    expect(mensaje("marca", "Bo")).toBeNull();
  });

  it("los colores son hasta tres de los nueve, y más de tres da su mensaje", () => {
    const leido = PedidoDeAltaSchema.safeParse({ ...PEDIDO, colores: ["rosa", "rojo", "azul", "gris"] });
    expect(leido.success).toBe(false);
    expect(leido.success ? "" : leido.error.issues[0]!.message).toBe("Elegí hasta tres colores.");
    expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, colores: [] }).success).toBe(true);
    expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, colores: ["marron"] }).success).toBe(false);
  });

  it("solo los moldes genéricos son rubros", () => {
    expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, rubro: "perfumes" }).success).toBe(true);
    expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, rubro: "sabrina" }).success).toBe(false);
    expect(PedidoDeAltaSchema.safeParse({ ...PEDIDO, rubro: "restaurantes" }).success).toBe(false);
  });

  it("la consulta pide un correo con forma de correo y su mensaje, y es estricta", () => {
    expect(PedidoDeConsultaSchema.safeParse(CONSULTA).success).toBe(true);
    const sinForma = PedidoDeConsultaSchema.safeParse({ ...CONSULTA, correo: "lucia" });
    expect(sinForma.success ? "" : sinForma.error.issues[0]!.message).toBe("Ese correo no parece válido. Revisalo.");
    expect(PedidoDeConsultaSchema.safeParse({ ...CONSULTA, monto: 1 }).success).toBe(false);
    expect(PedidoDeConsultaSchema.safeParse({ ...CONSULTA, plan: "otro" }).success).toBe(false);
    expect(PedidoDeConsultaSchema.safeParse({ ...CONSULTA, mensaje: "x".repeat(1001) }).success).toBe(false);
    expect(PedidoDeConsultaSchema.safeParse({ ...CONSULTA, rubroLibre: "x".repeat(61) }).success).toBe(false);
  });

  it("las opciones, la clave creada y el desafío exigen su forma", () => {
    expect(OpcionesDelAltaSchema.safeParse(OPCIONES).success).toBe(true);
    expect(OpcionesDelAltaSchema.safeParse({ ...OPCIONES, condiciones: {} }).success).toBe(false);
    expect(OpcionesDelAltaSchema.safeParse({ ...OPCIONES, condiciones: { version: "0123456789ab" } }).success).toBe(false);
    expect(AltaCreadaSchema.safeParse({ clave: CLAVE, referencia: REFERENCIA }).success).toBe(true);
    expect(AltaCreadaSchema.safeParse({ clave: CLAVE, referencia: "ABC" }).success).toBe(false);
    expect(DesafioDelAltaSchema.safeParse({ desafio: "a.b", dificultad: 18 }).success).toBe(true);
    expect(DesafioDelAltaSchema.safeParse({ desafio: "a.b", dificultad: 1.5 }).success).toBe(false);
  });

  it("los mensajes de los campos son los del plan y no llevan raya larga", () => {
    expect(Object.values(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA).sort()).toEqual(
      [
        "Ese correo no parece válido. Revisalo.",
        "El nombre de la marca va de 2 a 30 letras.",
        "Elegí hasta tres colores.",
        "Escribí tu nombre, de 2 a 30 letras.",
        "Escribí de dónde y cuándo transferiste, en hasta 300 caracteres.",
        "Para pagar tenés que aceptar las condiciones.",
      ].sort(),
    );
    for (const mensaje of Object.values(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA)) expect(mensaje).not.toContain("—");
  });

  it("salen por el barril las funciones y los esquemas", () => {
    for (const nombre of [
      "AltaCreadaSchema",
      "DesafioDelAltaSchema",
      "OpcionesDelAltaSchema",
      "PedidoDeAltaSchema",
      "PedidoDeConsultaSchema",
      "PedidoDePaletaSchema",
      "PaletaCambiadaSchema",
      "ResumenDelAltaSchema",
      "PagoIniciadoSchema",
      "PedidoDePagoSchema",
      "PedidoDeTransferenciaSchema",
      "TransferenciaInformadaSchema",
      "EstadoDelAltaSchema",
      "cambiarPaletaDelAlta",
      "consultarEstadoDelAlta",
      "crearAlta",
      "informarTransferenciaDelAlta",
      "mandarConsulta",
      "obtenerOpcionesDelAlta",
      "obtenerResumenDelAlta",
      "obtenerVistaPreviaDelAlta",
      "pagarAlta",
      "pedirDesafio",
    ]) {
      expect(barril, nombre).toHaveProperty(nombre);
    }
  });
});

const RESUMEN = {
  referencia: REFERENCIA,
  estado: "vistaPrevia",
  origen: "sola",
  rubro: "marcaPersonal",
  nombre: "Lucía",
  marca: "Lucía Benítez",
  paleta: "lapacho",
  direccionDelSitio: "https://lucia.sitios.ejemplo.invalid",
  direccionDeLaVista: "https://lucia.sitios.ejemplo.invalid/vista-previa/alta?token=datos.firma",
  venceEl: "2027-03-11T15:00:00.000Z",
  correo: null,
  motivoDelRechazo: null,
  reabrible: false,
};

describe("obtenerResumenDelAlta", () => {
  it("manda la clave solo en su cabecera (nunca en la dirección), sin cookies ni caché, y valida el resumen con Zod", async () => {
    const simulado = simularFetch(respuesta(RESUMEN));

    await expect(obtenerResumenDelAlta(CLAVE, { baseUrl: BASE })).resolves.toEqual(RESUMEN);

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/actual`);
    expect(simulado.mock.calls[0]![0]).not.toContain(CLAVE);
    const opciones = simulado.mock.calls[0]![1] as unknown as { headers: Record<string, string>; credentials: string; cache: string; method?: string };
    expect(opciones.headers).toEqual({ [CABECERA_DE_LA_CLAVE_DEL_ALTA]: CLAVE });
    expect(opciones.credentials).toBe("omit");
    expect(opciones.cache).toBe("no-store");
    expect(opciones.method).toBeUndefined();
  });

  it("con una prueba de trabajo resuelta la manda en sus dos cabeceras, y sin ella no manda ninguna", async () => {
    const simulado = simularFetch(respuesta(RESUMEN));

    await obtenerResumenDelAlta(CLAVE, { baseUrl: BASE, prueba: { desafio: "datos.firma", solucion: "1234" } });

    const opciones = simulado.mock.calls[0]![1] as unknown as { headers: Record<string, string> };
    expect(opciones.headers).toEqual({
      [CABECERA_DE_LA_CLAVE_DEL_ALTA]: CLAVE,
      [CABECERA_DEL_DESAFIO_DEL_ALTA]: "datos.firma",
      [CABECERA_DE_LA_SOLUCION_DEL_ALTA]: "1234",
    });
  });

  it("rechaza un resumen que no cumple el esquema: una paleta que no es de ninguna, un estado que no es de una vista previa", async () => {
    simularFetch(respuesta({ ...RESUMEN, paleta: "rosa" }));
    await expect(obtenerResumenDelAlta(CLAVE, { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
    simularFetch(respuesta({ ...RESUMEN, estado: "pagada" }));
    await expect(obtenerResumenDelAlta(CLAVE, { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("acepta los nulos de una vista previa de Axs sin plazo ni dirección, con su correo", () => {
    expect(
      ResumenDelAltaSchema.safeParse({ ...RESUMEN, origen: "axs", venceEl: null, direccionDeLaVista: null, direccionDelSitio: null, correo: "ana@ejemplo.invalid" }).success,
    ).toBe(true);
  });

  it("trae el motivo del rechazo de la transferencia, o null; sin el campo no es un resumen", () => {
    expect(ResumenDelAltaSchema.safeParse({ ...RESUMEN, estado: "pagando", motivoDelRechazo: "No encontramos esa transferencia." }).success).toBe(true);
    const { motivoDelRechazo: _sinMotivo, ...sinElCampo } = RESUMEN;
    expect(ResumenDelAltaSchema.safeParse(sinElCampo).success).toBe(false);
    const { reabrible: _sinReabrible, ...sinReabrible } = RESUMEN;
    expect(ResumenDelAltaSchema.safeParse(sinReabrible).success).toBe(false);
  });

  it("un 404 lanza ErrorCms con el mensaje del CMS y un 429 con lo que pide esperar", async () => {
    simularFetch(respuesta({ error: "Este enlace venció o no existe." }, 404));
    expect(await obtenerResumenDelAlta(CLAVE, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 404, message: "Este enlace venció o no existe." });
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "12" }));
    expect(await obtenerResumenDelAlta(CLAVE, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 429, reintentarEnSegundos: 12 });
  });
});

describe("cambiarPaletaDelAlta", () => {
  it("manda { paleta } por POST con la clave en su cabecera, sin cookies ni caché, y devuelve la paleta que quedó", async () => {
    const simulado = simularFetch(respuesta({ paleta: "noche" }));

    await expect(cambiarPaletaDelAlta(CLAVE, "noche", { baseUrl: BASE })).resolves.toEqual({ paleta: "noche" });

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/actual/paleta`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["headers"]).toEqual({ "Content-Type": "application/json", [CABECERA_DE_LA_CLAVE_DEL_ALTA]: CLAVE });
    expect(opciones["credentials"]).toBe("omit");
    expect(opciones["cache"]).toBe("no-store");
    expect(JSON.parse(opciones["body"] as string)).toEqual({ paleta: "noche" });
  });

  it("una paleta de otro molde lanza ErrorCms con el mensaje que escribió el CMS", async () => {
    simularFetch(respuesta({ error: "Esa paleta no es de este molde." }, 400));
    expect(await cambiarPaletaDelAlta(CLAVE, "oud", { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 400, message: "Esa paleta no es de este molde." });
  });

  it("los esquemas: el pedido es estricto y la respuesta es una de las siete paletas", () => {
    expect(PedidoDePaletaSchema.safeParse({ paleta: "noche" }).success).toBe(true);
    expect(PedidoDePaletaSchema.safeParse({ paleta: "noche", cliente: 1 }).success).toBe(false);
    expect(PedidoDePaletaSchema.safeParse({ paleta: "" }).success).toBe(false);
    expect(PaletaCambiadaSchema.safeParse({ paleta: "oud" }).success).toBe(true);
    expect(PaletaCambiadaSchema.safeParse({ paleta: "rosa" }).success).toBe(false);
  });
});

describe("obtenerVistaPreviaDelAlta", () => {
  it("manda el token en su cabecera y el slug en la consulta, sin cookies ni caché, y valida el contenido con el contrato", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));

    const contenido = await obtenerVistaPreviaDelAlta("lucia", "datos.firma", { baseUrl: BASE });

    expect(contenido.slug).toBe(contenidoDeSabrina.slug);
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/vista-previa?slug=lucia`);
    expect(simulado.mock.calls[0]![0]).not.toContain("datos.firma");
    expect(simulado.mock.calls[0]![1]).toMatchObject({ headers: { [CABECERA_DEL_TOKEN_DEL_ALTA]: "datos.firma" }, credentials: "omit", cache: "no-store" });
  });

  it("un slug con caracteres raros se codifica", async () => {
    const simulado = simularFetch(respuesta(contenidoDeSabrina));
    await obtenerVistaPreviaDelAlta("a&b=c", "datos.firma", { baseUrl: BASE });
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/vista-previa?slug=a%26b%3Dc`);
  });

  it("un 404 lanza ErrorCms y un contenido que no cumple el contrato, ZodError", async () => {
    simularFetch(respuesta({ error: "Este enlace venció o no existe." }, 404));
    expect(await obtenerVistaPreviaDelAlta("lucia", "datos.firma", { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 404, message: "Este enlace venció o no existe." });
    simularFetch(respuesta({ slug: "lucia" }));
    await expect(obtenerVistaPreviaDelAlta("lucia", "datos.firma", { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });
});

const PEDIDO_DE_PAGO = {
  periodicidad: "mensual",
  medio: "automatico",
  correo: "lucia@ejemplo.invalid",
  aceptaLasCondiciones: true,
  versionDeLasCondiciones: "0123456789ab",
} as const;

describe("pagarAlta", () => {
  it("manda el pedido por POST con la clave solo en su cabecera, sin cookies ni caché, y devuelve el link validado", async () => {
    const simulado = simularFetch(respuesta({ medio: "automatico", urlDePago: "https://pago.ejemplo.invalid/abc" }));

    await expect(pagarAlta(CLAVE, PEDIDO_DE_PAGO, { baseUrl: BASE })).resolves.toEqual({ medio: "automatico", urlDePago: "https://pago.ejemplo.invalid/abc" });

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/actual/pagar`);
    expect(simulado.mock.calls[0]![0]).not.toContain(CLAVE);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["headers"]).toEqual({ "Content-Type": "application/json", [CABECERA_DE_LA_CLAVE_DEL_ALTA]: CLAVE });
    expect(opciones["credentials"]).toBe("omit");
    expect(opciones["cache"]).toBe("no-store");
    expect(JSON.parse(opciones["body"] as string)).toEqual(PEDIDO_DE_PAGO);
  });

  it("por transferencia devuelve los datos, el monto y hasta cuándo", async () => {
    const pago = { medio: "transferencia", datosDeTransferencia: "Alias: axs.cobros", monto: 29900, venceEl: "2027-03-13T15:00:00.000Z" };
    simularFetch(respuesta(pago));
    await expect(pagarAlta(CLAVE, { ...PEDIDO_DE_PAGO, medio: "transferencia" }, { baseUrl: BASE })).resolves.toEqual(pago);
  });

  it("un rechazo del CMS lanza ErrorCms con su mensaje y, en un 429, lo que pide esperar", async () => {
    simularFetch(respuesta({ error: "Ya hay un pago en curso. Esperá a que se confirme." }, 409));
    expect(await pagarAlta(CLAVE, PEDIDO_DE_PAGO, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 409, message: "Ya hay un pago en curso. Esperá a que se confirme." });
    simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "30" }));
    expect(await pagarAlta(CLAVE, PEDIDO_DE_PAGO, { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 429, reintentarEnSegundos: 30 });
  });

  it("una respuesta que no cumple el esquema es un ZodError", async () => {
    simularFetch(respuesta({ medio: "automatico" }));
    await expect(pagarAlta(CLAVE, PEDIDO_DE_PAGO, { baseUrl: BASE })).rejects.toBeInstanceOf(ZodError);
  });

  it("el pedido es estricto: ningún monto, cliente, sitio ni molde, y aceptar las condiciones es verdadero o nada", () => {
    expect(PedidoDePagoSchema.safeParse(PEDIDO_DE_PAGO).success).toBe(true);
    expect(PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, codigoDeCupon: "BIENVENIDA15" }).success).toBe(true);
    for (const intruso of [{ monto: 1 }, { clienta: 1 }, { sitio: 1 }, { molde: "perfumes" }, { plan: "aMedida" }]) {
      expect(PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, ...intruso }).success, JSON.stringify(intruso)).toBe(false);
    }
    const sinAceptar = PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, aceptaLasCondiciones: false });
    expect(sinAceptar.success).toBe(false);
    expect(sinAceptar.error?.issues[0]?.message).toBe("Para pagar tenés que aceptar las condiciones.");
    const sinCampo = PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, aceptaLasCondiciones: undefined });
    expect(sinCampo.error?.issues[0]?.message).toBe("Para pagar tenés que aceptar las condiciones.");
    expect(PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, correo: "no-es-un-correo" }).error?.issues[0]?.message).toBe("Ese correo no parece válido. Revisalo.");
    expect(PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, periodicidad: "semanal" }).success).toBe(false);
    expect(PedidoDePagoSchema.safeParse({ ...PEDIDO_DE_PAGO, medio: "efectivo" }).success).toBe(false);
  });

  it("la respuesta es el link de un débito o los datos de una transferencia, y nada más que eso", () => {
    expect(PagoIniciadoSchema.safeParse({ medio: "automatico", urlDePago: "https://pago.ejemplo.invalid/abc" }).success).toBe(true);
    expect(PagoIniciadoSchema.safeParse({ medio: "automatico", urlDePago: "" }).success).toBe(false);
    expect(PagoIniciadoSchema.safeParse({ medio: "transferencia", datosDeTransferencia: "x", monto: 29900, venceEl: "2027-03-13T15:00:00.000Z" }).success).toBe(true);
    expect(PagoIniciadoSchema.safeParse({ medio: "transferencia", datosDeTransferencia: "x", monto: 29900.5, venceEl: "2027-03-13T15:00:00.000Z" }).success).toBe(false);
    expect(PagoIniciadoSchema.safeParse({ medio: "transferencia", urlDePago: "x" }).success).toBe(false);
  });
});

describe("informarTransferenciaDelAlta", () => {
  it("manda { datos } por POST con la clave en su cabecera y devuelve { ok: true }", async () => {
    const simulado = simularFetch(respuesta({ ok: true }));

    await expect(informarTransferenciaDelAlta(CLAVE, "Desde Banco Ejemplo a las 10", { baseUrl: BASE })).resolves.toEqual({ ok: true });

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/actual/transferencia`);
    const opciones = simulado.mock.calls[0]![1] as unknown as Record<string, unknown>;
    expect(opciones["method"]).toBe("POST");
    expect(opciones["headers"]).toEqual({ "Content-Type": "application/json", [CABECERA_DE_LA_CLAVE_DEL_ALTA]: CLAVE });
    expect(opciones["credentials"]).toBe("omit");
    expect(JSON.parse(opciones["body"] as string)).toEqual({ datos: "Desde Banco Ejemplo a las 10" });
  });

  it("otro texto sobre una transferencia ya informada lanza ErrorCms con el mensaje del CMS", async () => {
    simularFetch(respuesta({ error: "Ya nos avisaste de esta transferencia." }, 409));
    expect(await informarTransferenciaDelAlta(CLAVE, "otro", { baseUrl: BASE }).catch((e: unknown) => e)).toMatchObject({ estado: 409, message: "Ya nos avisaste de esta transferencia." });
  });

  it("los esquemas: de 1 a 300 caracteres y nada más en el cuerpo", () => {
    expect(PedidoDeTransferenciaSchema.safeParse({ datos: "x" }).success).toBe(true);
    expect(PedidoDeTransferenciaSchema.safeParse({ datos: "x".repeat(300) }).success).toBe(true);
    expect(PedidoDeTransferenciaSchema.safeParse({ datos: "x".repeat(301) }).error?.issues[0]?.message).toBe("Escribí de dónde y cuándo transferiste, en hasta 300 caracteres.");
    expect(PedidoDeTransferenciaSchema.safeParse({ datos: "   " }).success).toBe(false);
    expect(PedidoDeTransferenciaSchema.safeParse({ datos: "x", cobroId: 1 }).success).toBe(false);
    expect(TransferenciaInformadaSchema.safeParse({ ok: true }).success).toBe(true);
    expect(TransferenciaInformadaSchema.safeParse({ ok: false }).success).toBe(false);
  });
});

describe("consultarEstadoDelAlta", () => {
  it("pregunta por la referencia, sin cookies ni caché y sin la clave, y valida la respuesta", async () => {
    const simulado = simularFetch(respuesta({ estado: "accesosEnviados", correoOculto: "l***@ejemplo.invalid" }));

    await expect(consultarEstadoDelAlta(REFERENCIA, { baseUrl: BASE })).resolves.toEqual({ estado: "accesosEnviados", correoOculto: "l***@ejemplo.invalid" });

    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/estado/${REFERENCIA}`);
    const opciones = simulado.mock.calls[0]![1] as unknown as { headers?: unknown; credentials: string; cache: string };
    expect(opciones.headers).toBeUndefined();
    expect(opciones.credentials).toBe("omit");
    expect(opciones.cache).toBe("no-store");
  });

  it("codifica la referencia y lanza ErrorCms ante un error del CMS", async () => {
    const simulado = simularFetch(respuesta({ error: "Demasiadas solicitudes" }, 429, { "Retry-After": "7" }));
    const error = await consultarEstadoDelAlta("a/b?c", { baseUrl: BASE }).catch((e: unknown) => e);
    expect(simulado.mock.calls[0]![0]).toBe(`${BASE}/api/altas/estado/a%2Fb%3Fc`);
    expect(error).toMatchObject({ estado: 429, reintentarEnSegundos: 7 });
  });

  it("la respuesta tiene solo `estado` y `correoOculto`: uno de siete estados y un texto o nada", () => {
    for (const estado of ["esperandoPago", "esperandoTransferencia", "rechazado", "pagado", "accesosDemorados", "accesosEnviados", "vencido"]) {
      expect(EstadoDelAltaSchema.safeParse({ estado, correoOculto: null }).success, estado).toBe(true);
    }
    expect(EstadoDelAltaSchema.safeParse({ estado: "pagada", correoOculto: null }).success).toBe(false);
    expect(EstadoDelAltaSchema.safeParse({ estado: "pagado", correoOculto: null, clave: "x" }).success).toBe(false);
    expect(EstadoDelAltaSchema.safeParse({ estado: "pagado" }).success).toBe(false);
  });
});
