import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "@payloadcms/db-postgres";
import { NextRequest } from "next/server";
import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CABECERA_DE_LA_CLAVE_DEL_ALTA,
  CABECERA_DE_LA_SOLUCION_DEL_ALTA,
  CABECERA_DEL_DESAFIO_DEL_ALTA,
  CABECERA_DEL_TOKEN_DEL_ALTA,
  bitsEnCeroAlComienzo,
  resolverDesafio,
  textoDeLaPrueba,
} from "@axs/cms-client/claves";
import * as rutaActual from "@/app/api/altas/actual/route";
import * as rutaPaleta from "@/app/api/altas/actual/paleta/route";
import { emitirDesafio } from "@/altas/dominio/desafio";
import { claveDelToken, firmarTokenDelAlta, leerTokenDelAlta } from "@/altas/dominio/tokenDeVista";
import { crearAlta, huellaDeLaClave } from "@/altas/servicios/crearAlta";
import type { DatosDelAlta, OrigenDelAlta } from "@/altas/servicios/crearAlta";
import { conElAlta } from "@/altas/servicios/vistaPrevia";
import { leerVistaPreviaDelAlta } from "@/secciones/vistaPrevia/leerBorrador";
import { MENSAJE_DEL_ENLACE_QUE_NO_VALE, MENSAJE_DEL_PEDIDO_NO_VALIDO, MENSAJE_DEL_RECHAZO_ANTI_BOTS, MENSAJE_DE_LA_PALETA_DE_OTRO_MOLDE } from "@/altas/textos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { conCandado } from "@/cobros/servicios/candado";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearFilaDeAlta, obtenerPayloadDeTest, peticionDeSistema, ultimaVersionDe } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * La vista previa del alta en el CMS (tarea 8 del proyecto del alta con vista previa; secciones 8, 9 y 15 del diseño; D46, D49, D54, D59,
 * D60, D64, D69 y D72): `GET /api/altas/actual` (el resumen), `POST /api/altas/actual/paleta` y `GET /api/altas/vista-previa` (el
 * borrador que dibuja la aplicación genérica), por las rutas reales, sin servidor. Es lo que ve alguien sin cuenta: lo primero que se
 * prueba es lo que **no** sale (Foco 1).
 *
 * Los datos salen de `crearAlta` (D76), con el reloj de los cobros, así `createdAt` y `venceEl` son los del reloj del test. Las altas
 * vencidas y pagadas se arman escribiendo como sistema en `altas`, sin las tareas 10 a 12 (D59). Los desafíos se emiten con pocos bits
 * (`BITS_DE_PRUEBA`): lo que se prueba es qué hace el resumen con cada prueba, no cuánto tarda en resolverse.
 */

vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
const BITS_DE_PRUEBA = 4;
const NO_VALE = { error: MENSAJE_DEL_ENLACE_QUE_NO_VALE };

