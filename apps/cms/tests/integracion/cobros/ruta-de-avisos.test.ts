import { createHash, createHmac } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload } from "payload";
import { BYTES_MAXIMOS_DEL_CUERPO } from "@/collections/cobros/AvisosDePago";
import { ProveedorFalso } from "@/cobros/adaptadores/falso";
import { proveedorVigente } from "@/cobros/proveedor";
import type { AvisoCrudo } from "@/cobros/puertos";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import type { AvisoDePago } from "@/payload-types";
import { SECRETO_DE_AVISOS_DE_PRUEBA } from "../../soporte/entorno";
import { obtenerPayloadDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";
import { proveedorFalso } from "../../soporte/cobros";

/**
 * La ruta de los avisos de Mercado Pago (diseño de suscripciones y cobros, secciones 6, 9 y 21; D28, D45, D54, D60, D73), con el
 * proveedor falso: los avisos se firman con el secreto de prueba y entran por la ruta real. El Foco 1 del plan entero contra la ruta.
 *
 * Para que la base falle al guardar (L14 del preflight) la ruta toma `guardarAviso` de su módulo, y este test lo envuelve: llama al de
 * verdad salvo cuando un test le pide que lance. La base del archivo no se cierra nunca: la usan los otros tests.
 */
// `after` de `next/server` solo existe dentro de una petición de Next, y acá la ruta se llama directo: no hace nada. Procesar el aviso
// después del 200 lo prueba `procesar-aviso.test.ts`.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

vi.mock("@/cobros/servicios/guardarAviso", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/servicios/guardarAviso")>();
  return { ...original, guardarAviso: vi.fn(original.guardarAviso) };
});

const RUTA = "/api/cobros/avisos/mercado-pago";

let payload: Payload;
/** El proveedor que usa la ruta: el falso del proceso, con el secreto de prueba y el reloj del sistema. */
let proveedorDeLaRuta: ProveedorFalso;
/** Quien firma los avisos de los tests: el mismo secreto y la hora de verdad, para que el `ts` esté al día. */
let firmante: ProveedorFalso;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  // El que usa la ruta para verificar: el vigente, que sin credenciales en la base es el falso del entorno (D92).
  const proveedor = await proveedorVigente(payload);
  if (!(proveedor instanceof ProveedorFalso)) throw new Error("La suite tiene que usar el proveedor falso.");
  proveedorDeLaRuta = proveedor;
  firmante = proveedorFalso({ reloj: { ahora: () => new Date() } });
});

// El límite está en memoria y es del proceso: cada test manda desde su propia dirección, con un proxy propio delante.
beforeEach(() => {
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  // Un fallo pedido y no usado no pasa al test siguiente: vuelve al `guardarAviso` de verdad.
  vi.mocked(guardarAviso).mockReset();
});

let ultimaDireccion = 0;
function direccionNueva(): string {
  ultimaDireccion += 1;
  return `10.20.${Math.floor(ultimaDireccion / 250)}.${ultimaDireccion % 250}`;
}

let ultimoRecurso = 0;
function recursoNuevo(): { id: string } {
  ultimoRecurso += 1;
  return { id: `${9_100_000_000 + ultimoRecurso}` };
}

function avisoFirmado(opciones?: Parameters<ProveedorFalso["avisoFirmadoDe"]>[2] & { recurso?: { id: string } }): AvisoCrudo {
  return firmante.avisoFirmadoDe(opciones?.recurso ?? recursoNuevo(), "payment", opciones);
}

/** Manda el aviso como lo manda Mercado Pago, desde `direccion` (lo que agregó el proxy propio, al final de `x-forwarded-for`). */
function mandar(aviso: AvisoCrudo, direccion: string, opciones?: { inventada?: string }): Promise<Response> {
  const cabeceras: Record<string, string> = {};
  aviso.cabeceras.forEach((valor, clave) => {
    cabeceras[clave] = valor;
  });
  cabeceras["x-forwarded-for"] = opciones?.inventada === undefined ? direccion : `${opciones.inventada}, ${direccion}`;
  return pedir("POST", `${RUTA}?${aviso.consulta.toString()}`, { cabeceras, texto: aviso.cuerpo });
}

