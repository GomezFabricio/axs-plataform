import { createHash } from "node:crypto";
import type { Payload } from "payload";
import { NextRequest, after } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { bitsEnCeroAlComienzo, resolverDesafio, textoDeLaPrueba } from "@axs/cms-client/claves";
import * as rutaConsultas from "@/app/api/altas/consultas/route";
import * as rutaDesafio from "@/app/api/altas/desafio/route";
import * as rutaNueva from "@/app/api/altas/nueva/route";
import * as rutaOpciones from "@/app/api/altas/opciones/route";
import { emitirDesafio } from "@/altas/dominio/desafio";
import { ETIQUETA_DE_LA_DIRECCION, huellaConEtiqueta } from "@/altas/dominio/firma";
import { AltaRechazada, MAXIMO_EN_LA_COMPUERTA_DEL_TOPE, crearAlta } from "@/altas/servicios/crearAlta";
import { direccionParaElAlta, limiteDe } from "@/altas/servicios/limites";
import {
  MENSAJE_DEL_PEDIDO_NO_VALIDO,
  MENSAJE_DEL_RECHAZO_ANTI_BOTS,
  MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA,
  versionDeLasCondiciones,
} from "@/altas/textos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { olvidarOyentes } from "@/cobros/eventos";
import { CLAVE_PARA_TODOS } from "@/cobros/servicios/direccion";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearAdministradorAxs, crearFilaDeAlta, obtenerPayloadDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Las rutas públicas del formulario del alta (tarea 7 del proyecto del alta con vista previa; secciones 7, 15 y 18 del diseño; D45, D46,
 * D59, D69 y D72): `GET /api/altas/opciones`, `GET /api/altas/desafio`, `POST /api/altas/nueva` y `POST /api/altas/consultas`, con su
 * `OPTIONS`. Por las rutas reales, sin servidor.
 *
 * `after` de `next/server` solo existe dentro de una petición de Next: acá guarda la tarea y el test la corre cuando quiere, así se ve
 * que la ruta responde antes de mandar el correo. Las dependencias de cobros del proceso son las del test (el correo en memoria y un
 * reloj fijo en el 10 de marzo de 2027 a las 12:00 de Argentina). Ningún test llama a Mercado Pago. El limitador es del proceso: cada
 * test manda desde su propia dirección, detrás de un proxy propio (`PROXIES_DE_CONFIANZA=1`, que fija el arnés).
 *
 * Los desafíos de los tests se emiten con pocos bits (`BITS_DE_PRUEBA`): lo que se prueba es qué hace la ruta con cada desafío, no
 * cuánto tarda en resolverse. La dificultad de verdad (16, 18 y 20 bits) se prueba en la ruta del desafío.
 */

vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});
vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});
// `crearAlta` pasa tal cual; un test le fuerza un rechazo que no se puede armar sin esperar 5 segundos de candado.
vi.mock("@/altas/servicios/crearAlta", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/altas/servicios/crearAlta")>();
  return { ...original, crearAlta: vi.fn(original.crearAlta) };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const BITS_DE_PRUEBA = 4;
const MS_DE_UN_DIA = 86_400_000;

const PARAMETROS_INICIALES = {
  altaSolaAbierta: true,
  rubrosAbiertos: ["marcaPersonal", "perfumes"],
  altasPorDireccionPorDia: 5,
  consultasPorDireccionPorDia: 5,
  consultasPorDiaSinAgrupar: 10,
  vistasPreviasAbiertasMaximas: 300,
  horasDeUnaVistaPreviaNoReabierta: 24,
};

let payload: Payload;
let deps: DependenciasDePrueba;
let tareas: Array<() => unknown>;
let ultimaDireccion = 0;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(async () => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
  tareas = [];
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.mocked(after).mockImplementation((tarea) => {
    tareas.push(tarea as () => unknown);
  });
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  await fijarParametros(PARAMETROS_INICIALES);
  await fijarCorreoDeAxs(CORREO_DE_AXS);
  await payload.db.deleteMany({ collection: "altas", where: { id: { exists: true } } });
  await payload.db.deleteMany({ collection: "avisos-enviados", where: { tipo: { like: "altas." } } });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(after).mockReset();
});

async function fijarParametros(altas: Record<string, unknown>): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { altas } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

async function fijarCorreoDeAxs(correo: string): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { correoDeAvisosDeAxs: correo } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

/** Corre lo que la ruta dejó para después de responder. */
async function correrLoDeDespues(): Promise<void> {
  for (const tarea of tareas.splice(0)) await tarea();
}

function direccionNueva(): string {
  ultimaDireccion += 1;
  return `10.31.${Math.floor(ultimaDireccion / 250)}.${ultimaDireccion % 250}`;
}

function marcaNueva(): string {
  contador += 1;
  return `Marca de Ruta ${contador}`;
}

/** Cabeceras de un pedido que pasó por un proxy propio: lo que antecede a la dirección de confianza lo inventa quien pide. */
function desde(direccion: string, inventada = `198.51.100.${(contador += 1) % 250}`): Record<string, string> {
  return { "x-forwarded-for": `${inventada}, ${direccion}` };
}

/** Un desafío firmado por el servidor `hace` milisegundos con su solución. `secreto` para firmarlo con otro. */
async function desafioResuelto(opciones?: { hace?: number; bits?: number; secreto?: string }): Promise<{ desafio: string; solucion: string }> {
  const bits = opciones?.bits ?? BITS_DE_PRUEBA;
  const emitido = new Date(deps.reloj.ahora().getTime() - (opciones?.hace ?? 10_000));
  const desafio = emitirDesafio(opciones?.secreto ?? payload.secret, bits, emitido);
  return { desafio, solucion: await resolverDesafio(desafio, bits) };
}

/** Un número que NO resuelve el desafío: el primero cuyo resumen no llega a los bits que pide. */
function solucionQueNoResuelve(desafio: string, bits: number): string {
  for (let numero = 0; ; numero++) {
    const resumen = createHash("sha256").update(textoDeLaPrueba(desafio, String(numero))).digest();
    if (bitsEnCeroAlComienzo(resumen) < bits) return String(numero);
  }
}