const PARAMETROS_INICIALES = {
  altaSolaAbierta: true,
  rubrosAbiertos: ["marcaPersonal", "perfumes"],
  diasDeLaVistaPrevia: 7,
  horasDeUnaVistaPreviaNoReabierta: 24,
  vistasPreviasAbiertasMaximas: 300,
};

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(async () => {
  // La vista se dibuja en la aplicación genérica del cliente, en su subdominio local.
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  await payload.updateGlobal({ slug: "parametros", data: { altas: PARAMETROS_INICIALES } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function marcaNueva(): string {
  contador += 1;
  return `Vista de Prueba ${contador}`;
}

/** Un desafío firmado por el servidor `hace` milisegundos con su solución: lo que el resumen recibe como prueba de trabajo. */
async function pruebaNueva(opciones?: { hace?: number; secreto?: string }): Promise<{ desafio: string; solucion: string }> {
  const emitido = new Date(deps.reloj.ahora().getTime() - (opciones?.hace ?? 10_000));
  const desafio = emitirDesafio(opciones?.secreto ?? payload.secret, BITS_DE_PRUEBA, emitido);
  return { desafio, solucion: await resolverDesafio(desafio, BITS_DE_PRUEBA) };
}

/** Un número que NO resuelve el desafío: el primero cuyo resumen no llega a los bits que pide. */
function solucionQueNoResuelve(desafio: string): string {
  for (let numero = 0; ; numero++) {
    const resumen = createHash("sha256").update(textoDeLaPrueba(desafio, String(numero))).digest();
    if (bitsEnCeroAlComienzo(resumen) < BITS_DE_PRUEBA) return String(numero);
  }
}

interface AltaDePrueba {
  altaId: number;
  sitioId: number;
  clientaId: number;
  clave: string;
  referencia: string;
  slug: string;
  /** El desafío que gastó al crearse (solo en el origen `sola`). */
  desafio: string | null;
}

async function filaDelAlta(altaId: number): Promise<Record<string, unknown> & { id: number; huellaDeLaClave: string }> {
  const fila = await payload.db.findOne<Record<string, unknown> & { id: number; huellaDeLaClave: string }>({ collection: "altas", where: { id: { equals: altaId } } });
  if (fila === null || fila === undefined) throw new Error(`No hay un alta ${altaId}.`);
  return fila;
}

/** Un alta creada como la crean las rutas y el panel, con el reloj del test. */
async function altaNueva(opciones?: { origen?: "sola" | "axs"; rubro?: DatosDelAlta["rubro"]; correo?: string }): Promise<AltaDePrueba> {
  const datos: DatosDelAlta = {
    rubro: opciones?.rubro ?? "marcaPersonal",
    nombre: "Ana",
    marca: marcaNueva(),
    colores: ["rosa"],
    prefiereOscuro: false,
    ...(opciones?.correo === undefined ? {} : { correo: opciones.correo }),
  };
  const desafio = opciones?.origen === "axs" ? null : emitirDesafio(payload.secret, BITS_DE_PRUEBA, new Date(deps.reloj.ahora().getTime() - 10_000));
  const origen: OrigenDelAlta = desafio === null ? { origen: "axs" } : { origen: "sola", desafio, huellaDeLaDireccion: null };
  const creada = await crearAlta(await peticionDeSistema(), datos, origen, { reloj: deps.reloj });
  const fila = await filaDelAlta(creada.altaId);
  return { altaId: creada.altaId, sitioId: fila["sitio"] as number, clientaId: fila["clienta"] as number, clave: creada.clave, referencia: creada.referencia, slug: creada.slug, desafio };
}

/** Escribe como sistema, por la API local: pasa por las reglas de la colección (las transiciones, el historial). */
async function escribir(altaId: number, datos: Record<string, unknown>): Promise<void> {
  await payload.update({ collection: "altas", id: altaId, data: datos as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

function cabecerasDe(clave: string | null, prueba?: { desafio: string; solucion: string }): Record<string, string> {
  return {
    ...(clave === null ? {} : { [CABECERA_DE_LA_CLAVE_DEL_ALTA]: clave }),
    ...(prueba === undefined ? {} : { [CABECERA_DEL_DESAFIO_DEL_ALTA]: prueba.desafio, [CABECERA_DE_LA_SOLUCION_DEL_ALTA]: prueba.solucion }),
  };
}

async function pedirResumen(clave: string | null, prueba?: { desafio: string; solucion: string }): Promise<Response> {
  return pedir("GET", "/api/altas/actual", { cabeceras: cabecerasDe(clave, prueba) });
}

async function pedirPaleta(clave: string | null, cuerpo: unknown): Promise<Response> {
  return pedir("POST", "/api/altas/actual/paleta", { json: cuerpo, cabeceras: cabecerasDe(clave) });
}

async function pedirVista(slug: string | null, token: string | null): Promise<Response> {
  const consulta = slug === null ? "" : `?slug=${encodeURIComponent(slug)}`;
  return pedir("GET", `/api/altas/vista-previa${consulta}`, { cabeceras: token === null ? {} : { [CABECERA_DEL_TOKEN_DEL_ALTA]: token } });
}

/** El token que el resumen le daría a la aplicación genérica, firmado a mano con la clave que tenga el alta ahora. */
async function tokenDe(alta: AltaDePrueba, opciones?: { clave?: string; ahora?: Date; sitio?: number }): Promise<string> {
  const fila = await filaDelAlta(alta.altaId);
  return firmarTokenDelAlta(
    { alta: alta.altaId, sitio: opciones?.sitio ?? alta.sitioId, clave: opciones?.clave ?? claveDelToken(fila.huellaDeLaClave) },
    payload.secret,
    opciones?.ahora ?? deps.reloj.ahora(),
  );
}

/** El token que de verdad devuelve el resumen: el de la dirección de la vista. */
async function tokenDelResumen(alta: AltaDePrueba): Promise<string> {
  const resumen = await (await pedirResumen(alta.clave)).json();
  return new URL(resumen.direccionDeLaVista as string).searchParams.get("token") as string;
}

describe("Foco 1: la vista de otro. Lo que no se abre responde siempre el mismo 404", () => {
  async function comprobarQueNoAbre(respuestas: Array<{ nombre: string; respuesta: Response }>, marca: string): Promise<void> {
    for (const { nombre, respuesta } of respuestas) {
      const texto = await respuesta.text();
      expect(respuesta.status, nombre).toBe(404);
      expect(JSON.parse(texto), nombre).toEqual(NO_VALE);
      expect(texto, nombre).not.toContain(marca);
      expect(respuesta.headers.get("cache-control"), nombre).toBe("no-store");
    }
  }

  it("una clave que no existe, con la forma bien, no abre nada: ni el resumen ni la paleta", async () => {
    const inexistente = "A".repeat(43);

    await comprobarQueNoAbre(
      [
        { nombre: "resumen", respuesta: await pedirResumen(inexistente) },
        { nombre: "paleta", respuesta: await pedirPaleta(inexistente, { paleta: "noche" }) },
      ],
      "paleta",
    );
  });

  it("sin la cabecera, con una clave de otra forma o con un cuerpo de otra forma, tampoco", async () => {
    const alta = await altaNueva();
    const marca = (await ultimaVersionDe({ id: alta.sitioId })).nombre;

    await comprobarQueNoAbre(
      [
        { nombre: "sin cabecera", respuesta: await pedirResumen(null) },
        { nombre: "clave corta", respuesta: await pedirResumen(alta.clave.slice(0, 42)) },
        { nombre: "clave larga", respuesta: await pedirResumen(`${alta.clave}A`) },
        { nombre: "clave con otro alfabeto", respuesta: await pedirResumen(`${alta.clave.slice(0, 42)}!`) },
        { nombre: "paleta sin cabecera", respuesta: await pedirPaleta(null, { paleta: "noche" }) },
      ],
      marca,
    );
  });

  it("una clave en la dirección no abre nada: ni /api/altas/<clave> (el REST de Payload, sin sesión) ni /actual?clave=", async () => {
    const alta = await altaNueva();
    const marca = (await ultimaVersionDe({ id: alta.sitioId })).nombre;

    const enElCamino = await pedir("GET", `/api/altas/${alta.clave}`);
    expect(enElCamino.ok).toBe(false);
    const textoDelCamino = await enElCamino.text();
    expect(textoDelCamino).not.toContain(marca);
    expect(textoDelCamino).not.toContain(alta.referencia);

    const enLaLista = await pedir("GET", "/api/altas");
    expect(await enLaLista.text()).not.toContain(alta.referencia);

    const enLaConsulta = await pedir("GET", `/api/altas/actual?clave=${alta.clave}`);
    expect(enLaConsulta.status).toBe(404);
    expect(await enLaConsulta.json()).toEqual(NO_VALE);
    const conLaPaleta = await pedir("POST", `/api/altas/actual/paleta?clave=${alta.clave}`, { json: { paleta: "noche" } });
    expect(conLaPaleta.status).toBe(404);
    expect(await conLaPaleta.json()).toEqual(NO_VALE);
  });

  it("la clave de un alta pagada, descartada o vencida no abre nada", async () => {
    const pagada = await altaNueva();
    await escribir(pagada.altaId, { estado: "pagada" });
    const descartada = await altaNueva();
    await escribir(descartada.altaId, { estado: "descartada" });
    const vencida = await altaNueva();
    await escribir(vencida.altaId, { estado: "vencida" });

    await comprobarQueNoAbre(
      [
        { nombre: "pagada", respuesta: await pedirResumen(pagada.clave) },
        { nombre: "pagada, paleta", respuesta: await pedirPaleta(pagada.clave, { paleta: "noche" }) },
        { nombre: "descartada", respuesta: await pedirResumen(descartada.clave) },
        { nombre: "vencida", respuesta: await pedirResumen(vencida.clave) },
      ],
      "Vista de Prueba",
    );
  });

  it("la clave de un alta cuyo plazo pasó no abre nada; la de una de Axs, que no vence, sí", async () => {
    const sola = await altaNueva();
    const deAxs = await altaNueva({ origen: "axs" });

    deps.reloj.avanzar(25 * HORA);

    await comprobarQueNoAbre([{ nombre: "pasada de plazo", respuesta: await pedirResumen(sola.clave) }], "Vista de Prueba");
    expect((await pedirResumen(deAxs.clave)).status).toBe(200);
  });

  it("con venciendoDesde escrito, las rutas de la clave responden el 404 de siempre y no cambian nada (D64)", async () => {
    const alta = await altaNueva();
    const antes = (await ultimaVersionDe({ id: alta.sitioId })).paleta;
    await escribir(alta.altaId, { venciendoDesde: deps.reloj.ahora().toISOString() });

    await comprobarQueNoAbre(
      [
        { nombre: "resumen", respuesta: await pedirResumen(alta.clave) },
        { nombre: "paleta", respuesta: await pedirPaleta(alta.clave, { paleta: "noche" }) },
        { nombre: "vista", respuesta: await pedirVista(alta.slug, await tokenDe(alta)) },
      ],
      "Vista de Prueba",
    );
    expect((await ultimaVersionDe({ id: alta.sitioId })).paleta).toBe(antes);
  });

  it("después de «Enlace nuevo», un token sacado con la clave anterior no vale, y la clave anterior tampoco", async () => {
    const alta = await altaNueva();
    const tokenAnterior = await tokenDelResumen(alta);
    expect((await pedirVista(alta.slug, tokenAnterior)).status).toBe(200);

    // «Enlace nuevo» cambia la huella de la clave (lo hace la tarea 18; acá se simula como sistema).
    const nueva = "B".repeat(43);
    await escribir(alta.altaId, { huellaDeLaClave: huellaDeLaClave(nueva, payload.secret) });

    await comprobarQueNoAbre(
      [
        { nombre: "token anterior", respuesta: await pedirVista(alta.slug, tokenAnterior) },
        { nombre: "clave anterior", respuesta: await pedirResumen(alta.clave) },
      ],
      "Vista de Prueba",
    );
    expect((await pedirResumen(nueva)).status).toBe(200);
    // Un token sacado con la clave nueva vale.
    expect((await pedirVista(alta.slug, await tokenDe(alta))).status).toBe(200);
  });

  it("el token del alta de ana pedido desde el host de beto no abre nada", async () => {
    const ana = await altaNueva();
    const beto = await altaNueva();

    await comprobarQueNoAbre(
      [
        { nombre: "slug de otra", respuesta: await pedirVista(beto.slug, await tokenDe(ana)) },
        { nombre: "slug que no existe", respuesta: await pedirVista("no-existe-de-nadie", await tokenDe(ana)) },
        { nombre: "sin slug", respuesta: await pedirVista(null, await tokenDe(ana)) },
        { nombre: "slug que no es de dominio", respuesta: await pedirVista("Ana.Localhost:3102", await tokenDe(ana)) },
      ],
      "Vista de Prueba",
    );
    expect((await pedirVista(ana.slug, await tokenDe(ana))).status).toBe(200);
  });

  it("el token de otra clave, de otro sitio, vencido, firmado a medias o sin cabecera no abre nada", async () => {
    const ana = await altaNueva();
    const beto = await altaNueva();
    const huellaDeBeto = (await filaDelAlta(beto.altaId)).huellaDeLaClave;

    await comprobarQueNoAbre(
      [
        { nombre: "clave de otra alta", respuesta: await pedirVista(ana.slug, await tokenDe(ana, { clave: claveDelToken(huellaDeBeto) })) },
        { nombre: "sitio de otra alta", respuesta: await pedirVista(ana.slug, await tokenDe(ana, { sitio: beto.sitioId })) },
        { nombre: "vencido", respuesta: await pedirVista(ana.slug, await tokenDe(ana, { ahora: new Date(deps.reloj.ahora().getTime() - 31 * MINUTO) })) },
        { nombre: "sin cabecera", respuesta: await pedirVista(ana.slug, null) },
        { nombre: "token roto", respuesta: await pedirVista(ana.slug, "esto.no.es.un.token") },
        { nombre: "token vacío", respuesta: await pedirVista(ana.slug, "") },
      ],
      "Vista de Prueba",
    );
  });

  it("leer el borrador de un sitio con el cliente de otro da null: el sitio sale solo con su cliente", async () => {
    const ana = await altaNueva();
    const beto = await altaNueva();

    expect(await leerVistaPreviaDelAlta(payload, ana.sitioId, beto.clientaId, deps.reloj.ahora())).toBeNull();
    expect(await leerVistaPreviaDelAlta(payload, ana.sitioId, ana.clientaId, deps.reloj.ahora())).not.toBeNull();
    expect(await leerVistaPreviaDelAlta(payload, 999_999, ana.clientaId, deps.reloj.ahora())).toBeNull();
  });

  it("un token de la vista previa del panel no abre la vista del alta, y uno del alta no abre la del panel", async () => {
    const ana = await altaNueva();
    const delPanel = firmarTokenDeVistaPrevia({ sitio: ana.sitioId, persona: 1 }, payload.secret, deps.reloj.ahora());
    const delAlta = await tokenDe(ana);

    await comprobarQueNoAbre([{ nombre: "del panel en la ruta del alta", respuesta: await pedirVista(ana.slug, delPanel) }], "Vista de Prueba");

    const enElPanel = await pedir("GET", `/api/sitios/${ana.slug}/contenido`, { cabeceras: { "X-Vista-Previa": delAlta } });
    expect(enElPanel.status).toBe(401);
    expect(await enElPanel.text()).not.toContain("Vista de Prueba");
  });

  it("la vista de un alta pagada, vencida o descartada no abre aunque el token valga", async () => {
    const pagada = await altaNueva();
    const vencida = await altaNueva();
    const descartada = await altaNueva();
    const tokens = [await tokenDe(pagada), await tokenDe(vencida), await tokenDe(descartada)];
    await escribir(pagada.altaId, { estado: "pagada" });
    await escribir(vencida.altaId, { estado: "vencida" });
    await escribir(descartada.altaId, { estado: "descartada" });

    await comprobarQueNoAbre(
      [
        { nombre: "pagada", respuesta: await pedirVista(pagada.slug, tokens[0]!) },
        { nombre: "vencida", respuesta: await pedirVista(vencida.slug, tokens[1]!) },
        { nombre: "descartada", respuesta: await pedirVista(descartada.slug, tokens[2]!) },
      ],
      "Vista de Prueba",
    );
  });

  it("pasado el plazo de una vista previa sola, su token ya no abre aunque no haya vencido", async () => {
    const ana = await altaNueva();
    const token = await tokenDe(ana, { ahora: new Date(deps.reloj.ahora().getTime() + 23 * HORA) });

    deps.reloj.avanzar(25 * HORA);

    await comprobarQueNoAbre([{ nombre: "plazo pasado", respuesta: await pedirVista(ana.slug, token) }], "Vista de Prueba");
  });
});

describe("la vista: GET /api/altas/vista-previa", () => {
  it("trae el borrador con siluetas, con las secciones del molde y sin avisos ni advertencias, sin caché", async () => {
    const alta = await altaNueva();

    const respuesta = await pedirVista(alta.slug, await tokenDe(alta));

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(respuesta.headers.get("set-cookie")).toBeNull();
    const contenido = await respuesta.json();
    expect(contenido.slug).toBe(alta.slug);
    expect(contenido.secciones.length).toBeGreaterThan(0);
    expect(contenido.secciones.map((seccion: { tipo: string }) => seccion.tipo)).toContain("portada");
    expect(contenido.ajustes.molde).toBe("marcaPersonal");
    // Una foto que falta sale vacía, para dibujar la silueta: a la persona no se le dice «falta la foto».
    expect(contenido.secciones.find((seccion: { tipo: string }) => seccion.tipo === "portada").foto ?? null).toBeNull();
    expect(contenido).not.toHaveProperty("avisos");
    expect(contenido).not.toHaveProperty("advertencias");
    expect(JSON.stringify(contenido)).not.toContain("falta");
  });

  it("en perfumes trae también los productos de ejemplo del cliente", async () => {
    const alta = await altaNueva({ rubro: "perfumes" });

    const contenido = await (await pedirVista(alta.slug, await tokenDe(alta))).json();

    expect(contenido.ajustes.molde).toBe("perfumes");
    expect(contenido).not.toHaveProperty("avisos");
    expect(JSON.stringify(contenido)).toContain("productos");
  });

  it("después de cambiar la paleta, la trae con la nueva", async () => {
    const alta = await altaNueva();
    const antes = await (await pedirVista(alta.slug, await tokenDe(alta))).json();
    expect(antes.ajustes.paleta).toBe("lapacho");

    expect((await pedirPaleta(alta.clave, { paleta: "laguna" })).status).toBe(200);

    const despues = await (await pedirVista(alta.slug, await tokenDe(alta))).json();
    expect(despues.ajustes.paleta).toBe("laguna");
  });

  it("120 por minuto por alta: el pedido 121 es un 429 con lo que falta para reiniciar, y otra alta sigue pasando", async () => {
    const ana = await altaNueva();
    const beto = await altaNueva();
    const token = await tokenDe(ana);

    // Con el slug de otro cada pedido es un 404 barato: el límite cuenta cada pedido con un token que vale.
    for (let i = 0; i < 120; i++) expect((await pedirVista("de-otro", token)).status).toBe(404);
    const demasiadas = await pedirVista("de-otro", token);

    expect(demasiadas.status).toBe(429);
    expect(Number(demasiadas.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await pedirVista(beto.slug, await tokenDe(beto))).status).toBe(200);
  });

  it("un token que no vale no cuenta para el límite de nadie", async () => {
    const ana = await altaNueva();
    for (let i = 0; i < 130; i++) expect((await pedirVista(ana.slug, "no-vale")).status).toBe(404);

    expect((await pedirVista(ana.slug, await tokenDe(ana))).status).toBe(200);
  });
});

describe("el resumen: GET /api/altas/actual", () => {
  it("devuelve lo que la pantalla necesita, sin caché ni cookies, y nada más", async () => {
    const alta = await altaNueva();

    const respuesta = await pedirResumen(alta.clave);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(respuesta.headers.get("set-cookie")).toBeNull();
    const resumen = await respuesta.json();
    expect(Object.keys(resumen).sort()).toEqual(
      ["correo", "direccionDeLaVista", "direccionDelSitio", "estado", "marca", "motivoDelRechazo", "nombre", "origen", "paleta", "reabrible", "referencia", "rubro", "venceEl"].sort(),
    );
    expect(resumen).toMatchObject({
      referencia: alta.referencia,
      estado: "vistaPrevia",
      origen: "sola",
      rubro: "marcaPersonal",
      nombre: "Ana",
      paleta: "lapacho",
      correo: null,
    });
    expect(new Date(resumen.venceEl).getTime()).toBe(deps.reloj.ahora().getTime() + DIA);
    const texto = JSON.stringify(resumen);
    for (const secreto of [alta.clave, (await filaDelAlta(alta.altaId)).huellaDeLaClave]) expect(texto).not.toContain(secreto);
  });

  it("un alta en pagando también abre", async () => {
    const alta = await altaNueva();
    await escribir(alta.altaId, { estado: "pagando" });

    const resumen = await (await pedirResumen(alta.clave)).json();

    expect(resumen.estado).toBe("pagando");
  });

  it("no trae el correo en el origen sola antes de pagar, y trae el que cargó Axs en el origen axs", async () => {
    const sola = await altaNueva({ correo: "Ana@Ejemplo.invalid" });
    const deAxs = await altaNueva({ origen: "axs", correo: "Ana.Axs@Ejemplo.invalid" });

    expect((await (await pedirResumen(sola.clave)).json()).correo).toBeNull();
    const delOrigenAxs = await (await pedirResumen(deAxs.clave)).json();
    expect(delOrigenAxs.correo).toBe("ana.axs@ejemplo.invalid");
    expect(delOrigenAxs.venceEl).toBeNull();
    expect(delOrigenAxs.origen).toBe("axs");
  });

  it("la dirección de la vista usa URL_BASE_DE_VISTA_PREVIA_GENERICOS con el slug y lleva un token del alta que vale 30 minutos", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
    const alta = await altaNueva();

    const resumen = await (await pedirResumen(alta.clave)).json();

    const direccion = new URL(resumen.direccionDeLaVista);
    expect(direccion.origin).toBe(`http://${alta.slug}.localhost:3102`);
    expect(direccion.pathname).toBe("/vista-previa/alta");
    const token = direccion.searchParams.get("token") as string;
    const datos = leerTokenDelAlta(token, payload.secret, deps.reloj.ahora());
    expect(datos).toEqual({
      alta: alta.altaId,
      sitio: alta.sitioId,
      clave: claveDelToken((await filaDelAlta(alta.altaId)).huellaDeLaClave),
      vence: deps.reloj.ahora().getTime() + 30 * MINUTO,
    });
    // La clave del enlace no viaja en la dirección de la vista.
    expect(resumen.direccionDeLaVista).not.toContain(alta.clave);
    // Y el token que trae abre la vista.
    expect((await pedirVista(alta.slug, token)).status).toBe(200);
  });

  it("sin la variable de la base de los genéricos, la dirección de la vista es la del sitio del cliente, y sin ninguna es nula", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "");
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.ejemplo.invalid");
    const alta = await altaNueva();

    const resumen = await (await pedirResumen(alta.clave)).json();

    expect(resumen.direccionDelSitio).toBe(`https://${alta.slug}.sitios.ejemplo.invalid`);
    expect(new URL(resumen.direccionDeLaVista).origin).toBe(`https://${alta.slug}.sitios.ejemplo.invalid`);

    vi.stubEnv("DOMINIO_DE_SITIOS", "");
    const sin = await (await pedirResumen(alta.clave)).json();
    expect(sin.direccionDeLaVista).toBeNull();
    expect(sin.direccionDelSitio).toBeNull();
  });

  it("30 por minuto por clave: el pedido 31 es un 429 con lo que falta para reiniciar, y otra clave sigue pasando", async () => {
    const ana = await altaNueva();
    const beto = await altaNueva();

    for (let i = 0; i < 30; i++) expect((await pedirResumen(ana.clave)).status).toBe(200);
    const demasiadas = await pedirResumen(ana.clave);

    expect(demasiadas.status).toBe(429);
    expect(Number(demasiadas.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await pedirResumen(beto.clave)).status).toBe(200);
  });

  it("pasado el límite por clave de la paleta (10 por minuto) responde 429", async () => {
    const alta = await altaNueva();

    for (let i = 0; i < 10; i++) expect((await pedirPaleta(alta.clave, { paleta: "laguna" })).status).toBe(200);
    const demasiadas = await pedirPaleta(alta.clave, { paleta: "laguna" });

    expect(demasiadas.status).toBe(429);
    expect(Number(demasiadas.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("una clave que no existe no cuenta para ningún límite: no guarda nada en el limitador", async () => {
    const inexistente = "C".repeat(43);
    for (let i = 0; i < 40; i++) expect((await pedirResumen(inexistente)).status).toBe(404);
  });

  it("contesta el OPTIONS solo al origen del sitio de Axs, con la cabecera de la clave y sin credenciales; el resumen permite además las de la prueba", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.ejemplo.invalid");
    const cabecerasDeLaPrueba = [CABECERA_DEL_DESAFIO_DEL_ALTA, CABECERA_DE_LA_SOLUCION_DEL_ALTA];
    for (const [ruta, metodo, permitidas] of [
      [rutaActual, "GET", ["Content-Type", CABECERA_DE_LA_CLAVE_DEL_ALTA, ...cabecerasDeLaPrueba]],
      [rutaPaleta, "POST", ["Content-Type", CABECERA_DE_LA_CLAVE_DEL_ALTA]],
    ] as const) {
      const propio = ruta.OPTIONS(new NextRequest("http://localhost:3001/api/altas/actual", { method: "OPTIONS", headers: { origin: "https://axs.ejemplo.invalid" } }));
      expect(propio.status).toBe(204);
      expect(propio.headers.get("access-control-allow-origin")).toBe("https://axs.ejemplo.invalid");
      expect(propio.headers.get("access-control-allow-methods")).toBe(metodo);
      expect(propio.headers.get("access-control-allow-headers")).toBe(permitidas.join(", "));
      expect(propio.headers.get("access-control-allow-credentials")).toBeNull();

      const ajeno = ruta.OPTIONS(new NextRequest("http://localhost:3001/api/altas/actual", { method: "OPTIONS", headers: { origin: "https://otro.invalid" } }));
      expect(ajeno.headers.get("access-control-allow-origin")).toBeNull();
    }
  });

  it("no mira la sesión: con una cookie o un JWT cualquiera responde lo mismo", async () => {
    const alta = await altaNueva();

    const conSesion = await pedir("GET", "/api/altas/actual", { token: "un-jwt-cualquiera", cabeceras: { ...cabecerasDe(alta.clave), cookie: "payload-token=cualquiera" } });

    expect(conSesion.status).toBe(200);
    expect((await conSesion.json()).referencia).toBe(alta.referencia);
  });
});

describe("volver a abrir una vista previa (D46, D60)", () => {
  it("el resumen pedido a los 11 minutos con una prueba de trabajo nueva anota reabiertaEn y pasa venceEl a 7 días desde la creación", async () => {
    const alta = await altaNueva();
    const creada = deps.reloj.ahora().getTime();
    deps.reloj.avanzar(11 * MINUTO);

    const resumen = await (await pedirResumen(alta.clave, await pruebaNueva())).json();

    const fila = await filaDelAlta(alta.altaId);
    expect(new Date(fila["reabiertaEn"] as string).getTime()).toBe(deps.reloj.ahora().getTime());
    expect(new Date(fila["venceEl"] as string).getTime()).toBe(creada + 7 * DIA);
    expect(new Date(resumen.venceEl).getTime()).toBe(creada + 7 * DIA);
  });

  it("el resumen dice si se puede reabrir (reabrible): no antes de los 10 minutos, sí después, y no una vez reabierta", async () => {
    const alta = await altaNueva();
    expect((await (await pedirResumen(alta.clave)).json()).reabrible).toBe(false);

    deps.reloj.avanzar(11 * MINUTO);
    expect((await (await pedirResumen(alta.clave)).json()).reabrible).toBe(true);

    const reabierto = await (await pedirResumen(alta.clave, await pruebaNueva())).json();
    expect(reabierto.reabrible).toBe(false);
    expect((await (await pedirResumen(alta.clave)).json()).reabrible).toBe(false);
  });

  it("a los 11 minutos sin prueba nueva, no", async () => {
    const alta = await altaNueva();
    const venceEl = (await filaDelAlta(alta.altaId))["venceEl"];
    deps.reloj.avanzar(11 * MINUTO);

    await pedirResumen(alta.clave);

    const fila = await filaDelAlta(alta.altaId);
    expect(fila["reabiertaEn"] ?? null).toBeNull();
    expect(fila["venceEl"]).toBe(venceEl);
  });

  it("con una prueba que no vale (otra solución, otro secreto o recién emitida), no", async () => {
    const alta = await altaNueva();
    const venceEl = (await filaDelAlta(alta.altaId))["venceEl"];
    deps.reloj.avanzar(11 * MINUTO);
    const mala = await pruebaNueva();

    for (const prueba of [
      { desafio: mala.desafio, solucion: solucionQueNoResuelve(mala.desafio) },
      await pruebaNueva({ secreto: "otro-secreto-cualquiera" }),
      await pruebaNueva({ hace: 1_000 }),
      { desafio: "no.es.un.desafio", solucion: "1" },
      { desafio: mala.desafio, solucion: "no es un numero" },
    ]) {
      expect((await pedirResumen(alta.clave, prueba)).status).toBe(200);
    }

    const fila = await filaDelAlta(alta.altaId);
    expect(fila["reabiertaEn"] ?? null).toBeNull();
    expect(fila["venceEl"]).toBe(venceEl);
  });

  it("con una prueba ya usada, no: ni la que gastó al crearse ni la que ya reabrió otra alta", async () => {
    const primera = await altaNueva();
    const segunda = await altaNueva();
    const tercera = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);

    // La prueba con la que se creó la tercera, ya gastada en su alta.
    const gastada = { desafio: tercera.desafio as string, solucion: await resolverDesafio(tercera.desafio as string, BITS_DE_PRUEBA) };
    deps.reloj.avanzar(MINUTO);
    await pedirResumen(tercera.clave, gastada);
    expect((await filaDelAlta(tercera.altaId))["reabiertaEn"] ?? null).toBeNull();

    // Una prueba nueva reabre la primera una vez, y la misma prueba no reabre la segunda.
    const nueva = await pruebaNueva();
    await pedirResumen(primera.clave, nueva);
    await pedirResumen(segunda.clave, nueva);

    expect((await filaDelAlta(primera.altaId))["reabiertaEn"]).toBeTruthy();
    expect((await filaDelAlta(segunda.altaId))["reabiertaEn"] ?? null).toBeNull();
  });

  it("a los 5 minutos y a los 10 justos con prueba nueva, no: cuenta después de 10", async () => {
    const alta = await altaNueva();

    deps.reloj.avanzar(5 * MINUTO);
    await pedirResumen(alta.clave, await pruebaNueva());
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"] ?? null).toBeNull();

    deps.reloj.avanzar(5 * MINUTO);
    await pedirResumen(alta.clave, await pruebaNueva());
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"] ?? null).toBeNull();

    deps.reloj.avanzar(1_000);
    await pedirResumen(alta.clave, await pruebaNueva());
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"]).toBeTruthy();
  });

  it("cambiar la paleta a los 11 minutos, sí; a los 5, no", async () => {
    const tarde = await altaNueva();
    const temprano = await altaNueva();
    const creada = deps.reloj.ahora().getTime();

    deps.reloj.avanzar(5 * MINUTO);
    await pedirPaleta(temprano.clave, { paleta: "laguna" });
    deps.reloj.avanzar(6 * MINUTO);
    await pedirPaleta(tarde.clave, { paleta: "laguna" });

    expect((await filaDelAlta(temprano.altaId))["reabiertaEn"] ?? null).toBeNull();
    const fila = await filaDelAlta(tarde.altaId);
    expect(new Date(fila["reabiertaEn"] as string).getTime()).toBe(deps.reloj.ahora().getTime());
    expect(new Date(fila["venceEl"] as string).getTime()).toBe(creada + 7 * DIA);
  });

  it("reabrir una vez basta: otra prueba nueva no mueve ni reabiertaEn ni venceEl", async () => {
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    await pedirResumen(alta.clave, await pruebaNueva());
    const antes = await filaDelAlta(alta.altaId);

    deps.reloj.avanzar(3 * HORA);
    await pedirResumen(alta.clave, await pruebaNueva());

    const despues = await filaDelAlta(alta.altaId);
    expect(despues["reabiertaEn"]).toBe(antes["reabiertaEn"]);
    expect(despues["venceEl"]).toBe(antes["venceEl"]);
  });

  it("una vista previa de Axs no se reabre: no tiene plazo que extender", async () => {
    const alta = await altaNueva({ origen: "axs" });
    deps.reloj.avanzar(11 * MINUTO);

    await pedirResumen(alta.clave, await pruebaNueva());
    await pedirPaleta(alta.clave, { paleta: "laguna" });

    const fila = await filaDelAlta(alta.altaId);
    expect(fila["reabiertaEn"] ?? null).toBeNull();
    expect(fila["venceEl"] ?? null).toBeNull();
  });

  it("reabrir no acorta un plazo más largo: pagar lo había extendido más allá de los 7 días", async () => {
    const alta = await altaNueva();
    const largo = new Date(deps.reloj.ahora().getTime() + 20 * DIA).toISOString();
    await escribir(alta.altaId, { venceEl: largo, estado: "pagando" });
    deps.reloj.avanzar(11 * MINUTO);

    await pedirResumen(alta.clave, await pruebaNueva());

    expect((await filaDelAlta(alta.altaId))["venceEl"]).toBe(largo);
  });
});

describe("una prueba de trabajo vale una vez, sea para reabrir, para crear o para consultar (D60)", () => {
  let direccion = 0;
  /** Cabeceras de un pedido que pasó por un proxy propio, desde una dirección que ningún otro test usó. */
  function desde(): Record<string, string> {
    direccion += 1;
    return { "x-forwarded-for": `198.51.100.${direccion}, 10.77.0.${direccion}` };
  }

  async function conteos(): Promise<{ clientas: number; sitios: number; altas: number }> {
    const contar = async (collection: "clientas" | "sitios" | "altas") => (await payload.count({ collection, overrideAccess: true })).totalDocs;
    return { clientas: await contar("clientas"), sitios: await contar("sitios"), altas: await contar("altas") };
  }

  function pedidoDeAlta(prueba: { desafio: string; solucion: string }): Record<string, unknown> {
    return { rubro: "marcaPersonal", nombre: "Lucía", marca: marcaNueva(), colores: ["rosa"], prefiereOscuro: false, ...prueba };
  }

  function pedidoDeConsulta(prueba: { desafio: string; solucion: string }): Record<string, unknown> {
    return { plan: "aMedida", nombre: "Lucía", correo: "lucia@ejemplo.invalid", ...prueba };
  }

  it("la prueba que reabrió una vista previa no sirve para crear otra: el rechazo anti-bots y ninguna fila nueva", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    await pedirResumen(alta.clave, prueba);
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"]).toBeTruthy();
    const antes = await conteos();

    const respuesta = await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() });

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
  });

  it("la prueba que reabrió una vista previa no sirve para dejar una consulta: el mismo rechazo y ninguna fila nueva", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    await pedirResumen(alta.clave, prueba);
    const antes = await conteos();

    const respuesta = await pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() });

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: MENSAJE_DEL_RECHAZO_ANTI_BOTS });
    expect(await conteos()).toEqual(antes);
  });

  it("la prueba con la que se creó una alta o se dejó una consulta no sirve para reabrir otra vista previa", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    const otra = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const paraCrear = await pruebaNueva();
    const paraConsultar = await pruebaNueva();
    expect((await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(paraCrear), cabeceras: desde() })).status).toBe(201);
    expect((await pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(paraConsultar), cabeceras: desde() })).status).toBe(201);

    await pedirResumen(alta.clave, paraCrear);
    await pedirResumen(otra.clave, paraConsultar);

    expect((await filaDelAlta(alta.altaId))["reabiertaEn"] ?? null).toBeNull();
    expect((await filaDelAlta(otra.altaId))["reabiertaEn"] ?? null).toBeNull();
  });

  it("una prueba que se usó para crear no sirve para consultar ni al revés, y una nueva sirve para cada cosa una vez", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const prueba = await pruebaNueva();
    expect((await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() })).status).toBe(201);
    expect((await pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() })).status).toBe(400);
    expect((await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() })).status).toBe(400);
  });

  /**
   * Detiene la creación de la primera fila de `coleccion` hasta que se llame a `soltar`: a esa altura quien crea ya pasó todas sus
   * comprobaciones y todavía no confirmó nada. `llego` se cumple cuando se detuvo.
   */
  function detenerLaCreacionDe(coleccion: string): { llego: Promise<void>; soltar: () => void; restaurar: () => void } {
    let soltar!: () => void;
    const suelta = new Promise<void>((resolver) => {
      soltar = resolver;
    });
    let avisar!: () => void;
    const llego = new Promise<void>((resolver) => {
      avisar = resolver;
    });
    const original = payload.create.bind(payload) as (argumentos: { collection: string }) => Promise<unknown>;
    let detenida = false;
    const espia = vi.spyOn(payload, "create").mockImplementation((async (argumentos: { collection: string }) => {
      if (argumentos.collection === coleccion && !detenida) {
        detenida = true;
        avisar();
        await suelta;
      }
      return original(argumentos);
    }) as never);
    return { llego, soltar, restaurar: () => espia.mockRestore() };
  }

  it("reabrir y crear a la vez con la misma prueba: solo una la acepta y no queda ninguna fila de más", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    const antes = await conteos();
    const detenida = detenerLaCreacionDe("sitios");

    try {
      // La creación ya pasó sus comprobaciones y no confirmó nada: la base no la ve todavía.
      const creando = pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() });
      await detenida.llego;
      await pedirResumen(alta.clave, prueba);
      detenida.soltar();
      const creada = await creando;

      const reabierta = (await filaDelAlta(alta.altaId))["reabiertaEn"] ? 1 : 0;
      const creadas = creada.status === 201 ? 1 : 0;
      expect(reabierta + creadas).toBe(1);
      expect((await conteos()).altas).toBe(antes.altas + creadas);
    } finally {
      detenida.soltar();
      detenida.restaurar();
    }
  });

  it("reabrir y dejar una consulta a la vez con la misma prueba: solo una la acepta y no queda ninguna fila de más", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    const antes = await conteos();
    const detenida = detenerLaCreacionDe("altas");

    try {
      const consultando = pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() });
      await detenida.llego;
      await pedirResumen(alta.clave, prueba);
      detenida.soltar();
      const consultada = await consultando;

      const reabierta = (await filaDelAlta(alta.altaId))["reabiertaEn"] ? 1 : 0;
      const consultas = consultada.status === 201 ? 1 : 0;
      expect(reabierta + consultas).toBe(1);
      expect((await conteos()).altas).toBe(antes.altas + consultas);
    } finally {
      detenida.soltar();
      detenida.restaurar();
    }
  });

  it("reabrir, crear y consultar con la misma prueba, todo a la vez: se acepta una sola", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    const antes = await conteos();

    const resultados = await Promise.allSettled([
      pedirResumen(alta.clave, prueba),
      pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() }),
      pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() }),
    ]);

    expect(resultados.every((resultado) => resultado.status === "fulfilled")).toBe(true);
    const [, creada, consultada] = resultados.map((resultado) => (resultado as PromiseFulfilledResult<Response>).value);
    const reabierta = (await filaDelAlta(alta.altaId))["reabiertaEn"] ? 1 : 0;
    const filasNuevas = (creada!.status === 201 ? 1 : 0) + (consultada!.status === 201 ? 1 : 0);
    expect(reabierta + filasNuevas).toBe(1);
    expect((await conteos()).altas).toBe(antes.altas + filasNuevas);
  });

  it("un alta rechazada adentro de su transacción (el tope) suelta la prueba: sigue valiendo una vez", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    await payload.updateGlobal({ slug: "parametros", data: { altas: { vistasPreviasAbiertasMaximas: 10 } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await payload.db.deleteMany({ collection: "altas", where: { id: { exists: true } } });
    // Diez vistas previas vivas del origen sola, sin cliente: el tope está lleno.
    const venceEl = new Date(deps.reloj.ahora().getTime() + HORA).toISOString();
    for (let i = 0; i < 10; i++) await crearFilaDeAlta({ origen: "sola", plan: "generico", estado: "vistaPrevia", venceEl });
    const prueba = await pruebaNueva();

    const rechazada = await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() });
    expect(rechazada.status).toBe(429);

    await payload.updateGlobal({ slug: "parametros", data: { altas: { vistasPreviasAbiertasMaximas: 300 } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect((await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() })).status).toBe(201);
    expect((await pedir("POST", "/api/altas/nueva", { json: pedidoDeAlta(prueba), cabeceras: desde() })).status).toBe(400);
  });

  it("una consulta que falla adentro de su transacción suelta la prueba: sigue valiendo una vez", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const prueba = await pruebaNueva();
    const original = payload.create.bind(payload) as (argumentos: { collection: string }) => Promise<unknown>;
    let fallo = true;
    const espia = vi.spyOn(payload, "create").mockImplementation((async (argumentos: { collection: string }) => {
      if (argumentos.collection === "altas" && fallo) {
        fallo = false;
        throw new Error("falla al guardar");
      }
      return original(argumentos);
    }) as never);
    try {
      expect((await pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() })).status).toBe(500);
    } finally {
      espia.mockRestore();
    }

    expect((await pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() })).status).toBe(201);
    expect((await pedir("POST", "/api/altas/consultas", { json: pedidoDeConsulta(prueba), cabeceras: desde() })).status).toBe(400);
  });

  it("un resumen que falla después de reabrir se deshace y suelta la prueba: sigue valiendo para reabrir", async () => {
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    const original = payload.findByID.bind(payload) as (argumentos: { collection: string }) => Promise<unknown>;
    let fallo = true;
    const espia = vi.spyOn(payload, "findByID").mockImplementation((async (argumentos: { collection: string }) => {
      if (argumentos.collection === "clientas" && fallo) {
        fallo = false;
        throw new Error("falla al leer el cliente");
      }
      return original(argumentos);
    }) as never);
    try {
      expect((await pedirResumen(alta.clave, prueba)).status).toBe(500);
    } finally {
      espia.mockRestore();
    }
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"] ?? null).toBeNull();

    expect((await pedirResumen(alta.clave, prueba)).status).toBe(200);
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"]).toBeTruthy();
  });

  it("un rechazo no gasta la prueba: la que no creó nada sigue valiendo para reabrir", async () => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const prueba = await pruebaNueva();
    // Un pedido que no valida (marca de un solo carácter) pasa las barreras y se rechaza por sus campos: no se acepta la prueba.
    const rechazada = await pedir("POST", "/api/altas/nueva", { json: { ...pedidoDeAlta(prueba), marca: "x" }, cabeceras: desde() });
    expect(rechazada.status).toBe(400);

    await pedirResumen(alta.clave, prueba);

    expect((await filaDelAlta(alta.altaId))["reabiertaEn"]).toBeTruthy();
  });
});

