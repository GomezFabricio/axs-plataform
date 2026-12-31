import { readFileSync } from "node:fs";
import path from "node:path";
import type { AdminViewServerProps, Payload, PayloadRequest } from "payload";
import { createLocalReq } from "payload";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import { INTENTOS_DE_ACCESOS_MAXIMOS } from "@/altas/dominio/tokenDeVista";
import { entregarAccesos } from "@/altas/servicios/entregarAccesos";
import {
  embudo,
  enlaceNuevo,
  extender,
  marcarConsulta,
  mandarEnlace,
  nuevaAltaDeAxs,
  reenviarAccesos,
  descartar,
  cambiarCorreo,
} from "@/altas/servicios/panel";
import { pagarAlta } from "@/altas/servicios/pagar";
import { guardarConsulta } from "@/altas/servicios/consultas";
import { altaPorClave } from "@/altas/servicios/vistaPrevia";
import {
  MENSAJE_DE_UNA_PERSONA_QUE_YA_ELIGIO_SU_CLAVE,
  MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO,
  MENSAJE_DEL_PEDIDO_NO_VALIDO,
  TEXTO_DE_UN_ENLACE_QUE_NO_VENCE,
  versionDeLasCondiciones,
} from "@/altas/textos";
import { MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA } from "@/cobros/servicios/iniciarSuscripcion";
import { informarTransferencia } from "@/cobros/servicios/transferencias";
import { parametrosDeAltas } from "@/globals/Parametros";
import { clientesSinSuscripcion } from "@/panel/datos/cobros";
import { listaDeAltas, fichaDelAlta } from "@/panel/datos/altas";
import { ultimosCambios } from "@/panel/datos/inicio";
import { clientasDeLaLista } from "@/panel/datos/personasYClientas";
import { datosDelMenu } from "@/panel/datos/menu";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";
import { Altas } from "@/panel/vistas/Altas";
import { FichaDelAlta } from "@/panel/vistas/FichaDelAlta";
import { NuevaAlta } from "@/panel/vistas/NuevaAlta";
import type { Alta } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import { altaNueva, desdeUnaDireccionNueva, escribirAlta, filaDelAlta } from "../../soporte/altas";
import type { AltaDePrueba } from "../../soporte/altas";
import { dependenciasDePrueba, relojFijo } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCortesia,
  crearDuena,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../../soporte/http";

/**
 * «Altas» en el panel de Axs y el alta hecha por Axs (tarea 18 del proyecto del alta con vista previa; secciones 12 y 16 del diseño; D44,
 * D50, D53, D64, D73, D80): la lista con su embudo, la ficha con sus acciones y la pantalla de «Nueva alta». Son permisos y acciones que no
 * se deshacen (borrar un cliente, tomar una cuenta que ya existe), así que lo primero que se prueba es lo que **no** pasa: una persona
 * sin el permiso que hace la acción, una acción mientras la limpieza vence el alta, un cliente borrado con algo adentro.
 *
 * Los datos salen de `crearAlta` (D76), con el reloj de los cobros. Ningún test manda un correo de verdad ni llama a Mercado Pago.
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
// `after` de `next/server` solo existe dentro de una petición de Next: las rutas se llaman directo.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});
// Las rutas arman sus dependencias con `dependenciasDeCobros`: acá son las de prueba (el proveedor falso y un correo en memoria).
vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const DATOS_DE_AXS = "Alias: axs.cobros\nTitular: Axs";
const MS_DE_UN_DIA = 86_400_000;
const MS_DE_UN_MINUTO = 60_000;
const TEXTOS = TEXTOS_DEL_PANEL.axs.altas;
const FORMA_DEL_ENLACE = new RegExp(`^${SITIO_DE_AXS.replace(/\./g, "\\.")}/alta/abrir/([A-Za-z0-9_-]{43})$`);

let payload: Payload;
let deps: DependenciasDePrueba;
let dueno: UsuarioDeTest;
let correosNuevos = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  dueno = await crearAdministradorAxs();
  await elegirEspacioDe(dueno, { tipo: "axs" });
});

beforeEach(async () => {
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", `${SITIO_DE_AXS}/alta`);
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
  await payload.updateGlobal({
    slug: "parametros",
    data: {
      cobros: { correoDeAvisosDeAxs: CORREO_DE_AXS, datosDeTransferencia: DATOS_DE_AXS },
      altas: { diasDeLaVistaPrevia: 7, horasDeUnaVistaPreviaNoReabierta: 24, horasDeLaClaveDeLosAccesos: 72 },
    } as never,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { correoDeAvisosDeAxs: "", datosDeTransferencia: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
});

/* ------------------------------------------------------------------------------------------------ ayudas */

async function personaConPermisos(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  const persona = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
  await elegirEspacioDe(persona, { tipo: "axs" });
  return persona;
}

/** Quien administra altas pero no toca cuentas ni borra clientes: lo que Axs le da a quien atiende altas sin ser dueña (D53). */
function administraAltas(): Promise<UsuarioDeTest> {
  return personaConPermisos(["altas.ver", "altas.administrar"]);
}

function correoNuevo(): string {
  correosNuevos += 1;
  return `titular-${correosNuevos}-${Date.now()}@ejemplo.invalid`;
}

async function leerAlta(altaId: number): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true });
}

async function existe(coleccion: "clientas" | "sitios" | "usuarios", id: number): Promise<boolean> {
  return (await payload.db.count({ collection: coleccion, where: { id: { equals: id } } })).totalDocs > 0;
}

async function contar(coleccion: "altas" | "clientas" | "sitios"): Promise<number> {
  return (await payload.db.count({ collection: coleccion })).totalDocs;
}

/** Un alta de Axs con un correo propio, lista para pedirle una acción. */
async function altaDeAxs(): Promise<AltaDePrueba & { correo: string }> {
  const correo = correoNuevo();
  return { ...(await altaNueva(deps, payload, { origen: "axs", correo })), correo };
}

/** Un alta de Axs con sus accesos entregados: nació la Titular, con su provisoria. */
async function altaConAccesos(): Promise<AltaDePrueba & { correo: string; personaId: number }> {
  const alta = await altaDeAxs();
  expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("entregados");
  const fila = await leerAlta(alta.altaId);
  return { ...alta, personaId: (fila.accesos?.persona as number) };
}

async function accesosDe(personaId: number): Promise<{ debeCambiarClave: boolean; email: string }> {
  const fila = await payload.db.findOne<{ id: number; debeCambiarClave?: boolean | null; email: string }>({ collection: "usuarios", where: { id: { equals: personaId } } });
  return { debeCambiarClave: fila?.debeCambiarClave === true, email: fila?.email ?? "" };
}