async function pedidoDeAlta(extra?: Record<string, unknown>): Promise<Record<string, unknown>> {
  return {
    rubro: "marcaPersonal",
    nombre: "Lucía",
    marca: marcaNueva(),
    colores: ["rosa"],
    prefiereOscuro: false,
    ...(await desafioResuelto()),
    ...extra,
  };
}

async function pedidoDeConsulta(extra?: Record<string, unknown>): Promise<Record<string, unknown>> {
  return {
    plan: "aMedida",
    nombre: "Lucía",
    correo: "Lucia.Benitez@Ejemplo.invalid",
    whatsapp: "3704 123456",
    rubroLibre: "Peluquería canina",
    mensaje: "Quiero un sitio con tienda.",
    ...(await desafioResuelto()),
    ...extra,
  };
}

async function crear(cuerpo: Record<string, unknown>, direccion = direccionNueva(), cabeceras?: Record<string, string>): Promise<Response> {
  return pedir("POST", "/api/altas/nueva", { json: cuerpo, cabeceras: { ...desde(direccion), ...cabeceras } });
}

async function consultar(cuerpo: Record<string, unknown>, direccion = direccionNueva()): Promise<Response> {
  return pedir("POST", "/api/altas/consultas", { json: cuerpo, cabeceras: desde(direccion) });
}

async function conteos(): Promise<{ clientas: number; sitios: number; productos: number; altas: number }> {
  const contar = async (collection: "clientas" | "sitios" | "productos" | "altas") => (await payload.count({ collection, overrideAccess: true })).totalDocs;
  return { clientas: await contar("clientas"), sitios: await contar("sitios"), productos: await contar("productos"), altas: await contar("altas") };
}

/** La fila del alta como la guarda la base, con las huellas que la API no devuelve. */
async function filaPorReferencia(referencia: string): Promise<Record<string, unknown>> {
  const fila = await payload.db.findOne<Record<string, unknown> & { id: number }>({ collection: "altas", where: { referencia: { equals: referencia } } });
  if (fila === null || fila === undefined) throw new Error(`No hay un alta ${referencia}.`);
  return fila;
}

async function ultimaFila(): Promise<Record<string, unknown> & { id: number }> {
  const { docs } = await payload.db.find<Record<string, unknown> & { id: number }>({ collection: "altas", sort: "-id", limit: 1, pagination: false });
  return docs[0]!;
}

/** `n` vistas previas del origen `sola` vivas, sin cliente: lo que ocupa el tope sin armar sitios. */
async function llenarElTope(n: number): Promise<void> {
  const venceEl = new Date(deps.reloj.ahora().getTime() + 3_600_000).toISOString();
  for (let i = 0; i < n; i++) await crearFilaDeAlta({ origen: "sola", plan: "generico", estado: "vistaPrevia", venceEl });
}

async function filasDeAvisos(tipo: string): Promise<Array<{ objeto: string; momento: string }>> {
  const { docs } = await payload.find({ collection: "avisos-enviados", where: { tipo: { equals: tipo } }, limit: 50, depth: 0, overrideAccess: true });
  return docs.map((doc) => ({ objeto: doc.objeto, momento: doc.momento }));
}

function bitsDe(desafio: string): number {
  const datos = JSON.parse(Buffer.from(desafio.split(".")[0]!, "base64url").toString("utf8")) as { bits: number };
  return datos.bits;
}

describe("GET /api/altas/opciones", () => {
  it("lista solo los rubros abiertos, los nueve colores y dice si hay transferencia", async () => {
    await fijarParametros({ rubrosAbiertos: ["perfumes"] });
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const sinTransferencia = await (await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).json();
    expect(sinTransferencia).toMatchObject({
      altaSolaAbierta: true,
      rubros: [{ clave: "perfumes", etiqueta: "Perfumería" }],
      transferenciaDisponible: false,
    });
    expect(sinTransferencia.colores).toHaveLength(9);
    expect(sinTransferencia.colores[0]).toEqual({ clave: "rosa", etiqueta: "Rosa", muestra: "#E0709A" });
    expect(sinTransferencia.condiciones.version).toMatch(/^[0-9a-f]{12}$/);

    await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "CBU 0000000000000000000000 · Axs" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await fijarParametros({ rubrosAbiertos: ["marcaPersonal", "perfumes"] });
    const conTransferencia = await (await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).json();
    expect(conTransferencia.transferenciaDisponible).toBe(true);
    expect(conTransferencia.rubros.map((rubro: { clave: string }) => rubro.clave)).toEqual(["marcaPersonal", "perfumes"]);
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  });

  it("la versión de las condiciones es la del texto de los parámetros", async () => {
    const { altas } = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
    const cuerpo = await (await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).json();
    expect(cuerpo.condiciones.version).toBe(versionDeLasCondiciones(altas.condiciones));
  });

  it("las condiciones traen su texto, el del parámetro, para que /alta/condiciones lo muestre", async () => {
    const { altas } = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
    const cuerpo = await (await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).json();
    expect(cuerpo.condiciones.texto).toBe(altas.condiciones);
    // La versión es la del texto que se ve: lo que la persona acepta es lo que leyó.
    expect(cuerpo.condiciones.version).toBe(versionDeLasCondiciones(cuerpo.condiciones.texto));
  });

  it("dice que el alta sola no está abierta con la puerta cerrada y al llegar al tope de vistas previas", async () => {
    await fijarParametros({ altaSolaAbierta: false });
    expect((await (await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).json()).altaSolaAbierta).toBe(false);

    await fijarParametros({ altaSolaAbierta: true, vistasPreviasAbiertasMaximas: 10 });
    await llenarElTope(10);
    expect((await (await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).json()).altaSolaAbierta).toBe(false);
  });

  it("se puede guardar un minuto y no lleva ninguna cookie", async () => {
    const respuesta = await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) });
    expect(respuesta.headers.get("cache-control")).toBe("public, max-age=60");
    expect(respuesta.headers.get("set-cookie")).toBeNull();
  });

  it("60 por minuto por dirección: el pedido 61 es un 429 con lo que falta para reiniciar", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 60; i++) expect((await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccion) })).status).toBe(200);
    const respuesta = await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccion) });
    expect(respuesta.status).toBe(429);
    expect(Number(respuesta.headers.get("retry-after"))).toBeGreaterThan(0);
    // Otra dirección sigue pasando.
    expect((await pedir("GET", "/api/altas/opciones", { cabeceras: desde(direccionNueva()) })).status).toBe(200);
  });
});