/** El mismo aviso con otra cabecera `x-signature` (o sin ella, con `null`). */
function conFirma(aviso: AvisoCrudo, firma: string | null): AvisoCrudo {
  const cabeceras = new Headers(aviso.cabeceras);
  if (firma === null) cabeceras.delete("x-signature");
  else cabeceras.set("x-signature", firma);
  return { ...aviso, cabeceras };
}

function partesDeLaFirma(aviso: AvisoCrudo): { ts: string; v1: string } {
  const [ts, v1] = (aviso.cabeceras.get("x-signature") ?? "").split(",").map((parte) => parte.split("=")[1]!);
  return { ts: ts!, v1: v1! };
}

async function filasDe(idDeLaPeticion: string): Promise<AvisoDePago[]> {
  const { docs } = await payload.find({
    collection: "avisos-de-pago",
    where: { idDeLaPeticion: { equals: idDeLaPeticion } },
    overrideAccess: true,
    depth: 0,
    pagination: false,
  });
  return docs;
}

/** Cuántas filas tiene cada colección: un aviso rechazado no deja ni una fila nueva en ninguna. */
async function filasDeCadaColeccion(): Promise<Record<string, number>> {
  const cuentas: Record<string, number> = {};
  for (const { slug } of payload.config.collections) {
    cuentas[slug] = (await payload.count({ collection: slug as never, overrideAccess: true })).totalDocs;
  }
  return cuentas;
}

function verificacionesDeLaRuta(): number {
  return proveedorDeLaRuta.llamadas.filter((llamada) => llamada.metodo === "verificarAviso").length;
}

/** La clave de respaldo de un aviso sin `x-request-id`, armada aparte con lo firmado: `data.id`, `ts` y `v1` (D60, nota a D75). */
function claveDeRespaldo(aviso: AvisoCrudo): string {
  const { ts, v1 } = partesDeLaFirma(aviso);
  const firmado = JSON.stringify([aviso.consulta.get("data.id")!.toLowerCase(), ts, v1]);
  return `sha256:${createHash("sha256").update(firmado).digest("hex")}`;
}

function lineasDelLog(espia: { mock: { calls: unknown[][] } }): string {
  return JSON.stringify(espia.mock.calls);
}

describe("Foco 1: un aviso falso responde 401 y no deja ni una fila", () => {
  async function esperarRechazo(aviso: AvisoCrudo): Promise<void> {
    const antes = await filasDeCadaColeccion();
    const respuesta = await mandar(aviso, direccionNueva());
    expect(respuesta.status).toBe(401);
    expect(await filasDeCadaColeccion()).toEqual(antes);
  }

  it("sin x-signature", async () => {
    await esperarRechazo(conFirma(avisoFirmado(), null));
  });

  it("con la firma de otro secreto", async () => {
    await esperarRechazo(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }));
  });

  it("con el data.id en mayúsculas y la firma calculada sobre el id en mayúsculas (D73)", async () => {
    const aviso = avisoFirmado({ recurso: { id: "2c93808a7fabcd01" } });
    const consulta = new URLSearchParams(aviso.consulta);
    consulta.set("data.id", "2C93808A7FABCD01");
    const { ts } = partesDeLaFirma(aviso);
    const manifiesto = `id:2C93808A7FABCD01;request-id:${aviso.cabeceras.get("x-request-id")};ts:${ts};`;
    const v1 = createHmac("sha256", SECRETO_DE_AVISOS_DE_PRUEBA).update(manifiesto).digest("hex");
    await esperarRechazo(conFirma({ ...aviso, consulta }, `ts=${ts},v1=${v1}`));
  });

  it("con una firma de otro largo", async () => {
    const aviso = avisoFirmado();
    const { ts, v1 } = partesDeLaFirma(aviso);
    await esperarRechazo(conFirma(aviso, `ts=${ts},v1=${v1}00`));
    await esperarRechazo(conFirma(aviso, `ts=${ts},v1=${v1.slice(0, -2)}`));
  });

  it("la respuesta no dice por qué se rechazó: los 401 tienen el mismo cuerpo", async () => {
    const aviso = avisoFirmado();
    const { ts, v1 } = partesDeLaFirma(aviso);
    const rechazos = [
      conFirma(aviso, null),
      avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }),
      conFirma(aviso, `ts=${ts},v1=${v1}00`),
      conFirma(aviso, `ts=${ts}`),
      conFirma(aviso, `v1=${v1}`),
    ];
    const cuerpos = new Set<string>();
    for (const rechazo of rechazos) {
      const respuesta = await mandar(rechazo, direccionNueva());
      expect(respuesta.status).toBe(401);
      cuerpos.add(await respuesta.text());
    }
    expect([...cuerpos]).toEqual([JSON.stringify({ error: "Aviso no válido" })]);
  });

  it("un aviso con firma inválida se anota en el log sin el cuerpo, el data.id ni la firma", async () => {
    const espia = vi.spyOn(payload.logger, "warn");
    const aviso = avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" });
    expect((await mandar(aviso, direccionNueva())).status).toBe(401);
    expect(espia).toHaveBeenCalled();
    const log = lineasDelLog(espia);
    expect(log).not.toContain(aviso.consulta.get("data.id"));
    expect(log).not.toContain("payment");
    expect(log).not.toContain(partesDeLaFirma(aviso).v1);
    expect(log).not.toContain(SECRETO_DE_AVISOS_DE_PRUEBA);
  });
});