async function hacerQueElijaSuClave(personaId: number): Promise<void> {
  await payload.db.updateOne({ collection: "usuarios", id: personaId, data: { debeCambiarClave: false }, returning: false });
}

async function sinSesion(): Promise<PayloadRequest> {
  return createLocalReq({}, payload);
}

type Vista = (props: AdminViewServerProps) => Promise<ReactElement>;

async function ver(vista: Vista, usuario: UsuarioDeTest | null, opciones: { segmentos?: string[]; searchParams?: Record<string, string> } = {}): Promise<ReactElement> {
  const req = usuario === null ? await sinSesion() : await peticionDe(usuario);
  const props = { initPageResult: { req }, params: { segments: opciones.segmentos ?? [] }, searchParams: opciones.searchParams ?? {} } as unknown as AdminViewServerProps;
  return (await vista(props)) as ReactElement;
}

function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  const tipo = elemento.type as unknown;
  const nombre = (tipo as { name?: string }).name ?? "";
  // Los componentes de función propios (de servidor) se llaman para ver lo que dibujan; los de cliente y los de Payload quedan como están.
  if (typeof tipo === "function" && nombre !== "AccionDeAxs" && nombre !== "FormularioDeNuevaAlta" && !nombre.startsWith("Plantilla")) {
    const dibujado = (tipo as (props: unknown) => ReactNode)(elemento.props);
    return [elemento as ReactElement<Record<string, unknown>>, ...elementos(dibujado)];
  }
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

/** Todo el texto que la vista pone a la vista. */
function textosDe(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => {
    const propios = Object.entries(elemento.props).flatMap(([clave, valor]) => (clave !== "children" && typeof valor === "string" ? [valor] : []));
    const hijos = ([] as unknown[]).concat(elemento.props["children"] ?? []).filter((hijo): hijo is string => typeof hijo === "string" || typeof hijo === "number").map(String);
    return [...propios, ...hijos];
  });
}

/** Las acciones (`AccionDeAxs`) que la vista ofrece, por su ruta. */
function rutasDeLasAcciones(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => ((elemento.type as { name?: string }).name === "AccionDeAxs" ? [String(elemento.props["ruta"])] : []));
}

/** Pide una acción de la ficha por su ruta real: la sesión de quien la pide, su Zod y su servicio. */
async function accion(usuario: UsuarioDeTest, altaId: number | "nueva", nombre: string | null, json: unknown = {}): Promise<Response> {
  const ruta = altaId === "nueva" ? "/api/altas/panel" : `/api/altas/panel/${altaId}/${nombre}`;
  return pedir("POST", ruta, { como: usuario, json, cabeceras: desdeUnaDireccionNueva() });
}

const DATOS_DE_UNA_NUEVA = { rubro: "marcaPersonal", nombre: "Lucía", marca: "Casa Lucía", colores: ["rosa"], prefiereOscuro: false } as const;

/** Un alta del origen `sola` con su pago por transferencia pedido: queda `pagando`, con su suscripción pendiente. */
async function altaPagandoPorTransferencia(): Promise<AltaDePrueba & { correo: string }> {
  const alta = await altaNueva(deps, payload);
  const version = versionDeLasCondiciones((await parametrosDeAltas(await peticionDeSistema())).condiciones);
  const correo = correoNuevo();
  const pago = await pagarAlta(payload, alta.clave, { periodicidad: "mensual", medio: "transferencia", correo, aceptaLasCondiciones: true, versionDeLasCondiciones: version } as never, deps);
  expect(pago.estado).toBe("iniciado");
  return { ...alta, correo };
}

/** Lo que el panel no tiene que cambiar cuando una acción se rechaza: la fila del alta, el cliente y cuánto hay de cada cosa. */
async function fotoDelEstado(altaId: number): Promise<unknown> {
  const fila = await filaDelAlta(altaId);
  const { updatedAt: _actualizado, ...resto } = fila as Record<string, unknown>;
  return { resto, altas: await contar("altas"), clientas: await contar("clientas"), sitios: await contar("sitios") };
}

/* --------------------------------------------------------------------------------------------- las vistas */

describe("las vistas de altas", () => {
  it("sin altas.ver la vista responde no encontrada, y la de «Nueva alta» pide además altas.administrar", async () => {
    const alta = await altaDeAxs();
    const titular = await crearDuena(await crearClienta());
    const soloClientes = await personaConPermisos(["clientas.ver"]);
    const soloVe = await personaConPermisos(["altas.ver"]);
    const administra = await administraAltas();
    const vistas: [Vista, string[], boolean][] = [
      [Altas, ["altas"], false],
      [FichaDelAlta, ["altas", String(alta.altaId)], false],
      [NuevaAlta, ["altas", "nueva"], true],
    ];

    for (const [vista, segmentos, pideAdministrar] of vistas) {
      await expect(ver(vista, null, { segmentos })).rejects.toThrow(/^redirect:\/admin\/login/);
      await expect(ver(vista, soloClientes, { segmentos })).rejects.toThrow("notFound");
      await expect(ver(vista, titular, { segmentos })).rejects.toThrow("notFound");
      if (pideAdministrar) await expect(ver(vista, soloVe, { segmentos })).rejects.toThrow("notFound");
      else await expect(ver(vista, soloVe, { segmentos })).resolves.toBeTruthy();
      await expect(ver(vista, administra, { segmentos })).resolves.toBeTruthy();
      await expect(ver(vista, dueno, { segmentos })).resolves.toBeTruthy();
    }

    // En el espacio de un cliente no existen: la plataforma es de Axs.
    const clienta = await crearClienta();
    await elegirEspacioDe(dueno, { tipo: "clienta", clienta: clienta.id });
    try {
      for (const [vista, segmentos] of vistas) await expect(ver(vista, dueno, { segmentos })).rejects.toThrow("notFound");
    } finally {
      await elegirEspacioDe(dueno, { tipo: "axs" });
    }
  });

  it("una ficha que no existe, o con un id que no es un número, responde no encontrada", async () => {
    await expect(ver(FichaDelAlta, dueno, { segmentos: ["altas", "999999"] })).rejects.toThrow("notFound");
    await expect(ver(FichaDelAlta, dueno, { segmentos: ["altas", "abc"] })).rejects.toThrow("notFound");
    await expect(ver(FichaDelAlta, dueno, { segmentos: ["altas", "1; drop"] })).rejects.toThrow("notFound");
  });

  it("la lista dibuja las tres pestañas con el embudo, y la ficha ofrece las acciones que el permiso y el estado dejan", async () => {
    const alta = await altaDeAxs();
    const lista = textosDe(await ver(Altas, dueno));
    expect(lista).toEqual(expect.arrayContaining([TEXTOS.titulo, TEXTOS.pestanas.vistasPrevias, TEXTOS.pestanas.pagadas, TEXTOS.pestanas.consultas, TEXTOS.nueva]));

    const ficha = await ver(FichaDelAlta, dueno, { segmentos: ["altas", String(alta.altaId)] });
    expect(rutasDeLasAcciones(ficha).sort()).toEqual(
      ["enlace-nuevo", "cambiar-correo", "mandar-enlace", "descartar"].map((nombre) => `/api/altas/panel/${alta.altaId}/${nombre}`).sort(),
    );
    // Quien solo mira, no ve ninguna.
    const soloVe = await personaConPermisos(["altas.ver"]);
    expect(rutasDeLasAcciones(await ver(FichaDelAlta, soloVe, { segmentos: ["altas", String(alta.altaId)] }))).toEqual([]);
  });
});