describe("GET /api/altas/desafio", () => {
  it("emite un desafío firmado de 16 bits que el servidor acepta resuelto, sin caché ni cookies", async () => {
    const respuesta = await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccionNueva()) });
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(respuesta.headers.get("set-cookie")).toBeNull();
    const { desafio, dificultad } = await respuesta.json();
    expect(dificultad).toBe(16);
    expect(bitsDe(desafio)).toBe(16);

    // Resuelto, vale cuando pasaron más de 3 segundos: el reloj de la ruta es el del test.
    deps.reloj.avanzar(10_000);
    const creada = await crear({ ...(await pedidoDeAlta({ desafio, solucion: await resolverDesafio(desafio, dificultad) })) });
    expect(creada.status).toBe(201);
  });

  it("lleva 18 bits con el 60 % del tope ocupado y 20 con el 85 % (D46)", async () => {
    await fijarParametros({ vistasPreviasAbiertasMaximas: 20 });
    await llenarElTope(8);
    expect((await (await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccionNueva()) })).json()).dificultad).toBe(16);
    await llenarElTope(4);
    const con60 = await (await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccionNueva()) })).json();
    expect(con60.dificultad).toBe(18);
    expect(bitsDe(con60.desafio)).toBe(18);
    await llenarElTope(5);
    const con85 = await (await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccionNueva()) })).json();
    expect(con85.dificultad).toBe(20);
    expect(bitsDe(con85.desafio)).toBe(20);
  });

  it("20 por minuto por dirección", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 20; i++) expect((await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccion) })).status).toBe(200);
    expect((await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccion) })).status).toBe(429);
  });

  it("cada desafío es distinto", async () => {
    const direccion = direccionNueva();
    const [a, b] = [await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccion) }), await pedir("GET", "/api/altas/desafio", { cabeceras: desde(direccion) })];
    expect((await a.json()).desafio).not.toBe((await b.json()).desafio);
  });
});

describe("POST /api/altas/nueva: lo que crea", () => {
  it("crea el cliente, el sitio y el alta del origen sola y responde la clave y la referencia", async () => {
    const antes = await conteos();
    const direccion = direccionNueva();
    const cuerpo = await pedidoDeAlta({ colores: ["rosa", "rosa", "verde"], rubro: "perfumes" });
    const respuesta = await crear(cuerpo, direccion);

    expect(respuesta.status).toBe(201);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    const { clave, referencia } = await respuesta.json();
    expect(clave).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(referencia).toMatch(/^[a-z2-7]{24}$/);
    const despues = await conteos();
    expect(despues.clientas).toBe(antes.clientas + 1);
    expect(despues.sitios).toBe(antes.sitios + 1);
    expect(despues.altas).toBe(antes.altas + 1);
    expect(despues.productos).toBeGreaterThan(antes.productos);

    const fila = await filaPorReferencia(referencia);
    expect(fila).toMatchObject({ origen: "sola", plan: "generico", estado: "vistaPrevia", rubro: "perfumes", nombre: "Lucía", marca: cuerpo["marca"] });
    expect(fila["huellaDeLaDireccion"]).toBe(huellaConEtiqueta(direccion, payload.secret, ETIQUETA_DE_LA_DIRECCION));
    expect(fila["whatsapp"] ?? null).toBeNull();
    expect(fila["correo"] ?? null).toBeNull();
    // La clave no se guarda: solo su huella.
    expect(JSON.stringify(fila)).not.toContain(clave);
  });

  it("con la sesión de una persona de Axs, crear sigue siendo del origen sola y pasa por los topes", async () => {
    const administradora = await crearAdministradorAxs();
    const respuesta = await pedir("POST", "/api/altas/nueva", { como: administradora, json: await pedidoDeAlta(), cabeceras: desde(direccionNueva()) });
    expect(respuesta.status).toBe(201);
    const fila = await ultimaFila();
    expect(fila["origen"]).toBe("sola");
    expect(fila["creadaPor"] ?? null).toBeNull();
    expect(fila["venceEl"]).toBeTruthy();

    // Con la puerta cerrada, su sesión no la abre.
    await fijarParametros({ altaSolaAbierta: false });
    const antes = await conteos();
    const cerrada = await pedir("POST", "/api/altas/nueva", { como: administradora, json: await pedidoDeAlta(), cabeceras: desde(direccionNueva()) });
    expect(cerrada.status).toBe(403);
    expect(await conteos()).toEqual(antes);
  });

  it("con la sesión de una persona de Axs, las barreras anti-bots valen igual: sin solución, con una que no resuelve el desafío o con la trampa llena, 400 y ninguna fila", async () => {
    const administradora = await crearAdministradorAxs();
    const antes = await conteos();
    const sinResolver = await pedidoDeAlta();
    const casos: Array<Record<string, unknown>> = [
      await pedidoDeAlta({ solucion: "" }),
      { ...sinResolver, solucion: solucionQueNoResuelve(sinResolver["desafio"] as string, BITS_DE_PRUEBA) },
      await pedidoDeAlta({ sitioWeb: "https://ejemplo.invalid" }),
    ];
    for (const cuerpo of casos) {
      const respuesta = await pedir("POST", "/api/altas/nueva", { como: administradora, json: cuerpo, cabeceras: desde(direccionNueva()) });
      expect(respuesta.status).toBe(400);
      expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    }
    expect(await conteos()).toEqual(antes);
  });

  it("el WhatsApp no se guarda en el alta sola: el esquema estricto rechaza el campo y nada se escribe", async () => {
    const antes = await conteos();
    const respuesta = await crear(await pedidoDeAlta({ whatsapp: "3704 123456" }));
    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    expect(await conteos()).toEqual(antes);
  });
});

