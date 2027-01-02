import { createHash } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { NextRequest, after } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import * as rutaDelPedido from "@/app/api/cobros/arrepentimiento/route";
import * as rutaDelEnlace from "@/app/api/cobros/arrepentimiento/[token]/route";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { olvidarOyentes } from "@/cobros/eventos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import {
  LIMITE_POR_ENLACE,
  LIMITE_POR_PAR,
  PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION,
  TOPE_DE_TODOS_LOS_ENLACES,
  TOPE_DE_TODOS_LOS_PEDIDOS,
  confirmarArrepentimiento,
  huellaDe,
  pedirArrepentimientoSinSesion,
} from "@/cobros/servicios/arrepentimientoSinSesion";
import { avisar } from "@/cobros/servicios/avisar";
import { advertirSiNoHayProxiesDeConfianza } from "@/cobros/servicios/direccion";
import {
  CORREOS_INICIALES,
  MENSAJES_DE_LOS_CAMPOS_DEL_ARREPENTIMIENTO,
  MENSAJE_DEL_ENLACE_QUE_NO_SIRVE,
  MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO,
  TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TIPOS_DE_CORREO,
  esCorreoParaAxs,
} from "@/cobros/textos";
import { MENSAJE_DEL_PEDIDO_QUE_NO_CAMBIA } from "@/collections/cobros/PedidosDeArrepentimiento";
import type { Clienta, PedidoDeArrepentimiento, RevisionDeCobro, Suscripcion } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDeSistema,
} from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * El botón de arrepentimiento sin sesión (tarea 21b del proyecto de suscripciones y cobros; sección 14, D55, D64, D65): el pedido con el
 * correo y el sitio, el correo con el código del trámite y el enlace de un solo uso, y la confirmación. Por las rutas reales
 * `POST /api/cobros/arrepentimiento` (y su `OPTIONS`) y `GET`/`POST /api/cobros/arrepentimiento/<token>`, y por los servicios.
 *
 * `after` de `next/server` solo existe dentro de una petición de Next: acá guarda la tarea y el test la corre cuando quiere, así se ve que la
 * ruta responde antes de hacer el trabajo. Las dependencias de cobros del proceso son las del test (el falso, el correo en memoria y un reloj
 * fijo en el 10 de marzo de 2027 a las 12:00 de Argentina, con el servidor en UTC). Ningún test llama a Mercado Pago. El limitador es del
 * proceso: cada test manda desde su propia dirección, detrás de un proxy propio (`PROXIES_DE_CONFIANZA=1`).
 */

vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});
vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const PAGADORA = "lucia.benitez@ejemplo.invalid";
const MS_DE_UN_DIA = 86_400_000;

let payload: Payload;
let deps: DependenciasDePrueba;
let tareas: Array<() => unknown>;
let contador = 0;
let ultimaDireccion = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
  tareas = [];
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.mocked(after).mockImplementation((tarea) => {
    tareas.push(tarea as () => unknown);
  });
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(after).mockReset();
});

/** Corre lo que la ruta dejó para después de responder. */
async function correrLoDeDespues(): Promise<void> {
  for (const tarea of tareas.splice(0)) await tarea();
}

function iso(instante: string): string {
  return new Date(instante).toISOString();
}

function direccionNueva(): string {
  ultimaDireccion += 1;
  return `10.21.${Math.floor(ultimaDireccion / 250)}.${ultimaDireccion % 250}`;
}

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
}

/**
 * Un cliente con su sitio `estudio-<n>.ejemplo.invalid` y una suscripción automática pagada desde `primerPago` (por omisión, hace cuatro
 * días: dentro del plazo de diez), con quien paga en `PAGADORA` y el cobro del primer período aprobado.
 */
async function unCaso(opciones: { primerPago?: string; datos?: Partial<Suscripcion> } = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({
    sinSuscripcion: true,
    nombre: `Estudio Benítez ${contador}`,
    slug: `estudio-benitez-${contador}`,
    dominio: `estudio-${contador}.ejemplo.invalid`,
  });
  const primerPago = opciones.primerPago ?? iso("2027-03-06T12:00:00-03:00");
  const suscripcion = await crearSuscripcion(clienta, {
    referencia: nuevaReferencia(),
    estado: "activa",
    inicioDelServicio: primerPago,
    pagadoHasta: new Date(new Date(primerPago).getTime() + 30 * MS_DE_UN_DIA).toISOString(),
    correoDelPagador: PAGADORA,
    debitos: [],
    ...opciones.datos,
  });
  await crearCobro(clienta, { suscripcion: suscripcion.id, concepto: "periodo", estado: "aprobado", aprobadoEn: primerPago, monto: 29900 });
  return { clienta, suscripcion };
}

async function guardada(s: Pick<Suscripcion, "id">): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true });
}