/* ------------------------------------------------------------------------------------- la alta de Axs */

describe("«Nueva alta»", () => {
  it("la pantalla ofrece los rubros en el orden del alta: Marca personal, Comercio y Perfumería", async () => {
    const formulario = elementos(await ver(NuevaAlta, dueno, { segmentos: ["altas", "nueva"] })).find((elemento) => (elemento.type as { name?: string }).name === "FormularioDeNuevaAlta");

    expect(formulario?.props["rubros"]).toEqual([
      { valor: "marcaPersonal", etiqueta: TEXTOS.rubros.marcaPersonal },
      { valor: "comercios", etiqueta: TEXTOS.rubros.comercios },
      { valor: "perfumes", etiqueta: TEXTOS.rubros.perfumes },
    ]);
  });

  it("nueva alta crea el cliente y el sitio y muestra el enlace una vez", async () => {
    const antes = { altas: await contar("altas"), clientas: await contar("clientas"), sitios: await contar("sitios") };

    const creada = await nuevaAltaDeAxs(await peticionDe(dueno), { ...DATOS_DE_UNA_NUEVA, colores: ["rosa"], correo: "  Lucia@Ejemplo.Invalid " }, deps);

    const clave = FORMA_DEL_ENLACE.exec(creada.enlace)?.[1];
    expect(clave).toBeDefined();
    expect({ altas: await contar("altas"), clientas: await contar("clientas"), sitios: await contar("sitios") }).toEqual({
      altas: antes.altas + 1,
      clientas: antes.clientas + 1,
      sitios: antes.sitios + 1,
    });
    const alta = await leerAlta(creada.altaId);
    expect(alta).toMatchObject({ origen: "axs", plan: "generico", estado: "vistaPrevia", correo: "lucia@ejemplo.invalid", creadaPor: dueno.id, referencia: creada.referencia });
    // Sin vencimiento: la de Axs no vence sola (sección 6).
    expect(alta.venceEl ?? null).toBeNull();
    expect(await payload.findByID({ collection: "clientas", id: alta.clienta as number, depth: 0, overrideAccess: true })).toMatchObject({ enAlta: true, nombre: "Casa Lucía" });
    // El enlace abre la vista previa, y la clave no está guardada en ningún lado: solo su huella.
    expect((await altaPorClave(await sinSesion(), clave!, deps.reloj.ahora()))?.id).toBe(creada.altaId);
    expect(JSON.stringify(await filaDelAlta(creada.altaId))).not.toContain(clave!);
    const porRest = await pedir("GET", `/api/altas/${creada.altaId}`, { como: dueno });
    expect(JSON.stringify(await porRest.json())).not.toContain(clave!);
  });

  it("por la ruta responde el enlace una sola vez, y sus datos se juzgan con los mensajes del formulario", async () => {
    const respuesta = await accion(dueno, "nueva", null, DATOS_DE_UNA_NUEVA);
    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as { ok: boolean; enlace: string; altaId: number };
    expect(cuerpo.ok).toBe(true);
    expect(cuerpo.enlace).toMatch(FORMA_DEL_ENLACE);
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");

    const antes = await contar("altas");
    const corto = await accion(dueno, "nueva", null, { ...DATOS_DE_UNA_NUEVA, nombre: "L" });
    expect(corto.status).toBe(400);
    expect(await corto.json()).toEqual({ error: "Escribí tu nombre, de 2 a 30 letras." });
    const sinColores = await accion(dueno, "nueva", null, { ...DATOS_DE_UNA_NUEVA, colores: ["rosa", "verde", "celeste", "azul"] });
    expect(await sinColores.json()).toEqual({ error: "Elegí hasta tres colores." });
    const sinRubro = await accion(dueno, "nueva", null, { ...DATOS_DE_UNA_NUEVA, rubro: "restaurantes" });
    expect(await sinRubro.json()).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    const malCorreo = await accion(dueno, "nueva", null, { ...DATOS_DE_UNA_NUEVA, correo: "no es un correo" });
    expect(await malCorreo.json()).toEqual({ error: "Ese correo no parece válido. Revisalo." });
    expect(await contar("altas")).toBe(antes);
  });

  it("sin la dirección del sitio de Axs no se crea nada: el enlace no se podría armar y la clave no se vuelve a ver", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const antes = { altas: await contar("altas"), clientas: await contar("clientas") };
    await expect(nuevaAltaDeAxs(await peticionDe(dueno), DATOS_DE_UNA_NUEVA, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect({ altas: await contar("altas"), clientas: await contar("clientas") }).toEqual(antes);
  });

  it("sin altas.administrar no se crea nada y responde 403", async () => {
    const soloVe = await personaConPermisos(["altas.ver"]);
    const antes = { altas: await contar("altas"), clientas: await contar("clientas"), sitios: await contar("sitios") };
    expect((await accion(soloVe, "nueva", null, DATOS_DE_UNA_NUEVA)).status).toBe(403);
    expect({ altas: await contar("altas"), clientas: await contar("clientas"), sitios: await contar("sitios") }).toEqual(antes);
  });
});

/* ----------------------------------------------------------------------------- las acciones de la ficha */

describe("las acciones sobre una vista previa", () => {
  it("enlace nuevo invalida el anterior", async () => {
    const alta = await altaNueva(deps, payload, { origen: "sola" });
    const antes = alta.clave;

    const { enlace } = await enlaceNuevo(await peticionDe(dueno), alta.altaId, undefined, deps);

    const nueva = FORMA_DEL_ENLACE.exec(enlace)?.[1];
    expect(nueva).toBeDefined();
    expect(nueva).not.toBe(antes);
    const ahora = deps.reloj.ahora();
    expect(await altaPorClave(await sinSesion(), antes, ahora)).toBeNull();
    expect((await altaPorClave(await sinSesion(), nueva!, ahora))?.id).toBe(alta.altaId);
  });

  it("extender suma diasDeLaVistaPrevia", async () => {
    const alta = await altaNueva(deps, payload, { origen: "sola" });
    const antes = new Date((await leerAlta(alta.altaId)).venceEl as string).getTime();

    await extender(await peticionDe(dueno), alta.altaId, undefined, deps);

    expect(new Date((await leerAlta(alta.altaId)).venceEl as string).getTime()).toBe(antes + 7 * MS_DE_UN_DIA);
  });

  it("extender una que ya pasó su plazo cuenta los días desde ahora, y una de Axs, que no vence, no tiene qué extender", async () => {
    const vencida = await altaNueva(deps, payload, { origen: "sola" });
    deps.reloj.fijarEn("2027-03-20T12:00:00-03:00");
    await extender(await peticionDe(dueno), vencida.altaId, undefined, deps);
    expect(new Date((await leerAlta(vencida.altaId)).venceEl as string).getTime()).toBe(deps.reloj.ahora().getTime() + 7 * MS_DE_UN_DIA);

    const deAxs = await altaDeAxs();
    await expect(extender(await peticionDe(dueno), deAxs.altaId, undefined, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect((await leerAlta(deAxs.altaId)).venceEl ?? null).toBeNull();
  });

  it("mandar el enlace manda enlaceDeAlta, con el enlace vigente, al correo del alta", async () => {
    const alta = await altaDeAxs();

    await mandarEnlace(await peticionDe(dueno), alta.altaId, undefined, deps);

    const mensajes = deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo);
    expect(mensajes).toHaveLength(1);
    expect(mensajes[0]!.asunto).toContain("Tu vista previa de");
    const enlace = /https:\/\/axs\.ejemplo\.invalid\/alta\/abrir\/[A-Za-z0-9_-]{43}/.exec(mensajes[0]!.texto)?.[0];
    expect(enlace).toBeDefined();
    // Sin una clave a la vista, el correo trae una nueva: la que armó el alta ya no vale, la del correo sí. No vence: lo dice el texto.
    const ahora = deps.reloj.ahora();
    expect(await altaPorClave(await sinSesion(), alta.clave, ahora)).toBeNull();
    expect((await altaPorClave(await sinSesion(), FORMA_DEL_ENLACE.exec(enlace!)![1]!, ahora))?.id).toBe(alta.altaId);
    expect(mensajes[0]!.texto).toContain(TEXTO_DE_UN_ENLACE_QUE_NO_VENCE);
    expect((await leerAlta(alta.altaId)).historial?.at(-1)?.porque).toBeTruthy();
  });

  it("mandar el enlace que se acaba de ver (con su clave) no cambia la clave, y una clave que no es la del alta se rechaza", async () => {
    const alta = await altaDeAxs();

    await mandarEnlace(await peticionDe(dueno), alta.altaId, { clave: alta.clave }, deps);

    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo)[0]!.texto).toContain(`${SITIO_DE_AXS}/alta/abrir/${alta.clave}`);
    expect((await altaPorClave(await sinSesion(), alta.clave, deps.reloj.ahora()))?.id).toBe(alta.altaId);

    const otraClave = "A".repeat(43);
    const antes = deps.correo.enviados.length;
    await expect(mandarEnlace(await peticionDe(dueno), alta.altaId, { clave: otraClave }, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect(deps.correo.enviados).toHaveLength(antes);
  });

  it("por la ruta, la clave del enlace viaja solo en la cabecera X-Clave-Del-Alta: en el cuerpo se rechaza y no se manda nada", async () => {
    const alta = await altaDeAxs();
    const mandados = deps.correo.enviados.length;
    const antes = await fotoDelEstado(alta.altaId);

    const enElCuerpo = await accion(dueno, alta.altaId, "mandar-enlace", { clave: alta.clave });
    expect(enElCuerpo.status).toBe(400);
    expect(deps.correo.enviados).toHaveLength(mandados);
    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);

    const enLaCabecera = await pedir("POST", `/api/altas/panel/${alta.altaId}/mandar-enlace`, {
      como: dueno,
      json: {},
      cabeceras: { ...desdeUnaDireccionNueva(), [CABECERA_DE_LA_CLAVE_DEL_ALTA]: alta.clave },
    });
    expect(enLaCabecera.status).toBe(200);
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo)[0]!.texto).toContain(`${SITIO_DE_AXS}/alta/abrir/${alta.clave}`);
    // Es el mismo enlace: la clave sigue valiendo.
    expect((await altaPorClave(await sinSesion(), alta.clave, deps.reloj.ahora()))?.id).toBe(alta.altaId);

    const otra = await pedir("POST", `/api/altas/panel/${alta.altaId}/mandar-enlace`, {
      como: dueno,
      json: {},
      cabeceras: { ...desdeUnaDireccionNueva(), [CABECERA_DE_LA_CLAVE_DEL_ALTA]: "B".repeat(43) },
    });
    expect(otra.status).toBe(400);
  });

  it("mandar el enlace de un alta sin correo se rechaza con su mensaje", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs" });
    await expect(mandarEnlace(await peticionDe(dueno), alta.altaId, undefined, deps)).rejects.toThrow("Esta alta no tiene correo");
    expect(deps.correo.enviados).toHaveLength(0);
  });

  it("una acción sobre un alta que ya no es una vista previa (pagada, vencida) se rechaza y no cambia nada", async () => {
    const pagada = await altaConAccesos();
    const antes = await fotoDelEstado(pagada.altaId);
    await expect(enlaceNuevo(await peticionDe(dueno), pagada.altaId, undefined, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(extender(await peticionDe(dueno), pagada.altaId, undefined, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(mandarEnlace(await peticionDe(dueno), pagada.altaId, undefined, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect(await fotoDelEstado(pagada.altaId)).toEqual(antes);
  });
});

describe("«Descartar»", () => {
  it("descartar hace lo mismo que vencer y no toca una pagada", async () => {
    const sinPagar = await altaNueva(deps, payload, { origen: "sola" });
    const clientaDeOtra = await altaNueva(deps, payload, { origen: "sola" });

    const resultado = await descartar(await peticionDe(dueno), sinPagar.altaId, undefined, deps);

    expect(resultado.resultado).toBe("descartada");
    expect(await existe("clientas", sinPagar.clientaId)).toBe(false);
    expect(await existe("sitios", sinPagar.sitioId)).toBe(false);
    expect(await leerAlta(sinPagar.altaId)).toMatchObject({ estado: "descartada", nombre: null, marca: null, sitio: null, clienta: null });
    expect(await existe("clientas", clientaDeOtra.clientaId)).toBe(true);

    // Una pagada: el pago ya entró. No se borra nada, ni el cliente ni su Titular.
    const pagada = await altaConAccesos();
    const antes = await fotoDelEstado(pagada.altaId);
    await expect(descartar(await peticionDe(dueno), pagada.altaId, undefined, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect(await fotoDelEstado(pagada.altaId)).toEqual(antes);
    expect(await existe("clientas", pagada.clientaId)).toBe(true);
    expect(await existe("usuarios", pagada.personaId)).toBe(true);
    expect((await leerAlta(pagada.altaId)).estado).toBe("pagada");
  });

  it("descartar un alta tocada por Axs la descarta (lo que la limpieza no hace, D50)", async () => {
    const alta = await altaDeAxs();
    await crearCortesia({ id: alta.clientaId });

    expect((await descartar(await peticionDe(dueno), alta.altaId, undefined, deps)).resultado).toBe("descartada");

    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "descartada", clienta: null });
    expect(await existe("clientas", alta.clientaId)).toBe(false);
  });

  it("descartar con una persona del cliente sin clientas.borrar da 403 y no cambia nada", async () => {
    const alta = await altaDeAxs();
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
    await crearDuena(clienta);
    const sinBorrar = await administraAltas();
    const antes = await fotoDelEstado(alta.altaId);

    const respuesta = await accion(sinBorrar, alta.altaId, "descartar");

    expect(respuesta.status).toBe(403);
    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    // Con el permiso de borrar clientes, sí.
    const conBorrar = await personaConPermisos(["altas.ver", "altas.administrar", "clientas.borrar"]);
    expect((await accion(conBorrar, alta.altaId, "descartar")).status).toBe(200);
    expect(await existe("clientas", alta.clientaId)).toBe(false);
  });

  it("descartar con una suscripción del cliente sin clientas.borrar da 403, y sin nada adentro alcanza con altas.administrar", async () => {
    const conCortesia = await altaDeAxs();
    await crearCortesia({ id: conCortesia.clientaId });
    const vacia = await altaDeAxs();
    const sinBorrar = await administraAltas();
    const antes = await fotoDelEstado(conCortesia.altaId);

    expect((await accion(sinBorrar, conCortesia.altaId, "descartar")).status).toBe(403);
    expect(await fotoDelEstado(conCortesia.altaId)).toEqual(antes);

    expect((await accion(sinBorrar, vacia.altaId, "descartar")).status).toBe(200);
    expect(await leerAlta(vacia.altaId)).toMatchObject({ estado: "descartada" });
  });

  it("descartar con una transferencia informada responde su mensaje y no borra nada", async () => {
    const alta = await altaPagandoPorTransferencia();
    const suscripciones = await payload.find({ collection: "suscripciones", where: { clienta: { equals: alta.clientaId } }, depth: 0, overrideAccess: true, pagination: false });
    const cobros = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripciones.docs[0]!.id } }, depth: 0, overrideAccess: true, pagination: false });
    await informarTransferencia(await peticionDeSistema(), cobros.docs[0]!.id, "Desde el Banco de Formosa a las 10", deps);

    const respuesta = await accion(dueno, alta.altaId, "descartar");

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA });
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("pagando");
  });

  it("una consulta se descarta sin cliente que borrar, y «Marcar como contactada» la pasa a contactada", async () => {
    const consulta = await consultaNueva();
    const otra = await consultaNueva();

    await marcarConsulta(await peticionDe(dueno), consulta, undefined, deps);
    expect(await leerAlta(consulta)).toMatchObject({ estado: "contactada" });
    // Ya contactada: no vuelve a marcarse.
    await expect(marcarConsulta(await peticionDe(dueno), consulta, undefined, deps)).rejects.toBeInstanceOf(ReglaIncumplida);

    expect((await descartar(await peticionDe(dueno), consulta, undefined, deps)).resultado).toBe("descartada");
    expect((await descartar(await peticionDe(dueno), otra, undefined, deps)).resultado).toBe("descartada");
    expect(await leerAlta(otra)).toMatchObject({ estado: "descartada" });
  });
});