describe("Foco 1: lo que Mercado Pago firma bien entra", () => {
  it("un data.id en mayúsculas cuya firma se calculó sobre el id en minúsculas verifica y se guarda en minúsculas (D73)", async () => {
    const aviso = avisoFirmado({ recurso: { id: "2c93808a7fabcd02" } });
    const consulta = new URLSearchParams(aviso.consulta);
    consulta.set("data.id", "2C93808A7FABCD02");
    const respuesta = await mandar({ ...aviso, consulta }, direccionNueva());
    expect(respuesta.status).toBe(200);
    const [fila] = await filasDe(aviso.cabeceras.get("x-request-id")!);
    expect(fila?.idDelRecurso).toBe("2c93808a7fabcd02");
  });

  it("un aviso bien firmado con un ts de hace una hora pasa, deja su fila y una línea en el log sin secretos (D45)", async () => {
    const espia = vi.spyOn(payload.logger, "warn");
    const haceUnaHora = String(Math.floor(Date.now() / 1000) - 3600);
    const aviso = avisoFirmado({ ts: haceUnaHora });

    expect((await mandar(aviso, direccionNueva())).status).toBe(200);
    expect(await filasDe(aviso.cabeceras.get("x-request-id")!)).toHaveLength(1);

    const lineas = espia.mock.calls.filter(([objeto]) => typeof objeto === "object" && objeto !== null && "diferenciaDeTsMs" in objeto);
    expect(lineas).toHaveLength(1);
    const [objeto] = lineas[0]!;
    expect((objeto as { diferenciaDeTsMs: number }).diferenciaDeTsMs).toBeGreaterThanOrEqual(3_600_000 - 5_000);
    expect((objeto as { diferenciaDeTsMs: number }).diferenciaDeTsMs).toBeLessThanOrEqual(3_600_000 + 5_000);
    const log = lineasDelLog(espia);
    expect(log).not.toContain(partesDeLaFirma(aviso).v1);
    expect(log).not.toContain(SECRETO_DE_AVISOS_DE_PRUEBA);
  });

  it("un aviso con el ts al día no deja esa línea", async () => {
    const espia = vi.spyOn(payload.logger, "warn");
    expect((await mandar(avisoFirmado(), direccionNueva())).status).toBe(200);
    expect(lineasDelLog(espia)).not.toContain("diferenciaDeTsMs");
  });

  it("el ts se lee en segundos y en milisegundos: en milisegundos al día pasa sin anotarse, y de hace una hora se anota", async () => {
    const espia = vi.spyOn(payload.logger, "warn");
    expect((await mandar(avisoFirmado({ ts: String(Date.now()) }), direccionNueva())).status).toBe(200);
    expect(lineasDelLog(espia)).not.toContain("diferenciaDeTsMs");

    expect((await mandar(avisoFirmado({ ts: String(Date.now() - 3_600_000) }), direccionNueva())).status).toBe(200);
    expect(lineasDelLog(espia)).toContain("diferenciaDeTsMs");
  });

  it("un aviso sin x-request-id, firmado sin esa parte, pasa y se guarda con la clave de respaldo (D60)", async () => {
    const aviso = avisoFirmado({ idDeLaPeticion: null });
    expect(aviso.cabeceras.has("x-request-id")).toBe(false);

    expect((await mandar(aviso, direccionNueva())).status).toBe(200);
    const clave = claveDeRespaldo(aviso);
    const filas = await filasDe(clave);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ topico: "payment", idDelRecurso: aviso.consulta.get("data.id"), estado: "recibido" });

    // El mismo aviso otra vez da la misma clave: una sola fila.
    expect((await mandar(aviso, direccionNueva())).status).toBe(200);
    expect(await filasDe(clave)).toHaveLength(1);
  });

  it("un aviso sin x-request-id capturado y reenviado con otro cuerpo u otro tópico no deja otra fila (nota a D75)", async () => {
    const aviso = avisoFirmado({ idDeLaPeticion: null });
    expect((await mandar(aviso, direccionNueva())).status).toBe(200);

    const otroCuerpo = { ...aviso, cuerpo: JSON.stringify({ type: "payment", data: { id: aviso.consulta.get("data.id") }, relleno: "otro" }) };
    expect((await mandar(otroCuerpo, direccionNueva())).status).toBe(200);
    const consulta = new URLSearchParams(aviso.consulta);
    consulta.set("type", "subscription_preapproval");
    expect((await mandar({ ...aviso, consulta }, direccionNueva())).status).toBe(200);

    const { totalDocs } = await payload.count({
      collection: "avisos-de-pago",
      where: { idDelRecurso: { equals: aviso.consulta.get("data.id") } },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(1);
  });
});