describe("la paleta: POST /api/altas/actual/paleta", () => {
  it("cambia la paleta del borrador por una del molde y devuelve la nueva", async () => {
    const alta = await altaNueva();

    const respuesta = await pedirPaleta(alta.clave, { paleta: "noche" });

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(await respuesta.json()).toEqual({ paleta: "noche" });
    expect((await ultimaVersionDe({ id: alta.sitioId })).paleta).toBe("noche");
    expect((await (await pedirResumen(alta.clave)).json()).paleta).toBe("noche");
  });

  it("una paleta de otro molde responde su mensaje y no cambia nada, ni siquiera reabre", async () => {
    const alta = await altaNueva();
    deps.reloj.avanzar(11 * MINUTO);
    const antes = await ultimaVersionDe({ id: alta.sitioId });

    for (const paleta of ["azahar", "iris", "oud", "no-existe", "Noche"]) {
      const respuesta = await pedirPaleta(alta.clave, { paleta });
      expect(respuesta.status, paleta).toBe(400);
      expect(await respuesta.json(), paleta).toEqual({ error: MENSAJE_DE_LA_PALETA_DE_OTRO_MOLDE });
    }

    const despues = await ultimaVersionDe({ id: alta.sitioId });
    expect(despues.paleta).toBe(antes.paleta);
    expect(despues.updatedAt).toBe(antes.updatedAt);
    expect((await filaDelAlta(alta.altaId))["reabiertaEn"] ?? null).toBeNull();
  });

  it("en perfumes solo valen las de perfumes", async () => {
    const alta = await altaNueva({ rubro: "perfumes" });

    expect((await pedirPaleta(alta.clave, { paleta: "noche" })).status).toBe(400);
    expect((await pedirPaleta(alta.clave, { paleta: "oud" })).status).toBe(200);
    expect((await ultimaVersionDe({ id: alta.sitioId })).paleta).toBe("oud");
  });

  it("un cuerpo que no es { paleta } responde el mensaje de siempre y no cambia nada", async () => {
    const alta = await altaNueva();
    const antes = (await ultimaVersionDe({ id: alta.sitioId })).paleta;

    for (const cuerpo of [{}, { paleta: 3 }, { paleta: "" }, { paleta: "noche", cliente: 1 }, [], "noche", null, { paleta: null }]) {
      const respuesta = await pedirPaleta(alta.clave, cuerpo);
      expect(respuesta.status, JSON.stringify(cuerpo)).toBe(400);
      expect(await respuesta.json(), JSON.stringify(cuerpo)).toEqual({ error: MENSAJE_DEL_PEDIDO_NO_VALIDO });
    }
    const roto = await pedir("POST", "/api/altas/actual/paleta", { texto: "{no es json", cabeceras: cabecerasDe(alta.clave) });
    expect(roto.status).toBe(400);
    const grande = await pedir("POST", "/api/altas/actual/paleta", { json: { paleta: "x".repeat(5000) }, cabeceras: cabecerasDe(alta.clave) });
    expect(grande.status).toBe(413);

    expect((await ultimaVersionDe({ id: alta.sitioId })).paleta).toBe(antes);
  });

  it("cambiar de paleta no toca el sitio de otro cliente", async () => {
    const ana = await altaNueva();
    const beto = await altaNueva();
    const deBeto = (await ultimaVersionDe({ id: beto.sitioId })).paleta;

    await pedirPaleta(ana.clave, { paleta: "noche" });

    expect((await ultimaVersionDe({ id: beto.sitioId })).paleta).toBe(deBeto);
  });
});