/** Una consulta del plan a medida, guardada como la guardan las rutas. */
async function consultaNueva(): Promise<number> {
  const huella = `huella-de-la-consulta-${correoNuevo()}`;
  const guardada = await guardarConsulta(
    await peticionDeSistema(),
    { plan: "aMedida", nombre: "Marta", correo: correoNuevo(), mensaje: "Quiero un sitio con mi propio diseño." },
    huella,
    null,
    deps.reloj.ahora(),
  );
  return guardada.altaId;
}

/* --------------------------------------------------------------------------- las cuentas (D53, Foco 11) */

describe("las acciones que tocan una cuenta (D53)", () => {
  it("«Reenviar accesos» cambia la provisoria, manda el correo y no cuenta como un reintento del sistema", async () => {
    const alta = await altaConAccesos();
    const correos = () => deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo).length;
    expect(correos()).toBe(1);
    // El sistema ya no reintentaría más (llegó al tope): una persona del panel sí puede.
    await escribirAlta(alta.altaId, { accesos: { intentos: INTENTOS_DE_ACCESOS_MAXIMOS, envio: "enviado", persona: alta.personaId, entregadosEn: deps.reloj.ahora().toISOString() } });

    await reenviarAccesos(await peticionDe(dueno), alta.altaId, undefined, deps);

    expect(correos()).toBe(2);
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "enviado", intentos: INTENTOS_DE_ACCESOS_MAXIMOS + 1 });
  });

  it("reenviar a quien ya eligió su contraseña responde su mensaje y no cambia nada", async () => {
    const alta = await altaConAccesos();
    await hacerQueElijaSuClave(alta.personaId);
    const antes = await fotoDelEstado(alta.altaId);
    const mandados = deps.correo.enviados.length;

    const respuesta = await accion(dueno, alta.altaId, "reenviar-accesos");

    expect(respuesta.status).toBe(403);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UNA_PERSONA_QUE_YA_ELIGIO_SU_CLAVE });
    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
    expect(deps.correo.enviados).toHaveLength(mandados);
  });

  it("reenviar sin personas.editar, o sin poder administrar a la persona, da 403 y no cambia nada", async () => {
    const alta = await altaConAccesos();
    const sinEditar = await administraAltas();
    // `personas.editar` sin los permisos de la Titular: no puede administrarla (regla 7).
    const sinPoder = await personaConPermisos(["altas.ver", "altas.administrar", "personas.editar"]);
    const antes = await fotoDelEstado(alta.altaId);
    const mandados = deps.correo.enviados.length;

    expect((await accion(sinEditar, alta.altaId, "reenviar-accesos")).status).toBe(403);
    expect((await accion(sinPoder, alta.altaId, "reenviar-accesos")).status).toBe(403);

    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
    expect(deps.correo.enviados).toHaveLength(mandados);
    expect((await accion(dueno, alta.altaId, "reenviar-accesos")).status).toBe(200);
  });

  it("cambiar el correo antes de entregar cambia solo el del alta", async () => {
    const alta = await altaDeAxs();
    const sinEditar = await administraAltas();

    const respuesta = await accion(sinEditar, alta.altaId, "cambiar-correo", { correo: "  Otro@Ejemplo.Invalid " });

    expect(respuesta.status).toBe(200);
    expect((await leerAlta(alta.altaId)).correo).toBe("otro@ejemplo.invalid");
    expect((await leerAlta(alta.altaId)).historial?.at(-1)).toMatchObject({ de: "vistaPrevia", a: "vistaPrevia" });
  });

  it("cambiar el correo después de entregar sin personas.editar da 403 y no cambia nada", async () => {
    const alta = await altaConAccesos();
    const sinEditar = await administraAltas();
    const antes = await fotoDelEstado(alta.altaId);
    const cambiosAntes = (await payload.db.count({ collection: "cambios-de-acceso" })).totalDocs;

    const respuesta = await accion(sinEditar, alta.altaId, "cambiar-correo", { correo: "otro@ejemplo.invalid" });

    expect(respuesta.status).toBe(403);
    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
    expect((await accesosDe(alta.personaId)).email).toBe(alta.correo);
    expect((await payload.db.count({ collection: "cambios-de-acceso" })).totalDocs).toBe(cambiosAntes);
  });

  it("con personas.editar cambia el de la persona y deja su entrada correoDePersona en cambios-de-acceso con su frase", async () => {
    const alta = await altaConAccesos();
    const nuevo = `nuevo-${correoNuevo()}`;

    const respuesta = await accion(dueno, alta.altaId, "cambiar-correo", { correo: nuevo });

    expect(respuesta.status).toBe(200);
    expect((await accesosDe(alta.personaId)).email).toBe(nuevo);
    expect((await leerAlta(alta.altaId)).correo).toBe(nuevo);
    const { docs } = await payload.find({ collection: "cambios-de-acceso", where: { accion: { equals: "correoDePersona" } }, sort: "-id", limit: 1, depth: 0, overrideAccess: true });
    // La entrada atribuye el cambio a quien lo hizo, no al sistema.
    expect(docs[0]).toMatchObject({ accion: "correoDePersona", persona: alta.personaId, autor: dueno.id, porSistema: false, correoDelAutor: dueno.email });
    const frases = (await ultimosCambios(await peticionDe(dueno), 5)).map((cambio) => cambio.frase);
    expect(frases[0]).toBe(`${dueno.email} cambió el correo de Ana`);
  });

  it("cambiar el correo de un alta pagada cuyo correo ya tenía una cuenta entrega los accesos al correo nuevo", async () => {
    const conCuenta = await altaConAccesos();
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: conCuenta.correo });
    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("correoEnUso");
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "correoEnUso" });
    const nuevo = `nuevo-${correoNuevo()}`;

    // Otro correo que también es de una cuenta no sirve, y no cambia nada.
    const antes = await fotoDelEstado(alta.altaId);
    await expect(cambiarCorreo(await peticionDe(dueno), alta.altaId, { correo: conCuenta.correo }, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);

    await cambiarCorreo(await peticionDe(dueno), alta.altaId, { correo: nuevo }, deps);

    const guardada = await leerAlta(alta.altaId);
    expect(guardada).toMatchObject({ estado: "pagada", correo: nuevo, accesos: { envio: "enviado" } });
    expect(guardada.accesos?.persona).toBeTruthy();
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === nuevo)).toHaveLength(1);
    // La cuenta que ya existía no se tocó.
    expect((await accesosDe(conCuenta.personaId)).email).toBe(conCuenta.correo);
  });

  it("cambiar el correo por el de otra cuenta se rechaza y no cambia nada", async () => {
    const alta = await altaConAccesos();
    const otra = await altaConAccesos();
    const antes = await fotoDelEstado(alta.altaId);

    await expect(cambiarCorreo(await peticionDe(dueno), alta.altaId, { correo: otra.correo }, deps)).rejects.toBeInstanceOf(ReglaIncumplida);

    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
    expect((await accesosDe(alta.personaId)).email).toBe(alta.correo);
  });

  it("un correo que no es un correo se rechaza con el mensaje del formulario", async () => {
    const alta = await altaDeAxs();
    const respuesta = await accion(dueno, alta.altaId, "cambiar-correo", { correo: "no es un correo" });
    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: "Ese correo no parece válido. Revisalo." });
  });
});