describe("POST /api/altas/nueva: contra los bots (Foco 2)", () => {
  /** Cada caso arma un pedido con lo que le falta o le sobra; todos dan 400 con el mismo texto y no escriben nada. */
  const CASOS: Array<[string, () => Promise<Record<string, unknown>>]> = [
    [
      "sin solución",
      async () => {
        const { solucion: _solucion, ...sinSolucion } = await pedidoDeAlta();
        return sinSolucion;
      },
    ],
    [
      "sin desafío",
      async () => {
        const { desafio: _desafio, ...sinDesafio } = await pedidoDeAlta();
        return sinDesafio;
      },
    ],
    [
      "con una solución que no resuelve",
      async () => {
        const { desafio } = await desafioResuelto({ bits: 16 });
        return pedidoDeAlta({ desafio, solucion: solucionQueNoResuelve(desafio, 16) });
      },
    ],
    [
      "con la solución de otro desafío",
      async () => {
        const uno = await desafioResuelto({ bits: 16 });
        const otro = await desafioResuelto({ bits: 16 });
        // Pasa de verdad con uno y no con el otro: 1 de 65.000 la acierta de casualidad.
        const solucion = [uno.solucion, otro.solucion].find((candidata) => bitsEnCeroAlComienzo(createHash("sha256").update(textoDeLaPrueba(uno.desafio, candidata)).digest()) < 16);
        return pedidoDeAlta({ desafio: uno.desafio, solucion: solucion ?? solucionQueNoResuelve(uno.desafio, 16) });
      },
    ],
    ["firmado con otro secreto", async () => pedidoDeAlta(await desafioResuelto({ secreto: "otro-secreto-que-no-es-el-del-servidor" }))],
    ["enviado a los 2 segundos", async () => pedidoDeAlta(await desafioResuelto({ hace: 2_000 }))],
    ["enviado a las 3 horas", async () => pedidoDeAlta(await desafioResuelto({ hace: 3 * 3_600_000 }))],
    ["con la trampa llena", async () => pedidoDeAlta({ sitioWeb: "https://spam.ejemplo.invalid" })],
    ["con algo que no es un texto en la trampa", async () => pedidoDeAlta({ sitioWeb: 7 })],
    ["con un desafío que no es un texto", async () => pedidoDeAlta({ desafio: { x: 1 } })],
  ];

  it.each(CASOS)("%s: 400, el mismo texto y ninguna fila nueva", async (_nombre, armar) => {
    const antes = await conteos();
    const respuesta = await crear(await armar());
    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
  });

  it("un desafío reusado: la segunda vez es el mismo rechazo y no escribe nada", async () => {
    const cuerpo = await pedidoDeAlta();
    expect((await crear(cuerpo)).status).toBe(201);
    const antes = await conteos();
    const otraVez = await crear({ ...cuerpo, marca: marcaNueva() });
    expect(otraVez.status).toBe(400);
    expect(await otraVez.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
  });

  it("la sexta del día desde la misma dirección es el mismo rechazo, y ninguna fila nueva", async () => {
    const direccion = direccionNueva();
    for (let i = 0; i < 5; i++) {
      expect((await crear(await pedidoDeAlta(), direccion)).status).toBe(201);
      // Pasado el minuto, el límite por minuto ya no cuenta: lo que frena a la sexta es el diario.
      deps.reloj.avanzar(61_000);
    }
    const antes = await conteos();
    const sexta = await crear(await pedidoDeAlta(), direccion);
    expect(sexta.status).toBe(400);
    expect(await sexta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
    // Otra dirección sigue pudiendo, y a las 24 horas la primera también.
    expect((await crear(await pedidoDeAlta(), direccionNueva())).status).toBe(201);
    deps.reloj.avanzar(MS_DE_UN_DIA);
    expect((await crear(await pedidoDeAlta(), direccion)).status).toBe(201);
  });

  it("el tope total de vistas previas: 429 con su aviso y ninguna fila nueva", async () => {
    await fijarParametros({ vistasPreviasAbiertasMaximas: 10 });
    await llenarElTope(10);
    const antes = await conteos();
    const respuesta = await crear(await pedidoDeAlta());
    expect(respuesta.status).toBe(429);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA });
    expect(await conteos()).toEqual(antes);
  });

  it("no gasta el desafío un pedido rechazado por las barreras: la solución buena sigue valiendo", async () => {
    const buena = await desafioResuelto();
    const sinSolucion = { rubro: "marcaPersonal", nombre: "Lucía", marca: marcaNueva(), colores: [], prefiereOscuro: false, desafio: buena.desafio };
    expect((await crear(sinSolucion)).status).toBe(400);
    expect((await crear(await pedidoDeAlta(buena))).status).toBe(201);
  });
});

