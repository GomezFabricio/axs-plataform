import { afterEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import * as barril from "../src";
import {
  AltaCreadaSchema,
  DesafioDelAltaSchema,
  ErrorCms,
  MENSAJES_DE_LOS_CAMPOS_DEL_ALTA,
  OpcionesDelAltaSchema,
  PedidoDeAltaSchema,
  PedidoDeConsultaSchema,
  crearAlta,
  mandarConsulta,
  obtenerOpcionesDelAlta,
  pedirDesafio,
} from "../src";
import type { PedidoDeAlta, PedidoDeConsulta } from "../src";

const BASE = "http://cms.prueba";
const CLAVE = "A".repeat(43);
const REFERENCIA = "abcdefghijklmnopqrstuvwx";

const OPCIONES = {
  altaSolaAbierta: true,
  rubros: [{ clave: "marcaPersonal", etiqueta: "Marca personal" }],
  colores: [{ clave: "rosa", etiqueta: "Rosa", muestra: "#E0709A" }],
  transferenciaDisponible: false,
  condiciones: { version: "0123456789ab" },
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
      "crearAlta",
      "mandarConsulta",
      "obtenerOpcionesDelAlta",
      "pedirDesafio",
    ]) {
      expect(barril, nombre).toHaveProperty(nombre);
    }
  });
});
