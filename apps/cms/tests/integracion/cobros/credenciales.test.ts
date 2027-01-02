import { randomBytes } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { AdminViewServerProps, Payload, PayloadRequest } from "payload";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorFalso } from "@/cobros/adaptadores/falso";
import { ProveedorMercadoPago } from "@/cobros/adaptadores/mercadoPago";
import { sinSecretos } from "@/cobros/adaptadores/mercadoPago/cliente";
import { MENSAJE_SIN_CLAVE_DE_CIFRADO, descifrar } from "@/cobros/credenciales/cifrado";
import {
  CambioDeCuentaSinConfirmar,
  CredencialesIlegibles,
  MENSAJE_DEL_BORRADO_SIN_RESPALDO,
  MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION,
  MENSAJE_DE_CREDENCIALES_ILEGIBLES,
  MENSAJE_DE_UNA_CREDENCIAL_INCOMPLETA,
  mensajeDeCuentaDesconocida,
  mensajeDelCambioDeCuenta,
  sonCredencialesIlegibles,
  MENSAJE_TOKEN_NO_ACEPTADO,
  borrarCredencial,
  estadoDeLasCredenciales,
  guardarCredencial,
  secretosVigentes,
} from "@/cobros/credenciales/credenciales";
import type { DependenciasDeLasCredenciales } from "@/cobros/credenciales/credenciales";
import { ProveedorSegunCredenciales, dependenciasDeCobros, proveedorVigente } from "@/cobros/proveedor";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { CredencialesDeMercadoPago, MENSAJE_SOLO_EL_SISTEMA_GUARDA_CREDENCIALES, SLUG_DE_LAS_CREDENCIALES } from "@/globals/CredencialesDeMercadoPago";
import { datosDelMenu } from "@/panel/datos/menu";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";
import { CobrosMercadoPago, RUTAS_DE_LAS_CREDENCIALES } from "@/panel/vistas/CobrosMercadoPago";
import type { CambioDeParametro } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import { textoDeFecha } from "@/cobros/servicios/avisar";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  quitarCobrosYSuscripcionesDe,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../../soporte/http";
import { proveedorFalso, relojFijo } from "../../soporte/cobros";
import { SECRETO_DE_AVISOS_DE_PRUEBA } from "../../soporte/entorno";