/* ---------------------------------------------------------------------- las guardas del panel (D64, D53) */

describe("las acciones del panel y la limpieza (D64)", () => {
  it("extender un alta con venciendoDesde responde su mensaje y no cambia nada", async () => {
    const alta = await altaNueva(deps, payload, { origen: "sola", correo: correoNuevo() });
    await escribirAlta(alta.altaId, { venciendoDesde: deps.reloj.ahora().toISOString() });
    const antes = await fotoDelEstado(alta.altaId);

    const respuesta = await accion(dueno, alta.altaId, "extender");

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO });
    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
  });

  it("enlace nuevo, cambiar el correo y mandar el enlace con venciendoDesde responden lo mismo y no cambian nada", async () => {
    const alta = await altaNueva(deps, payload, { origen: "sola", correo: correoNuevo() });
    await escribirAlta(alta.altaId, { venciendoDesde: deps.reloj.ahora().toISOString() });
    const antes = await fotoDelEstado(alta.altaId);

    for (const [nombre, json] of [["enlace-nuevo", {}], ["cambiar-correo", { correo: "otro@ejemplo.invalid" }], ["mandar-enlace", {}]] as const) {
      const respuesta = await accion(dueno, alta.altaId, nombre, json);
      expect([nombre, respuesta.status, await respuesta.json()]).toEqual([nombre, 400, { error: MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO }]);
    }

    expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
    expect(deps.correo.enviados).toHaveLength(0);
    // El alta que la limpieza está venciendo responde como vencida: la clave no sirve más, pero el panel tampoco la rota.
    expect((await filaDelAlta(alta.altaId))["huellaDeLaClave"]).toBeTruthy();
  });

  it("el estado se vuelve a leer dentro del candado: una limpieza que empezó después de abrir la ficha gana", async () => {
    const alta = await altaNueva(deps, payload, { origen: "sola" });
    const req = await peticionDe(dueno);
    // El panel decide con la ficha de hace un momento; entre tanto la limpieza escribe su marca.
    await escribirAlta(alta.altaId, { venciendoDesde: deps.reloj.ahora().toISOString() });
    await expect(extender(req, alta.altaId, undefined, deps)).rejects.toThrow(MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO);
    await expect(enlaceNuevo(req, alta.altaId, undefined, deps)).rejects.toThrow(MENSAJE_DE_UNA_VISTA_PREVIA_QUE_SE_ESTA_VENCIENDO);
  });
});

