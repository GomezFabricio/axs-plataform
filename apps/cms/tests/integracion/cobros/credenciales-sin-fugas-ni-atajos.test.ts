import { createHash, randomBytes } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { AdminViewServerProps, Payload } from "payload";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorMercadoPago } from "@/cobros/adaptadores/mercadoPago";
import {
  CambioDeCuentaSinConfirmar,
  CredencialesIlegibles,
  MENSAJE_DEL_BORRADO_SIN_RESPALDO,
  MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION,
  borrarCredencial,
  credencialesVigentes,
  guardarCredencial,
  mensajeDeCuentaDesconocida,
  mensajeDelCambioDeCuenta,
} from "@/cobros/credenciales/credenciales";
import type { DependenciasDeLasCredenciales } from "@/cobros/credenciales/credenciales";
import { ProveedorSegunCredenciales, dependenciasDeCobros, proveedorVigente } from "@/cobros/proveedor";
import { SLUG_DE_LAS_CREDENCIALES } from "@/globals/CredencialesDeMercadoPago";
import { CobrosMercadoPago, RUTAS_DE_LAS_CREDENCIALES } from "@/panel/vistas/CobrosMercadoPago";
import type { ClavePermiso } from "@/permisos/catalogo";
import { CATALOGO } from "@/permisos/catalogo";
import { ReglaIncumplida } from "@/permisos/errores";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  quitarCobrosYSuscripcionesDe,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../../soporte/http";
import { relojFijo } from "../../soporte/cobros";