describe("guardar antes de contestar (D28)", () => {
  it("un aviso válido responde 200 y deja una fila recibida", async () => {
    const aviso = avisoFirmado();
    const antes = Date.now();
    const respuesta = await mandar(aviso, direccionNueva());
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ recibido: true });

    const filas = await filasDe(aviso.cabeceras.get("x-request-id")!);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({
      topico: "payment",
      idDelRecurso: aviso.consulta.get("data.id"),
      estado: "recibido",
      intentos: 0,
      cuerpo: JSON.parse(aviso.cuerpo),
    });
    expect(Date.parse(filas[0]!.recibidoEn)).toBeGreaterThanOrEqual(antes - 1_000);
    expect(Date.parse(filas[0]!.recibidoEn)).toBeLessThanOrEqual(Date.now() + 1_000);
  });

  it("el mismo aviso dos veces deja una fila", async () => {
    const aviso = avisoFirmado({ idDeLaPeticion: "peticion-repetida-de-la-ruta" });
    expect((await mandar(aviso, direccionNueva())).status).toBe(200);
    expect((await mandar(aviso, direccionNueva())).status).toBe(200);
    expect(await filasDe("peticion-repetida-de-la-ruta")).toHaveLength(1);
  });

  it("el mismo aviso dos veces a la vez también deja una fila", async () => {
    const aviso = avisoFirmado({ idDeLaPeticion: "peticion-repetida-a-la-vez" });
    const respuestas = await Promise.all([mandar(aviso, direccionNueva()), mandar(aviso, direccionNueva())]);
    expect(respuestas.map((respuesta) => respuesta.status)).toEqual([200, 200]);
    expect(await filasDe("peticion-repetida-a-la-vez")).toHaveLength(1);
  });

  it("si la base no puede guardar, responde 500 sin el detalle, y el reintento de Mercado Pago guarda", async () => {
    const espia = vi.spyOn(payload.logger, "error");
    vi.mocked(guardarAviso).mockRejectedValueOnce(new Error(`la base no responde ${SECRETO_DE_AVISOS_DE_PRUEBA}`));
    const aviso = avisoFirmado();

    const respuesta = await mandar(aviso, direccionNueva());
    expect(respuesta.status).toBe(500);
    const cuerpo = await respuesta.text();
    expect(cuerpo).not.toContain("la base no responde");
    expect(await filasDe(aviso.cabeceras.get("x-request-id")!)).toHaveLength(0);
    // Del error se anota solo su nombre: el mensaje de la base puede traer valores del aviso.
    expect(espia).toHaveBeenCalled();
    expect(lineasDelLog(espia)).not.toContain("la base no responde");
    expect(lineasDelLog(espia)).not.toContain(SECRETO_DE_AVISOS_DE_PRUEBA);

    expect((await mandar(aviso, direccionNueva())).status).toBe(200);
    expect(await filasDe(aviso.cabeceras.get("x-request-id")!)).toHaveLength(1);
  });

  it("un cuerpo de más de 16 KB responde 413 sin verificar y sin guardar", async () => {
    const recurso = recursoNuevo();
    const base = avisoFirmado({ recurso });
    const relleno = "a".repeat(BYTES_MAXIMOS_DEL_CUERPO);
    const grande = { ...base, cuerpo: JSON.stringify({ type: "payment", data: { id: recurso.id }, relleno }) };

    const verificaciones = verificacionesDeLaRuta();
    const respuesta = await mandar(grande, direccionNueva());
    expect(respuesta.status).toBe(413);
    expect(verificacionesDeLaRuta()).toBe(verificaciones);
    expect(await filasDe(base.cabeceras.get("x-request-id")!)).toHaveLength(0);
  });

  it("un cuerpo de 16 KB justos se acepta", async () => {
    const recurso = recursoNuevo();
    const base = avisoFirmado({ recurso });
    const sinRelleno = JSON.stringify({ type: "payment", data: { id: recurso.id }, relleno: "" });
    const cuerpo = JSON.stringify({ type: "payment", data: { id: recurso.id }, relleno: "a".repeat(BYTES_MAXIMOS_DEL_CUERPO - sinRelleno.length) });
    expect(Buffer.byteLength(cuerpo)).toBe(BYTES_MAXIMOS_DEL_CUERPO);

    expect((await mandar({ ...base, cuerpo }, direccionNueva())).status).toBe(200);
    expect(await filasDe(base.cabeceras.get("x-request-id")!)).toHaveLength(1);
  });
});