/**
 * Las credenciales de Mercado Pago de Axs desde el panel (D92, tarea 25): se guardan cifradas, ninguna respuesta las devuelve, las cambia solo
 * quien tiene `cobros.configurarCredenciales`, cada cambio queda en el registro, el token se prueba antes con un `fetch` falso (ningún test
 * llama a Mercado Pago), las de la base mandan sobre el entorno desde la llamada siguiente, y ningún log las lleva.
 *
 * La clave de cifrado de cada test es una al azar, puesta con `vi.stubEnv`. Cada test empieza sin credenciales guardadas.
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
vi.mock("@/cobros/servicios/guardarAviso", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/servicios/guardarAviso")>();
  return { ...original, guardarAviso: vi.fn(original.guardarAviso) };
});

const TEXTOS = TEXTOS_DEL_PANEL.axs.mercadoPago;
const AHORA = "2027-03-10T12:00:00-03:00";
const TOKEN_DE_PRUEBA = "TEST-4410923817745561-031012-9b1c7e44d0a2f6b83c5e1d9a7f204c6e-201554821";
const TOKEN_DE_PRODUCCION = "APP_USR-7781230045519902-031012-4f0e8d2c6b1a9e7d3c5b8a0f2e4d6c81-301557390";
const SECRETO_GUARDADO = "c8a0e5f3b71d4e2a9c6f0b8d3e1a7c5f2b9d4e6a8c0f1b3d5e7a9c2f4b6d8e0a";

let payload: Payload;
let duenoDeAxs: UsuarioDeTest;
let clave: string;
let direccion = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  duenoDeAxs = await crearAdministradorAxs();
  await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
});

beforeEach(async () => {
  clave = randomBytes(32).toString("base64");
  vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", clave);
  direccion += 1;
  await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(guardarAviso).mockReset();
  await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
});

function sesionesAbiertas(): number {
  return Object.keys((payload.db as unknown as PostgresAdapter).sessions).length;
}

interface LlamadaAMercadoPago {
  url: string;
  metodo: string;
  autorizacion: string | null;
  sesiones: number;
}

/** Un Mercado Pago de mentira que contesta `estado` (o no contesta, con `null`) y guarda cada llamada. */
function mercadoPagoQueContesta(estado: number | null, cuerpo: unknown = { id: 1 }): { fetch: typeof fetch; llamadas: LlamadaAMercadoPago[] } {
  const llamadas: LlamadaAMercadoPago[] = [];
  const falso = (async (entrada: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    llamadas.push({ url: String(entrada), metodo: init?.method ?? "GET", autorizacion: new Headers(init?.headers).get("authorization"), sesiones: sesionesAbiertas() });
    if (estado === null) throw new TypeError("fetch failed");
    return new Response(JSON.stringify(cuerpo), { status: estado, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return { fetch: falso, llamadas };
}

function deps(fetch: typeof globalThis.fetch = mercadoPagoQueContesta(200).fetch): DependenciasDeLasCredenciales {
  return { fetch, entorno: process.env, reloj: relojFijo(AHORA) };
}

async function guardarLasDos(token = TOKEN_DE_PRUEBA, secreto = SECRETO_GUARDADO): Promise<void> {
  const req = await peticionDe(duenoDeAxs);
  await guardarCredencial(req, { credencial: "accessToken", valor: token }, deps());
  await guardarCredencial(req, { credencial: "secretoDeAvisos", valor: secreto }, deps());
}

/** La fila del global como la guarda la base, sin pasar por Payload. */
async function filaGuardada(): Promise<Record<string, unknown> | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT * FROM "credenciales_de_mercado_pago"`);
  return rows[0] as Record<string, unknown> | undefined;
}

async function entradasDelRegistro(): Promise<CambioDeParametro[]> {
  const { docs } = await payload.find({
    collection: "cambios-de-parametros",
    where: { objeto: { equals: "credencialesDeMercadoPago" } },
    sort: "-id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  const persona = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
  await elegirEspacioDe(persona, { tipo: "axs" });
  return persona;
}

function cabeceras(): Record<string, string> {
  return { "x-forwarded-for": `10.25.${Math.floor(direccion / 250)}.${direccion % 250}` };
}

type Vista = (props: AdminViewServerProps) => Promise<ReactElement>;

async function ver(usuario: UsuarioDeTest | null): Promise<ReactElement> {
  const req: PayloadRequest = usuario === null ? await (await import("payload")).createLocalReq({}, payload) : await peticionDe(usuario);
  const props = { initPageResult: { req }, params: { segments: ["cobros", "mercado-pago"] }, searchParams: {} } as unknown as AdminViewServerProps;
  return (await (CobrosMercadoPago as Vista)(props)) as ReactElement;
}

function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  const tipo = elemento.type as unknown;
  if (typeof tipo === "function" && (tipo as { name?: string }).name !== "AccionDeAxs" && !String((tipo as { name?: string }).name).startsWith("Plantilla")) {
    return [elemento as ReactElement<Record<string, unknown>>, ...elementos((tipo as (props: unknown) => ReactNode)(elemento.props))];
  }
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

function textosDe(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => {
    const propios = Object.entries(elemento.props).flatMap(([clave, valor]) => (clave !== "children" && typeof valor === "string" ? [valor] : []));
    const hijos = ([] as unknown[]).concat(elemento.props["children"] ?? []).filter((hijo): hijo is string => typeof hijo === "string").map(String);
    return [...propios, ...hijos];
  });
}

function accionesDe(nodo: ReactNode): { ruta: string; cuerpo: unknown }[] {
  return elementos(nodo).flatMap((elemento) =>
    (elemento.type as { name?: string }).name === "AccionDeAxs" ? [{ ruta: String(elemento.props["ruta"]), cuerpo: elemento.props["cuerpo"] }] : [],
  );
}

describe("guardar una credencial (reglas 1 y 6)", () => {
  it("el token se prueba con GET /users/me fuera de toda transacción, y se guarda cifrado con un IV al azar", async () => {
    const mercadoPago = mercadoPagoQueContesta(200);
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: `  ${TOKEN_DE_PRUEBA}\n` }, deps(mercadoPago.fetch));

    expect(mercadoPago.llamadas).toEqual([
      { url: "https://api.mercadopago.com/users/me", metodo: "GET", autorizacion: `Bearer ${TOKEN_DE_PRUEBA}`, sesiones: 0 },
    ]);
    const fila = await filaGuardada();
    const cifrado = String(fila?.["access_token_cifrado"]);
    expect(JSON.stringify(fila)).not.toContain(TOKEN_DE_PRUEBA);
    expect(descifrar(cifrado, Buffer.from(clave, "base64"), "accessToken")).toBe(TOKEN_DE_PRUEBA);
    expect(fila).toMatchObject({ access_token_terminacion: "4821", access_token_es_de_prueba: true, access_token_cambiado_por: duenoDeAxs.email });

    // El mismo valor otra vez: otro IV, otro cifrado.
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRUEBA }, deps());
    const otro = String((await filaGuardada())?.["access_token_cifrado"]);
    expect(otro).not.toBe(cifrado);
    expect(otro.split(".")[1]).not.toBe(cifrado.split(".")[1]);
  });

  it("un token de producción queda marcado como de producción", async () => {
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRODUCCION }, deps());
    expect(await filaGuardada()).toMatchObject({ access_token_terminacion: "7390", access_token_es_de_prueba: false });
  });

  it("si Mercado Pago contesta 401, otro estado o no contesta, no se guarda nada y el mensaje es el de D92", async () => {
    const antes = (await entradasDelRegistro()).length;
    // Un 200 sin el id de la cuenta tampoco vale: sin él no se sabe de qué cuenta es el token.
    for (const [estado, cuerpo] of [[401], [403], [500], [201], [null], [200, {}], [200, { id: "" }]] as const) {
      const mercadoPago = mercadoPagoQueContesta(estado, cuerpo ?? { id: 1 });
      await expect(guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRUEBA }, deps(mercadoPago.fetch)), String(estado)).rejects.toThrow(
        new ReglaIncumplida(MENSAJE_TOKEN_NO_ACEPTADO),
      );
      expect(mercadoPago.llamadas, String(estado)).toHaveLength(1);
    }
    expect(MENSAJE_TOKEN_NO_ACEPTADO).toBe("Mercado Pago no aceptó el token: revisá que esté completo y que sea de la cuenta de Axs.");
    expect(await filaGuardada()).toBeUndefined();
    expect(await entradasDelRegistro()).toHaveLength(antes);
  });

  it("la clave de los avisos no se prueba contra Mercado Pago: se guarda tal cual", async () => {
    const mercadoPago = mercadoPagoQueContesta(401);
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "secretoDeAvisos", valor: SECRETO_GUARDADO }, deps(mercadoPago.fetch));
    expect(mercadoPago.llamadas).toHaveLength(0);
    const fila = await filaGuardada();
    expect(descifrar(String(fila?.["secreto_de_avisos_cifrado"]), Buffer.from(clave, "base64"), "secretoDeAvisos")).toBe(SECRETO_GUARDADO);
    expect(fila).toMatchObject({ secreto_de_avisos_terminacion: "8e0a" });
  });

  it("sin la clave de cifrado, o con una de otro largo, guardar se niega con el mensaje de D92 y no prueba nada", async () => {
    for (const valor of ["", randomBytes(16).toString("base64"), "no-es-base64"]) {
      vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", valor);
      const mercadoPago = mercadoPagoQueContesta(200);
      await expect(guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRUEBA }, deps(mercadoPago.fetch))).rejects.toThrow(
        new ReglaIncumplida(MENSAJE_SIN_CLAVE_DE_CIFRADO),
      );
      expect(mercadoPago.llamadas).toHaveLength(0);
    }
    expect(await filaGuardada()).toBeUndefined();
  });

  it("una credencial vacía, corta o con espacios en el medio no se guarda", async () => {
    for (const valor of ["", "   ", "TEST-123", "TEST-1234 5678901234"]) {
      await expect(guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "secretoDeAvisos", valor }, deps()), valor).rejects.toThrow(
        new ReglaIncumplida(MENSAJE_DE_UNA_CREDENCIAL_INCOMPLETA),
      );
    }
    expect(await filaGuardada()).toBeUndefined();
  });

  it("reemplazar una credencial no toca la otra", async () => {
    await guardarLasDos();
    const secretoAntes = (await filaGuardada())?.["secreto_de_avisos_cifrado"];
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRODUCCION }, deps());
    const fila = await filaGuardada();
    expect(fila?.["secreto_de_avisos_cifrado"]).toBe(secretoAntes);
    expect(descifrar(String(fila?.["access_token_cifrado"]), Buffer.from(clave, "base64"), "accessToken")).toBe(TOKEN_DE_PRODUCCION);
  });
});

describe("nada devuelve el valor ni el cifrado (regla 2)", () => {
  it("por REST, el global no se lee ni se escribe, con sesión o sin ella", async () => {
    await guardarLasDos();
    const cifrado = String((await filaGuardada())?.["access_token_cifrado"]);

    for (const como of [duenoDeAxs, undefined]) {
      const lectura = await pedir("GET", `/api/globals/${SLUG_DE_LAS_CREDENCIALES}`, como === undefined ? {} : { como });
      expect(lectura.status).toBe(403);
      const texto = await lectura.text();
      expect(texto).not.toContain(cifrado);
      expect(texto).not.toContain(TOKEN_DE_PRUEBA);
      const escritura = await pedir("POST", `/api/globals/${SLUG_DE_LAS_CREDENCIALES}`, {
        ...(como === undefined ? {} : { como }),
        json: { accessToken: { cifrado: "v1.a.b.c", terminacion: "0000" } },
      });
      expect(escritura.status).toBe(403);
    }
    expect((await filaGuardada())?.["access_token_cifrado"]).toBe(cifrado);
  });

  it("con la API local y el acceso normal, nadie lo lee ni lo escribe, tampoco el Dueño de Axs", async () => {
    await guardarLasDos();
    await expect(payload.findGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, overrideAccess: false, user: duenoDeAxs })).rejects.toThrow();
    await expect(
      payload.updateGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, data: { accessToken: { terminacion: "0000" } }, overrideAccess: false, user: duenoDeAxs }),
    ).rejects.toThrow();
    expect((await filaGuardada())?.["access_token_terminacion"]).toBe("4821");
  });

  it("aun con overrideAccess, la lectura no trae los cifrados, y solo el sistema escribe", async () => {
    await guardarLasDos();
    const leido = await payload.findGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, overrideAccess: true });
    expect(leido.accessToken).not.toHaveProperty("cifrado");
    expect(leido.secretoDeAvisos).not.toHaveProperty("cifrado");
    expect(leido.accessToken?.terminacion).toBe("4821");

    await expect(
      payload.updateGlobal({ slug: SLUG_DE_LAS_CREDENCIALES, data: { accessToken: { terminacion: "0000" } }, overrideAccess: true, user: duenoDeAxs }),
    ).rejects.toThrow(MENSAJE_SOLO_EL_SISTEMA_GUARDA_CREDENCIALES);
    expect((await filaGuardada())?.["access_token_terminacion"]).toBe("4821");

    // `payload.updateGlobal` no reenvía `disableTransaction` a la operación: la puerta se prueba con lo que recibe el hook.
    const sinTransaccion = CredencialesDeMercadoPago.hooks?.beforeOperation?.[0];
    const llamar = (args: unknown, operation = "update") => sinTransaccion?.({ args, operation, req: undefined, context: {}, global: undefined } as never);
    expect(() => llamar({ disableTransaction: true })).toThrow(PermisoDenegado);
    expect(() => llamar({})).not.toThrow();
  });

  it("el estado que lee el panel no lleva ningún cifrado ni valor", async () => {
    await guardarLasDos();
    const fila = await filaGuardada();
    const estado = JSON.stringify(await estadoDeLasCredenciales(payload, process.env));
    for (const prohibido of [TOKEN_DE_PRUEBA, SECRETO_GUARDADO, String(fila?.["access_token_cifrado"]), String(fila?.["secreto_de_avisos_cifrado"])]) {
      expect(estado).not.toContain(prohibido);
    }
  });
});

describe("el permiso cobros.configurarCredenciales (regla 4)", () => {
  it("sin el permiso, guardar y borrar se niegan, aunque administre los cobros; la Titular tampoco", async () => {
    const administra = await personaDeAxs(["cobros.administrar", "cobros.confirmarTransferencias", "parametros.editar"]);
    const titular = await crearDuena(await crearClienta());
    for (const persona of [administra, titular]) {
      const req = await peticionDe(persona);
      await expect(guardarCredencial(req, { credencial: "secretoDeAvisos", valor: SECRETO_GUARDADO }, deps())).rejects.toThrow(PermisoDenegado);
      await expect(borrarCredencial(req, "secretoDeAvisos", deps())).rejects.toThrow(PermisoDenegado);
    }
    expect(await filaGuardada()).toBeUndefined();
  });

  it("el endpoint contesta 403 sin el permiso, 401 sin sesión y 200 al Dueño de Axs, sin devolver el valor", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);
    const cuerpo = { credencial: "secretoDeAvisos", valor: SECRETO_GUARDADO };

    const sinPermiso = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { como: administra, json: cuerpo, cabeceras: cabeceras() });
    expect(sinPermiso.status).toBe(403);
    expect(await filaGuardada()).toBeUndefined();
    const sinSesion = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { json: cuerpo, cabeceras: cabeceras() });
    expect(sinSesion.status).toBe(401);
    const borrarSinPermiso = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.borrar, { como: administra, json: { credencial: "secretoDeAvisos" }, cabeceras: cabeceras() });
    expect(borrarSinPermiso.status).toBe(403);

    const conPermiso = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { como: duenoDeAxs, json: cuerpo, cabeceras: cabeceras() });
    expect(conPermiso.status).toBe(200);
    expect(await conPermiso.json()).toEqual({ ok: true });
    expect((await filaGuardada())?.["secreto_de_avisos_terminacion"]).toBe("8e0a");
  });

  it("el endpoint prueba el token con el fetch del proceso y contesta 400 con el mensaje si Mercado Pago no lo acepta", async () => {
    const noLoAcepta = mercadoPagoQueContesta(401);
    vi.stubGlobal("fetch", noLoAcepta.fetch);
    const respuesta = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, {
      como: duenoDeAxs,
      json: { credencial: "accessToken", valor: TOKEN_DE_PRUEBA },
      cabeceras: cabeceras(),
    });
    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_TOKEN_NO_ACEPTADO });
    expect(noLoAcepta.llamadas.map(({ url, autorizacion }) => [url, autorizacion])).toEqual([["https://api.mercadopago.com/users/me", `Bearer ${TOKEN_DE_PRUEBA}`]]);
    expect(await filaGuardada()).toBeUndefined();

    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", "");
    const sinClave = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { como: duenoDeAxs, json: { credencial: "secretoDeAvisos", valor: SECRETO_GUARDADO }, cabeceras: cabeceras() });
    expect(sinClave.status).toBe(400);
    expect(await sinClave.json()).toEqual({ error: MENSAJE_SIN_CLAVE_DE_CIFRADO });
  });

  it("sin el permiso, la vista responde «no encontrada» y el menú no la ofrece; el Dueño de Axs la ve", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);
    await expect(ver(null)).rejects.toThrow(/^redirect:\/admin\/login/);
    await expect(ver(administra)).rejects.toThrow("notFound");
    expect((await datosDelMenu(await peticionDe(administra))).items.map((item) => item.id)).not.toContain("mercadoPago");

    await expect(ver(duenoDeAxs)).resolves.toBeTruthy();
    expect((await datosDelMenu(await peticionDe(duenoDeAxs))).items.find((item) => item.id === "mercadoPago")).toMatchObject({
      etiqueta: "Mercado Pago",
      ruta: "/admin/cobros/mercado-pago",
    });
  });

  it("la vista es del espacio Axs: en el de un cliente responde «no encontrada»", async () => {
    const clienta = await crearClienta();
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });
    try {
      await expect(ver(duenoDeAxs)).rejects.toThrow("notFound");
    } finally {
      await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    }
  });
});

describe("el registro de cada cambio (regla 5)", () => {
  it("guardar, reemplazar y borrar dejan una entrada con quién, cuándo, qué credencial y la terminación, nunca el valor", async () => {
    const antes = (await entradasDelRegistro()).length;
    const req = await peticionDe(duenoDeAxs);
    await guardarCredencial(req, { credencial: "accessToken", valor: TOKEN_DE_PRUEBA }, deps());
    await guardarCredencial(req, { credencial: "accessToken", valor: TOKEN_DE_PRODUCCION }, deps());
    await borrarCredencial(req, "accessToken", deps());

    const entradas = (await entradasDelRegistro()).slice(0, 3).reverse();
    expect((await entradasDelRegistro()).length - antes).toBe(3);
    expect(entradas.map(({ campo, antes: a, despues }) => ({ campo, antes: a, despues }))).toEqual([
      { campo: "accessToken", antes: null, despues: "…4821" },
      { campo: "accessToken", antes: "…4821", despues: "…7390" },
      { campo: "accessToken", antes: "…7390", despues: null },
    ]);
    for (const entrada of entradas) {
      expect(entrada).toMatchObject({ objeto: "credencialesDeMercadoPago", autor: duenoDeAxs.id, porSistema: false, correoDelAutor: duenoDeAxs.email });
      expect(entrada.en).toBeTruthy();
      expect(JSON.stringify(entrada)).not.toContain(TOKEN_DE_PRUEBA);
      expect(JSON.stringify(entrada)).not.toContain(TOKEN_DE_PRODUCCION);
    }
  });

  it("borrar deja la credencial sin configurar y anota quién la borró; borrar una que no está se niega", async () => {
    await guardarLasDos();
    // Sin Mercado Pago en el entorno, borrar el juego en uso pide confirmar (D96): los cobros pasarían al proveedor de prueba.
    await borrarCredencial(await peticionDe(duenoDeAxs), "secretoDeAvisos", deps(), { confirmarCambioDeCuenta: true });
    expect(await filaGuardada()).toMatchObject({ secreto_de_avisos_cifrado: null, secreto_de_avisos_terminacion: null, secreto_de_avisos_cambiado_por: duenoDeAxs.email });
    expect((await filaGuardada())?.["access_token_cifrado"]).not.toBeNull();
    await expect(borrarCredencial(await peticionDe(duenoDeAxs), "secretoDeAvisos", deps())).rejects.toThrow(ReglaIncumplida);
  });

  it("si la entrada no se puede escribir, la credencial no queda guardada", async () => {
    const crear = payload.db.create.bind(payload.db);
    vi.spyOn(payload.db, "create").mockImplementation(async (args) => {
      if (args.collection === "cambios-de-parametros") throw new Error("la base no escribió");
      return crear(args);
    });
    await expect(guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "secretoDeAvisos", valor: SECRETO_GUARDADO }, deps())).rejects.toThrow();
    expect((await filaGuardada())?.["secreto_de_avisos_cifrado"] ?? null).toBeNull();
  });
});

describe("las de la base mandan sobre el entorno, desde la llamada siguiente (regla 7)", () => {
  it("sin las dos en la base, el proveedor es el del entorno (el falso de los tests), siempre el mismo", async () => {
    const delEntorno = await proveedorVigente(payload);
    expect(delEntorno).toBeInstanceOf(ProveedorFalso);
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRUEBA }, deps());
    // Solo el token: incompletas, sigue el entorno.
    expect(await proveedorVigente(payload)).toBe(delEntorno);
  });

  it("con las dos en la base, Mercado Pago con esas aunque PROVEEDOR_DE_PAGOS diga falso, y en producción sin nada en el entorno", async () => {
    await guardarLasDos();
    expect(process.env["PROVEEDOR_DE_PAGOS"]).toBe("falso");
    expect(await proveedorVigente(payload)).toBeInstanceOf(ProveedorMercadoPago);
    const enProduccion = await proveedorVigente(payload, { entorno: { NODE_ENV: "production", CLAVE_DE_CIFRADO_DE_CREDENCIALES: clave } });
    expect(enProduccion).toBeInstanceOf(ProveedorMercadoPago);
  });

  it("sin credenciales en la base, en producción el falso sigue lanzando", async () => {
    await expect(proveedorVigente(payload, { entorno: { NODE_ENV: "production", CLAVE_DE_CIFRADO_DE_CREDENCIALES: clave } })).rejects.toThrow(/proveedor de pagos falso/);
  });

  it("un cambio rige desde la llamada siguiente del mismo proceso, sin reiniciar; borrarlas vuelve al falso de siempre", async () => {
    const falsoDeSiempre = await proveedorVigente(payload);
    const { proveedor } = dependenciasDeCobros(payload);
    expect(proveedor).toBeInstanceOf(ProveedorSegunCredenciales);

    await guardarLasDos(TOKEN_DE_PRUEBA);
    const mercadoPago = mercadoPagoQueContesta(500);
    vi.stubGlobal("fetch", mercadoPago.fetch);
    await expect(proveedor.consultarPago("1001")).rejects.toThrow();
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRODUCCION }, deps());
    await expect(proveedor.consultarPago("1002")).rejects.toThrow();
    // Las dependencias se pidieron antes del cambio, como las de un comando que ya arrancó: igual salen con el token nuevo.
    expect(mercadoPago.llamadas.map(({ url, autorizacion }) => [url, autorizacion])).toEqual([
      ["https://api.mercadopago.com/v1/payments/1001", `Bearer ${TOKEN_DE_PRUEBA}`],
      ["https://api.mercadopago.com/v1/payments/1002", `Bearer ${TOKEN_DE_PRODUCCION}`],
    ]);

    await borrarCredencial(await peticionDe(duenoDeAxs), "accessToken", deps(), { confirmarCambioDeCuenta: true });
    expect(await proveedorVigente(payload)).toBe(falsoDeSiempre);
    await expect(proveedor.consultarPago("no-existe")).rejects.toThrow();
    expect(mercadoPago.llamadas).toHaveLength(2);
  });

  it("los avisos se verifican con la clave guardada: un aviso firmado con la del entorno ya no pasa", async () => {
    await guardarLasDos();
    const conLaGuardada = proveedorFalso({ secreto: SECRETO_GUARDADO, reloj: { ahora: () => new Date() } });
    const conLaDelEntorno = proveedorFalso({ secreto: SECRETO_DE_AVISOS_DE_PRUEBA, reloj: { ahora: () => new Date() } });
    const mandar = (firmante: ProveedorFalso, id: string): Promise<Response> => {
      const aviso = firmante.avisoFirmadoDe({ id }, "payment");
      const cabecerasDelAviso: Record<string, string> = { ...cabeceras() };
      aviso.cabeceras.forEach((valor, nombre) => {
        cabecerasDelAviso[nombre] = valor;
      });
      return pedir("POST", `/api/cobros/avisos/mercado-pago?${aviso.consulta.toString()}`, { cabeceras: cabecerasDelAviso, texto: aviso.cuerpo });
    };
    expect((await mandar(conLaGuardada, "9300000001")).status).toBe(200);
    expect((await mandar(conLaDelEntorno, "9300000002")).status).toBe(401);
  });
});

describe("las de la base que no se descifran (regla 8)", () => {
  it("fuera de producción, una línea en el log sin los valores y se sigue con el entorno", async () => {
    await guardarLasDos();
    const delEntorno = await proveedorVigente(payload, { entorno: { ...process.env, CLAVE_DE_CIFRADO_DE_CREDENCIALES: "" } });
    expect(delEntorno).toBeInstanceOf(ProveedorFalso);

    const aviso = vi.spyOn(payload.logger, "warn").mockImplementation(() => undefined);
    for (const otra of ["", randomBytes(32).toString("base64")]) {
      vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", otra);
      expect(await proveedorVigente(payload)).toBe(delEntorno);
    }
    expect(aviso).toHaveBeenCalledTimes(2);
    const anotado = JSON.stringify(aviso.mock.calls);
    expect(anotado).toContain("no se pueden descifrar");
    expect(anotado).not.toContain(TOKEN_DE_PRUEBA);
    expect(anotado).not.toContain(SECRETO_GUARDADO);
  });

  it("en producción, un error claro que no lleva los valores, con un nombre que dice qué pasó y su marca entre copias", async () => {
    await guardarLasDos();
    for (const otra of ["", randomBytes(32).toString("base64")]) {
      const error = await proveedorVigente(payload, { entorno: { NODE_ENV: "production", CLAVE_DE_CIFRADO_DE_CREDENCIALES: otra } }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(CredencialesIlegibles);
      expect(sonCredencialesIlegibles(error)).toBe(true);
      // Los catchers del servidor anotan solo el nombre: tiene que decir qué pasó.
      expect((error as Error).name).toBe("CredencialesIlegibles");
      expect((error as Error).message).toBe(MENSAJE_DE_CREDENCIALES_ILEGIBLES);
      const todo = JSON.stringify(error) + String((error as Error).stack) + (error as Error).name;
      for (const prohibido of [TOKEN_DE_PRUEBA, SECRETO_GUARDADO, clave, otra === "" ? TOKEN_DE_PRUEBA : otra]) expect(todo).not.toContain(prohibido);
    }
    // La marca es de `Symbol.for`: un error de otra copia del módulo también se reconoce, y uno cualquiera no.
    const deOtraCopia = Object.assign(new Error("otro"), { [Symbol.for("axs.cobros.credencialesIlegibles")]: true });
    expect(sonCredencialesIlegibles(deOtraCopia)).toBe(true);
    expect(sonCredencialesIlegibles(new Error(MENSAJE_DE_CREDENCIALES_ILEGIBLES))).toBe(false);
  });

  it("en producción, la ruta de los avisos contesta 500 y su línea del log dice CredencialesIlegibles, sin los valores", async () => {
    await guardarLasDos();
    const anotado = vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);
    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", randomBytes(32).toString("base64"));
    vi.stubEnv("NODE_ENV", "production");
    const aviso = proveedorFalso({ secreto: SECRETO_GUARDADO, reloj: { ahora: () => new Date() } }).avisoFirmadoDe({ id: "9300000004" }, "payment");
    const cabecerasDelAviso: Record<string, string> = { ...cabeceras() };
    aviso.cabeceras.forEach((valor, nombre) => {
      cabecerasDelAviso[nombre] = valor;
    });
    const respuesta = await pedir("POST", `/api/cobros/avisos/mercado-pago?${aviso.consulta.toString()}`, { cabeceras: cabecerasDelAviso, texto: aviso.cuerpo });
    vi.stubEnv("NODE_ENV", "test");
    expect(respuesta.status).toBe(500);
    const lineas = JSON.stringify(anotado.mock.calls);
    expect(lineas).toContain("CredencialesIlegibles");
    expect(lineas).not.toContain(TOKEN_DE_PRUEBA);
    expect(lineas).not.toContain(SECRETO_GUARDADO);
  });
});

describe("los valores guardados no salen en ningún log (regla 9)", () => {
  it("los secretos que se tapan son los del entorno más los guardados", async () => {
    await guardarLasDos();
    const secretos = await secretosVigentes(payload, process.env);
    expect(secretos).toEqual(expect.arrayContaining([SECRETO_DE_AVISOS_DE_PRUEBA, TOKEN_DE_PRUEBA, SECRETO_GUARDADO]));
    const tapado = JSON.stringify(sinSecretos({ mensaje: `token ${TOKEN_DE_PRUEBA} y clave ${SECRETO_GUARDADO}` }, secretos));
    expect(tapado).not.toContain(TOKEN_DE_PRUEBA);
    expect(tapado).not.toContain(SECRETO_GUARDADO);
  });

  it("el adaptador armado con las de la base tapa el token guardado en lo que anota", async () => {
    await guardarLasDos();
    vi.stubGlobal("fetch", mercadoPagoQueContesta(400, { error: "bad_request", message: `El token ${TOKEN_DE_PRUEBA} no vale para ${SECRETO_GUARDADO}` }).fetch);
    const anotado = vi.spyOn(payload.logger, "warn").mockImplementation(() => undefined);
    await expect(dependenciasDeCobros(payload).proveedor.consultarPago("1003")).rejects.toThrow();
    const lineas = JSON.stringify(anotado.mock.calls);
    expect(lineas).toContain("[oculto]");
    expect(lineas).not.toContain(TOKEN_DE_PRUEBA);
    expect(lineas).not.toContain(SECRETO_GUARDADO);
  });

  it("la ruta de los avisos tapa los guardados también en su línea de error", async () => {
    await guardarLasDos();
    vi.mocked(guardarAviso).mockImplementationOnce(async () => {
      const error = new Error("falló");
      error.name = `Error con ${SECRETO_GUARDADO}`;
      throw error;
    });
    const anotado = vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);
    const aviso = proveedorFalso({ secreto: SECRETO_GUARDADO, reloj: { ahora: () => new Date() } }).avisoFirmadoDe({ id: "9300000003" }, "payment");
    const cabecerasDelAviso: Record<string, string> = { ...cabeceras() };
    aviso.cabeceras.forEach((valor, nombre) => {
      cabecerasDelAviso[nombre] = valor;
    });
    const respuesta = await pedir("POST", `/api/cobros/avisos/mercado-pago?${aviso.consulta.toString()}`, { cabeceras: cabecerasDelAviso, texto: aviso.cuerpo });
    expect(respuesta.status).toBe(500);
    expect(anotado).toHaveBeenCalled();
    expect(JSON.stringify(anotado.mock.calls)).not.toContain(SECRETO_GUARDADO);
  });
});

describe("la vista «Cobros · Mercado Pago» (regla 3)", () => {
  it("sin nada guardado ni en el entorno: las dos sin configurar, el aviso de que no hay credenciales y un formulario para cada una", async () => {
    const vista = await ver(duenoDeAxs);
    const textos = textosDe(vista);
    expect(textos).toContain(TEXTOS.titulo);
    expect(textos.filter((texto) => texto === TEXTOS.sinConfigurar)).toHaveLength(2);
    expect(textos).toContain(TEXTOS.sinCredenciales);
    expect(textos).not.toContain(TEXTOS.seUsanLasDelServidor);
    expect(accionesDe(vista)).toEqual([
      { ruta: RUTAS_DE_LAS_CREDENCIALES.guardar, cuerpo: { credencial: "accessToken" } },
      { ruta: RUTAS_DE_LAS_CREDENCIALES.guardar, cuerpo: { credencial: "secretoDeAvisos" } },
    ]);
  });

  it("sin nada en la base y con el entorno de Mercado Pago: «Se usan las del servidor»", async () => {
    vi.stubEnv("PROVEEDOR_DE_PAGOS", "mercadoPago");
    vi.stubEnv("MP_ACCESS_TOKEN", "APP_USR-del-entorno-que-no-es-real-0000");
    const textos = textosDe(await ver(duenoDeAxs));
    expect(textos).toContain(TEXTOS.seUsanLasDelServidor);
    expect(textos.join(" ")).not.toContain("APP_USR-del-entorno");
  });

  it("con las dos guardadas: cómo termina cada una, si el token es de prueba, quién y cuándo, y reemplazar o borrar; nunca el valor", async () => {
    await guardarLasDos();
    const fila = await filaGuardada();
    const vista = await ver(duenoDeAxs);
    const textos = textosDe(vista);
    const cuando = textoDeFecha(new Date(AHORA));

    expect(textos).toContain(TEXTOS.configurado.replace("{{terminacion}}", "4821"));
    expect(textos).toContain(TEXTOS.configurado.replace("{{terminacion}}", "8e0a"));
    expect(textos).toContain(TEXTOS.dePrueba);
    expect(textos.filter((texto) => texto === TEXTOS.cambiado.replace("{{quien}}", duenoDeAxs.email).replace("{{fecha}}", cuando))).toHaveLength(2);
    expect(textos).not.toContain(TEXTOS.seUsanLasDelServidor);
    expect(textos).not.toContain(TEXTOS.sinConfigurar);
    expect(textos).toContain(TEXTOS.reemplazar);
    expect(accionesDe(vista).map(({ ruta }) => ruta)).toEqual([
      RUTAS_DE_LAS_CREDENCIALES.guardar,
      RUTAS_DE_LAS_CREDENCIALES.borrar,
      RUTAS_DE_LAS_CREDENCIALES.guardar,
      RUTAS_DE_LAS_CREDENCIALES.borrar,
    ]);
    const todo = JSON.stringify(textos);
    for (const prohibido of [TOKEN_DE_PRUEBA, SECRETO_GUARDADO, String(fila?.["access_token_cifrado"]), String(fila?.["secreto_de_avisos_cifrado"])]) {
      expect(todo).not.toContain(prohibido);
    }
  });

  it("un token de producción dice «De producción»; con una sola guardada, avisa que falta la otra", async () => {
    await guardarCredencial(await peticionDe(duenoDeAxs), { credencial: "accessToken", valor: TOKEN_DE_PRODUCCION }, deps());
    const textos = textosDe(await ver(duenoDeAxs));
    expect(textos).toContain(TEXTOS.deProduccion);
    expect(textos).toContain(TEXTOS.incompletas);
  });

  it("con las guardadas y otra clave de cifrado en el servidor, avisa que no se pueden leer; con la de siempre, no", async () => {
    await guardarLasDos();
    expect(textosDe(await ver(duenoDeAxs))).not.toContain(TEXTOS.ilegibles);
    expect((await estadoDeLasCredenciales(payload, process.env)).legibles).toBe(true);

    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", randomBytes(32).toString("base64"));
    expect((await estadoDeLasCredenciales(payload, process.env)).legibles).toBe(false);
    const textos = textosDe(await ver(duenoDeAxs));
    expect(textos).toContain(TEXTOS.ilegibles);
    expect(TEXTOS.ilegibles).toBe(
      "No se pueden leer las credenciales guardadas: la clave de cifrado del servidor no es la que se usó para guardarlas. Volvé a cargarlas o restaurá la clave.",
    );
    // Sigue diciendo cómo terminan: eso no necesita la clave.
    expect(textos).toContain(TEXTOS.configurado.replace("{{terminacion}}", "4821"));

    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", "");
    expect((await estadoDeLasCredenciales(payload, process.env)).legibles).toBe(false);
    expect(textosDe(await ver(duenoDeAxs))).toContain(TEXTOS.ilegibles);
  });

  it("sin la clave de cifrado del servidor, lo dice y no ofrece guardar", async () => {
    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", "");
    const vista = await ver(duenoDeAxs);
    expect(textosDe(vista)).toContain(TEXTOS.sinClave);
    expect(TEXTOS.sinClave).toBe(MENSAJE_SIN_CLAVE_DE_CIFRADO);
    expect(accionesDe(vista)).toEqual([]);
  });
});

describe("el aviso al cambiar de cuenta de Mercado Pago (regla 11)", () => {
  const CUENTA_DE_HOY = 111222333;
  const OTRA_CUENTA = 444555666;
  const TOKEN_DEL_ENTORNO = "APP_USR-0000000000000000-031012-ffffffffffffffffffffffffffffffff-111222333";
  let clientasConDebitos: { id: number }[] = [];

  afterEach(async () => {
    for (const clienta of clientasConDebitos) await quitarCobrosYSuscripcionesDe(clienta);
    clientasConDebitos = [];
  });

  /** Un Mercado Pago de mentira que contesta `/users/me` con la cuenta de cada token, y 401 a uno que no conoce. */
  function mercadoPagoConCuentas(cuentas: Record<string, number>): { fetch: typeof fetch; llamadas: LlamadaAMercadoPago[] } {
    const llamadas: LlamadaAMercadoPago[] = [];
    const falso = (async (entrada: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const autorizacion = new Headers(init?.headers).get("authorization");
      llamadas.push({ url: String(entrada), metodo: init?.method ?? "GET", autorizacion, sesiones: sesionesAbiertas() });
      const cuenta = cuentas[(autorizacion ?? "").replace(/^Bearer /, "")];
      return cuenta === undefined ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ id: cuenta, nickname: "AXS" }), { status: 200 });
    }) as typeof fetch;
    return { fetch: falso, llamadas };
  }

  /** Una suscripción de un cliente nuevo con estos débitos. */
  async function suscripcionConDebitos(estados: readonly string[], datos: Record<string, unknown> = {}): Promise<void> {
    const clienta = await crearClienta({ sinSuscripcion: true });
    clientasConDebitos.push(clienta);
    await crearSuscripcion(clienta, {
      ...datos,
      debitos: estados.map((estado, indice) => ({
        idDelDebito: `pre-${clienta.id}-${indice}`,
        intento: indice + 1,
        estado: estado as never,
        vigente: indice === estados.length - 1,
      })),
    });
  }

  /**
   * `n` clientes con un débito que sigue atado a la cuenta de hoy (autorizado, pausado, pendiente o cancelando, uno de cada uno por turno),
   * y los que no cuentan: uno con todos cancelados o pedidos, y uno de una suscripción dada de baja.
   */
  async function debitosActivos(n: number): Promise<void> {
    const queCuentan = ["autorizado", "pausado", "pendiente", "cancelando"];
    for (let i = 0; i < n; i += 1) await suscripcionConDebitos(["cancelado", queCuentan[i % queCuentan.length]!]);
    await suscripcionConDebitos(["cancelado", "pedido"]);
    await suscripcionConDebitos(["autorizado"], { estado: "dadaDeBaja" });
  }

  async function guardarElToken(token: string, mercadoPago: { fetch: typeof fetch }, confirmar?: boolean): Promise<void> {
    await guardarCredencial(
      await peticionDe(duenoDeAxs),
      { credencial: "accessToken", valor: token, ...(confirmar === undefined ? {} : { confirmarCambioDeCuenta: confirmar }) },
      deps(mercadoPago.fetch),
    );
  }

  async function guardarElSecreto(mercadoPago: { fetch: typeof fetch }, confirmar?: boolean): Promise<void> {
    await guardarCredencial(
      await peticionDe(duenoDeAxs),
      { credencial: "secretoDeAvisos", valor: SECRETO_GUARDADO, ...(confirmar === undefined ? {} : { confirmarCambioDeCuenta: confirmar }) },
      deps(mercadoPago.fetch),
    );
  }

  /** Las dos guardadas, con el token de esa cuenta: el juego que usa el proveedor. */
  async function juegoGuardado(token: string, mercadoPago: { fetch: typeof fetch }): Promise<void> {
    await guardarElToken(token, mercadoPago);
    await guardarElSecreto(mercadoPago);
  }

  function conElEntornoDeMercadoPago(): void {
    vi.stubEnv("PROVEEDOR_DE_PAGOS", "mercadoPago");
    vi.stubEnv("MP_ACCESS_TOKEN", TOKEN_DEL_ENTORNO);
  }

  it("guarda la cuenta del token, que no es un secreto, junto al token", async () => {
    await guardarElToken(TOKEN_DE_PRUEBA, mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY }));
    expect(await filaGuardada()).toMatchObject({ access_token_cuenta: String(CUENTA_DE_HOY) });
  });

  it("con la misma cuenta guarda directo, aunque haya débitos activos", async () => {
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: CUENTA_DE_HOY });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await debitosActivos(2);
    const deCuenta = async (): Promise<number> => (await entradasDelRegistro()).filter((entrada) => entrada.campo === "cuenta").length;
    const antes = await deCuenta();
    await guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago);
    expect((await filaGuardada())?.["access_token_terminacion"]).toBe("7390");
    expect(await deCuenta()).toBe(antes);
  });

  it("con otra cuenta y ningún débito activo guarda directo y anota el cambio de cuenta", async () => {
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago);
    expect(await filaGuardada()).toMatchObject({ access_token_terminacion: "7390", access_token_cuenta: String(OTRA_CUENTA) });
    expect((await entradasDelRegistro())[0]).toMatchObject({ campo: "cuenta", antes: CUENTA_DE_HOY, despues: OTRA_CUENTA });
  });

  it("con otra cuenta y débitos activos, el primer guardado no guarda nada y avisa; con la confirmación guarda y anota", async () => {
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await debitosActivos(2);
    const fila = await filaGuardada();
    const entradas = (await entradasDelRegistro()).length;

    const sinConfirmar = await guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago).catch((e: unknown) => e);
    expect(sinConfirmar).toBeInstanceOf(CambioDeCuentaSinConfirmar);
    expect((sinConfirmar as Error).message).toBe(
      "Esta cuenta de Mercado Pago es distinta de la que se usa ahora. Hay 2 débitos automáticos activos: esos clientes van a tener que volver a autorizar el débito con la cuenta nueva. ¿Guardar igual?",
    );
    expect(await filaGuardada()).toEqual(fila);
    expect(await entradasDelRegistro()).toHaveLength(entradas);
    await expect(guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago, false)).rejects.toThrow(CambioDeCuentaSinConfirmar);
    expect(await filaGuardada()).toEqual(fila);

    await guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago, true);
    expect(await filaGuardada()).toMatchObject({ access_token_terminacion: "7390", access_token_cuenta: String(OTRA_CUENTA) });
    const [cuenta, token] = await entradasDelRegistro();
    expect(cuenta).toMatchObject({ objeto: "credencialesDeMercadoPago", campo: "cuenta", antes: CUENTA_DE_HOY, despues: OTRA_CUENTA, autor: duenoDeAxs.id });
    expect(token).toMatchObject({ campo: "accessToken", antes: "…4821", despues: "…7390" });
    expect(JSON.stringify([cuenta, token])).not.toContain(TOKEN_DE_PRODUCCION);
  });

  it("cuentan los débitos autorizados, pausados, pendientes y cancelando de suscripciones que no terminaron; no los cancelados ni pedidos", async () => {
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await debitosActivos(4);
    await expect(guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago)).rejects.toThrow(mensajeDelCambioDeCuenta(4));
  });

  it("si no se puede saber la cuenta que se usa (la prueba del token del entorno se corta) y hay débitos, avisa y no guarda; confirmado, guarda y anota que no se sabía", async () => {
    conElEntornoDeMercadoPago();
    await debitosActivos(2);
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: OTRA_CUENTA });
    const cortado = (async (entrada: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (new Headers(init?.headers).get("authorization") === `Bearer ${TOKEN_DEL_ENTORNO}`) throw new TypeError("fetch failed");
      return mercadoPago.fetch(entrada, init);
    }) as typeof fetch;
    await guardarElToken(TOKEN_DE_PRUEBA, { fetch: cortado });
    const fila = await filaGuardada();
    const entradas = (await entradasDelRegistro()).length;

    const sinConfirmar = await guardarElSecreto({ fetch: cortado }).catch((e: unknown) => e);
    expect(sinConfirmar).toBeInstanceOf(CambioDeCuentaSinConfirmar);
    expect((sinConfirmar as Error).message).toBe(
      "No pudimos comprobar qué cuenta de Mercado Pago se usa ahora. Hay 2 débitos automáticos activos: si la cuenta nueva es otra, esos clientes van a tener que volver a autorizar el débito. ¿Guardar igual?",
    );
    expect(await filaGuardada()).toEqual(fila);
    expect(await entradasDelRegistro()).toHaveLength(entradas);

    await guardarElSecreto({ fetch: cortado }, true);
    expect((await filaGuardada())?.["secreto_de_avisos_terminacion"]).toBe("8e0a");
    expect((await entradasDelRegistro())[0]).toMatchObject({ campo: "cuenta", antes: "desconocida", despues: OTRA_CUENTA });
  });

  it("si no se puede leer el token guardado de antes de D95 y hay débitos, avisa con el texto de la cuenta desconocida; en singular con uno", async () => {
    expect(mensajeDeCuentaDesconocida(1)).toBe(
      "No pudimos comprobar qué cuenta de Mercado Pago se usa ahora. Hay 1 débito automático activo: si la cuenta nueva es otra, ese cliente va a tener que volver a autorizar el débito. ¿Guardar igual?",
    );
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await payload.db.drizzle.execute(sql`UPDATE "credenciales_de_mercado_pago" SET "access_token_cuenta" = NULL`);
    await debitosActivos(1);
    // Otra clave de cifrado: el token guardado sin cuenta no se puede descifrar para probarlo.
    vi.stubEnv("CLAVE_DE_CIFRADO_DE_CREDENCIALES", randomBytes(32).toString("base64"));
    await expect(guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago)).rejects.toThrow(mensajeDeCuentaDesconocida(1));
  });

  it("si no se puede saber la cuenta que se usa pero no hay débitos activos, guarda directo", async () => {
    conElEntornoDeMercadoPago();
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    expect((await filaGuardada())?.["secreto_de_avisos_terminacion"]).toBe("8e0a");
  });

  it("borrar el juego en uso sin Mercado Pago en el entorno: fuera de producción pide confirmar y no borra; confirmado, borra y anota", async () => {
    expect(MENSAJE_DEL_BORRADO_SIN_RESPALDO).toBe(
      "El servidor no tiene otras credenciales de Mercado Pago: si las borrás, los cobros van a usar el proveedor de prueba. ¿Borrar igual?",
    );
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    const fila = await filaGuardada();
    const entradas = (await entradasDelRegistro()).length;
    const req = await peticionDe(duenoDeAxs);

    // Aunque no haya débitos: sin respaldo, los cobros dejan de ir a Mercado Pago.
    for (const credencial of ["secretoDeAvisos", "accessToken"] as const) {
      const sinConfirmar = await borrarCredencial(req, credencial, deps(mercadoPago.fetch)).catch((e: unknown) => e);
      expect(sinConfirmar, credencial).toBeInstanceOf(CambioDeCuentaSinConfirmar);
      expect((sinConfirmar as Error).message).toBe(MENSAJE_DEL_BORRADO_SIN_RESPALDO);
    }
    expect(await filaGuardada()).toEqual(fila);
    expect(await entradasDelRegistro()).toHaveLength(entradas);

    await borrarCredencial(req, "accessToken", deps(mercadoPago.fetch), { confirmarCambioDeCuenta: true });
    expect((await filaGuardada())?.["access_token_cifrado"]).toBeNull();
    expect((await entradasDelRegistro())[0]).toMatchObject({ campo: "cuenta", antes: CUENTA_DE_HOY, despues: null });
  });

  it("borrar el juego en uso sin Mercado Pago en el entorno, en producción, se niega aunque se confirme", async () => {
    expect(MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION).toBe(
      "No se pueden borrar: el servidor no tiene otras credenciales de Mercado Pago y los cobros dejarían de funcionar. Cargá las nuevas antes.",
    );
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await debitosActivos(1);
    const fila = await filaGuardada();
    vi.stubEnv("NODE_ENV", "production");
    for (const confirmar of [false, true]) {
      const error = await borrarCredencial(await peticionDe(duenoDeAxs), "secretoDeAvisos", deps(mercadoPago.fetch), { confirmarCambioDeCuenta: confirmar }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ReglaIncumplida);
      expect(error).not.toBeInstanceOf(CambioDeCuentaSinConfirmar);
      expect((error as Error).message).toBe(MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION);
    }
    vi.stubEnv("NODE_ENV", "test");
    expect(await filaGuardada()).toEqual(fila);
  });

  it("sin Mercado Pago en el entorno, la pregunta de borrar no promete «las del servidor»", async () => {
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY }));
    const preguntas = (vista: ReactNode): string[] =>
      elementos(vista).flatMap((elemento) =>
        (elemento.type as { name?: string }).name === "AccionDeAxs" && elemento.props["pregunta"] !== undefined
          ? [String((elemento.props["pregunta"] as { texto: string }).texto)]
          : [],
      );
    const sinServidor = preguntas(await ver(duenoDeAxs));
    expect(sinServidor).toHaveLength(2);
    for (const texto of sinServidor) {
      expect(texto).toBe(TEXTOS_DEL_PANEL.axs.mercadoPago.preguntaDelBorradoSinServidor);
      expect(texto).not.toContain("las del servidor");
    }
    conElEntornoDeMercadoPago();
    vi.stubEnv("MP_SECRETO_DE_AVISOS", SECRETO_DE_AVISOS_DE_PRUEBA);
    expect(preguntas(await ver(duenoDeAxs))).toEqual([TEXTOS.preguntaDelBorrado, TEXTOS.preguntaDelBorrado]);
  });

  it("con un solo débito activo, el aviso va en singular", async () => {
    expect(mensajeDelCambioDeCuenta(1)).toBe(
      "Esta cuenta de Mercado Pago es distinta de la que se usa ahora. Hay 1 débito automático activo: ese cliente va a tener que volver a autorizar el débito con la cuenta nueva. ¿Guardar igual?",
    );
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await debitosActivos(1);
    await expect(guardarElToken(TOKEN_DE_PRODUCCION, mercadoPago)).rejects.toThrow(mensajeDelCambioDeCuenta(1));
  });

  it("con el entorno en uso, un token solo no cambia la cuenta; la clave que completa un juego de otra cuenta avisa y no guarda; confirmada, guarda y anota", async () => {
    conElEntornoDeMercadoPago();
    await debitosActivos(1);
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DEL_ENTORNO]: CUENTA_DE_HOY, [TOKEN_DE_PRUEBA]: OTRA_CUENTA });

    // Solo el token: el proveedor sigue con el entorno, así que no cambia de cuenta.
    await guardarElToken(TOKEN_DE_PRUEBA, mercadoPago);
    expect((await filaGuardada())?.["access_token_cuenta"]).toBe(String(OTRA_CUENTA));
    const fila = await filaGuardada();
    const entradas = (await entradasDelRegistro()).length;

    // La clave de los avisos completa el juego: el proveedor pasaría a la cuenta del token guardado.
    await expect(guardarElSecreto(mercadoPago)).rejects.toThrow(mensajeDelCambioDeCuenta(1));
    expect(await filaGuardada()).toEqual(fila);
    expect(await entradasDelRegistro()).toHaveLength(entradas);
    // El token del entorno se prueba con el mismo fetch, fuera de toda transacción.
    expect(mercadoPago.llamadas.filter(({ autorizacion }) => autorizacion === `Bearer ${TOKEN_DEL_ENTORNO}`).every(({ sesiones }) => sesiones === 0)).toBe(true);
    expect(mercadoPago.llamadas.some(({ autorizacion }) => autorizacion === `Bearer ${TOKEN_DEL_ENTORNO}`)).toBe(true);
    expect(mercadoPago.llamadas.every(({ sesiones }) => sesiones === 0)).toBe(true);

    await guardarElSecreto(mercadoPago, true);
    expect((await filaGuardada())?.["secreto_de_avisos_terminacion"]).toBe("8e0a");
    const [cuenta, secreto] = await entradasDelRegistro();
    expect(cuenta).toMatchObject({ campo: "cuenta", antes: CUENTA_DE_HOY, despues: OTRA_CUENTA });
    expect(secreto).toMatchObject({ campo: "secretoDeAvisos", despues: "…8e0a" });
  });

  it("sin nada guardado, un token de la misma cuenta que el del entorno se guarda directo", async () => {
    conElEntornoDeMercadoPago();
    await debitosActivos(1);
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DEL_ENTORNO]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: CUENTA_DE_HOY });
    await juegoGuardado(TOKEN_DE_PRODUCCION, mercadoPago);
    expect(await filaGuardada()).toMatchObject({ access_token_cuenta: String(CUENTA_DE_HOY), secreto_de_avisos_terminacion: "8e0a" });
  });

  it("borrar una guardada cuando el entorno es de otra cuenta y hay débitos activos avisa y no borra; confirmado, borra y anota", async () => {
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: OTRA_CUENTA, [TOKEN_DEL_ENTORNO]: CUENTA_DE_HOY });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    conElEntornoDeMercadoPago();
    await debitosActivos(2);
    const fila = await filaGuardada();
    const entradas = (await entradasDelRegistro()).length;
    const req = await peticionDe(duenoDeAxs);

    for (const credencial of ["secretoDeAvisos", "accessToken"] as const) {
      const sinConfirmar = await borrarCredencial(req, credencial, deps(mercadoPago.fetch)).catch((e: unknown) => e);
      expect(sinConfirmar, credencial).toBeInstanceOf(CambioDeCuentaSinConfirmar);
      expect((sinConfirmar as Error).message).toBe(mensajeDelCambioDeCuenta(2));
    }
    expect(await filaGuardada()).toEqual(fila);
    expect(await entradasDelRegistro()).toHaveLength(entradas);

    await borrarCredencial(req, "secretoDeAvisos", deps(mercadoPago.fetch), { confirmarCambioDeCuenta: true });
    expect((await filaGuardada())?.["secreto_de_avisos_cifrado"]).toBeNull();
    const [cuenta, borrado] = await entradasDelRegistro();
    expect(cuenta).toMatchObject({ campo: "cuenta", antes: OTRA_CUENTA, despues: CUENTA_DE_HOY });
    expect(borrado).toMatchObject({ campo: "secretoDeAvisos", despues: null });
    // Ya sin el juego completo, borrar el token no cambia la cuenta en uso: borra directo.
    await borrarCredencial(req, "accessToken", deps(mercadoPago.fetch));
    expect((await filaGuardada())?.["access_token_cifrado"]).toBeNull();
  });

  it("sin ningún token en uso (ni guardado ni en el entorno) no hay con qué comparar: guarda directo", async () => {
    await debitosActivos(1);
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: OTRA_CUENTA });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    expect((await filaGuardada())?.["access_token_cuenta"]).toBe(String(OTRA_CUENTA));
    expect(mercadoPago.llamadas).toHaveLength(1);
  });

  it("el endpoint contesta 409 con el aviso y confirmar: true, sin guardar; con confirmarCambioDeCuenta guarda", async () => {
    const mercadoPago = mercadoPagoConCuentas({ [TOKEN_DE_PRUEBA]: CUENTA_DE_HOY, [TOKEN_DE_PRODUCCION]: OTRA_CUENTA, [TOKEN_DEL_ENTORNO]: CUENTA_DE_HOY });
    await juegoGuardado(TOKEN_DE_PRUEBA, mercadoPago);
    await debitosActivos(1);
    vi.stubGlobal("fetch", mercadoPago.fetch);
    const pedido = { credencial: "accessToken", valor: TOKEN_DE_PRODUCCION };

    const primero = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, { como: duenoDeAxs, json: pedido, cabeceras: cabeceras() });
    expect(primero.status).toBe(409);
    expect(await primero.json()).toEqual({ error: mensajeDelCambioDeCuenta(1), confirmar: true });
    expect((await filaGuardada())?.["access_token_terminacion"]).toBe("4821");

    const confirmado = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.guardar, {
      como: duenoDeAxs,
      json: { ...pedido, confirmarCambioDeCuenta: true },
      cabeceras: cabeceras(),
    });
    expect(confirmado.status).toBe(200);
    expect((await filaGuardada())?.["access_token_terminacion"]).toBe("7390");

    // Borrar por la ruta, con el entorno de otra cuenta: 409, y con la confirmación, 200.
    conElEntornoDeMercadoPago();
    const borrar = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.borrar, { como: duenoDeAxs, json: { credencial: "accessToken" }, cabeceras: cabeceras() });
    expect(borrar.status).toBe(409);
    expect(await borrar.json()).toEqual({ error: mensajeDelCambioDeCuenta(1), confirmar: true });
    expect((await filaGuardada())?.["access_token_cifrado"]).not.toBeNull();
    const borrado = await pedir("POST", RUTAS_DE_LAS_CREDENCIALES.borrar, {
      como: duenoDeAxs,
      json: { credencial: "accessToken", confirmarCambioDeCuenta: true },
      cabeceras: cabeceras(),
    });
    expect(borrado.status).toBe(200);
    expect((await filaGuardada())?.["access_token_cifrado"]).toBeNull();
  });
});