describe("POST /api/altas/nueva: las puertas y el aviso al tope", () => {
  it("al tope total responde 429 con su mensaje y Axs recibe un correo topeDeVistasPrevias por día", async () => {
    await fijarParametros({ vistasPreviasAbiertasMaximas: 10 });
    await llenarElTope(10);
    expect((await crear(await pedidoDeAlta())).status).toBe(429);
    // El correo sale después de responder, no antes.
    expect(deps.correo.enviados).toHaveLength(0);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(1);
    expect(deps.correo.enviados[0]).toMatchObject({ para: CORREO_DE_AXS, asunto: "Llegamos al tope de vistas previas" });
    expect(deps.correo.enviados[0]!.texto).toContain("Hay 10 vistas previas abiertas");

    // Un segundo tope el mismo día: sigue habiendo un solo correo y una sola fila.
    expect((await crear(await pedidoDeAlta())).status).toBe(429);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(1);
    expect(await filasDeAvisos("altas.topeDeVistasPrevias")).toEqual([{ objeto: "tope", momento: "2027-03-10" }]);

    // Al día siguiente vuelve a avisar.
    deps.reloj.avanzar(MS_DE_UN_DIA);
    // Las vistas previas de ayer ya vencieron: se llena el tope de nuevo.
    await llenarElTope(10);
    expect((await crear(await pedidoDeAlta())).status).toBe(429);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(2);
    expect((await filasDeAvisos("altas.topeDeVistasPrevias")).map((fila) => fila.momento).sort()).toEqual(["2027-03-10", "2027-03-11"]);
  });

  it("sin correoDeAvisosDeAxs no manda el aviso del tope y la respuesta es la misma", async () => {
    await fijarCorreoDeAxs("");
    await fijarParametros({ vistasPreviasAbiertasMaximas: 10 });
    await llenarElTope(10);
    const respuesta = await crear(await pedidoDeAlta());
    expect(respuesta.status).toBe(429);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(0);
    expect(await filasDeAvisos("altas.topeDeVistasPrevias")).toEqual([]);
  });

  it("con el alta sola cerrada o un rubro cerrado, el mismo aviso de que no hay lugar y nada se escribe", async () => {
    await fijarParametros({ altaSolaAbierta: false });
    const antes = await conteos();
    const cerrada = await crear(await pedidoDeAlta());
    expect(cerrada.status).toBe(403);
    expect(await cerrada.json()).toEqual({ error: MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA });

    await fijarParametros({ altaSolaAbierta: true, rubrosAbiertos: ["marcaPersonal"] });
    const rubro = await crear(await pedidoDeAlta({ rubro: "perfumes" }));
    expect(rubro.status).toBe(403);
    expect(await rubro.json()).toEqual({ error: MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA });
    expect(await conteos()).toEqual(antes);
  });

  it("si otro proceso tiene los topes, responde ocupado: 503 con el aviso de probar en un rato, y nada se escribe", async () => {
    vi.mocked(crearAlta).mockRejectedValueOnce(new AltaRechazada("ocupado"));
    const antes = await conteos();
    const respuesta = await crear(await pedidoDeAlta());
    expect(respuesta.status).toBe(503);
    expect(respuesta.headers.get("retry-after")).toBe("5");
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
    // El rechazo no deja nada: el siguiente pedido pasa.
    expect((await crear(await pedidoDeAlta())).status).toBe(201);
  });

  it("una ráfaga mayor que la compuerta: las de más reciben ocupado (503) y las otras se crean", async () => {
    const pedidos = MAXIMO_EN_LA_COMPUERTA_DEL_TOPE + 3;
    const cuerpos = await Promise.all(Array.from({ length: pedidos }, () => pedidoDeAlta()));
    const direcciones = Array.from({ length: pedidos }, () => direccionNueva());
    const respuestas = await Promise.all(cuerpos.map((cuerpo, i) => crear(cuerpo, direcciones[i])));
    const estados = respuestas.map((respuesta) => respuesta.status);
    const creadas = estados.filter((estado) => estado === 201).length;
    const ocupadas = estados.filter((estado) => estado === 503).length;
    // Cabe lo de la compuerta; si alguna llega después de que otra terminó, también entra: nunca queda un pedido sin respuesta.
    expect(creadas + ocupadas).toBe(pedidos);
    expect(creadas).toBeGreaterThanOrEqual(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    expect(ocupadas).toBeGreaterThanOrEqual(1);
  });

  it("un error inesperado responde 500 sin detalle y sin el mensaje del error", async () => {
    vi.mocked(crearAlta).mockRejectedValueOnce(new Error("detalle interno con lucia@ejemplo.invalid"));
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const respuesta = await crear(await pedidoDeAlta());
      expect(respuesta.status).toBe(500);
      expect(JSON.stringify(await respuesta.json())).not.toContain("lucia@");
      expect(JSON.stringify(consola.mock.calls)).not.toContain("lucia@");
    } finally {
      consola.mockRestore();
    }
  });
});

describe("POST /api/altas/nueva: los campos y el cuerpo", () => {
  it("cada campo que no vale responde 400 con su mensaje y no escribe nada", async () => {
    const antes = await conteos();
    const casos: Array<[Record<string, unknown>, string]> = [
      [{ nombre: "A" }, "Escribí tu nombre, de 2 a 30 letras."],
      [{ nombre: "A".repeat(31) }, "Escribí tu nombre, de 2 a 30 letras."],
      [{ marca: "B" }, "El nombre de la marca va de 2 a 30 letras."],
      [{ colores: ["rosa", "rojo", "azul", "gris"] }, "Elegí hasta tres colores."],
    ];
    for (const [extra, mensaje] of casos) {
      const respuesta = await crear(await pedidoDeAlta(extra));
      expect(respuesta.status).toBe(400);
      expect(await respuesta.json()).toEqual({ error: mensaje });
    }
    expect(await conteos()).toEqual(antes);
  });

  it("lo que no es suyo no entra: un monto, un cliente, un sitio, un molde o una persona rechazan el pedido entero", async () => {
    const antes = await conteos();
    for (const intruso of [{ monto: 1 }, { clienta: 1 }, { sitio: 1 }, { molde: "perfumes" }, { persona: 1 }, { estado: "pagada" }, { origen: "axs" }]) {
      const respuesta = await crear(await pedidoDeAlta(intruso));
      expect(respuesta.status).toBe(400);
      // Sin decir qué campo sobraba.
      expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    }
    expect(await conteos()).toEqual(antes);
  });

  it("un rubro que no es un molde genérico es un pedido no válido", async () => {
    for (const rubro of ["sabrina", "restaurantes", "decants"]) {
      expect((await crear(await pedidoDeAlta({ rubro }))).status).toBe(400);
    }
  });

  it("un cuerpo que no es JSON, que no es un objeto o que pesa más de 4 KB no escribe nada", async () => {
    const antes = await conteos();
    const noEsJson = await pedir("POST", "/api/altas/nueva", { texto: "{no es json", cabeceras: desde(direccionNueva()) });
    expect(noEsJson.status).toBe(400);
    const noEsObjeto = await pedir("POST", "/api/altas/nueva", { texto: "[1,2]", cabeceras: desde(direccionNueva()) });
    expect(noEsObjeto.status).toBe(400);
    const grande = await pedir("POST", "/api/altas/nueva", { json: { ...(await pedidoDeAlta()), marca: "x".repeat(5_000) }, cabeceras: desde(direccionNueva()) });
    expect(grande.status).toBe(413);
    expect(await conteos()).toEqual(antes);
  });
});