describe("el límite cuenta solo las firmas que fallan (D54)", () => {
  it("cien avisos válidos seguidos desde la misma dirección responden 200", async () => {
    const direccion = direccionNueva();
    const estados: number[] = [];
    for (let i = 0; i < 100; i += 1) estados.push((await mandar(avisoFirmado(), direccion)).status);
    expect(estados).toEqual(Array(100).fill(200));
  });

  it("31 firmas inválidas en un minuto dan 429 a la 31", async () => {
    const direccion = direccionNueva();
    const invalido = () => avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" });
    for (let i = 0; i < 30; i += 1) expect((await mandar(invalido(), direccion)).status).toBe(401);

    const rechazada = await mandar(invalido(), direccion);
    expect(rechazada.status).toBe(429);
    const espera = Number(rechazada.headers.get("Retry-After"));
    expect(espera).toBeGreaterThanOrEqual(1);
    expect(espera).toBeLessThanOrEqual(60);
  });

  it("con el límite pasado, un aviso bien firmado de la misma dirección responde 200 y se guarda (D54)", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 31; i += 1) await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccion);
    expect((await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccion)).status).toBe(429);

    const bueno = avisoFirmado();
    expect((await mandar(bueno, direccion)).status).toBe(200);
    expect(await filasDe(bueno.cabeceras.get("x-request-id")!)).toHaveLength(1);
  });

  it("el límite de otra ruta no llena el de avisos: 60 pedidos de contenido con la clave de los avisos no cambian nada", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 60; i += 1) {
      await pedir("GET", "/api/sitios/no-existe-este-slug/contenido", { cabeceras: { "x-forwarded-for": `cobros:avisos:${direccion}` } });
    }
    const estados: number[] = [];
    for (let i = 0; i < 30; i += 1) estados.push((await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccion)).status);
    expect(estados).toEqual(Array(30).fill(401));
  });

  it("las firmas inválidas de una dirección no le cuentan a otra", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 30; i += 1) await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccion);
    expect((await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccionNueva())).status).toBe(401);
    expect((await mandar(avisoFirmado(), direccionNueva())).status).toBe(200);
  });

  it("la clave es la dirección de confianza: un primer valor inventado en x-forwarded-for no la cambia", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 30; i += 1) {
      const respuesta = await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccion, { inventada: `192.0.2.${i}` });
      expect(respuesta.status).toBe(401);
    }
    const otraInventada = await mandar(avisoFirmado({ secreto: "otro-secreto-que-no-es-el-de-avisos" }), direccion, { inventada: "192.0.2.200" });
    expect(otraInventada.status).toBe(429);
  });
});