/* ------------------------------------------------------------------------- permisos y atribución */

describe("quién puede y quién queda anotado", () => {
  const ACCIONES: ReadonlyArray<{ nombre: string; json: unknown; prepara: () => Promise<{ altaId: number }> }> = [
    { nombre: "enlace-nuevo", json: {}, prepara: () => altaDeAxs() },
    { nombre: "extender", json: {}, prepara: () => altaNueva(deps, payload, { origen: "sola" }) },
    { nombre: "descartar", json: {}, prepara: () => altaDeAxs() },
    { nombre: "cambiar-correo", json: { correo: "nuevo@ejemplo.invalid" }, prepara: () => altaDeAxs() },
    { nombre: "mandar-enlace", json: {}, prepara: () => altaDeAxs() },
    { nombre: "reenviar-accesos", json: {}, prepara: () => altaConAccesos() },
    { nombre: "marcar-consulta", json: {}, prepara: async () => ({ altaId: await consultaNueva() }) },
  ];

  it("cada acción sin altas.administrar da 403 sin cambiar nada", async () => {
    const soloVe = await personaConPermisos(["altas.ver", "personas.editar", "clientas.borrar"]);
    for (const { nombre, json, prepara } of ACCIONES) {
      const alta = await prepara();
      const antes = await fotoDelEstado(alta.altaId);
      const mandados = deps.correo.enviados.length;

      const respuesta = await accion(soloVe, alta.altaId, nombre, json);

      expect([nombre, respuesta.status]).toEqual([nombre, 403]);
      expect(await fotoDelEstado(alta.altaId)).toEqual(antes);
      expect(deps.correo.enviados).toHaveLength(mandados);
    }
  });

  it("cada acción sin sesión da 401, y una que no existe o con un id que no es un número, no encontrada", async () => {
    const alta = await altaDeAxs();
    const sinSesionRespuesta = await pedir("POST", `/api/altas/panel/${alta.altaId}/extender`, { json: {}, cabeceras: desdeUnaDireccionNueva() });
    expect(sinSesionRespuesta.status).toBe(401);
    expect((await accion(dueno, alta.altaId, "no-existe")).status).toBe(404);
    expect((await accion(dueno, 999999, "extender")).status).toBe(404);
    const idMalo = await pedir("POST", "/api/altas/panel/abc/extender", { como: dueno, json: {}, cabeceras: desdeUnaDireccionNueva() });
    expect(idMalo.status).toBe(404);
  });

  it("cada acción deja su entrada en el historial con quién", async () => {
    for (const { nombre, json, prepara } of ACCIONES) {
      const alta = await prepara();

      const respuesta = await accion(dueno, alta.altaId, nombre, json);

      expect([nombre, respuesta.status]).toEqual([nombre, 200]);
      const entrada = (await leerAlta(alta.altaId)).historial?.at(-1);
      expect([nombre, entrada?.quien]).toEqual([nombre, `persona del panel (${dueno.id})`]);
    }
  });

  it("las acciones no dejan datos personales en el historial: ni el correo, ni la clave", async () => {
    const alta = await altaConAccesos();
    await accion(dueno, alta.altaId, "reenviar-accesos");
    await accion(dueno, alta.altaId, "cambiar-correo", { correo: `otro-${alta.correo}` });
    const historial = JSON.stringify((await leerAlta(alta.altaId)).historial);
    expect(historial).not.toContain(alta.correo);
    expect(historial).not.toContain("@");
  });
});