async function pedidosDe(s: Pick<Suscripcion, "id"> | null): Promise<PedidoDeArrepentimiento[]> {
  const { docs } = await payload.find({
    collection: "pedidos-de-arrepentimiento",
    where: s === null ? { suscripcion: { exists: false } } : { suscripcion: { equals: s.id } },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

async function reembolsosDe(s: Pick<Suscripcion, "id">): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({
    collection: "revisiones-de-cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { tipo: { equals: "reembolsoPedido" } }] },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

/** El token del enlace del último correo: lo único que lo conoce es el correo. */
function tokenDelCorreo(texto: string): string {
  const enlace = /\/api\/cobros\/arrepentimiento\/([A-Za-z0-9_-]+)/.exec(texto);
  if (enlace === null) throw new Error("El correo no trae el enlace de confirmación.");
  return enlace[1]!;
}

interface OpcionesDelPedido {
  direccion?: string;
  origen?: string;
  tipo?: string;
}

function pedidoHttp(metodo: "POST" | "OPTIONS", cuerpo: string | undefined, opciones: OpcionesDelPedido = {}): NextRequest {
  const cabeceras = new Headers({ "x-forwarded-for": opciones.direccion ?? direccionNueva() });
  if (opciones.tipo !== undefined) cabeceras.set("Content-Type", opciones.tipo);
  if (opciones.origen !== undefined) cabeceras.set("Origin", opciones.origen);
  return new NextRequest(new URL("/api/cobros/arrepentimiento", "http://localhost:3001"), {
    method: metodo,
    headers: cabeceras,
    ...(cuerpo === undefined ? {} : { body: cuerpo }),
  });
}

function pedirPorJson(cuerpo: unknown, opciones: Omit<OpcionesDelPedido, "tipo"> = {}): Promise<Response> {
  return rutaDelPedido.POST(pedidoHttp("POST", JSON.stringify(cuerpo), { ...opciones, tipo: "application/json" }));
}

function pedirPorFormulario(campos: Record<string, string>, opciones: Omit<OpcionesDelPedido, "tipo"> = {}): Promise<Response> {
  return rutaDelPedido.POST(pedidoHttp("POST", new URLSearchParams(campos).toString(), { ...opciones, tipo: "application/x-www-form-urlencoded" }));
}

function enlaceHttp(metodo: "GET" | "POST", token: string, direccion = direccionNueva()): Promise<Response> {
  const peticion = new NextRequest(new URL(`/api/cobros/arrepentimiento/${token}`, "http://localhost:3001"), {
    method: metodo,
    headers: { "x-forwarded-for": direccion, ...(metodo === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
  });
  return rutaDelEnlace[metodo](peticion, { params: Promise.resolve({ token }) });
}

/** La respuesta entera como se compara: estado, cabeceras y cuerpo. */
async function enteraDe(respuesta: Response): Promise<{ estado: number; cabeceras: [string, string][]; cuerpo: string }> {
  return { estado: respuesta.status, cabeceras: [...respuesta.headers.entries()].sort(), cuerpo: await respuesta.text() };
}

/** Pide, corre lo de después y devuelve el token del correo que llegó. */
async function pedirYConElEnlace(caso: Caso): Promise<string> {
  expect((await pedirPorJson({ correo: PAGADORA, sitio: caso.clienta.dominio })).status).toBe(200);
  await correrLoDeDespues();
  return tokenDelCorreo(deps.correo.enviados.at(-1)!.texto);
}

describe("pedir el arrepentimiento sin sesión", () => {
  it("pedir con un correo y un sitio que coinciden manda el correo con el código y el enlace", async () => {
    const caso = await unCaso();
    const respuesta = await pedirPorJson({ correo: PAGADORA, sitio: caso.clienta.dominio });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO });
    // Respondió antes de hacer el trabajo: todavía no hay pedido ni correo.
    expect(await pedidosDe(caso.suscripcion)).toEqual([]);
    expect(deps.correo.enviados).toEqual([]);

    await correrLoDeDespues();

    const [pedido, ...otros] = await pedidosDe(caso.suscripcion);
    expect(otros).toEqual([]);
    expect(pedido).toMatchObject({ correo: PAGADORA, sitio: caso.clienta.dominio, pedidoEn: iso(AHORA), venceEn: iso("2027-03-11T12:00:00-03:00"), usadoEn: null });
    expect(pedido!.codigo).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    const [correo, ...mas] = deps.correo.enviados;
    expect(mas).toEqual([]);
    expect(correo!.para).toBe(PAGADORA);
    expect(correo!.asunto).toBe(CORREOS_INICIALES.arrepentimientoPedido.asunto);
    expect(correo!.texto).toContain(`Tu código de trámite es ${pedido!.codigo}.`);
    expect(correo!.texto).toContain("vale hasta el 11 de marzo de 2027");
    const token = tokenDelCorreo(correo!.texto);
    expect(correo!.texto).toContain(`${payload.config.serverURL}/api/cobros/arrepentimiento/${token}`);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // Ninguna marca queda escrita tal cual.
    expect(correo!.texto).not.toMatch(/\{[a-z]+\}/);
    expect(correo!.asunto).not.toMatch(/\{[a-z]+\}/);
  });

  it("no da de baja nada todavía", async () => {
    const caso = await unCaso();
    const antes = await guardada(caso.suscripcion);
    await pedirPorJson({ correo: PAGADORA, sitio: caso.clienta.dominio });
    await correrLoDeDespues();

    expect(await guardada(caso.suscripcion)).toEqual(antes);
    expect(await reembolsosDe(caso.suscripcion)).toEqual([]);
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion")).toEqual([]);
  });

  it("pedir con datos que no coinciden responde el mismo mensaje y no manda nada", async () => {
    const caso = await unCaso();
    const direccion = direccionNueva();
    const coincide = await enteraDe(await pedirPorJson({ correo: PAGADORA, sitio: caso.clienta.dominio }, { direccion }));
    await correrLoDeDespues();
    const enviados = deps.correo.enviados.length;

    for (const pedido of [
      { correo: "otra.persona@ejemplo.invalid", sitio: caso.clienta.dominio },
      { correo: PAGADORA, sitio: "otro-sitio.ejemplo.invalid" },
      { correo: "nadie@ejemplo.invalid", sitio: "Ningún sitio" },
    ]) {
      // La respuesta entera, cabeceras incluidas, es la misma que la del pedido que coincide.
      expect(await enteraDe(await pedirPorJson(pedido, { direccion }))).toEqual(coincide);
    }
    await correrLoDeDespues();
    expect(deps.correo.enviados).toHaveLength(enviados);
    expect(await pedidosDe(caso.suscripcion)).toHaveLength(1);
    // Los que no coinciden quedan anotados igual, sin suscripción, con lo que llegó.
    const sinSuscripcion = await pedidosDe(null);
    expect(sinSuscripcion.map((pedido) => pedido.sitio)).toEqual(expect.arrayContaining(["otro-sitio.ejemplo.invalid", "Ningún sitio"]));
    expect(sinSuscripcion.every((pedido) => pedido.huellaDelToken == null && pedido.venceEn == null)).toBe(true);
  });

  it("el sitio vale por su nombre, su slug o su dirección, sin mirar mayúsculas, y el correo, recortado y en minúsculas", async () => {
    const caso = await unCaso();
    for (const sitio of [`  estudio benítez ${contador} `, caso.clienta.slug, `https://www.${caso.clienta.dominio}/contacto`]) {
      await pedirArrepentimientoSinSesion(payload, { correo: ` ${PAGADORA.toUpperCase()} `, sitio }, deps);
    }
    expect(await pedidosDe(caso.suscripcion)).toHaveLength(3);
    expect(deps.correo.enviados.map((correo) => correo.para)).toEqual([PAGADORA, PAGADORA, PAGADORA]);
  });

  it("el correo va solo a quien paga la suscripción, nunca a una dirección del pedido", async () => {
    const caso = await unCaso();
    await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA.toUpperCase(), sitio: caso.clienta.dominio! }, deps);
    expect(deps.correo.enviados.map((correo) => correo.para)).toEqual([PAGADORA]);
  });

  it("una suscripción que ya terminó no coincide: no manda nada", async () => {
    const caso = await unCaso({ datos: { estado: "dadaDeBaja", terminadaEn: iso("2027-03-09T12:00:00-03:00") } });
    await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: caso.clienta.dominio! }, deps);
    expect(deps.correo.enviados).toEqual([]);
    expect(await pedidosDe(caso.suscripcion)).toEqual([]);
  });

  it("fuera del plazo de arrepentimiento, pedir responde el mismo mensaje y el correo explica que el plazo terminó", async () => {
    const caso = await unCaso({ primerPago: iso("2027-02-20T12:00:00-03:00") });
    const respuesta = await pedirPorJson({ correo: PAGADORA, sitio: caso.clienta.dominio });
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO });
    await correrLoDeDespues();

    const [pedido] = await pedidosDe(caso.suscripcion);
    expect(pedido).toMatchObject({ huellaDelToken: null, venceEn: null });
    const [correo, ...mas] = deps.correo.enviados;
    expect(mas).toEqual([]);
    expect(correo!.para).toBe(PAGADORA);
    expect(correo!.asunto).toBe(CORREOS_INICIALES.arrepentimientoFueraDePlazo.asunto);
    expect(correo!.texto).toContain(`Tu código de trámite es ${pedido!.codigo}.`);
    expect(correo!.texto).toContain("El plazo para arrepentirse terminó el 2 de marzo de 2027.");
    expect(correo!.texto).not.toContain("/api/cobros/arrepentimiento/");
    expect(correo!.texto).not.toMatch(/\{[a-z]+\}/);
    expect((await guardada(caso.suscripcion)).estado).toBe("activa");
  });

  it(`una suscripción recibe a lo sumo ${PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION} correos por día; los de más quedan anotados sin correo`, async () => {
    const caso = await unCaso();
    for (let vez = 0; vez <= PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION; vez += 1) {
      await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: caso.clienta.dominio! }, deps);
    }
    expect(deps.correo.enviados).toHaveLength(PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION);
    const pedidos = await pedidosDe(caso.suscripcion);
    expect(pedidos).toHaveLength(PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION + 1);
    expect(pedidos.at(-1)).toMatchObject({ huellaDelToken: null, venceEn: null });

    // Al día siguiente vuelve a recibir.
    deps.reloj.fijarEn("2027-03-11T12:00:01-03:00");
    await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: caso.clienta.dominio! }, deps);
    expect(deps.correo.enviados).toHaveLength(PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION + 1);
  });

  it("la base guarda la huella del token, nunca el token", async () => {
    const caso = await unCaso();
    const token = await pedirYConElEnlace(caso);
    const [pedido] = await pedidosDe(caso.suscripcion);

    expect(pedido!.huellaDelToken).toBe(createHash("sha256").update(token).digest("hex"));
    expect(huellaDe(token)).toBe(pedido!.huellaDelToken);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT row_to_json(p)::text AS fila FROM pedidos_de_arrepentimiento p`);
    const todo = rows.map((fila) => String(fila["fila"])).join("\n");
    expect(todo).not.toContain(token);
  });

  it("pasado el límite de 5 por hora responde 429", async () => {
    const direccion = direccionNueva();
    for (let vez = 1; vez <= 5; vez += 1) {
      expect((await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion })).status).toBe(200);
    }
    const sexta = await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion });
    expect(sexta.status).toBe(429);
    expect(Number(sexta.headers.get("Retry-After"))).toBeGreaterThan(0);
    // Cambiar el primer valor de `x-forwarded-for` no lo esquiva: la dirección es la que escribió el proxy.
    expect((await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion: `10.99.0.1, ${direccion}` })).status).toBe(429);
    // Otra dirección sigue pudiendo.
    expect((await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" })).status).toBe(200);
  });

  it("un cuerpo que no es JSON ni un formulario responde 415, y un JSON que no valida, 400 sin detalle", async () => {
    const texto = await rutaDelPedido.POST(pedidoHttp("POST", "correo=x", { tipo: "text/plain" }));
    expect(texto.status).toBe(415);
    const malo = await pedirPorJson({ correo: "no es un correo", sitio: "" });
    expect(malo.status).toBe(400);
    expect(await malo.json()).toEqual({ error: "Pedido no válido" });
    await correrLoDeDespues();
    expect(deps.correo.enviados).toEqual([]);
  });
});

describe("confirmar con el enlace del correo", () => {
  it("confirmar con el enlace da de baja en el momento y abre reembolsoPedido", async () => {
    const caso = await unCaso();
    const token = await pedirYConElEnlace(caso);

    const respuesta = await enlaceHttp("POST", token);
    expect(respuesta.status).toBe(200);
    expect(await respuesta.text()).toContain(TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.hecho);

    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "dadaDeBaja", terminadaEn: iso(AHORA) });
    expect(s.historial?.at(-1)?.quien).toBe("cliente sin sesión");
    const [reembolso, ...otros] = await reembolsosDe(caso.suscripcion);
    expect(otros).toEqual([]);
    expect(reembolso?.detalle).toContain("$29.900");
    expect((await pedidosDe(caso.suscripcion))[0]!.usadoEn).toBe(iso(AHORA));
    // El correo de que se recibió el arrepentimiento sale de su suceso, después de responder.
    expect(tareas).toHaveLength(1);
  });

  it("abrir el enlace muestra el botón y no cambia nada: los programas de correo abren los enlaces", async () => {
    const caso = await unCaso();
    const token = await pedirYConElEnlace(caso);
    const antes = await guardada(caso.suscripcion);

    for (let vez = 0; vez < 3; vez += 1) {
      const pagina = await enlaceHttp("GET", token);
      expect(pagina.status).toBe(200);
      expect(pagina.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
      expect(pagina.headers.get("Referrer-Policy")).toBe("no-referrer");
      expect(pagina.headers.get("Cache-Control")).toBe("no-store");
      const html = await pagina.text();
      expect(html).toContain(TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.boton);
      expect(html).toContain(TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.explicacion);
      expect(html).toContain(`<form method="post" action="/api/cobros/arrepentimiento/${token}">`);
    }
    expect(await guardada(caso.suscripcion)).toEqual(antes);
    expect((await pedidosDe(caso.suscripcion))[0]!.usadoEn).toBeNull();
  });

  it("el enlace usado o vencido no sirve", async () => {
    const usado = await unCaso();
    const tokenUsado = await pedirYConElEnlace(usado);
    expect((await enlaceHttp("POST", tokenUsado)).status).toBe(200);
    const despuesDeUsarlo = await guardada(usado.suscripcion);

    for (const metodo of ["GET", "POST"] as const) {
      const otraVez = await enlaceHttp(metodo, tokenUsado);
      expect(otraVez.status).toBe(404);
      expect(await otraVez.text()).toContain(MENSAJE_DEL_ENLACE_QUE_NO_SIRVE);
    }
    expect(await guardada(usado.suscripcion)).toEqual(despuesDeUsarlo);
    expect(await reembolsosDe(usado.suscripcion)).toHaveLength(1);

    const vencido = await unCaso();
    const tokenVencido = await pedirYConElEnlace(vencido);
    deps.reloj.fijarEn("2027-03-11T12:00:00-03:00");
    const tarde = await enlaceHttp("POST", tokenVencido);
    expect(tarde.status).toBe(404);
    expect(await tarde.text()).toContain(MENSAJE_DEL_ENLACE_QUE_NO_SIRVE);
    expect((await guardada(vencido.suscripcion)).estado).toBe("activa");
    expect(await reembolsosDe(vencido.suscripcion)).toEqual([]);
  });

  it("un token inventado no sirve y responde igual que uno vencido", async () => {
    const caso = await unCaso();
    const tokenVencido = await pedirYConElEnlace(caso);
    deps.reloj.fijarEn("2027-03-11T12:00:00-03:00");
    const direccion = direccionNueva();

    for (const metodo of ["GET", "POST"] as const) {
      const delVencido = await enteraDe(await enlaceHttp(metodo, tokenVencido, direccion));
      for (const inventado of ["A".repeat(43), "corto", tokenVencido.slice(0, -1) + (tokenVencido.endsWith("A") ? "B" : "A")]) {
        expect(await enteraDe(await enlaceHttp(metodo, inventado, direccion))).toEqual(delVencido);
      }
    }
    expect((await guardada(caso.suscripcion)).estado).toBe("activa");
  });

  it("dos confirmaciones a la vez arrepienten una sola vez", async () => {
    const caso = await unCaso();
    const token = await pedirYConElEnlace(caso);
    const resultados = await Promise.all([confirmarArrepentimiento(payload, token, deps), confirmarArrepentimiento(payload, token, deps)]);

    expect(resultados.filter((resultado) => resultado.estado === "hecho")).toHaveLength(1);
    expect(await reembolsosDe(caso.suscripcion)).toHaveLength(1);
    expect((await guardada(caso.suscripcion)).estado).toBe("dadaDeBaja");
  });

  it("si la suscripción ya no se puede arrepentir al confirmar, lo dice y gasta el enlace sin cambiar nada", async () => {
    const caso = await unCaso();
    const token = await pedirYConElEnlace(caso);
    // Entre el pedido y la confirmación, el servicio terminó por otro camino.
    await payload.db.updateOne({ collection: "suscripciones", id: caso.suscripcion.id, data: { estado: "dadaDeBaja", terminadaEn: iso("2027-03-10T11:00:00-03:00") } });

    const respuesta = await enlaceHttp("POST", token);
    expect(respuesta.status).toBe(409);
    expect(await respuesta.text()).toContain("Esta suscripción ya terminó.");
    expect(await reembolsosDe(caso.suscripcion)).toEqual([]);
    expect((await enlaceHttp("POST", token)).status).toBe(404);
  });
});

describe("todo correo de cobros a la clienta lleva al pie el enlace al botón", () => {
  it("todo correo de cobros a la clienta lleva al pie el enlace al botón", async () => {
    const caso = await unCaso();
    const req = await peticionDeSistema();
    const valores = { cliente: "Lucía", sitio: "estudio.ejemplo.invalid", monto: "$29.900", fecha: "17 de marzo de 2027", enlace: "https://cms.ejemplo.invalid/admin", codigo: "ABCD2345" };
    for (const tipo of TIPOS_DE_CORREO) {
      await avisar(req, { tipo, objeto: `suscripcion:${caso.suscripcion.id}`, momento: `pie:${tipo}`, para: [PAGADORA], valores }, deps);
    }
    expect(deps.correo.enviados).toHaveLength(TIPOS_DE_CORREO.length);
    for (const [lugar, tipo] of TIPOS_DE_CORREO.entries()) {
      const texto = deps.correo.enviados[lugar]!.texto;
      if (esCorreoParaAxs(tipo)) expect(texto, tipo).not.toContain(RUTA_DEL_ARREPENTIMIENTO);
      else expect(texto.endsWith(`${SITIO_DE_AXS}${RUTA_DEL_ARREPENTIMIENTO}`), tipo).toBe(true);
    }
  });
});

describe("CORS: el botón del sitio de Axs llama la ruta desde el navegador (D64)", () => {
  it("OPTIONS y POST desde el origen de URL_DEL_SITIO_DE_AXS responden Access-Control-Allow-Origin con ese origen y sin Allow-Credentials", async () => {
    const previo = await rutaDelPedido.OPTIONS(pedidoHttp("OPTIONS", undefined, { origen: SITIO_DE_AXS }));
    expect(previo.status).toBe(204);
    expect(previo.headers.get("Access-Control-Allow-Origin")).toBe(SITIO_DE_AXS);
    expect(previo.headers.get("Access-Control-Allow-Methods")).toBe("POST");
    expect(previo.headers.get("Access-Control-Allow-Headers")).toBe("Content-Type");
    expect(previo.headers.get("Access-Control-Allow-Credentials")).toBeNull();

    const pedido = await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { origen: SITIO_DE_AXS });
    expect(pedido.status).toBe(200);
    expect(pedido.headers.get("Access-Control-Allow-Origin")).toBe(SITIO_DE_AXS);
    expect(pedido.headers.get("Access-Control-Allow-Credentials")).toBeNull();
    expect(pedido.headers.get("Vary")).toContain("Origin");
  });

  it("desde otro origen no llevan la cabecera", async () => {
    for (const origen of ["https://otro.ejemplo.invalid", `${SITIO_DE_AXS}.otro.invalid`, "http://axs.ejemplo.invalid"]) {
      const previo = await rutaDelPedido.OPTIONS(pedidoHttp("OPTIONS", undefined, { origen }));
      expect(previo.headers.get("Access-Control-Allow-Origin"), origen).toBeNull();
      const pedido = await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { origen });
      expect(pedido.headers.get("Access-Control-Allow-Origin"), origen).toBeNull();
    }
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const sinVariable = await rutaDelPedido.OPTIONS(pedidoHttp("OPTIONS", undefined, { origen: SITIO_DE_AXS }));
    expect(sinVariable.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("OPTIONS no cuenta para el límite de 5 por hora", async () => {
    const direccion = direccionNueva();
    for (let vez = 0; vez < 10; vez += 1) {
      expect((await rutaDelPedido.OPTIONS(pedidoHttp("OPTIONS", undefined, { direccion, origen: SITIO_DE_AXS }))).status).toBe(204);
    }
    for (let vez = 1; vez <= 5; vez += 1) {
      expect((await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion })).status).toBe(200);
    }
  });
});

describe("sin JavaScript: un formulario común (D65)", () => {
  it("un formulario común responde una página HTML con el mismo mensaje y el enlace de vuelta, coincida o no", async () => {
    const caso = await unCaso();
    const direccion = direccionNueva();
    const coincide = await pedirPorFormulario({ correo: PAGADORA, sitio: caso.clienta.dominio! }, { direccion });
    const noCoincide = await pedirPorFormulario({ correo: "nadie@ejemplo.invalid", sitio: "Ningún sitio" }, { direccion });

    const entera = await enteraDe(coincide);
    expect(entera.estado).toBe(200);
    expect(coincide.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(entera.cuerpo).toContain(MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO);
    expect(entera.cuerpo).toContain(`<a href="${SITIO_DE_AXS}">`);
    expect(await enteraDe(noCoincide)).toEqual(entera);

    await correrLoDeDespues();
    expect(deps.correo.enviados.map((correo) => correo.para)).toEqual([PAGADORA]);
  });

  it("cuenta para el mismo límite por dirección que el JSON", async () => {
    const direccion = direccionNueva();
    for (let vez = 1; vez <= 3; vez += 1) {
      expect((await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion })).status).toBe(200);
    }
    for (let vez = 1; vez <= 2; vez += 1) {
      expect((await pedirPorFormulario({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion })).status).toBe(200);
    }
    const sexta = await pedirPorFormulario({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion });
    expect(sexta.status).toBe(429);
    expect(sexta.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect((await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" }, { direccion })).status).toBe(429);
  });

  it("un formulario sin correo responde la página con el error del campo, sin detalle interno", async () => {
    const respuesta = await pedirPorFormulario({ sitio: "Algún sitio" });
    expect(respuesta.status).toBe(400);
    expect(respuesta.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    const html = await respuesta.text();
    expect(html).toContain(MENSAJES_DE_LOS_CAMPOS_DEL_ARREPENTIMIENTO.correo);
    expect(html).not.toContain(MENSAJES_DE_LOS_CAMPOS_DEL_ARREPENTIMIENTO.sitio);
    expect(html).not.toMatch(/invalid_type|expected|ZodError|issues|Required/i);
    await correrLoDeDespues();
    expect(deps.correo.enviados).toEqual([]);
  });

  it("con JSON sigue respondiendo JSON", async () => {
    const respuesta = await pedirPorJson({ correo: "alguien@ejemplo.invalid", sitio: "Algún sitio" });
    expect(respuesta.headers.get("Content-Type")).toContain("application/json");
    expect(await respuesta.json()).toEqual({ mensaje: MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO });
  });
});

describe("la colección de los pedidos", () => {
  it("nadie la escribe por la API, y la lee solo quien administra los cobros: la Titular del cliente no ve sus pedidos", async () => {
    const caso = await unCaso();
    await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: caso.clienta.dominio! }, deps);
    const deAxs = await crearAdministradorAxs();
    const titular = await crearDuena(caso.clienta);

    const crear = await pedir("POST", "/api/pedidos-de-arrepentimiento", { como: deAxs, json: { correo: "x@ejemplo.invalid", sitio: "x", codigo: "ABCD2345", pedidoEn: iso(AHORA) } });
    expect(crear.status).toBe(403);
    const [pedido] = await pedidosDe(caso.suscripcion);
    const cambiar = await pedir("PATCH", `/api/pedidos-de-arrepentimiento/${pedido!.id}`, { como: deAxs, json: { usadoEn: iso(AHORA) } });
    expect(cambiar.status).toBe(403);
    const borrar = await pedir("DELETE", `/api/pedidos-de-arrepentimiento/${pedido!.id}`, { como: deAxs });
    expect(borrar.status).toBe(403);

    const leidaPorAxs = await pedir("GET", `/api/pedidos-de-arrepentimiento/${pedido!.id}`, { como: deAxs });
    expect(leidaPorAxs.status).toBe(200);
    const leidaPorLaTitular = await pedir("GET", `/api/pedidos-de-arrepentimiento/${pedido!.id}`, { como: titular });
    expect(leidaPorLaTitular.status).toBe(403);
    const listaDeLaTitular = await pedir("GET", "/api/pedidos-de-arrepentimiento", { como: titular });
    expect(listaDeLaTitular.status).toBe(403);
    // Con la API local y `overrideAccess`, una persona tampoco: lo escribe solo el actor de sistema.
    await expect(
      payload.create({
        collection: "pedidos-de-arrepentimiento",
        data: { correo: "x@ejemplo.invalid", sitio: "x", codigo: "WXYZ2345", pedidoEn: iso(AHORA) },
        overrideAccess: true,
        user: deAxs,
      }),
    ).rejects.toThrow("Los pedidos de arrepentimiento los escribe solo el sistema.");
  });

  it("un pedido guardado no cambia, tampoco por el sistema: solo se marca usado, una vez, y no se borra", async () => {
    const caso = await unCaso();
    await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: caso.clienta.dominio! }, deps);
    const [pedido] = await pedidosDe(caso.suscripcion);
    const comoSistema = { collection: "pedidos-de-arrepentimiento", id: pedido!.id, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;

    await expect(payload.update({ ...comoSistema, data: { correo: "otra@ejemplo.invalid" } })).rejects.toThrow(MENSAJE_DEL_PEDIDO_QUE_NO_CAMBIA);
    await expect(payload.update({ ...comoSistema, data: { venceEn: iso("2027-04-10T12:00:00-03:00") } })).rejects.toThrow(MENSAJE_DEL_PEDIDO_QUE_NO_CAMBIA);
    await payload.update({ ...comoSistema, data: { usadoEn: iso(AHORA) } });
    await expect(payload.update({ ...comoSistema, data: { usadoEn: null } })).rejects.toThrow(MENSAJE_DEL_PEDIDO_QUE_NO_CAMBIA);
    await expect(payload.delete({ collection: "pedidos-de-arrepentimiento", id: pedido!.id, overrideAccess: true, user: ACTOR_DE_SISTEMA })).rejects.toThrow(
      "Los pedidos de arrepentimiento no se borran.",
    );
    expect((await pedidosDe(caso.suscripcion))[0]).toMatchObject({ correo: PAGADORA, venceEn: pedido!.venceEn, usadoEn: iso(AHORA) });
  });
});

describe("ronda 1: sin PROXIES_DE_CONFIANZA un desconocido no deja el botón en 429 para todos", () => {
  // Sin la variable, la dirección es una sola para todos (D54): el pedido se cuenta por el par correo y sitio y el enlace por su huella, con
  // un tope alto para todos como respaldo. Cada test pone el reloj en otra hora, así los contadores de todos empiezan de cero.
  beforeEach(() => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", undefined);
  });

  it("muchos pedidos de otros pares no bloquean un par nuevo", async () => {
    deps.reloj.fijarEn("2027-03-12T08:00:00-03:00");
    for (let vez = 0; vez < 30; vez += 1) {
      expect((await pedirPorJson({ correo: `otra${vez}@ejemplo.invalid`, sitio: "Algún sitio" })).status).toBe(200);
    }
    expect((await pedirPorJson({ correo: "nueva@ejemplo.invalid", sitio: "Otro sitio" })).status).toBe(200);
  });

  it("un par sigue teniendo su límite de 5 por hora, escrito como se escriba", async () => {
    deps.reloj.fijarEn("2027-03-12T10:00:00-03:00");
    for (let vez = 1; vez <= LIMITE_POR_PAR.tope; vez += 1) {
      expect((await pedirPorJson({ correo: "repetida@ejemplo.invalid", sitio: "Estudio Repetido" })).status).toBe(200);
    }
    expect(LIMITE_POR_PAR.tope).toBe(5);
    expect((await pedirPorJson({ correo: " REPETIDA@ejemplo.invalid ", sitio: "  estudio   repetido " })).status).toBe(429);
    expect((await pedirPorFormulario({ correo: "repetida@ejemplo.invalid", sitio: "Estudio Repetido" })).status).toBe(429);
    expect((await pedirPorJson({ correo: "otra.mas@ejemplo.invalid", sitio: "Estudio Repetido" })).status).toBe(200);
  });

  it("el tope para todos frena una ráfaga como respaldo", async () => {
    deps.reloj.fijarEn("2027-03-12T14:00:00-03:00");
    for (let vez = 0; vez < TOPE_DE_TODOS_LOS_PEDIDOS.tope; vez += 1) await pedirPorJson({});
    expect((await pedirPorJson({ correo: "tarde@ejemplo.invalid", sitio: "Un sitio" })).status).toBe(429);
  });

  it("muchos pedidos con otros tokens no bloquean un enlace real, y un token tiene su propio límite", async () => {
    deps.reloj.fijarEn("2027-03-12T16:00:00-03:00");
    const caso = await unCaso({ primerPago: iso("2027-03-08T12:00:00-03:00") });
    const token = await pedirYConElEnlace(caso);
    for (let vez = 0; vez < 30; vez += 1) expect((await enlaceHttp("GET", `inventado-${vez}`)).status).toBe(404);

    for (let vez = 1; vez <= LIMITE_POR_ENLACE.tope; vez += 1) expect((await enlaceHttp("GET", token)).status).toBe(200);
    expect((await enlaceHttp("POST", token)).status).toBe(429);
    expect((await guardada(caso.suscripcion)).estado).toBe("activa");
  });

  it("el tope para todos los enlaces frena una ráfaga como respaldo", async () => {
    deps.reloj.fijarEn("2027-03-12T18:00:00-03:00");
    for (let vez = 0; vez < TOPE_DE_TODOS_LOS_ENLACES.tope; vez += 1) await enlaceHttp("GET", `corto-${vez}`);
    expect((await enlaceHttp("GET", "otro-corto")).status).toBe(429);
  });

  it("en producción, sin PROXIES_DE_CONFIANZA, el CMS avisa al arrancar sin nombrar a nadie", () => {
    const warn = vi.fn();
    advertirSiNoHayProxiesDeConfianza({ logger: { warn } } as never, { NODE_ENV: "production" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain("PROXIES_DE_CONFIANZA");
    advertirSiNoHayProxiesDeConfianza({ logger: { warn } } as never, { NODE_ENV: "production", PROXIES_DE_CONFIANZA: "1" });
    advertirSiNoHayProxiesDeConfianza({ logger: { warn } } as never, { NODE_ENV: "development" });
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("ronda 1: el tope de correos y el correo de quien paga", () => {
  it(`pedidos a la vez de la misma suscripción no pasan los ${PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION} correos por día`, async () => {
    const caso = await unCaso();
    await Promise.all(
      Array.from({ length: PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION * 2 }, () =>
        pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: caso.clienta.dominio! }, deps),
      ),
    );
    expect(deps.correo.enviados).toHaveLength(PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION);
    const pedidos = await pedidosDe(caso.suscripcion);
    expect(pedidos).toHaveLength(PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION * 2);
    expect(pedidos.filter((pedido) => pedido.huellaDelToken != null)).toHaveLength(PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION);
  });

  it("el correo de quien paga se guarda recortado y en minúsculas, y uno guardado con mayúsculas coincide igual", async () => {
    const caso = await unCaso({ datos: { correoDelPagador: "  Lucia.Benitez@Ejemplo.INVALID " } });
    expect((await guardada(caso.suscripcion)).correoDelPagador).toBe(PAGADORA);

    // Uno escrito directo en la base, sin pasar por la colección, con mayúsculas.
    const otro = await unCaso();
    await payload.db.updateOne({ collection: "suscripciones", id: otro.suscripcion.id, data: { correoDelPagador: "Lucia.Benitez@Ejemplo.Invalid" } });
    await pedirArrepentimientoSinSesion(payload, { correo: PAGADORA, sitio: otro.clienta.dominio! }, deps);
    expect(await pedidosDe(otro.suscripcion)).toHaveLength(1);
    expect(deps.correo.enviados.map((correo) => correo.para)).toEqual([PAGADORA]);
  });
});