/**
 * Las credenciales de Mercado Pago de Axs vistas desde afuera (tarea 25, D92 a D96): las pruebas de la verificación independiente de la
 * tarea, guardadas como tests de regresión. Ningún camino de REST, de la API local, de la vista ni de los errores devuelve un valor o un
 * cifrado; nada escribe por fuera del servicio; el permiso no se saltea ni sirve para probar un token; un cifrado alterado en la base no se
 * acepta; la precedencia vale en las dos copias del módulo; ningún log lleva lo guardado; y los caminos del aviso de cambio de cuenta dejan
 * la fila y el registro idénticos cuando se niegan (`huella`). Ningún test llama a Mercado Pago: el `fetch` es siempre uno falso.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));
vi.mock("@payloadcms/next/templates", () => ({ DefaultTemplate: () => null, MinimalTemplate: () => null }));
vi.mock("@payloadcms/ui", () => ({ SetStepNav: () => null }));
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const TOKEN_A = "TEST-4410923817745561-031012-9b1c7e44d0a2f6b83c5e1d9a7f204c6e-201554821";
const TOKEN_B = "APP_USR-7781230045519902-031012-4f0e8d2c6b1a9e7d3c5b8a0f2e4d6c81-301557390";
const TOKEN_DEL_ENTORNO = "APP_USR-0000000000000000-031012-ffffffffffffffffffffffffffffffff-111222333";
const SECRETO = "c8a0e5f3b71d4e2a9c6f0b8d3e1a7c5f2b9d4e6a8c0f1b3d5e7a9c2f4b6d8e0a";
const CUENTA_A = 111222333;
const CUENTA_B = 444555666;

let payload: Payload;
let dueno: UsuarioDeTest;
let direccion = 1000;
let clientas: { id: number }[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  dueno = await crearAdministradorAxs();
  await elegirEspacioDe(dueno, { tipo: "axs" });
});

beforeEach(async () => {
  vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", randomBytes(32).toString("base64"));
  direccion += 1;
  await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const clienta of clientas) await quitarCobrosYSuscripcionesDe(clienta);
  clientas = [];
  await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
});

function sesiones(): number {
  return Object.keys((payload.db as unknown as PostgresAdapter).sessions).length;
}

interface Llamada {
  url: string;
  autorizacion: string | null;
  sesiones: number;
}

function mercadoPago(cuentas: Record<string, number>, caidos: string[] = []): { fetch: typeof fetch; llamadas: Llamada[] } {
  const llamadas: Llamada[] = [];
  const falso = (async (entrada: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const autorizacion = new Headers(init?.headers).get("authorization");
    llamadas.push({ url: String(entrada), autorizacion, sesiones: sesiones() });
    const token = (autorizacion ?? "").replace(/^Bearer /, "");
    if (caidos.includes(token)) throw new TypeError("fetch failed");
    const cuenta = cuentas[token];
    return cuenta === undefined ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ id: cuenta }), { status: 200 });
  }) as typeof fetch;
  return { fetch: falso, llamadas };
}

function deps(f: typeof fetch): DependenciasDeLasCredenciales {
  return { fetch: f, entorno: process.env, reloj: relojFijo(AHORA) };
}

async function guardar(credencial: "accessToken" | "secretoDeAvisos", valor: string, f: typeof fetch, confirmar?: boolean, quien = dueno): Promise<void> {
  await guardarCredencial(await peticionDe(quien), { credencial, valor, ...(confirmar === undefined ? {} : { confirmarCambioDeCuenta: confirmar }) }, deps(f));
}

async function fila(): Promise<Record<string, unknown> | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT * FROM "credenciales_de_mercado_pago"`);
  return rows[0] as Record<string, unknown> | undefined;
}

/** El hash de la fila de credenciales y la cantidad de entradas de su registro: el invariante después de todo comando rechazado. */
async function huella(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT row_to_json(c)::text AS t FROM "credenciales_de_mercado_pago" c`);
  const { rows: registro } = await payload.db.drizzle.execute(
    sql`SELECT count(*)::int AS n FROM "cambios_de_parametros" WHERE "objeto" = 'credencialesDeMercadoPago'`,
  );
  return createHash("sha256")
    .update(JSON.stringify(rows) + JSON.stringify(registro))
    .digest("hex");
}

async function prohibidos(): Promise<string[]> {
  const f = await fila();
  return [TOKEN_A, TOKEN_B, SECRETO, String(f?.["access_token_cifrado"] ?? "§"), String(f?.["secreto_de_avisos_cifrado"] ?? "§")].filter((x) => x !== "§" && x !== "null");
}

function cabeceras(): Record<string, string> {
  return { "x-forwarded-for": `10.77.${Math.floor(direccion / 250)}.${direccion % 250}` };
}

async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  const persona = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
  await elegirEspacioDe(persona, { tipo: "axs" });
  return persona;
}

async function debitosActivos(n: number, estado = "autorizado", datos: Record<string, unknown> = {}): Promise<void> {
  for (let i = 0; i < n; i += 1) {
    const clienta = await crearClienta({ sinSuscripcion: true });
    clientas.push(clienta);
    await crearSuscripcion(clienta, {
      ...datos,
      debitos: [{ idDelDebito: `pre-v-${clienta.id}`, intento: 1, estado: estado as never, vigente: true }],
    });
  }
}

const A_Y_B = (): ReturnType<typeof mercadoPago> => mercadoPago({ [TOKEN_A]: CUENTA_A, [TOKEN_B]: CUENTA_B, [TOKEN_DEL_ENTORNO]: CUENTA_A });

async function juego(token: string, f: typeof fetch): Promise<void> {
  await guardar("accessToken", token, f);
  await guardar("secretoDeAvisos", SECRETO, f);
}

describe("V-R2: ningún camino devuelve un valor o un cifrado", () => {
  it("REST de Payload: lecturas con depth, draft, select, locale; versiones; access; graphql", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const malos = await prohibidos();
    const base = `/api/globals/${SLUG_DE_LAS_CREDENCIALES}`;
    const rutas = [
      base,
      `${base}?depth=3`,
      `${base}?draft=true`,
      `${base}?select[accessToken][cifrado]=true`,
      `${base}?locale=all`,
      `${base}/versions`,
      `${base}/versions/1`,
      `${base}/access`,
      `/api/globals/${SLUG_DE_LAS_CREDENCIALES}?where[id][exists]=true`,
      "/api/access",
    ];
    const observado: Record<string, number> = {};
    for (const como of [dueno, undefined]) {
      for (const ruta of rutas) {
        const r = await pedir("GET", ruta, como === undefined ? {} : { como });
        const texto = await r.text();
        observado[`${como === undefined ? "anon" : "dueno"} ${ruta}`] = r.status;
        for (const malo of malos) expect(texto, ruta).not.toContain(malo);
        if (!ruta.endsWith("/access")) expect(r.status, ruta).not.toBe(200);
      }
      const gql = await pedir("POST", "/api/graphql", { ...(como === undefined ? {} : { como }), json: { query: "{ CredencialesDeMercadoPago { id } }" } });
      observado[`${como === undefined ? "anon" : "dueno"} graphql`] = gql.status;
      expect(gql.status).not.toBe(200);
    }
  });

  it("el registro de cambios por REST y por find no lleva valores ni cifrados", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    await guardar("accessToken", TOKEN_B, A_Y_B().fetch);
    const malos = [...(await prohibidos()), TOKEN_A];
    const r = await pedir("GET", "/api/cambios-de-parametros?depth=3&limit=100", { como: dueno });
    expect(r.status).toBe(200);
    const texto = await r.text();
    for (const malo of malos) expect(texto).not.toContain(malo);
    const todo = await payload.find({ collection: "cambios-de-parametros", overrideAccess: true, showHiddenFields: true, pagination: false, depth: 3 });
    for (const malo of malos) expect(JSON.stringify(todo.docs)).not.toContain(malo);
  });

  it("API local sin overrideAccess (sin usuario, con showHiddenFields) se niega", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    await expect(payload.findGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, overrideAccess: false })).rejects.toThrow();
    await expect(payload.findGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, overrideAccess: false, showHiddenFields: true, user: dueno })).rejects.toThrow();
    const conOverride = await payload.findGlobal({ slug: SLUG_DE_LAS_CREDENCIALES });
    for (const malo of await prohibidos()) expect(JSON.stringify(conOverride)).not.toContain(malo);
  });

  it("la vista: ningún prop del árbol lleva un valor o un cifrado", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const req = await peticionDe(dueno);
    const props = { initPageResult: { req }, params: { segments: ["cobros", "mercado-pago"] }, searchParams: {} } as unknown as AdminViewServerProps;
    const arbol = (await (CobrosMercadoPago as (p: AdminViewServerProps) => Promise<ReactElement>)(props)) as ReactNode;
    const vistos = new WeakSet<object>();
    const serializado = JSON.stringify(arbol, (clave, valor: unknown) => {
      if (clave === "initPageResult" || clave === "req") return undefined;
      if (typeof valor === "object" && valor !== null) {
        if (vistos.has(valor)) return undefined;
        vistos.add(valor);
      }
      return typeof valor === "function" ? `[fn ${(valor as { name?: string }).name}]` : valor;
    });
    for (const malo of await prohibidos()) expect(serializado).not.toContain(malo);
  });

  it("las respuestas de error de la ruta del panel no repiten el valor", async () => {
    const malos = [TOKEN_A];
    const casos: { texto?: string; json?: unknown; cab?: Record<string, string> }[] = [
      { texto: `{"credencial":"accessToken","valor":"${TOKEN_A}"` },
      { json: { credencial: "accessToken", valor: `${TOKEN_A}${"x".repeat(600)}` } },
      { json: { credencial: "accessToken", valor: `${TOKEN_A} ${TOKEN_A}` } },
      { json: { credencial: "otra", valor: TOKEN_A } },
      { json: { credencial: "accessToken", valor: TOKEN_A, confirmarCambioDeCuenta: "true" } },
      { json: { credencial: "accessToken", valor: TOKEN_A.repeat(80) } },
    ];
    const antes = await huella();
    const estados: number[] = [];
    vi.stubGlobal("fetch", A_Y_B().fetch);
    for (const caso of casos) {
      const r = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, {
        como: dueno,
        ...(caso.texto === undefined ? {} : { texto: caso.texto }),
        ...(caso.json === undefined ? {} : { json: caso.json }),
        cabeceras: cabeceras(),
      });
      estados.push(r.status);
      const t = await r.text();
      for (const malo of malos) expect(t).not.toContain(malo);
    }
    // Un formulario de otra página (text/plain) no pasa.
    const formulario = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { como: dueno, cabeceras: { ...cabeceras(), "Content-Type": "text/plain" } });
    estados.push(formulario.status);
    expect(estados.every((s) => s >= 400)).toBe(true);
    expect(await huella()).toBe(antes);
  });
});

describe("V-R2/R4: escribir por fuera del servicio", () => {
  it("REST POST/PATCH/DELETE al global y a sus versiones, con y sin sesión, no cambia nada", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const antes = await huella();
    const base = `/api/globals/${SLUG_DE_LAS_CREDENCIALES}`;
    const cuerpo = { accessToken: { cifrado: "v1.a.b.c", terminacion: "0000", cuenta: "1" }, secretoDeAvisos: { cifrado: null } };
    const estados: Record<string, number> = {};
    for (const como of [dueno, undefined]) {
      for (const [metodo, ruta] of [
        ["POST", base],
        ["POST", `${base}?draft=true`],
        ["PATCH", base],
        ["DELETE", base],
        ["POST", `${base}/versions/1`],
      ] as const) {
        const r = await pedir(metodo, ruta, { ...(como === undefined ? {} : { como }), json: cuerpo });
        estados[`${como === undefined ? "anon" : "dueno"} ${metodo} ${ruta}`] = r.status;
        expect(r.status, `${metodo} ${ruta}`).not.toBe(200);
      }
    }
    expect(await huella()).toBe(antes);
  });

  it("API local: overrideAccess sin usuario, con el dueño y con otra persona se niega; solo el sistema escribe", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const antes = await huella();
    const datos = { accessToken: { cifrado: "v1.a.b.c", terminacion: "0000" } };
    await expect(payload.updateGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, data: datos })).rejects.toThrow();
    await expect(payload.updateGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, data: datos, overrideAccess: true, user: dueno })).rejects.toThrow();
    await expect(payload.updateGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, data: datos, overrideAccess: false, req: await peticionDeSistema() })).rejects.toThrow();
    expect(await huella()).toBe(antes);
  });
});

describe("V-R4: el permiso", () => {
  it("sin el permiso (con todos los demás de cobros), la Titular y sin sesión: 403/401, nada guardado, y el token no se prueba", async () => {
    const todosMenos = CATALOGO.claves().filter(
      (clave) => clave.startsWith("cobros.") && clave !== "cobros.configurarCredenciales",
    ) as ClavePermiso[];
    const casi = await personaDeAxs(todosMenos);
    const titular = await crearDuena(await crearClienta());
    const mp = A_Y_B();
    vi.stubGlobal("fetch", mp.fetch);
    const antes = await huella();
    const estados: number[] = [];
    for (const como of [casi, titular, undefined]) {
      for (const [ruta, json] of [
        [RUTAS_DE_LAS_CREDENCIALES.guardar, { credencial: "accessToken", valor: TOKEN_A }],
        [RUTAS_DE_LAS_CREDENCIALES.borrar, { credencial: "accessToken" }],
      ] as const) {
        const r = await pedir("POST", ruta, { ...(como === undefined ? {} : { como }), json, cabeceras: cabeceras() });
        estados.push(r.status);
      }
    }
    expect(estados).toEqual([403, 403, 403, 403, 401, 401]);
    expect(mp.llamadas).toHaveLength(0);
    expect(await huella()).toBe(antes);
  });
});

describe("V-R1/R8: cifrados alterados en la base", () => {
  it("cambiar de lugar los cifrados (AAD) o alterar la etiqueta: fuera de producción, entorno y un warn sin valores; en producción, CredencialesIlegibles", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const f = await fila();
    const token = String(f?.["access_token_cifrado"]);
    const secreto = String(f?.["secreto_de_avisos_cifrado"]);
    const partes = token.split(".");
    const etiqueta = Buffer.from(partes[2]!, "base64url");
    etiqueta[0] = etiqueta[0]! ^ 1;
    const conEtiquetaMala = [partes[0], partes[1], etiqueta.toString("base64url"), partes[3]].join(".");
    for (const [t, s] of [
      [secreto, token],
      [token, token],
      [conEtiquetaMala, secreto],
    ] as const) {
      await payload.db.drizzle.execute(sql`UPDATE "credenciales_de_mercado_pago" SET "access_token_cifrado" = ${t}, "secreto_de_avisos_cifrado" = ${s}`);
      const warn = vi.fn();
      expect(await credencialesVigentes(payload, process.env, { warn })).toEqual({ origen: "entorno" });
      expect(warn).toHaveBeenCalledTimes(1);
      for (const malo of [TOKEN_A, SECRETO, t, s]) expect(JSON.stringify(warn.mock.calls)).not.toContain(malo);
      const enProduccion = await credencialesVigentes(payload, { ...process.env, NODE_ENV: "production" }, { warn }).catch((e: unknown) => e);
      expect(enProduccion).toBeInstanceOf(CredencialesIlegibles);
      const e = enProduccion as Error;
      for (const malo of [TOKEN_A, SECRETO, t, s, String(process.env["CLAVE_DE_CIFRADO_DE_CREDENCIALES"])]) {
        expect(`${e.name}|${e.message}|${e.stack}|${JSON.stringify(e)}`).not.toContain(malo);
      }
    }
  });
});

describe("V-R7: precedencia, sin reiniciar, copias del módulo", () => {
  it("con el juego guardado manda la base aunque el entorno tenga otro Mercado Pago; incompleto, el entorno; cambia en la llamada siguiente en las dos copias", async () => {
    vi.stubEnv("PROVEEDOR_DE_PAGOS", "mercadoPago");
    vi.stubEnv("MP_ACCESS_TOKEN", TOKEN_DEL_ENTORNO);
    const autorizaciones: string[] = [];
    vi.stubGlobal("fetch", (async (_e: unknown, init?: RequestInit) => {
      autorizaciones.push(new Headers(init?.headers).get("authorization") ?? "");
      return new Response(JSON.stringify({ id: 1, status: "approved" }), { status: 500 });
    }) as typeof fetch);
    const llamar = async (proveedor: { consultarPago(id: string): Promise<unknown> }): Promise<string> => {
      autorizaciones.length = 0;
      await proveedor.consultarPago("123").catch(() => undefined);
      return autorizaciones.at(-1) ?? "";
    };
    const deps1 = dependenciasDeCobros(payload);
    expect(await llamar(deps1.proveedor)).toBe(`Bearer ${TOKEN_DEL_ENTORNO}`);

    const mp = A_Y_B();
    await guardar("accessToken", TOKEN_A, mp.fetch);
    expect(await llamar(deps1.proveedor)).toBe(`Bearer ${TOKEN_DEL_ENTORNO}`);
    await guardar("secretoDeAvisos", SECRETO, mp.fetch, true);
    expect(await llamar(deps1.proveedor)).toBe(`Bearer ${TOKEN_A}`);

    vi.resetModules();
    const copia = (await import("@/cobros/proveedor")) as typeof import("@/cobros/proveedor");
    expect(copia.ProveedorSegunCredenciales).not.toBe(ProveedorSegunCredenciales);
    const deps2 = copia.dependenciasDeCobros(payload);
    expect(await llamar(deps2.proveedor)).toBe(`Bearer ${TOKEN_A}`);

    await guardar("accessToken", TOKEN_B, mp.fetch, true);
    expect(await llamar(deps1.proveedor)).toBe(`Bearer ${TOKEN_B}`);
    expect(await llamar(deps2.proveedor)).toBe(`Bearer ${TOKEN_B}`);
    expect(await proveedorVigente(payload)).toBe(await copia.proveedorVigente(payload));
    expect(await proveedorVigente(payload)).toBeInstanceOf(ProveedorMercadoPago);

    vi.stubEnv("PROVEEDOR_DE_PAGOS", "falso");
    expect(await llamar(deps1.proveedor)).toBe(`Bearer ${TOKEN_B}`);

    await borrarCredencial(await peticionDe(dueno), "secretoDeAvisos", deps(mp.fetch), { confirmarCambioDeCuenta: true });
    vi.stubEnv("PROVEEDOR_DE_PAGOS", "mercadoPago");
    expect(await llamar(deps1.proveedor)).toBe(`Bearer ${TOKEN_DEL_ENTORNO}`);
    expect(await llamar(deps2.proveedor)).toBe(`Bearer ${TOKEN_DEL_ENTORNO}`);
  });

  it("en producción con las guardadas ilegibles, cada método del proveedor rechaza con CredencialesIlegibles", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", randomBytes(32).toString("base64"));
    vi.stubEnv("NODE_ENV", "production");
    const error = await new ProveedorSegunCredenciales(payload).consultarPago("1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CredencialesIlegibles);
  });
});

describe("V-R9: los guardados no salen en ningún log", () => {
  it("el adaptador armado con los guardados: un 500 que repite token y secreto no los deja en el logger ni en el error", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const anotado: unknown[] = [];
    for (const nivel of ["warn", "error", "info", "debug"] as const) {
      vi.spyOn(payload.logger, nivel).mockImplementation(((...args: unknown[]) => {
        anotado.push(args);
      }) as never);
    }
    for (const nivel of ["warn", "error", "log", "info"] as const) {
      vi.spyOn(console, nivel).mockImplementation((...args: unknown[]) => {
        anotado.push(args);
      });
    }
    vi.stubGlobal("fetch", (async () =>
      new Response(JSON.stringify({ message: `bad ${TOKEN_A} and ${SECRETO}`, token: TOKEN_A }), {
        status: 500,
        headers: { "x-echo": TOKEN_A, "Content-Type": "application/json" },
      })) as typeof fetch);
    const error = await dependenciasDeCobros(payload).proveedor.consultarPago("1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(anotado.length).toBeGreaterThan(0);
    const todo = JSON.stringify(anotado) + `${(error as Error).message}|${(error as Error).stack}|${JSON.stringify(error)}`;
    expect(todo).not.toContain(TOKEN_A);
    expect(todo).not.toContain(SECRETO);
  });

  it("la ruta de los avisos con los guardados: un aviso que trae el token y el secreto no los anota", async () => {
    await juego(TOKEN_A, A_Y_B().fetch);
    const anotado: unknown[] = [];
    for (const nivel of ["warn", "error", "info"] as const) {
      vi.spyOn(payload.logger, nivel).mockImplementation(((...args: unknown[]) => {
        anotado.push(args);
      }) as never);
    }
    const r = await pedir("POST", `/api/cobros/avisos/mercado-pago?data.id=${TOKEN_A}&type=payment`, {
      texto: JSON.stringify({ data: { id: TOKEN_A }, secreto: SECRETO }),
      cabeceras: { ...cabeceras(), "x-signature": `ts=1,v1=${SECRETO}`, "x-request-id": TOKEN_A },
    });
    expect(r.status).toBe(401);
    expect(JSON.stringify(anotado)).not.toContain(TOKEN_A);
    expect(JSON.stringify(anotado)).not.toContain(SECRETO);
  });
});

describe("V-R11: el aviso al cambiar de cuenta", () => {
  it("el token que completa el juego (la clave ya guardada, el entorno en uso) de otra cuenta avisa y no guarda", async () => {
    vi.stubEnv("PROVEEDOR_DE_PAGOS", "mercadoPago");
    vi.stubEnv("MP_ACCESS_TOKEN", TOKEN_DEL_ENTORNO);
    const mp = A_Y_B();
    await guardar("secretoDeAvisos", SECRETO, mp.fetch);
    await debitosActivos(2);
    const antes = await huella();
    await expect(guardar("accessToken", TOKEN_B, mp.fetch)).rejects.toBeInstanceOf(CambioDeCuentaSinConfirmar);
    expect(await huella()).toBe(antes);
    expect(mp.llamadas.every((l) => l.sesiones === 0)).toBe(true);
    // Mismo token de la cuenta del entorno: guarda directo.
    await guardar("accessToken", TOKEN_A, mp.fetch);
    expect((await fila())?.["access_token_cuenta"]).toBe(String(CUENTA_A));
  });

  it("un token guardado antes de D95 (sin cuenta) se descifra y se prueba, fuera de transacción, y el cambio avisa", async () => {
    const mp = A_Y_B();
    await juego(TOKEN_A, mp.fetch);
    await payload.db.drizzle.execute(sql`UPDATE "credenciales_de_mercado_pago" SET "access_token_cuenta" = NULL`);
    await debitosActivos(1);
    const antes = await huella();
    mp.llamadas.length = 0;
    await expect(guardar("accessToken", TOKEN_B, mp.fetch)).rejects.toBeInstanceOf(CambioDeCuentaSinConfirmar);
    expect(await huella()).toBe(antes);
    expect(mp.llamadas.map((l) => l.autorizacion)).toEqual([`Bearer ${TOKEN_B}`, `Bearer ${TOKEN_A}`]);
    expect(mp.llamadas.every((l) => l.sesiones === 0)).toBe(true);
  });

  it("cada comando rechazado deja la fila y el registro idénticos", async () => {
    const mp = A_Y_B();
    await juego(TOKEN_A, mp.fetch);
    await debitosActivos(1);
    const antes = await huella();
    const otro = await personaDeAxs(["cobros.administrar"]);
    const rechazos: (() => Promise<unknown>)[] = [
      () => guardar("accessToken", "TEST-no-la-conoce-mp-000000", mp.fetch),
      () => guardar("accessToken", "corto", mp.fetch),
      () => guardar("accessToken", TOKEN_B, mp.fetch),
      () => guardar("accessToken", TOKEN_B, mp.fetch, false),
      () => guardar("secretoDeAvisos", SECRETO, mp.fetch, true, otro),
      async () => borrarCredencial(await peticionDe(otro), "accessToken", deps(mp.fetch)),
    ];
    for (const rechazo of rechazos) {
      await expect(rechazo()).rejects.toThrow();
      expect(await huella()).toBe(antes);
    }
    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", "");
    await expect(guardar("secretoDeAvisos", SECRETO, mp.fetch, true)).rejects.toThrow();
    expect(await huella()).toBe(antes);
  });

  it("la prueba del token del entorno se corta y hay débitos: la clave que completa un juego de otra cuenta avisa y no guarda (D96)", async () => {
    vi.stubEnv("PROVEEDOR_DE_PAGOS", "mercadoPago");
    vi.stubEnv("MP_ACCESS_TOKEN", TOKEN_DEL_ENTORNO);
    const mp = mercadoPago({ [TOKEN_B]: CUENTA_B }, [TOKEN_DEL_ENTORNO]);
    await guardar("accessToken", TOKEN_B, mp.fetch);
    await debitosActivos(2);
    const antes = await huella();
    await expect(guardar("secretoDeAvisos", SECRETO, mp.fetch)).rejects.toThrow(new CambioDeCuentaSinConfirmar(mensajeDeCuentaDesconocida(2)));
    expect(await huella()).toBe(antes);
    expect(mp.llamadas.every((l) => l.sesiones === 0)).toBe(true);
    await guardar("secretoDeAvisos", SECRETO, mp.fetch, true);
    expect((await fila())?.["secreto_de_avisos_cifrado"]).not.toBeNull();
  });

  it("borrar el juego guardado sin Mercado Pago en el entorno: fuera de producción pregunta, en producción se niega (D96)", async () => {
    const mp = A_Y_B();
    await juego(TOKEN_A, mp.fetch);
    await debitosActivos(2);
    const antes = await huella();
    await expect(borrarCredencial(await peticionDe(dueno), "secretoDeAvisos", deps(mp.fetch))).rejects.toThrow(
      new CambioDeCuentaSinConfirmar(MENSAJE_DEL_BORRADO_SIN_RESPALDO),
    );
    expect(await huella()).toBe(antes);
    vi.stubEnv("NODE_ENV", "production");
    const enProduccion = await borrarCredencial(await peticionDe(dueno), "secretoDeAvisos", deps(mp.fetch), { confirmarCambioDeCuenta: true }).catch((e: unknown) => e);
    vi.stubEnv("NODE_ENV", "test");
    expect(enProduccion).toBeInstanceOf(ReglaIncumplida);
    expect((enProduccion as Error).message).toBe(MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION);
    expect(await huella()).toBe(antes);
  });

  it("cuentan una suscripción vencida con su débito autorizado, una pendiente con el suyo pendiente y un débito cancelando", async () => {
    const mp = A_Y_B();
    await juego(TOKEN_A, mp.fetch);
    await debitosActivos(1, "autorizado", { estado: "vencida" });
    await debitosActivos(1, "pendiente", { estado: "pendiente" });
    await debitosActivos(1, "cancelando");
    await expect(guardar("accessToken", TOKEN_B, mp.fetch)).rejects.toThrow(mensajeDelCambioDeCuenta(3));
  });

  it("el 409 de la ruta no lleva el valor ni el cifrado", async () => {
    const mp = A_Y_B();
    await juego(TOKEN_A, mp.fetch);
    await debitosActivos(1);
    vi.stubGlobal("fetch", mp.fetch);
    const r = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { como: dueno, json: { credencial: "accessToken", valor: TOKEN_B }, cabeceras: cabeceras() });
    expect(r.status).toBe(409);
    const t = await r.text();
    for (const malo of [...(await prohibidos())]) expect(t).not.toContain(malo);
  });
});