/* ------------------------------------------------------------------------------ la lista y el embudo */

describe("la lista de altas", () => {
  it("el embudo cuenta los últimos 30 días", async () => {
    const ahora = deps.reloj.ahora();
    const antes = await embudo(await peticionDe(dueno), ahora);
    // Tres de hoy (una pagada, una vencida), y una de hace 40 días (pagada) que ya no cuenta.
    const reciente = await altaNueva(deps, payload, { origen: "sola" });
    const pagada = await altaNueva(deps, payload, { origen: "sola" });
    const vencida = await altaNueva(deps, payload, { origen: "sola" });
    await escribirAlta(pagada.altaId, { estado: "pagada" });
    await escribirAlta(vencida.altaId, { estado: "vencida" });
    const vieja = await altaNueva({ reloj: relojFijo("2027-01-29T12:00:00-03:00") }, payload, { origen: "sola" });
    await escribirAlta(vieja.altaId, { estado: "pagada" });
    // Una consulta no es una vista previa: no entra en el embudo.
    await consultaNueva();
    void reciente;

    const despues = await embudo(await peticionDe(dueno), ahora);

    expect(despues).toEqual({ creadas: antes.creadas + 3, pagadas: antes.pagadas + 1, vencidas: antes.vencidas + 1 });
  });

  it("las pagadas con pendiente de más de 10 minutos, fallido o correoEnUso van primero (D44)", async () => {
    const ahora = new Date();
    const hace = (minutos: number): string => new Date(ahora.getTime() - minutos * MS_DE_UN_MINUTO).toISOString();
    const pagada = async (accesos: Record<string, unknown>): Promise<number> => {
      const alta = await altaNueva(deps, payload, { origen: "axs", correo: correoNuevo() });
      await escribirAlta(alta.altaId, { estado: "pagada", accesos });
      return alta.altaId;
    };
    // Las que piden atención son las más viejas y las demás, las más nuevas: sin el orden de la lista, las nuevas irían primero.
    const colgada = await pagada({ envio: "pendiente", entregadosEn: hace(30), intentos: 1 });
    const fallida = await pagada({ envio: "fallido", entregadosEn: hace(60), intentos: 1 });
    const enUso = await pagada({ envio: "correoEnUso", intentos: 1 });
    const enviada = await pagada({ envio: "enviado", entregadosEn: hace(120), intentos: 1 });
    const reciente = await pagada({ envio: "pendiente", entregadosEn: hace(2), intentos: 1 });

    const lista = await listaDeAltas(await peticionDe(dueno), "pagadas", ahora);

    const ids = lista.filas.map((fila) => fila.id);
    // Todo lo que pide atención va antes que todo lo que no (hay más altas en la base que las de este test).
    const primeraSinAtencion = lista.filas.findIndex((fila) => !fila.necesitaAtencion);
    expect(lista.filas.slice(primeraSinAtencion).some((fila) => fila.necesitaAtencion)).toBe(false);
    const conAtencion = new Set(lista.filas.filter((fila) => fila.necesitaAtencion).map((fila) => fila.id));
    expect([colgada, fallida, enUso].every((id) => conAtencion.has(id))).toBe(true);
    expect([reciente, enviada].some((id) => conAtencion.has(id))).toBe(false);
    for (const id of [colgada, fallida, enUso]) for (const otra of [reciente, enviada]) expect(ids.indexOf(id)).toBeLessThan(ids.indexOf(otra));
    expect(lista.filas.find((fila) => fila.id === colgada)?.atencion).toBe("pendiente");
    expect(lista.filas.find((fila) => fila.id === fallida)?.atencion).toBe("fallido");
    expect(lista.filas.find((fila) => fila.id === enUso)?.atencion).toBe("correoEnUso");
  });

  it("cada pestaña trae lo suyo: las vistas previas sin pagar, las pagadas y las consultas", async () => {
    const viva = await altaNueva(deps, payload, { origen: "sola" });
    const pagando = await altaNueva(deps, payload, { origen: "sola" });
    await escribirAlta(pagando.altaId, { estado: "pagando" });
    const pagada = await altaNueva(deps, payload, { origen: "axs", correo: correoNuevo() });
    await escribirAlta(pagada.altaId, { estado: "pagada", accesos: { envio: "enviado", entregadosEn: new Date().toISOString(), intentos: 1 } });
    const consulta = await consultaNueva();
    const req = await peticionDe(dueno);
    const ahora = new Date();

    const vistas = (await listaDeAltas(req, "vistasPrevias", ahora)).filas.map((fila) => fila.id);
    const pagadas = (await listaDeAltas(req, "pagadas", ahora)).filas.map((fila) => fila.id);
    const consultas = (await listaDeAltas(req, "consultas", ahora)).filas.map((fila) => fila.id);

    expect(vistas).toEqual(expect.arrayContaining([viva.altaId, pagando.altaId]));
    expect(vistas).not.toEqual(expect.arrayContaining([pagada.altaId]));
    expect(vistas).not.toContain(consulta);
    expect(pagadas).toContain(pagada.altaId);
    expect(pagadas).not.toContain(viva.altaId);
    expect(consultas).toContain(consulta);
    expect(consultas).not.toContain(viva.altaId);
  });

  it("sin altas.ver la lista viene vacía, no con un error", async () => {
    const sinPermiso = await personaConPermisos(["clientas.ver"]);
    const lista = await listaDeAltas(await peticionDe(sinPermiso), "vistasPrevias", new Date());
    expect(lista.filas).toEqual([]);
  });

  it("la ficha trae el historial, los enlaces al cliente y al sitio, y lo que el estado deja hacer", async () => {
    const alta = await altaConAccesos();
    const ficha = await fichaDelAlta(await peticionDe(dueno), alta.altaId, new Date());
    expect(ficha).toMatchObject({ id: alta.altaId, estado: "pagada", origen: "axs", correo: alta.correo, clienta: { id: alta.clientaId }, sitio: { id: alta.sitioId } });
    expect(ficha!.acciones).toMatchObject({ reenviarAccesos: true, enlaceNuevo: false, extender: false, descartar: true, cambiarCorreo: true });
    expect(ficha!.historial[0]).toMatchObject({ a: "pagada" });
  });
});