describe("conElAlta: decide adentro del candado y no corre nada del 5 (D49, D64)", () => {
  it("corre dentro de una transacción con el candado del alta, que otra conexión no puede tomar", async () => {
    const alta = await altaNueva();
    let tomable: unknown;
    let transaccion: unknown;

    const resultado = await conElAlta(payload, alta.clave, deps.reloj.ahora(), async (req, adentro) => {
      transaccion = req.transactionID;
      // Otra conexión (el pool) intenta el mismo candado: si el alta lo tiene, no lo consigue.
      const { rows } = await payload.db.drizzle.execute(sql`select pg_try_advisory_xact_lock(hashtext(${adentro.referencia})) as tomado`);
      tomable = rows[0]?.["tomado"];
      return adentro.referencia;
    });

    expect(resultado).toEqual({ estado: "vigente", valor: alta.referencia });
    expect(transaccion).toBeDefined();
    expect(tomable).toBe(false);
  });

  it("un alta que no es vigente responde como a una que no existe, sin correr nada ni tomar el candado", async () => {
    const vencida = await altaNueva();
    await escribir(vencida.altaId, { estado: "vencida" });
    const fn = vi.fn(async () => "corrio");

    expect(await conElAlta(payload, vencida.clave, deps.reloj.ahora(), fn)).toEqual({ estado: "noVale" });
    expect(await conElAlta(payload, "D".repeat(43), deps.reloj.ahora(), fn)).toEqual({ estado: "noVale" });
    expect(fn).not.toHaveBeenCalled();
  });

  it("si el alta deja de ser vigente mientras espera el candado, la vuelve a mirar adentro y no corre nada", async () => {
    const alta = await altaNueva();
    const fn = vi.fn(async () => "corrio");
    let soltar!: () => void;
    const suelto = new Promise<void>((resolver) => {
      soltar = resolver;
    });
    let tomado!: () => void;
    const alTomar = new Promise<void>((resolver) => {
      tomado = resolver;
    });
    // Otro proceso tiene el candado del alta y, antes de soltarlo, empieza a vencerla.
    const dueno = conCandado(payload, alta.referencia, async (req) => {
      await payload.update({ collection: "altas", id: alta.altaId, data: { venciendoDesde: deps.reloj.ahora().toISOString() }, depth: 0, overrideAccess: true, req });
      tomado();
      await suelto;
    });
    await alTomar;

    const espera = conElAlta(payload, alta.clave, deps.reloj.ahora(), fn);
    // Pasa la primera mirada (la escritura del otro todavía no se confirmó) y se queda esperando el candado.
    await new Promise((resolver) => setTimeout(resolver, 200));
    expect(fn).not.toHaveBeenCalled();
    soltar();
    await dueno;

    expect(await espera).toEqual({ estado: "noVale" });
    expect(fn).not.toHaveBeenCalled();
  });

  it("dos pedidos a la vez sobre la misma alta corren de a uno", async () => {
    const alta = await altaNueva();
    const eventos: string[] = [];
    const trabajo = (nombre: string) => async () => {
      eventos.push(`${nombre}:entra`);
      await new Promise((resolver) => setTimeout(resolver, 100));
      eventos.push(`${nombre}:sale`);
    };

    await Promise.all([
      conElAlta(payload, alta.clave, deps.reloj.ahora(), trabajo("a")),
      conElAlta(payload, alta.clave, deps.reloj.ahora(), trabajo("b")),
    ]);

    expect(eventos).toHaveLength(4);
    expect(eventos[0]!.endsWith(":entra")).toBe(true);
    expect(eventos[1]).toBe(`${eventos[0]!.split(":")[0]}:sale`);
  });

  it("lo que escribe adentro se deshace si falla", async () => {
    const alta = await altaNueva();

    await expect(
      conElAlta(payload, alta.clave, deps.reloj.ahora(), async (req) => {
        await payload.update({ collection: "altas", id: alta.altaId, data: { reabiertaEn: deps.reloj.ahora().toISOString() }, depth: 0, overrideAccess: true, req });
        throw new Error("falla después de escribir");
      }),
    ).rejects.toThrow("falla después de escribir");

    expect((await filaDelAlta(alta.altaId))["reabiertaEn"] ?? null).toBeNull();
  });

  it("el módulo no llama a nada del 5 que abra su transacción, llame a Mercado Pago o mande un correo (D64)", () => {
    // Solo el código: lo que explican los comentarios puede nombrarlos.
    const fuente = readFileSync(path.join(process.cwd(), "src/altas/servicios/vistaPrevia.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    for (const prohibido of ["iniciarSuscripcion", "descartarSuscripcionPendiente", "informarTransferencia", "dependenciasDeCobros", "avisar", "proveedor", "entregarSucesos", "mandarUnaVez", "transferencias"]) {
      expect(fuente, prohibido).not.toContain(prohibido);
    }
  });
});

describe("el registro de pedidos del CMS no escribe las direcciones del alta (D54)", () => {
  it("next.config.ts ignora todo /api/altas/ en logging.incomingRequests", async () => {
    const { default: configuracion } = await import("../../../next.config");
    const ignorar = (configuracion.logging as { incomingRequests?: { ignore?: RegExp[] } } | false | undefined) || undefined;
    const reglas = ignorar?.incomingRequests?.ignore ?? [];

    for (const ruta of ["/api/altas/actual", "/api/altas/actual/paleta", "/api/altas/vista-previa?slug=ana", "/api/altas/nueva", "/api/altas/desafio"]) {
      expect(
        reglas.some((regla) => regla.test(ruta)),
        ruta,
      ).toBe(true);
    }
    expect(reglas.some((regla) => regla.test("/api/cobros/precios"))).toBe(false);
    expect(reglas.some((regla) => regla.test("/api/sitios/ana/contenido"))).toBe(false);
  });
});