describe("guardarAviso", () => {
  function verificado(idDeLaPeticion: string | null, cuerpo = JSON.stringify({ type: "payment" })) {
    return { topico: "payment", idDelRecurso: recursoNuevo().id, idDeLaPeticion, cuerpo, partesFirmadas: { ts: `${Date.now()}`, v1: "ab".repeat(32) } };
  }

  it("repetido, responde nuevo: false con el id de la fila que ya estaba", async () => {
    const aviso = verificado("peticion-de-guardar-aviso");
    const primero = await guardarAviso(payload, aviso);
    expect(primero.nuevo).toBe(true);
    expect(await guardarAviso(payload, aviso)).toEqual({ id: primero.id, nuevo: false });
  });

  it("dos a la vez con el mismo x-request-id dejan una fila, y uno solo es nuevo", async () => {
    const aviso = verificado("peticion-de-guardar-aviso-a-la-vez");
    const resultados = await Promise.all([guardarAviso(payload, aviso), guardarAviso(payload, aviso)]);
    expect(resultados.filter((resultado) => resultado.nuevo)).toHaveLength(1);
    expect(new Set(resultados.map((resultado) => resultado.id)).size).toBe(1);
    expect(await filasDe("peticion-de-guardar-aviso-a-la-vez")).toHaveLength(1);
  });

  it("sin x-request-id usa el SHA-256 de lo firmado, data.id, ts y v1 (valor fijo calculado aparte)", async () => {
    const v1 = "5d1f8c0e3b2a49f6a7c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4";
    const aviso = { topico: "payment", idDelRecurso: "9100000777", idDeLaPeticion: null, cuerpo: "{}", partesFirmadas: { ts: "1798898400", v1 } };
    const { id } = await guardarAviso(payload, aviso);
    const [fila] = await filasDe("sha256:22c4bcffc4f2a5565cc38f759d3f27c8dbd3309264905220dbb06502c838f789");
    expect(fila?.id).toBe(id);
  });

  it("sin x-request-id, otro cuerpo u otro tópico del mismo aviso firmado es la misma fila; otro ts es otra", async () => {
    const aviso = verificado(null, JSON.stringify({ type: "payment", data: { id: "uno" } }));
    const { id } = await guardarAviso(payload, aviso);

    expect(await guardarAviso(payload, { ...aviso, cuerpo: JSON.stringify({ type: "payment", data: { id: "dos" } }) })).toEqual({ id, nuevo: false });
    expect(await guardarAviso(payload, { ...aviso, topico: "subscription_preapproval" })).toEqual({ id, nuevo: false });

    const otro = await guardarAviso(payload, { ...aviso, partesFirmadas: { ts: "1", v1: aviso.partesFirmadas.v1 } });
    expect(otro.nuevo).toBe(true);
    expect(otro.id).not.toBe(id);
  });

  it("un cuerpo que no es JSON se guarda sin cuerpo: la firma no lo mira y el aviso no se pierde", async () => {
    const { id, nuevo } = await guardarAviso(payload, verificado("peticion-con-cuerpo-que-no-es-json", "esto no es json"));
    expect(nuevo).toBe(true);
    const fila = await payload.findByID({ collection: "avisos-de-pago", id, overrideAccess: true, depth: 0 });
    expect(fila.cuerpo ?? null).toBeNull();
  });
});