/* ----------------------------------------------------------------------------- el resto del panel */

describe("el resto del panel", () => {
  it("un cliente enAlta no aparece en Clientes ni en Sin suscripción", async () => {
    const alta = await altaDeAxs();
    const testigo = await crearClienta({ sinSuscripcion: true });
    const req = await peticionDe(dueno);

    const lista = await clientasDeLaLista(req);
    const sinSuscripcion = await clientesSinSuscripcion(req);

    // El testigo, un cliente cualquiera sin suscripción, sí aparece: lo que se esconde es el que todavía está en alta.
    expect(lista.map((clienta) => clienta.id)).toContain(testigo.id);
    expect(lista.map((clienta) => clienta.id)).not.toContain(alta.clientaId);
    expect(sinSuscripcion.map((clienta) => clienta.id)).toContain(testigo.id);
    expect(sinSuscripcion.map((clienta) => clienta.id)).not.toContain(alta.clientaId);
  });

  it("«Altas» está en el menú de Axs para quien tiene altas.ver, y no para quien no", async () => {
    const soloVe = await personaConPermisos(["altas.ver"]);
    const sinPermiso = await personaConPermisos(["clientas.ver"]);

    const delMenu = async (usuario: UsuarioDeTest) => (await datosDelMenu(await peticionDe(usuario))).items.find((item) => item.id === "altas");

    expect(await delMenu(soloVe)).toMatchObject({ etiqueta: "Altas", icono: "user-plus", ruta: "/admin/altas" });
    expect(await delMenu(dueno)).toBeDefined();
    expect(await delMenu(sinPermiso)).toBeUndefined();
  });

  it("las tres vistas están en la configuración, «Nueva alta» antes que la ficha, y en el mapa de importaciones", () => {
    const vistas = Object.values(payload.config.admin.components.views as Record<string, { Component?: unknown; path?: unknown }>);
    const componentes = vistas.map((vista) => vista.Component);
    const esperadas = [
      ["/src/panel/vistas/Altas#Altas", "/altas"],
      ["/src/panel/vistas/NuevaAlta#NuevaAlta", "/altas/nueva"],
      ["/src/panel/vistas/FichaDelAlta#FichaDelAlta", "/altas/:id"],
    ] as const;
    for (const [componente, ruta] of esperadas) expect(vistas.find((vista) => vista.Component === componente)?.path).toBe(ruta);
    expect(componentes.indexOf(esperadas[1][0])).toBeLessThan(componentes.indexOf(esperadas[2][0]));

    const mapa = readFileSync(path.resolve(import.meta.dirname, "../../../src/app/(payload)/admin/importMap.js"), "utf8");
    for (const [componente] of esperadas) expect(mapa).toContain(`"${componente}"`);
  });
});