describe("la dirección de la persona (Foco 8, D45 y D46)", () => {
  it("seis crear con un x-forwarded-for distinto cada uno, desde la misma dirección de confianza, dan cinco altas y un 429", async () => {
    const direccion = direccionNueva();
    const estados: number[] = [];
    for (let i = 0; i < 6; i++) estados.push((await crear(await pedidoDeAlta(), direccion, desde(direccion, `203.0.113.${i + 1}`))).status);
    expect(estados).toEqual([201, 201, 201, 201, 201, 429]);
  });

  it("un x-forwarded-for inventado no reinicia el diario: la que pasa del tope es la misma para quien inventa", async () => {
    await fijarParametros({ altasPorDireccionPorDia: 2 });
    const direccion = direccionNueva();
    const estados: number[] = [];
    for (let i = 0; i < 3; i++) estados.push((await crear(await pedidoDeAlta(), direccion, desde(direccion, `192.0.2.${i + 10}`))).status);
    expect(estados).toEqual([201, 201, 400]);
  });

  it("dos IPv6 del mismo /64 cuentan juntas, en el diario y en el minuto", async () => {
    await fijarParametros({ altasPorDireccionPorDia: 2 });
    const a = "2001:db8:aaaa:1:1111:2222:3333:4444";
    const mismoBloque = "2001:db8:aaaa:1:ffff::1";
    const otroBloque = "2001:db8:aaaa:2:1111:2222:3333:4444";
    expect((await crear(await pedidoDeAlta(), a)).status).toBe(201);
    expect((await crear(await pedidoDeAlta(), mismoBloque)).status).toBe(201);
    const tercera = await crear(await pedidoDeAlta(), a);
    expect(tercera.status).toBe(400);
    expect(await tercera.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    // Otro /64 no cuenta con ellas.
    expect((await crear(await pedidoDeAlta(), otroBloque)).status).toBe(201);
  });

  it("sin PROXIES_DE_CONFIANZA no hay diario y el minuto es 30 para todos", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "");
    await fijarParametros({ altasPorDireccionPorDia: 1 });
    const estados: number[] = [];
    // Desde direcciones distintas: sin una de confianza, para el servidor son todas la misma.
    for (let i = 0; i < 31; i++) estados.push((await crear(await pedidoDeAlta(), direccionNueva())).status);
    expect(estados.slice(0, 30).every((estado) => estado === 201)).toBe(true);
    expect(estados[30]).toBe(429);
    // Ninguna fila guardó una huella de la dirección: el diario no se aplica.
    const { totalDocs } = await payload.db.count({ collection: "altas", where: { huellaDeLaDireccion: { exists: true } } });
    expect(totalDocs).toBe(0);
  });

  it("direccionParaElAlta: la de confianza del 5, con la IPv6 recortada a su /64 y la IPv4 mapeada como IPv4", () => {
    const con = (xff: string, proxies = "1") => direccionParaElAlta(new Headers({ "x-forwarded-for": xff }), { PROXIES_DE_CONFIANZA: proxies });
    expect(con("198.51.100.7, 203.0.113.9")).toBe("203.0.113.9");
    expect(con("203.0.113.9")).toBe("203.0.113.9");
    expect(con("1.1.1.1, 2001:DB8:1:2:3:4:5:6")).toBe("2001:db8:1:2::/64");
    expect(con("1.1.1.1, 2001:db8:1:2::9")).toBe("2001:db8:1:2::/64");
    expect(con("1.1.1.1, 2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(con("1.1.1.1, ::1")).toBe("0:0:0:0::/64");
    expect(con("1.1.1.1, ::ffff:192.0.2.33")).toBe("192.0.2.33");
    expect(con("1.1.1.1, fe80::1%eth0")).toBe("fe80:0:0:0::/64");
    expect(con("a, b", "2")).toBe("a");
    // Con menos valores que proxies, o sin la variable, no hay una dirección de confianza.
    expect(con("203.0.113.9", "2")).toBeNull();
    expect(con("203.0.113.9", "")).toBeNull();
    expect(direccionParaElAlta(new Headers(), { PROXIES_DE_CONFIANZA: "1" })).toBeNull();
    expect(CLAVE_PARA_TODOS).toBe("todas");
  });

  it("limiteDe: 5, 3, 20 y 60 por minuto por dirección; con 30, 30, 200 y 600 sin dirección", () => {
    expect(limiteDe("crear", "203.0.113.9")).toEqual({ clave: "alta:crear:203.0.113.9", tope: 5, ventanaMs: 60_000 });
    expect(limiteDe("crear", null)).toEqual({ clave: "alta:crear:todos", tope: 30, ventanaMs: 60_000 });
    expect(limiteDe("consultas", "x").tope).toBe(3);
    expect(limiteDe("consultas", null).tope).toBe(30);
    expect(limiteDe("desafio", "x").tope).toBe(20);
    expect(limiteDe("opciones", "x").tope).toBe(60);
  });
});

describe("POST /api/altas/consultas", () => {
  it("guarda la fila y manda consultaRecibida a correoDeAvisosDeAxs después de responder", async () => {
    const direccion = direccionNueva();
    const antes = await conteos();
    const respuesta = await consultar(await pedidoDeConsulta(), direccion);
    expect(respuesta.status).toBe(201);
    expect(await respuesta.json()).toEqual({ ok: true });
    const despues = await conteos();
    expect(despues.altas).toBe(antes.altas + 1);
    // Una consulta no tiene cliente ni sitio.
    expect(despues.clientas).toBe(antes.clientas);
    expect(despues.sitios).toBe(antes.sitios);

    const fila = await ultimaFila();
    expect(fila).toMatchObject({
      origen: "sola",
      plan: "aMedida",
      estado: "consulta",
      nombre: "Lucía",
      correo: "lucia.benitez@ejemplo.invalid",
      whatsapp: "3704 123456",
      rubroLibre: "Peluquería canina",
      mensaje: "Quiero un sitio con tienda.",
    });
    expect(fila["huellaDeLaDireccion"]).toBe(huellaConEtiqueta(direccion, payload.secret, ETIQUETA_DE_LA_DIRECCION));
    expect(fila["huellaDelDesafio"]).toMatch(/^[0-9a-f]{64}$/);
    expect(fila["huellaDeLaClave"] ?? null).toBeNull();
    expect(fila["venceEl"] ?? null).toBeNull();

    expect(deps.correo.enviados).toHaveLength(0);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(1);
    const correo = deps.correo.enviados[0]!;
    expect(correo.para).toBe(CORREO_DE_AXS);
    expect(correo.asunto).toBe("Consulta nueva de Lucía");
    expect(correo.texto).toContain("Peluquería canina");
    expect(correo.texto).toContain("3704 123456");
    expect(correo.texto).toContain(`/altas/${fila.id}`);
    expect(await filasDeAvisos("altas.consultaRecibida")).toEqual([{ objeto: `alta:${fila.id}`, momento: "recibida" }]);
  });

  it("sin correoDeAvisosDeAxs la guarda igual y no manda nada", async () => {
    await fijarCorreoDeAxs("");
    const antes = await conteos();
    expect((await consultar(await pedidoDeConsulta())).status).toBe(201);
    await correrLoDeDespues();
    expect((await conteos()).altas).toBe(antes.altas + 1);
    expect(deps.correo.enviados).toHaveLength(0);
  });

  it("las marcas que la persona no dejó salen como «sin dato», nunca con la llave escrita", async () => {
    const { rubroLibre: _rubro, whatsapp: _whatsapp, mensaje: _mensaje, ...minima } = await pedidoDeConsulta();
    expect((await consultar(minima)).status).toBe(201);
    await correrLoDeDespues();
    expect(deps.correo.enviados[0]!.texto).toContain("WhatsApp: sin dato");
    expect(deps.correo.enviados[0]!.texto).not.toMatch(/\{[a-z]+\}/);
  });

  it("la undécima del día no manda consultaRecibida y queda para consultasDelDia", async () => {
    for (let i = 0; i < 10; i++) {
      expect((await consultar(await pedidoDeConsulta())).status).toBe(201);
      await correrLoDeDespues();
    }
    expect(deps.correo.enviados).toHaveLength(10);
    const undecima = await consultar(await pedidoDeConsulta());
    expect(undecima.status).toBe(201);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(10);
    // La consulta quedó guardada y el día cuenta once.
    expect((await payload.db.count({ collection: "altas", where: { estado: { equals: "consulta" } } })).totalDocs).toBe(11);
    // Al día siguiente vuelve a avisar de a una.
    deps.reloj.avanzar(MS_DE_UN_DIA);
    expect((await consultar(await pedidoDeConsulta())).status).toBe(201);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(11);
  });

  it("las barreras anti-bots son las mismas que las del alta: 400, el mismo texto y ninguna fila nueva", async () => {
    const antes = await conteos();
    const malos: Array<Record<string, unknown>> = [
      await pedidoDeConsulta({ solucion: undefined }),
      await pedidoDeConsulta(await desafioResuelto({ secreto: "otro-secreto-que-no-es-el-del-servidor" })),
      await pedidoDeConsulta(await desafioResuelto({ hace: 2_000 })),
      await pedidoDeConsulta(await desafioResuelto({ hace: 3 * 3_600_000 })),
      await pedidoDeConsulta({ sitioWeb: "https://spam.ejemplo.invalid" }),
    ];
    for (const cuerpo of malos) {
      const respuesta = await consultar(cuerpo);
      expect(respuesta.status).toBe(400);
      expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    }
    expect(await conteos()).toEqual(antes);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(0);
  });

  it("un desafío vale una sola vez, también entre una consulta y un alta", async () => {
    const cuerpo = await pedidoDeConsulta();
    expect((await consultar(cuerpo)).status).toBe(201);
    const repetida = await consultar(cuerpo);
    expect(repetida.status).toBe(400);
    expect(await repetida.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });

    const compartido = await desafioResuelto();
    expect((await consultar(await pedidoDeConsulta(compartido))).status).toBe(201);
    const antes = await conteos();
    const comoAlta = await crear(await pedidoDeAlta(compartido));
    expect(comoAlta.status).toBe(400);
    expect(await conteos()).toEqual(antes);
  });

  it("dos consultas a la vez con el mismo desafío dejan una sola fila", async () => {
    const cuerpo = await pedidoDeConsulta();
    const [a, b] = await Promise.all([consultar(cuerpo, direccionNueva()), consultar(cuerpo, direccionNueva())]);
    expect([a.status, b.status].sort()).toEqual([201, 400]);
    expect((await payload.db.count({ collection: "altas", where: { estado: { equals: "consulta" } } })).totalDocs).toBe(1);
  });

  it("el diario de la dirección: pasadas las consultas del día, el mismo rechazo y ninguna fila; a las 24 horas vuelve", async () => {
    await fijarParametros({ consultasPorDireccionPorDia: 2 });
    const direccion = direccionNueva();
    expect((await consultar(await pedidoDeConsulta(), direccion)).status).toBe(201);
    expect((await consultar(await pedidoDeConsulta(), direccion)).status).toBe(201);
    const antes = await conteos();
    const tercera = await consultar(await pedidoDeConsulta(), direccion);
    expect(tercera.status).toBe(400);
    expect(await tercera.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
    deps.reloj.avanzar(MS_DE_UN_DIA + 61_000);
    expect((await consultar(await pedidoDeConsulta(), direccion)).status).toBe(201);
  });

  it("las consultas y las altas llevan cuentas separadas del diario", async () => {
    await fijarParametros({ consultasPorDireccionPorDia: 1, altasPorDireccionPorDia: 1 });
    const direccion = direccionNueva();
    expect((await consultar(await pedidoDeConsulta(), direccion)).status).toBe(201);
    expect((await crear(await pedidoDeAlta(), direccion)).status).toBe(201);
    expect((await consultar(await pedidoDeConsulta(), direccion)).status).toBe(400);
    expect((await crear(await pedidoDeAlta(), direccion)).status).toBe(400);
  });

  it("3 por minuto por dirección: la cuarta es un 429", async () => {
    const direccion = direccionNueva();
    const estados: number[] = [];
    for (let i = 0; i < 4; i++) estados.push((await consultar(await pedidoDeConsulta(), direccion)).status);
    expect(estados).toEqual([201, 201, 201, 429]);
  });

  it("un correo que no es un correo, un plan que no existe o un campo de más: 400 sin escribir nada", async () => {
    const antes = await conteos();
    const sinForma = await consultar(await pedidoDeConsulta({ correo: "lucia" }));
    expect(sinForma.status).toBe(400);
    expect(await sinForma.json()).toEqual({ error: "Ese correo no parece válido. Revisalo." });
    for (const mal of [{ plan: "otro" }, { monto: 1 }, { clienta: 1 }, { mensaje: "x".repeat(1_001) }]) {
      const respuesta = await consultar(await pedidoDeConsulta(mal));
      expect(respuesta.status).toBe(400);
      expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    }
    expect(await conteos()).toEqual(antes);
  });

  it("una consulta del plan genérico (alta cerrada) guarda el plan anotado", async () => {
    await fijarParametros({ altaSolaAbierta: false });
    expect((await consultar(await pedidoDeConsulta({ plan: "generico" }))).status).toBe(201);
    expect(await ultimaFila()).toMatchObject({ plan: "generico", estado: "consulta" });
  });
});

describe("CORS (D59, D72)", () => {
  const cabecerasCors = (origen: string | null): Record<string, string> => ({ ...(origen === null ? {} : { origin: origen }) });

  it("con el origen del sitio de Axs lo permite, y con otro no lleva la cabecera", async () => {
    const direccion = direccionNueva();
    const propio = await pedir("GET", "/api/altas/opciones", { cabeceras: { ...desde(direccion), ...cabecerasCors(SITIO_DE_AXS) } });
    expect(propio.headers.get("access-control-allow-origin")).toBe(SITIO_DE_AXS);
    expect(propio.headers.get("vary")).toContain("Origin");
    expect(propio.headers.get("access-control-expose-headers")).toBe("Retry-After");
    for (const otro of ["https://otro.ejemplo.invalid", "http://axs.ejemplo.invalid", null]) {
      const respuesta = await pedir("GET", "/api/altas/opciones", { cabeceras: { ...desde(direccion), ...cabecerasCors(otro) } });
      expect(respuesta.headers.get("access-control-allow-origin")).toBeNull();
      expect(respuesta.headers.get("vary")).toContain("Origin");
    }
  });

  it("nunca es un comodín y sin URL_DEL_SITIO_DE_AXS no permite ningún origen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const respuesta = await pedir("GET", "/api/altas/desafio", { cabeceras: { ...desde(direccionNueva()), ...cabecerasCors(SITIO_DE_AXS) } });
    expect(respuesta.headers.get("access-control-allow-origin")).toBeNull();
    const conVariable = await (async () => {
      vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
      return pedir("GET", "/api/altas/desafio", { cabeceras: { ...desde(direccionNueva()), ...cabecerasCors("https://cualquiera.ejemplo.invalid") } });
    })();
    expect(conVariable.headers.get("access-control-allow-origin")).not.toBe("*");
  });

  it("OPTIONS contesta 204, permite el método y X-Clave-Del-Alta, y no cuenta para el límite", async () => {
    const rutas = [
      ["/api/altas/opciones", rutaOpciones.OPTIONS, "GET"],
      ["/api/altas/desafio", rutaDesafio.OPTIONS, "GET"],
      ["/api/altas/nueva", rutaNueva.OPTIONS, "POST"],
      ["/api/altas/consultas", rutaConsultas.OPTIONS, "POST"],
    ] as const;
    for (const [ruta, preflight, metodo] of rutas) {
      const respuesta = preflight(new NextRequest(new URL(ruta, "http://localhost:3001"), { method: "OPTIONS", headers: { origin: SITIO_DE_AXS } }));
      expect(respuesta.status).toBe(204);
      expect(respuesta.headers.get("access-control-allow-origin")).toBe(SITIO_DE_AXS);
      expect(respuesta.headers.get("access-control-allow-methods")).toBe(metodo);
      expect(respuesta.headers.get("access-control-allow-headers")).toBe("Content-Type, X-Clave-Del-Alta");
      expect(respuesta.headers.get("access-control-allow-credentials")).toBeNull();
      const deOtro = preflight(new NextRequest(new URL(ruta, "http://localhost:3001"), { method: "OPTIONS", headers: { origin: "https://otro.ejemplo.invalid" } }));
      expect(deOtro.headers.get("access-control-allow-origin")).toBeNull();
      expect(deOtro.headers.get("access-control-allow-methods")).toBeNull();
    }
    // Cien OPTIONS desde una dirección no gastan su límite de crear.
    const direccion = direccionNueva();
    for (let i = 0; i < 100; i++) {
      rutaNueva.OPTIONS(new NextRequest(new URL("/api/altas/nueva", "http://localhost:3001"), { method: "OPTIONS", headers: { origin: SITIO_DE_AXS, ...desde(direccion) } }));
    }
    expect((await crear(await pedidoDeAlta(), direccion)).status).toBe(201);
  });

  it("ninguna respuesta lleva Access-Control-Allow-Credentials: ni las buenas, ni los rechazos, ni los 429", async () => {
    const direccion = direccionNueva();
    const origen = cabecerasCors(SITIO_DE_AXS);
    const respuestas: Response[] = [
      await pedir("GET", "/api/altas/opciones", { cabeceras: { ...desde(direccion), ...origen } }),
      await pedir("GET", "/api/altas/desafio", { cabeceras: { ...desde(direccion), ...origen } }),
      await crear(await pedidoDeAlta(), direccion, origen),
      await crear({ ...(await pedidoDeAlta()), solucion: "x" }, direccion, origen),
      await pedir("POST", "/api/altas/consultas", { json: await pedidoDeConsulta(), cabeceras: { ...desde(direccion), ...origen } }),
      await pedir("POST", "/api/altas/nueva", { texto: "{", cabeceras: { ...desde(direccion), ...origen } }),
    ];
    // La sexta de la misma dirección en el minuto es un 429.
    for (let i = 0; i < 4; i++) await crear({ rubro: "x" }, direccion, origen);
    respuestas.push(await crear({ rubro: "x" }, direccion, origen));
    expect(respuestas.at(-1)!.status).toBe(429);
    for (const respuesta of respuestas) {
      expect(respuesta.headers.get("access-control-allow-credentials")).toBeNull();
      expect(respuesta.headers.get("access-control-allow-origin")).toBe(SITIO_DE_AXS);
    }
  });
});

describe("las rutas no miran la sesión ni se cruzan con el REST de la colección (D69)", () => {
  it("GET /api/altas sigue siendo del REST de Payload: pide sesión y no es una ruta propia", async () => {
    const sinSesion = await pedir("GET", "/api/altas");
    expect(sinSesion.status).toBe(403);
    const administradora = await crearAdministradorAxs();
    await crearFilaDeAlta();
    const conSesion = await pedir("GET", "/api/altas", { como: administradora });
    expect(conSesion.status).toBe(200);
    expect((await conSesion.json()).docs.length).toBeGreaterThan(0);
  });
});
