import { access } from "node:fs/promises";
import path from "node:path";
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PedidoDePago } from "@axs/cms-client";
import { avanzarAltas, avisarTransferenciasRechazadas } from "@/altas/servicios/avanzar";
import { crearAlta } from "@/altas/servicios/crearAlta";
import { entregarAccesos } from "@/altas/servicios/entregarAccesos";
import { informarTransferenciaDelAlta, pagarAlta } from "@/altas/servicios/pagar";
import { vencerAlta } from "@/altas/servicios/vencer";
import { versionDeLasCondiciones } from "@/altas/textos";
import { alSuceder, entregarSucesos, olvidarOyentes } from "@/cobros/eventos";
import type { Correo, MensajeDeCorreo } from "@/cobros/puertos";
import { enlaceDelBotonDeArrepentimiento, oyenteDeCorreos } from "@/cobros/servicios/avisar";
import { conCandado, conCandadoDeLaCorrida } from "@/cobros/servicios/candado";
import { MENSAJE_DEL_DESCARTE, descartarSuscripcionPendiente, iniciarSuscripcion } from "@/cobros/servicios/iniciarSuscripcion";
import { confirmarTransferencia, informarTransferencia, rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { pieDeLosCorreosALaClienta } from "@/cobros/textos";
import { parametrosDeAltas } from "@/globals/Parametros";
import type { Alta, Cobro, Suscripcion, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { ReglaIncumplida } from "@/permisos/errores";
import type { Persona } from "@/permisos/tipos";
import { altaNueva, escribirAlta, filaDelAlta } from "../../soporte/altas";
import type { AltaDePrueba } from "../../soporte/altas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCortesia,
  crearFilaDeAlta,
  crearPersona,
  crearProducto,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  subirMedio,
} from "../../soporte/fabricas";

/**
 * `altas:avanzar` (tarea 12 del proyecto del alta con vista previa; secciones 9, 13 y 18 del diseño; D44, D48 a D52, D59, D64, D68, D72):
 * vence las vistas previas sin pagar, avisa las transferencias rechazadas, entrega y reintenta los accesos, olvida las huellas de las
 * direcciones y las consultas viejas. **Borra datos**, así que lo primero que se prueba es lo que no se borra: el cliente de un alta pagada,
 * el que Axs tocó, el de otro. Todo con el proveedor falso, el correo en memoria y el reloj de los cobros.
 *
 * Los datos salen de `crearAlta` (D76) y las personas y cortesías, de las fábricas. Cada test arranca sin altas en la tabla: los
 * resúmenes de la corrida cuentan lo que ese test armó.
 */

vi.mock("@/cobros/servicios/iniciarSuscripcion", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/servicios/iniciarSuscripcion")>();
  return {
    ...original,
    iniciarSuscripcion: vi.fn(original.iniciarSuscripcion),
    descartarSuscripcionPendiente: vi.fn(original.descartarSuscripcionPendiente),
  };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const MS_DE_UNA_HORA = 3_600_000;
const MS_DE_UN_DIA = 24 * MS_DE_UNA_HORA;

const PARAMETROS_DEL_ALTA = {
  altaSolaAbierta: true,
  rubrosAbiertos: ["marcaPersonal", "perfumes"],
  diasDeLaVistaPrevia: 7,
  horasDeUnaVistaPreviaNoReabierta: 24,
  vistasPreviasAbiertasMaximas: 300,
  consultasPorDiaSinAgrupar: 10,
  diasDeConservacionDeConsultas: 180,
  horasDeLaClaveDeLosAccesos: 72,
};

let payload: Payload;
let deps: DependenciasDePrueba;
let version: string;
let reales: typeof import("@/cobros/servicios/iniciarSuscripcion");
let correosNuevos = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  reales = await vi.importActual<typeof import("@/cobros/servicios/iniciarSuscripcion")>("@/cobros/servicios/iniciarSuscripcion");
});

beforeEach(async () => {
  vi.mocked(iniciarSuscripcion).mockReset().mockImplementation(reales.iniciarSuscripcion);
  vi.mocked(descartarSuscripcionPendiente).mockReset().mockImplementation(reales.descartarSuscripcionPendiente);
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", `${SITIO_DE_AXS}/alta`);
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
  await payload.updateGlobal({ slug: "parametros", data: { altas: PARAMETROS_DEL_ALTA } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  await payload.updateGlobal({
    slug: "parametros",
    data: { cobros: { datosDeTransferencia: DATOS_DE_AXS, horasDeUnLinkDePago: 72, correoDeAvisosDeAxs: CORREO_DE_AXS } },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  // Cada test cuenta solo lo suyo: sin altas, sin correos ya mandados y sin sucesos de otro.
  await payload.db.deleteMany({ collection: "altas", where: { id: { exists: true } } });
  await payload.db.deleteMany({ collection: "avisos-enviados", where: { id: { exists: true } } });
  await payload.db.deleteMany({ collection: "sucesos-pendientes", where: { id: { exists: true } } });
  version = versionDeLasCondiciones((await parametrosDeAltas(await peticionDeSistema())).condiciones);
});

afterEach(async () => {
  olvidarOyentes();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await payload.updateGlobal({
    slug: "parametros",
    data: { cobros: { datosDeTransferencia: "", correoDeAvisosDeAxs: "", horasDeUnLinkDePago: 72 } },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
});

/** Mueve el reloj de los cobros a `horas` horas después del instante de las altas, y devuelve ese instante. */
function enHoras(horas: number): Date {
  const instante = new Date(new Date(AHORA).getTime() + horas * MS_DE_UNA_HORA);
  deps.reloj.fijarEn(instante.toISOString());
  return instante;
}

function pedidoDePago(cambios: Record<string, unknown> = {}): PedidoDePago {
  correosNuevos += 1;
  return {
    periodicidad: "mensual",
    medio: "automatico",
    correo: `persona-${correosNuevos}-${Date.now()}@ejemplo.invalid`,
    aceptaLasCondiciones: true,
    versionDeLasCondiciones: version,
    ...cambios,
  } as PedidoDePago;
}

/** Un alta con su pago pedido: queda `pagando`, con la suscripción pendiente de su medio. */
async function altaConPagoPedido(medio: "automatico" | "transferencia" = "automatico"): Promise<AltaDePrueba & { correo: string }> {
  deps.reloj.fijarEn(AHORA);
  const alta = await altaNueva(deps, payload);
  const pedido = pedidoDePago({ medio });
  const resultado = await pagarAlta(payload, alta.clave, pedido, deps);
  expect(resultado.estado).toBe("iniciado");
  return { ...alta, correo: String(pedido.correo).trim().toLowerCase() };
}

async function leerAlta(altaId: number): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true });
}

async function suscripcionesDe(clientaId: number): Promise<Suscripcion[]> {
  const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clientaId } }, depth: 0, overrideAccess: true, sort: "id", pagination: false });
  return docs;
}

async function cobrosDe(suscripcionId: number): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcionId } }, depth: 0, overrideAccess: true, sort: "id", pagination: false });
  return docs;
}

async function existe(coleccion: "clientas" | "sitios" | "productos" | "medios" | "usuarios", id: number): Promise<boolean> {
  return (await payload.db.count({ collection: coleccion, where: { id: { equals: id } } })).totalDocs > 0;
}

async function versionesDelSitio(sitioId: number): Promise<number> {
  return (await payload.db.countVersions({ collection: "sitios", where: { parent: { equals: sitioId } } })).totalDocs;
}

async function hayArchivo(coleccion: "medios", nombre: string): Promise<boolean> {
  const carpeta = path.resolve(payload.collections[coleccion].config.upload.staticDir!);
  return access(path.join(carpeta, nombre)).then(
    () => true,
    () => false,
  );
}

/** El pedido de transferencia de un alta, informado por la persona. */
async function altaConTransferenciaInformada(): Promise<AltaDePrueba & { correo: string; cobro: Cobro }> {
  const alta = await altaConPagoPedido("transferencia");
  deps.reloj.fijarEn(AHORA);
  const cobro = await cobroPendienteDe(alta);
  await informarTransferencia(await peticionDeSistema(), cobro.id, "Desde el Banco de Formosa a las 10", deps);
  return { ...alta, cobro };
}

async function cobroPendienteDe(alta: AltaDePrueba): Promise<Cobro> {
  const vivas = (await suscripcionesDe(alta.clientaId)).filter((s) => s.estado === "pendiente");
  const cobro = (await cobrosDe(vivas.at(-1)!.id)).find((c) => c.medio === "transferencia" && c.estado === "pendiente");
  if (cobro === undefined) throw new Error("No hay una transferencia pendiente.");
  return cobro;
}

/** Intenta el candado del alta desde otra conexión del pool: lo consigue solo si nadie lo tiene. */
async function sondear(referencia: string): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`select pg_try_advisory_xact_lock(hashtext(${referencia})) as tomado`);
  return rows[0]?.["tomado"] === true;
}

/** Todo lo que los logs y la consola del proceso recibieron, como un texto. */
function espiarLosLogs(): () => string {
  const recibido: unknown[][] = [];
  for (const nivel of ["info", "warn", "error", "debug", "trace", "fatal"] as const) {
    vi.spyOn(payload.logger, nivel).mockImplementation(((...args: unknown[]) => {
      recibido.push(args);
    }) as never);
  }
  for (const metodo of ["log", "error", "warn", "info"] as const) vi.spyOn(console, metodo).mockImplementation((...args: unknown[]) => void recibido.push(args));
  return () => JSON.stringify(recibido, (_clave, valor: unknown) => (valor instanceof Error ? { name: valor.name, message: valor.message } : valor));
}

const PERSONA_DE_AXS: Persona = { id: 1, tipo: "axs", alcance: "todas", clientas: [], perfiles: [] };

describe("vencerAlta: lo que borra", () => {
  it("una vencida sin suscripción borra el cliente, el sitio, sus versiones, los productos y los archivos", async () => {
    const alta = await altaNueva(deps, payload);
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
    const medio = await subirMedio(clienta);
    const producto = await crearProducto(clienta, { imagen: medio.id });
    // El resto del cliente que se va: la huella de la dirección, el correo y el WhatsApp.
    await escribirAlta(alta.altaId, { huellaDeLaDireccion: "huella-de-prueba", correo: "ana@ejemplo.invalid", prefiereOscuro: true });
    // Otro cliente con su sitio y su foto: la limpieza no lo toca.
    const otra = await altaNueva(deps, payload);
    const clientaDeOtra = await payload.findByID({ collection: "clientas", id: otra.clientaId, depth: 0, overrideAccess: true });
    const medioDeOtra = await subirMedio(clientaDeOtra);
    expect(await versionesDelSitio(alta.sitioId)).toBeGreaterThan(0);
    expect(await hayArchivo("medios", medio.filename!)).toBe(true);

    const resultado = await vencerAlta(payload, alta.altaId, deps, enHoras(25));

    expect(resultado).toBe("vencida");
    expect(await existe("clientas", alta.clientaId)).toBe(false);
    expect(await existe("sitios", alta.sitioId)).toBe(false);
    expect(await versionesDelSitio(alta.sitioId)).toBe(0);
    expect(await existe("productos", producto.id)).toBe(false);
    expect(await existe("medios", medio.id)).toBe(false);
    expect(await hayArchivo("medios", medio.filename!)).toBe(false);
    const fila = await filaDelAlta(alta.altaId);
    expect(fila).toMatchObject({ estado: "vencida", nombre: null, marca: null, huellaDeLaDireccion: null, correo: null, sitio: null, clienta: null, venciendoDesde: null });
    expect(fila["colores"] ?? []).toEqual([]);
    expect((fila["historial"] as Array<Record<string, unknown>>).at(-1)).toMatchObject({ de: "vistaPrevia", a: "vencida", quien: "sistema" });
    // Lo de otro cliente sigue donde estaba.
    expect(await existe("clientas", otra.clientaId)).toBe(true);
    expect(await existe("sitios", otra.sitioId)).toBe(true);
    expect(await existe("medios", medioDeOtra.id)).toBe(true);
    expect(await hayArchivo("medios", medioDeOtra.filename!)).toBe(true);
  });

  it("una vencida con suscripción pendiente la descarta con B3, borra el sitio y deja el cliente con anonimizadaEn y la dirección libre", async () => {
    const alta = await altaConPagoPedido();
    const antes = await leerAlta(alta.altaId);
    const marca = antes.marca!;
    const [suscripcion] = await suscripcionesDe(alta.clientaId);

    const resultado = await vencerAlta(payload, alta.altaId, deps, enHoras(73));

    expect(resultado).toBe("vencida");
    expect(vi.mocked(descartarSuscripcionPendiente)).toHaveBeenCalledTimes(1);
    expect(await suscripcionesDe(alta.clientaId)).toEqual([expect.objectContaining({ id: suscripcion!.id, estado: "dadaDeBaja", motivoDeBaja: "descartada" })]);
    expect(await existe("sitios", alta.sitioId)).toBe(false);
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
    expect(clienta).toMatchObject({ nombre: "Vista previa vencida", slug: `vencida-${alta.referencia}`, estaActiva: false });
    expect(clienta.anonimizadaEn).toBeTruthy();
    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vencida", nombre: null, marca: null, sitio: null, venciendoDesde: null });
    // La dirección quedó libre: la misma marca vuelve a dar la misma dirección.
    const otra = await crearAlta(
      await peticionDeSistema(),
      { rubro: "marcaPersonal", nombre: "Ana", marca, colores: ["rosa"], prefiereOscuro: false },
      { origen: "axs" },
      { reloj: deps.reloj },
    );
    expect(otra.slug).toBe(alta.slug);
  });

  it("el alta vencida pierde nombre, marca, colores y huella; el correo queda mientras algún débito siga cancelando y se borra en la corrida siguiente a que todos estén cancelado", async () => {
    const alta = await altaConPagoPedido();
    await escribirAlta(alta.altaId, { huellaDeLaDireccion: "huella-de-prueba" });
    deps.proveedor.fallarCancelacion(1);

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(73))).toBe("vencida");

    const [suscripcion] = await suscripcionesDe(alta.clientaId);
    expect(suscripcion!.debitos).toEqual([expect.objectContaining({ estado: "cancelando" })]);
    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vencida", nombre: null, marca: null, correo: alta.correo });
    expect((await filaDelAlta(alta.altaId))["huellaDeLaDireccion"]).toBeNull();

    // Mientras el débito sigue cancelando, la corrida no le quita el correo: un pago tardío necesita a quién devolverle.
    const sinCambios = await avanzarAltas(payload, deps, enHoras(74));
    expect(sinCambios.correosBorrados).toBe(0);
    expect((await leerAlta(alta.altaId)).correo).toBe(alta.correo);

    await payload.update({
      collection: "suscripciones",
      id: suscripcion!.id,
      data: { debitos: (suscripcion!.debitos ?? []).map((debito) => ({ ...debito, estado: "cancelado" })) },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    const despues = await avanzarAltas(payload, deps, enHoras(75));
    expect(despues.correosBorrados).toBe(1);
    expect((await leerAlta(alta.altaId)).correo).toBeFalsy();
  });

  it("«Descartar» del panel descarta sin mirar el vencimiento, el origen ni lo que tocó Axs, y termina en descartada", async () => {
    const delOrigenAxs = await altaNueva(deps, payload, { origen: "axs" });
    const sinVencer = await altaNueva(deps, payload);
    const publicada = await altaNueva(deps, payload);
    await publicarUnaVez(publicada.sitioId);

    expect(await vencerAlta(payload, delOrigenAxs.altaId, deps, enHoras(1), { descartadaPor: PERSONA_DE_AXS })).toBe("descartada");
    expect(await vencerAlta(payload, sinVencer.altaId, deps, enHoras(1), { descartadaPor: PERSONA_DE_AXS })).toBe("descartada");
    expect(await vencerAlta(payload, publicada.altaId, deps, enHoras(1), { descartadaPor: PERSONA_DE_AXS })).toBe("descartada");

    for (const alta of [delOrigenAxs, sinVencer, publicada]) {
      expect(await existe("clientas", alta.clientaId)).toBe(false);
      expect(await existe("sitios", alta.sitioId)).toBe(false);
      const fila = await leerAlta(alta.altaId);
      expect(fila.estado).toBe("descartada");
      expect((fila.historial ?? []).at(-1)).toMatchObject({ a: "descartada", quien: `persona del panel (${PERSONA_DE_AXS.id})` });
    }
  });
});

/** Le da al sitio una versión publicada, como si alguna vez se hubiera publicado (sin pasar por las reglas de publicación). */
async function publicarUnaVez(sitioId: number): Promise<void> {
  const sitio = await payload.findByID({ collection: "sitios", id: sitioId, draft: true, depth: 0, overrideAccess: true });
  const ahora = new Date().toISOString();
  await payload.db.createVersion({
    collectionSlug: "sitios",
    autosave: false,
    parent: sitioId,
    versionData: { ...sitio, _status: "published" } as never,
    createdAt: ahora,
    updatedAt: ahora,
    returning: false,
  });
}

describe("vencerAlta: lo que no borra (Foco 9)", () => {
  it("el falso aprueba un pago desde un gancho que corre después del paso 1 y antes de B3: nada borrado, el alta no vencida y sin venciendoDesde", async () => {
    const alta = await altaConPagoPedido("transferencia");
    const cobro = await cobroPendienteDe(alta);
    const administradora = await peticionDe(await crearAdministradorAxs());
    const verdadera = vi.mocked(descartarSuscripcionPendiente).getMockImplementation()!;
    let marcaAntesDeB3: unknown = "no se miró";
    vi.mocked(descartarSuscripcionPendiente).mockImplementation(async (...args) => {
      // El paso 1 ya confirmó: el alta cuenta como vencida para sus rutas mientras el pago entra.
      marcaAntesDeB3 = (await filaDelAlta(alta.altaId))["venciendoDesde"];
      await informarTransferencia(await peticionDeSistema(), cobro.id, "Desde el Banco de Formosa a las 10", deps);
      await confirmarTransferencia(administradora, cobro.id, deps);
      return verdadera(...args);
    });

    const resultado = await vencerAlta(payload, alta.altaId, deps, enHoras(73));

    expect(resultado).toEqual({ salteada: "pagoEnCurso" });
    expect(marcaAntesDeB3).toBeTruthy();
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect(await existe("sitios", alta.sitioId)).toBe(true);
    const fila = await filaDelAlta(alta.altaId);
    expect(fila["venciendoDesde"]).toBeNull();
    expect(fila["estado"]).not.toBe("vencida");
    // La suscripción estaba activa y sin accesos: la limpieza los entrega, una sola vez.
    expect(fila["estado"]).toBe("pagada");
    const personas = await payload.find({ collection: "usuarios", where: { email: { equals: alta.correo } }, depth: 0, overrideAccess: true });
    expect(personas.totalDocs).toBe(1);
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo)).toHaveLength(1);
  });

  it("con una transferencia informada sin rechazar, salteada transferenciaInformada: nada borrado y una sola nota en el historial", async () => {
    const alta = await altaConTransferenciaInformada();

    const primera = await vencerAlta(payload, alta.altaId, deps, enHoras(73));
    const segunda = await vencerAlta(payload, alta.altaId, deps, enHoras(74));

    expect(primera).toEqual({ salteada: "transferenciaInformada" });
    expect(segunda).toEqual({ salteada: "transferenciaInformada" });
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect(await existe("sitios", alta.sitioId)).toBe(true);
    expect((await suscripcionesDe(alta.clientaId))[0]).toMatchObject({ estado: "pendiente" });
    const fila = await leerAlta(alta.altaId);
    expect(fila).toMatchObject({ estado: "pagando", saltadaPorque: "transferenciaInformada" });
    expect(fila.venciendoDesde).toBeFalsy();
    // La segunda mirada no suma otra nota: dice lo mismo que la primera.
    expect((fila.historial ?? []).filter((entrada) => entrada.porque?.includes("limpieza"))).toHaveLength(1);
  });

  it("con una cortesía del cliente (crearCortesia, D76), una persona o el sitio publicado una vez, tocadaPorAxs: nada borrado", async () => {
    const conCortesia = await altaNueva(deps, payload);
    await crearCortesia({ id: conCortesia.clientaId });
    const conPersona = await altaNueva(deps, payload);
    await crearPersona({ tipo: "clienta", clientas: [await payload.findByID({ collection: "clientas", id: conPersona.clientaId, depth: 0, overrideAccess: true })] });
    const publicada = await altaNueva(deps, payload);
    await publicarUnaVez(publicada.sitioId);

    for (const alta of [conCortesia, conPersona, publicada]) {
      expect(await vencerAlta(payload, alta.altaId, deps, enHoras(25))).toEqual({ salteada: "tocadaPorAxs" });
      expect(await existe("clientas", alta.clientaId)).toBe(true);
      expect(await existe("sitios", alta.sitioId)).toBe(true);
      expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vistaPrevia", saltadaPorque: "tocadaPorAxs" });
    }
  });

  it("si Axs toca al cliente entre el paso 1 y el 3 (le da una persona), el paso 3 vuelve a mirar: nada borrado y la marca se quita", async () => {
    const alta = await altaConPagoPedido();
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
    const verdadera = vi.mocked(descartarSuscripcionPendiente).getMockImplementation()!;
    vi.mocked(descartarSuscripcionPendiente).mockImplementation(async (...args) => {
      await crearPersona({ tipo: "clienta", clientas: [clienta] });
      return verdadera(...args);
    });

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(73))).toEqual({ salteada: "tocadaPorAxs" });

    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect(await existe("sitios", alta.sitioId)).toBe(true);
    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "pagando", saltadaPorque: "tocadaPorAxs", venciendoDesde: null });
  });

  it("un alta del origen axs no vence sola, por lejos que esté la fecha", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs" });
    // Aunque Axs le haya puesto un plazo a mano (un «Extender»), la limpieza sola no la toca: «Descartar» es de Axs.
    await escribirAlta(alta.altaId, { venceEl: new Date(AHORA).toISOString() });

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(24 * 400))).toBe("vigente");
    const resumen = await avanzarAltas(payload, deps, enHoras(24 * 400));

    expect(resumen.vencidas).toBe(0);
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");
  });

  it("un alta pagada nunca se vence: no toca su cliente ni su sitio", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: "titular-pagada@ejemplo.invalid" });
    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("entregados");

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(24 * 400))).toEqual({ salteada: "pagoEnCurso" });
    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(24 * 400), { descartadaPor: PERSONA_DE_AXS })).toEqual({ salteada: "pagoEnCurso" });

    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect(await existe("sitios", alta.sitioId)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("pagada");
  });

  it("un vencimiento que llega antes del plazo no vence nada", async () => {
    const alta = await altaNueva(deps, payload);

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(23))).toBe("vigente");

    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");
  });

  it("el plazo se cumple justo en venceEl: un milisegundo antes no vence y a esa hora sí", async () => {
    const alta = await altaNueva(deps, payload);
    const venceEl = new Date((await leerAlta(alta.altaId)).venceEl!).getTime();

    expect(await vencerAlta(payload, alta.altaId, deps, new Date(venceEl - 1))).toBe("vigente");
    expect(await vencerAlta(payload, alta.altaId, deps, new Date(venceEl))).toBe("vencida");
  });

  it("con la transferencia rechazada, vence después del plazo extendido", async () => {
    const alta = await altaConTransferenciaInformada();
    enHoras(50);
    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), alta.cobro.id, "No encontramos esa transferencia.", deps);
    await avisarTransferenciasRechazadas(payload, deps, enHoras(50));
    const venceEl = new Date((await leerAlta(alta.altaId)).venceEl!).getTime();
    expect(venceEl).toBe(new Date(AHORA).getTime() + 122 * MS_DE_UNA_HORA);

    // Pasaron las 72 horas del pago, pero no las nuevas.
    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(100))).toBe("vigente");
    expect(await existe("clientas", alta.clientaId)).toBe(true);

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(123))).toBe("vencida");
    expect(await suscripcionesDe(alta.clientaId)).toEqual([expect.objectContaining({ estado: "dadaDeBaja", motivoDeBaja: "descartada" })]);
  });

  it("la limpieza de un alta no deja que se borre un archivo que usa un producto de otro cliente", async () => {
    const alta = await altaNueva(deps, payload);
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
    const medio = await subirMedio(clienta);
    const otro = await crearClienta({ sinSuscripcion: true });
    const producto = await crearProducto(otro);
    // La regla de los productos no deja armarlo así por la API: se arma el estado que una regla anterior pudo dejar.
    await payload.db.updateOne({ collection: "productos", id: producto.id, data: { imagen: medio.id }, returning: false });

    await expect(vencerAlta(payload, alta.altaId, deps, enHoras(25))).rejects.toThrow(ReglaIncumplida);

    // Se deshizo todo: el cliente, su sitio, la foto y el producto del otro siguen.
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect(await existe("sitios", alta.sitioId)).toBe(true);
    expect(await existe("medios", medio.id)).toBe(true);
    expect(await hayArchivo("medios", medio.filename!)).toBe(true);
    expect(await existe("productos", producto.id)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");
  });
});

describe("vencerAlta: lo que es de Axs y lo que no es del alta (ronda 1)", () => {
  it("una suscripción que Axs creó desde Cobros (no cortesía) da tocadaPorAxs, pendiente o activa: no se descarta ni se entregan accesos", async () => {
    // Con el mismo correo en el alta y en la suscripción: lo único que las distingue es que el alta todavía no pasó a `pagando`.
    const correoPendiente = `pendiente-${Date.now()}@ejemplo.invalid`;
    const correoActiva = `activa-${Date.now()}@ejemplo.invalid`;
    const pendiente = await altaNueva(deps, payload, { correo: correoPendiente });
    const activa = await altaNueva(deps, payload, { correo: correoActiva });
    const sPendiente = await crearSuscripcion({ id: pendiente.clientaId }, { estado: "pendiente", pagadoHasta: null, inicioDelServicio: null, correoDelPagador: correoPendiente });
    const sActiva = await crearSuscripcion({ id: activa.clientaId }, { correoDelPagador: correoActiva });

    for (const [alta, suscripcion] of [[pendiente, sPendiente], [activa, sActiva]] as const) {
      expect(await vencerAlta(payload, alta.altaId, deps, enHoras(25))).toEqual({ salteada: "tocadaPorAxs" });
      expect(await existe("clientas", alta.clientaId)).toBe(true);
      expect(await existe("sitios", alta.sitioId)).toBe(true);
      expect(await suscripcionesDe(alta.clientaId)).toEqual([expect.objectContaining({ id: suscripcion.id, estado: suscripcion.estado })]);
      expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vistaPrevia", venciendoDesde: null, saltadaPorque: "tocadaPorAxs" });
    }
    expect(vi.mocked(descartarSuscripcionPendiente)).not.toHaveBeenCalled();
    expect(deps.correo.enviados).toEqual([]);
  });

  it("una suscripción de Axs con el correo del alta pero sin la dirección de vuelta del alta, sobre un alta que ya estaba pagando y sin suscripción guardada, tampoco es del alta", async () => {
    const correo = `pagando-${Date.now()}@ejemplo.invalid`;
    const alta = await altaNueva(deps, payload, { correo });
    await escribirAlta(alta.altaId, { estado: "pagando" });
    await crearSuscripcion(
      { id: alta.clientaId },
      { estado: "pendiente", pagadoHasta: null, inicioDelServicio: null, correoDelPagador: correo, urlDeRetorno: `${SITIO_DE_AXS}/alta/listo/otraalta2345678901234567` },
    );

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(25))).toEqual({ salteada: "tocadaPorAxs" });

    expect(await existe("sitios", alta.sitioId)).toBe(true);
    expect(vi.mocked(descartarSuscripcionPendiente)).not.toHaveBeenCalled();
  });

  it("un pagador que cambió de método y de correo entre dos intentos igual tiene su alta limpiada (la segunda pendiente, o también descartada)", async () => {
    for (const segundaDescartada of [false, true]) {
      const alta = await altaConPagoPedido();
      const segundo = await pagarAlta(payload, alta.clave, pedidoDePago({ medio: "transferencia" }), deps);
      expect(segundo.estado).toBe("iniciado");
      const [primera, segunda] = await suscripcionesDe(alta.clientaId);
      expect(primera).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });
      expect(primera!.correoDelPagador).not.toBe(segunda!.correoDelPagador);
      if (segundaDescartada) await descartarSuscripcionPendiente(await peticionDeSistema(), segunda!.id, deps);
      vi.mocked(descartarSuscripcionPendiente).mockClear();

      expect(await vencerAlta(payload, alta.altaId, deps, enHoras(73))).toBe("vencida");

      expect(await existe("sitios", alta.sitioId)).toBe(false);
      expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vencida", nombre: null, marca: null, venciendoDesde: null });
      expect((await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true })).anonimizadaEn).toBeTruthy();
    }
  });

  it("si el proceso se cortó antes de guardar la suscripción nueva (el alta sigue apuntando a la descartada), la nueva sigue siendo del alta y se limpia", async () => {
    const alta = await altaConPagoPedido();
    const [primera] = await suscripcionesDe(alta.clientaId);
    // La segunda «Pagar» (otro método) descartó la primera y creó la segunda; el paso 3 no llegó a guardarla.
    expect((await pagarAlta(payload, alta.clave, pedidoDePago({ medio: "transferencia" }), deps)).estado).toBe("iniciado");
    const [descartada, nueva] = await suscripcionesDe(alta.clientaId);
    expect(descartada).toMatchObject({ id: primera!.id, estado: "dadaDeBaja", motivoDeBaja: "descartada" });
    expect(nueva).toMatchObject({ estado: "pendiente" });
    await escribirAlta(alta.altaId, { suscripcion: primera!.id });
    vi.mocked(descartarSuscripcionPendiente).mockClear();

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(73))).toBe("vencida");

    expect(vi.mocked(descartarSuscripcionPendiente)).toHaveBeenCalledWith(expect.anything(), nueva!.id, deps);
    expect(await existe("sitios", alta.sitioId)).toBe(false);
    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vencida", nombre: null, marca: null, venciendoDesde: null });
    expect((await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true })).anonimizadaEn).toBeTruthy();
  });

  it("un rechazo de B3 sobre una suscripción que no está paga no entrega accesos (pendiente, o terminada por otro motivo)", async () => {
    for (const terminada of [false, true]) {
      const alta = await altaConPagoPedido();
      const [suscripcion] = await suscripcionesDe(alta.clientaId);
      vi.mocked(descartarSuscripcionPendiente).mockImplementationOnce(async () => {
        if (terminada) await payload.db.updateOne({ collection: "suscripciones", id: suscripcion!.id, data: { estado: "dadaDeBaja", motivoDeBaja: "baja" }, returning: false });
        throw new ReglaIncumplida(MENSAJE_DEL_DESCARTE);
      });

      expect(await vencerAlta(payload, alta.altaId, deps, enHoras(73))).toEqual({ salteada: "pagoEnCurso" });

      expect(await existe("clientas", alta.clientaId)).toBe(true);
      expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "pagando", venciendoDesde: null, saltadaPorque: "pagoEnCurso" });
      const personas = await payload.find({ collection: "usuarios", where: { email: { equals: alta.correo } }, depth: 0, overrideAccess: true });
      expect(personas.totalDocs).toBe(0);
      expect(deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo)).toEqual([]);
    }
  });

  /** Retiene el candado `alta:<cliente>` (el de `iniciarSuscripcion` y «Borrar el contenido» del 5) hasta que se llame a `soltar`. */
  async function retenerElCandadoDelCliente(clientaId: number): Promise<{ dentro: Promise<void>; soltar: () => void; terminado: Promise<void> }> {
    let soltar!: () => void;
    let tomado!: () => void;
    const puerta = new Promise<void>((resolver) => (soltar = resolver));
    const dentro = new Promise<void>((resolver) => (tomado = resolver));
    const terminado = conCandado(payload, `alta:${clientaId}`, async () => {
      tomado();
      await puerta;
    });
    return { dentro, soltar, terminado };
  }

  const ESPERA_PARA_VER_QUE_ESPERA_MS = 600;

  it("el paso 1 espera el candado alta:<cliente>: no borra mientras otro lo tiene", async () => {
    const alta = await altaNueva(deps, payload);
    const retenido = await retenerElCandadoDelCliente(alta.clientaId);
    await retenido.dentro;

    const vence = vencerAlta(payload, alta.altaId, deps, enHoras(25));
    await new Promise((resolver) => setTimeout(resolver, ESPERA_PARA_VER_QUE_ESPERA_MS));
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");

    retenido.soltar();
    await retenido.terminado;
    expect(await vence).toBe("vencida");
    expect(await existe("clientas", alta.clientaId)).toBe(false);
  });

  it("el paso 3 espera el candado alta:<cliente>: no anonimiza mientras otro lo tiene", async () => {
    const alta = await altaConPagoPedido();
    let retenido: Awaited<ReturnType<typeof retenerElCandadoDelCliente>> | undefined;
    const verdadera = vi.mocked(descartarSuscripcionPendiente).getMockImplementation()!;
    vi.mocked(descartarSuscripcionPendiente).mockImplementation(async (...args) => {
      await verdadera(...args);
      retenido = await retenerElCandadoDelCliente(alta.clientaId);
      await retenido.dentro;
    });

    const vence = vencerAlta(payload, alta.altaId, deps, enHoras(73));
    while (retenido === undefined) await new Promise((resolver) => setTimeout(resolver, 20));
    await retenido.dentro;
    await new Promise((resolver) => setTimeout(resolver, ESPERA_PARA_VER_QUE_ESPERA_MS));
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
    expect(clienta.anonimizadaEn).toBeFalsy();
    expect(await existe("sitios", alta.sitioId)).toBe(true);

    retenido.soltar();
    await retenido.terminado;
    expect(await vence).toBe("vencida");
    expect(await existe("sitios", alta.sitioId)).toBe(false);
  });
});

describe("vencerAlta: tres fases y un solo candado a la vez (D49, D64)", () => {
  it("pagar y vencerAlta a la vez sobre un alta sin suscripción: o se paga o se vence, nunca una suscripción de un cliente borrado", async () => {
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      deps.reloj.fijarEn(AHORA);
      const alta = await altaNueva(deps, payload);
      const alVencer = new Date(new Date(AHORA).getTime() + 25 * MS_DE_UNA_HORA);

      const [pago, vencimiento] = await Promise.all([pagarAlta(payload, alta.clave, pedidoDePago(), deps), vencerAlta(payload, alta.altaId, deps, alVencer)]);

      const suscripciones = await suscripcionesDe(alta.clientaId);
      if (pago.estado === "iniciado") {
        expect(vencimiento).toBe("vigente");
        expect(suscripciones).toHaveLength(1);
        expect(await existe("clientas", alta.clientaId)).toBe(true);
        expect(await existe("sitios", alta.sitioId)).toBe(true);
        expect((await leerAlta(alta.altaId)).estado).toBe("pagando");
      } else {
        expect(pago.estado).toBe("noVale");
        expect(vencimiento).toBe("vencida");
        expect(suscripciones).toEqual([]);
        expect(await existe("clientas", alta.clientaId)).toBe(false);
        expect((await leerAlta(alta.altaId)).estado).toBe("vencida");
      }
    }
  });

  it("una corrida que murió con venciendoDesde escrito la retoma la siguiente (con la suscripción todavía pendiente)", async () => {
    const alta = await altaConPagoPedido();
    await escribirAlta(alta.altaId, { venciendoDesde: enHoras(73).toISOString() });
    expect(vi.mocked(descartarSuscripcionPendiente)).not.toHaveBeenCalled();

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(74))).toBe("vencida");

    expect(vi.mocked(descartarSuscripcionPendiente)).toHaveBeenCalledTimes(1);
    expect(await suscripcionesDe(alta.clientaId)).toEqual([expect.objectContaining({ estado: "dadaDeBaja", motivoDeBaja: "descartada" })]);
    expect(await existe("sitios", alta.sitioId)).toBe(false);
    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vencida", venciendoDesde: null });
  });

  it("una corrida que murió con venciendoDesde escrito la retoma la siguiente (con la suscripción ya descartada: cuenta como descartada)", async () => {
    const alta = await altaConPagoPedido();
    const [suscripcion] = await suscripcionesDe(alta.clientaId);
    await descartarSuscripcionPendiente(await peticionDeSistema(), suscripcion!.id, deps);
    vi.mocked(descartarSuscripcionPendiente).mockClear();
    await escribirAlta(alta.altaId, { venciendoDesde: enHoras(73).toISOString() });

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(74))).toBe("vencida");

    // No hay nada que descartar dos veces: B3 no se llama.
    expect(vi.mocked(descartarSuscripcionPendiente)).not.toHaveBeenCalled();
    expect(await existe("sitios", alta.sitioId)).toBe(false);
    expect(await leerAlta(alta.altaId)).toMatchObject({ estado: "vencida", venciendoDesde: null });
  });

  it("B3 corre con el candado del alta libre, y con venciendoDesde ya confirmado", async () => {
    const alta = await altaConPagoPedido();
    const sondeos: Array<{ libre: boolean; marca: unknown }> = [];
    const verdadera = vi.mocked(descartarSuscripcionPendiente).getMockImplementation()!;
    vi.mocked(descartarSuscripcionPendiente).mockImplementation(async (...args) => {
      sondeos.push({ libre: await sondear(alta.referencia), marca: (await filaDelAlta(alta.altaId))["venciendoDesde"] });
      return verdadera(...args);
    });

    await vencerAlta(payload, alta.altaId, deps, enHoras(73));

    expect(sondeos).toEqual([{ libre: true, marca: expect.anything() }]);
    expect(sondeos[0]!.marca).toBeTruthy();
  });

  it("el sondeo sí ve el candado cuando alguien lo tiene (el espía no pasa por la razón equivocada)", async () => {
    const alta = await altaNueva(deps, payload);

    const adentro = await conCandado(payload, alta.referencia, async () => sondear(alta.referencia));

    expect(adentro).toBe(false);
  });

  it("un error del proveedor en B3 deja venciendoDesde escrito y no borra nada: la corrida siguiente lo retoma", async () => {
    const alta = await altaConPagoPedido();
    vi.mocked(descartarSuscripcionPendiente).mockRejectedValueOnce(new Error("el proveedor no contestó"));

    await expect(vencerAlta(payload, alta.altaId, deps, enHoras(73))).rejects.toThrow("el proveedor no contestó");

    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect(await existe("sitios", alta.sitioId)).toBe(true);
    expect((await leerAlta(alta.altaId)).venciendoDesde).toBeTruthy();

    expect(await vencerAlta(payload, alta.altaId, deps, enHoras(74))).toBe("vencida");
    expect(await existe("sitios", alta.sitioId)).toBe(false);
  });
});

describe("avisarTransferenciasRechazadas y el correo de un solo mail (D51, D66, D68)", () => {
  async function altaConTransferenciaRechazada(motivo = "No encontramos esa transferencia."): Promise<AltaDePrueba & { correo: string; cobro: Cobro }> {
    const alta = await altaConTransferenciaInformada();
    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), alta.cobro.id, motivo, deps);
    return alta;
  }

  it("una transferencia rechazada manda transferenciaRechazadaDelAlta al correo del alta una vez y extiende venceEl 72 horas, con el pie del arrepentimiento", async () => {
    const alta = await altaConTransferenciaRechazada();
    const ahora = enHoras(50);

    const primera = await avisarTransferenciasRechazadas(payload, deps, ahora);
    const segunda = await avisarTransferenciasRechazadas(payload, deps, ahora);

    expect(primera).toMatchObject({ avisadas: 1, fallidas: 0 });
    expect(segunda).toMatchObject({ avisadas: 0, fallidas: 0 });
    const alAlta = deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo);
    expect(alAlta).toHaveLength(1);
    expect(alAlta[0]!.asunto).toBe("No pudimos confirmar tu transferencia");
    expect(alAlta[0]!.texto).toContain("No encontramos esa transferencia.");
    expect(alAlta[0]!.texto).toContain("$");
    expect(alAlta[0]!.texto.endsWith(pieDeLosCorreosALaClienta(enlaceDelBotonDeArrepentimiento()))).toBe(true);
    const fila = await leerAlta(alta.altaId);
    expect(new Date(fila.venceEl!).getTime()).toBe(ahora.getTime() + 72 * MS_DE_UNA_HORA);
    expect(fila.transferenciaRechazada).toMatchObject({ avisadaEn: ahora.toISOString() });
    expect(fila.estado).toBe("pagando");
  });

  it("el oyente de correos del 5 no manda transferenciaRechazada por ese rechazo: un solo correo a la persona (D68)", async () => {
    const alta = await altaConTransferenciaInformada();
    alSuceder(oyenteDeCorreos(() => deps));

    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), alta.cobro.id, "No encontramos esa transferencia.", deps);
    await entregarSucesos(payload, deps);
    await avisarTransferenciasRechazadas(payload, deps, enHoras(50));
    await entregarSucesos(payload, deps);

    const alAlta = deps.correo.enviados.filter((mensaje) => mensaje.para === alta.correo);
    expect(alAlta).toHaveLength(1);
    expect(alAlta[0]!.asunto).toBe("No pudimos confirmar tu transferencia");
    const filas = await payload.find({ collection: "avisos-enviados", where: { objeto: { equals: `cobro:${alta.cobro.id}` } }, depth: 0, overrideAccess: true, pagination: false });
    expect(filas.docs.map((fila) => fila.tipo)).toContain("altas.transferenciaRechazadaDelAlta");
    expect(filas.docs.map((fila) => fila.tipo)).not.toContain("transferenciaRechazada");
  });

  it("sí la manda para un cliente que no está en alta (lo que el 5 ya hace)", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const correo = `titular-${Date.now()}@ejemplo.invalid`;
    const sistema = await peticionDeSistema();
    const iniciada = await iniciarSuscripcion(
      sistema,
      { clientaId: clienta.id, plan: "generico", periodicidad: "mensual", medio: "transferencia", correoDelPagador: correo, urlDeRetorno: `${SITIO_DE_AXS}/alta/listo/abc` },
      deps,
    );
    if (iniciada.medio !== "transferencia") throw new Error("Se esperaba una transferencia.");
    await informarTransferencia(sistema, iniciada.cobroId, "Desde el Banco de Formosa a las 10", deps);
    alSuceder(oyenteDeCorreos(() => deps));

    await rechazarTransferencia(await peticionDe(await crearAdministradorAxs()), iniciada.cobroId, "No encontramos esa transferencia.", deps);
    await entregarSucesos(payload, deps);

    const filas = await payload.find({ collection: "avisos-enviados", where: { objeto: { equals: `cobro:${iniciada.cobroId}` } }, depth: 0, overrideAccess: true, pagination: false });
    expect(filas.docs.map((fila) => fila.tipo)).toContain("transferenciaRechazada");
    expect(deps.correo.enviados.some((mensaje) => mensaje.para === correo)).toBe(true);
  });
});

describe("avanzarAltas: accesos, huellas y consultas", () => {
  it("una pagada sin accesos los recibe", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: `titular-${Date.now()}@ejemplo.invalid` });
    await escribirAlta(alta.altaId, { estado: "pagada" });

    const resumen = await avanzarAltas(payload, deps, enHoras(1));

    expect(resumen.accesosEntregados).toBe(1);
    const fila = await leerAlta(alta.altaId);
    expect(fila.accesos).toMatchObject({ envio: "enviado", intentos: 1 });
    expect(fila.accesos?.persona).toBeTruthy();
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === fila.correo)).toHaveLength(1);

    // Una vez entregados, la corrida siguiente no vuelve a entregar nada.
    const otra = await avanzarAltas(payload, deps, enHoras(2));
    expect(otra.accesosEntregados).toBe(0);
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === fila.correo)).toHaveLength(1);
  });

  const correoQueNoSale: Correo & { recibidos: MensajeDeCorreo[] } = {
    recibidos: [],
    async enviar(mensaje) {
      this.recibidos.push(mensaje);
      return "noSalio";
    },
  };

  it("una con envio fallido los reintenta, y no pasa de cinco intentos", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: `titular-${Date.now()}@ejemplo.invalid` });
    correoQueNoSale.recibidos.length = 0;
    expect(await entregarAccesos(payload, alta.altaId, { correo: correoQueNoSale, reloj: deps.reloj })).toBe("fallido");
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 1 });

    // Con un correo que sale, el reintento es otra provisoria y otro correo.
    const reintento = await avanzarAltas(payload, deps, enHoras(1));
    expect(reintento).toMatchObject({ accesosReintentados: 1, accesosQueNoSalieron: 0 });
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "enviado", intentos: 2 });
    expect(deps.correo.enviados.filter((mensaje) => mensaje.asunto.startsWith("Tus accesos"))).toHaveLength(1);
  });

  it("un correo que nunca sale se reintenta hasta cinco veces y la sexta corrida no hace nada", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: `titular-${Date.now()}@ejemplo.invalid` });
    const sinAdaptador = { correo: correoQueNoSale, reloj: deps.reloj };
    correoQueNoSale.recibidos.length = 0;
    await entregarAccesos(payload, alta.altaId, sinAdaptador);

    const resumenes = [];
    for (let corrida = 1; corrida <= 8; corrida++) resumenes.push(await avanzarAltas(payload, { ...deps, correo: correoQueNoSale }, enHoras(corrida)));

    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 5 });
    // La entrega y cuatro reintentos: cinco correos en total, y nada después del tope.
    expect(correoQueNoSale.recibidos.filter((mensaje) => mensaje.asunto.startsWith("Tus accesos"))).toHaveLength(5);
    expect(resumenes.slice(0, 4).map((resumen) => resumen.accesosQueNoSalieron)).toEqual([1, 1, 1, 1]);
    expect(resumenes.slice(4).map((resumen) => resumen.accesosQueNoSalieron + resumen.accesosReintentados)).toEqual([0, 0, 0, 0]);
  });

  it("el reintento solo mira lo que necesita uno: un envío que salió no cambia la contraseña ni cuenta como fallido", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: `titular-${Date.now()}@ejemplo.invalid` });
    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("entregados");
    const antes = await leerAlta(alta.altaId);

    const resumen = await avanzarAltas(payload, deps, enHoras(1));

    expect(resumen).toMatchObject({ accesosReintentados: 0, accesosQueNoSalieron: 0, accesosEntregados: 0, fallidas: 0 });
    expect(await leerAlta(alta.altaId)).toMatchObject({ accesos: antes.accesos, historial: antes.historial });
    expect(deps.correo.enviados.filter((mensaje) => mensaje.asunto.startsWith("Tus accesos"))).toHaveLength(1);
  });

  it("un envío pendiente de hace un minuto no se reintenta ni cuenta como fallido", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: `titular-${Date.now()}@ejemplo.invalid` });
    const persona = await crearPersona({ tipo: "clienta", clientas: [] });
    const ahora = enHoras(1);
    await escribirAlta(alta.altaId, {
      estado: "pagada",
      accesos: { persona: persona.id, envio: "pendiente", entregadosEn: new Date(ahora.getTime() - 60_000).toISOString(), intentos: 1 },
    });

    const resumen = await avanzarAltas(payload, deps, ahora);

    expect(resumen).toMatchObject({ accesosReintentados: 0, accesosQueNoSalieron: 0, accesosEntregados: 0, fallidas: 0 });
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "pendiente", intentos: 1 });
    expect(deps.correo.enviados).toEqual([]);
  });

  it("la entrega de una pagada sin accesos y su reintento no corren en la misma corrida: un correo que no sale se intenta una vez", async () => {
    const alta = await altaNueva(deps, payload, { origen: "axs", correo: `titular-${Date.now()}@ejemplo.invalid` });
    await escribirAlta(alta.altaId, { estado: "pagada" });
    correoQueNoSale.recibidos.length = 0;

    const resumen = await avanzarAltas(payload, { ...deps, correo: correoQueNoSale }, enHoras(1));

    expect(resumen).toMatchObject({ accesosEntregados: 0, accesosReintentados: 0, accesosQueNoSalieron: 1 });
    expect(correoQueNoSale.recibidos.filter((mensaje) => mensaje.asunto.startsWith("Tus accesos"))).toHaveLength(1);
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 1 });
  });

  it("una huella de la dirección de 25 horas se borra, en altas y en consultas; una de 23, no", async () => {
    const ahora = new Date(AHORA);
    const hace = (horas: number): string => new Date(ahora.getTime() - horas * MS_DE_UNA_HORA).toISOString();
    const alta25 = await crearFilaDeAlta({ huellaDeLaDireccion: "huella-alta-25", createdAt: hace(25) });
    const alta23 = await crearFilaDeAlta({ huellaDeLaDireccion: "huella-alta-23", createdAt: hace(23) });
    const consulta25 = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", huellaDeLaDireccion: "huella-consulta-25", createdAt: hace(25) });
    const consulta23 = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", huellaDeLaDireccion: "huella-consulta-23", createdAt: hace(23) });

    const resumen = await avanzarAltas(payload, deps, ahora);

    expect(resumen.huellasBorradas).toBe(2);
    expect((await filaDelAlta(alta25.id))["huellaDeLaDireccion"]).toBeNull();
    expect((await filaDelAlta(consulta25.id))["huellaDeLaDireccion"]).toBeNull();
    expect((await filaDelAlta(alta23.id))["huellaDeLaDireccion"]).toBe("huella-alta-23");
    expect((await filaDelAlta(consulta23.id))["huellaDeLaDireccion"]).toBe("huella-consulta-23");
  });

  it("una consulta de 181 días se borra y una de 179 no", async () => {
    const ahora = new Date(AHORA);
    const hace = (dias: number): string => new Date(ahora.getTime() - dias * MS_DE_UN_DIA).toISOString();
    const vieja = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", createdAt: hace(181) });
    const reciente = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", createdAt: hace(179) });
    const delGenerico = await crearFilaDeAlta({ plan: "generico", estado: "consulta", createdAt: hace(200) });
    const unAltaVencida = await crearFilaDeAlta({ plan: "generico", estado: "vencida", createdAt: hace(400) });

    const resumen = await avanzarAltas(payload, deps, ahora);

    expect(resumen.consultasBorradas).toBe(2);
    const quedan = await payload.db.find<{ id: number }>({ collection: "altas", where: { id: { in: [vieja.id, reciente.id, delGenerico.id, unAltaVencida.id] } }, pagination: false });
    // Las consultas de más de 180 días (también la de quien quería el genérico) se van; el reciente y el embudo de las vencidas quedan.
    expect(quedan.docs.map((fila) => fila.id).sort()).toEqual([reciente.id, unAltaVencida.id].sort());
  });

  /** Las consultas de un día, de la más vieja a la más nueva: `Persona 0` es la primera. Cada una, un minuto después de la anterior. */
  async function consultasDelDia(desde: Date, cuantas: number): Promise<void> {
    for (let n = 0; n < cuantas; n++) {
      await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", nombre: `Persona ${n}`, createdAt: new Date(desde.getTime() + n * 60_000).toISOString() });
    }
  }

  it("pasadas 10 consultas del día sale un solo consultasDelDia, con las que pasaron de 10 y al día siguiente", async () => {
    const dia = new Date("2027-03-10T09:00:00-03:00");
    await consultasDelDia(dia, 12);
    // Una más, llegada después de todo lo demás del día: también tiene que estar en el correo.
    await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", nombre: "Persona tardía", createdAt: new Date("2027-03-10T23:30:00-03:00").toISOString() });

    // Durante el día no sale: el día no cerró y todavía pueden llegar más.
    const delMismoDia = await avanzarAltas(payload, deps, new Date("2027-03-10T23:45:00-03:00"));
    expect(delMismoDia.consultasDelDia).toBe(false);
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === CORREO_DE_AXS)).toEqual([]);

    const alDiaSiguiente = await avanzarAltas(payload, deps, new Date("2027-03-11T00:05:00-03:00"));
    const otraVez = await avanzarAltas(payload, deps, new Date("2027-03-11T12:00:00-03:00"));

    expect(alDiaSiguiente.consultasDelDia).toBe(true);
    expect(otraVez.consultasDelDia).toBe(false);
    const aAxs = deps.correo.enviados.filter((mensaje) => mensaje.para === CORREO_DE_AXS);
    expect(aAxs).toHaveLength(1);
    // Las que pasaron de 10: la 11, la 12 y la tardía. Las diez primeras ya habían salido una por una.
    expect(aAxs[0]!.asunto).toBe("Consultas del día: 3");
    for (const nombre of ["Persona 10", "Persona 11", "Persona tardía"]) expect(aAxs[0]!.texto).toContain(`- ${nombre}:`);
    for (const nombre of ["Persona 0", "Persona 9"]) expect(aAxs[0]!.texto).not.toContain(`- ${nombre}:`);
  });

  it("un día que pasó sin corrida se avisa en la siguiente que corre, una sola vez", async () => {
    await consultasDelDia(new Date("2027-03-10T09:00:00-03:00"), 12);

    await avanzarAltas(payload, deps, new Date("2027-03-12T08:00:00-03:00"));
    await avanzarAltas(payload, deps, new Date("2027-03-12T09:00:00-03:00"));

    const aAxs = deps.correo.enviados.filter((mensaje) => mensaje.para === CORREO_DE_AXS);
    expect(aAxs.map((mensaje) => mensaje.asunto)).toEqual(["Consultas del día: 2"]);
  });

  it("con 10 consultas o menos en el día no sale consultasDelDia", async () => {
    await consultasDelDia(new Date("2027-03-10T09:00:00-03:00"), 10);

    const resumen = await avanzarAltas(payload, deps, new Date("2027-03-11T12:00:00-03:00"));

    expect(resumen.consultasDelDia).toBe(false);
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === CORREO_DE_AXS)).toEqual([]);
  });
});

describe("avanzarAltas: la corrida", () => {
  it("dos corridas a la vez no se pisan: la segunda responde otraCorridaEnCurso sin tocar nada", async () => {
    const alta = await altaNueva(deps, payload);
    const ahora = enHoras(25);
    let segunda: Awaited<ReturnType<typeof avanzarAltas>> | undefined;

    const primera = await conCandadoDeLaCorrida(payload, "altas:avanzar", async () => {
      segunda = await avanzarAltas(payload, deps, ahora);
      return "retenida";
    });

    expect(primera).toEqual({ tomado: true, resultado: "retenida" });
    expect(segunda).toMatchObject({ otraCorridaEnCurso: true, vencidas: 0, fallidas: 0 });
    expect(await existe("clientas", alta.clientaId)).toBe(true);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");
    // Soltado el candado, la corrida corre y vence.
    expect(await avanzarAltas(payload, deps, ahora)).toMatchObject({ otraCorridaEnCurso: false, vencidas: 1 });
  });

  it("correrlo dos veces el mismo día no cambia nada la segunda", async () => {
    const vencida = await altaNueva(deps, payload);
    const pagando = await altaConPagoPedido("transferencia");
    const ahora = enHoras(25);
    const primera = await avanzarAltas(payload, deps, ahora);
    expect(primera).toMatchObject({ vencidas: 1, fallidas: 0 });
    const antes = JSON.stringify([await leerAlta(vencida.altaId), await leerAlta(pagando.altaId)]);
    const correosAntes = deps.correo.enviados.length;

    const segunda = await avanzarAltas(payload, deps, ahora);

    expect(segunda).toMatchObject({ vencidas: 0, descartadas: 0, accesosEntregados: 0, accesosReintentados: 0, rechazosAvisados: 0, huellasBorradas: 0, consultasBorradas: 0, correosBorrados: 0, fallidas: 0 });
    expect(JSON.stringify([await leerAlta(vencida.altaId), await leerAlta(pagando.altaId)])).toBe(antes);
    expect(deps.correo.enviados).toHaveLength(correosAntes);
  });

  it("la corrida vence, salta y cuenta cada una por su motivo", async () => {
    const sinPagar = await altaNueva(deps, payload);
    const informada = await altaConTransferenciaInformada();
    const tocada = await altaNueva(deps, payload);
    await crearCortesia({ id: tocada.clientaId });

    const resumen = await avanzarAltas(payload, deps, enHoras(100));

    expect(resumen).toMatchObject({ vencidas: 1, salteadas: { pagoEnCurso: 0, transferenciaInformada: 1, tocadaPorAxs: 1 }, fallidas: 0, otraCorridaEnCurso: false });
    expect((await leerAlta(sinPagar.altaId)).estado).toBe("vencida");
    expect((await leerAlta(informada.altaId)).estado).toBe("pagando");
    expect((await leerAlta(tocada.altaId)).estado).toBe("vistaPrevia");
  });

  it("un alta que falla no frena a las demás: se cuenta fallida y la corrida sigue", async () => {
    const buena = await altaNueva(deps, payload);
    const mala = await altaConPagoPedido();
    vi.mocked(descartarSuscripcionPendiente).mockRejectedValueOnce(new Error("el proveedor no contestó"));
    deps.reloj.fijarEn(AHORA);

    const resumen = await avanzarAltas(payload, deps, enHoras(100));

    expect(resumen.fallidas).toBe(1);
    expect(resumen.vencidas).toBe(1);
    expect((await leerAlta(buena.altaId)).estado).toBe("vencida");
    expect((await leerAlta(mala.altaId)).venciendoDesde).toBeTruthy();
    // La corrida siguiente retoma la que quedó a medias.
    expect(await avanzarAltas(payload, deps, enHoras(101))).toMatchObject({ vencidas: 1, fallidas: 0 });
    expect((await leerAlta(mala.altaId)).estado).toBe("vencida");
  });

  it("la salida no lleva ningún dato personal", async () => {
    const vencida = await altaNueva(deps, payload);
    const filaVencida = await leerAlta(vencida.altaId);
    await escribirAlta(vencida.altaId, { correo: "dato.personal@ejemplo.invalid", huellaDeLaDireccion: "huella-secreta" });
    // Una que falla (pagada sin un correo al que mandar los accesos) para que el log tenga qué decir.
    const sinCorreo = await altaNueva(deps, payload, { origen: "axs" });
    await escribirAlta(sinCorreo.altaId, { estado: "pagada" });
    const huella = await crearFilaDeAlta({ huellaDeLaDireccion: "huella-de-otra", createdAt: new Date(new Date(AHORA).getTime() - 30 * MS_DE_UNA_HORA).toISOString() });
    const loQueSeDijo = espiarLosLogs();

    const resumen = await avanzarAltas(payload, deps, enHoras(25));

    expect(resumen.fallidas).toBeGreaterThan(0);
    const todo = `${JSON.stringify(resumen)}${loQueSeDijo()}`;
    for (const dato of [filaVencida.marca!, "dato.personal@ejemplo.invalid", "huella-secreta", "huella-de-otra"]) {
      expect(todo).not.toContain(dato);
    }
    expect(huella.id).toBeGreaterThan(0);
    // El resumen son solo números, un booleano y el conteo de los saltos.
    expect(Object.values(resumen).every((valor) => ["number", "boolean", "object"].includes(typeof valor))).toBe(true);
  });
});

describe("la clave de la persona que recibe sus accesos", () => {
  it("una persona que ya tenía cuenta con ese correo: los accesos no la tocan y la corrida no insiste", async () => {
    const correo = `ya-tenia-${Date.now()}@ejemplo.invalid`;
    const existente = await payload.create({
      collection: "usuarios",
      data: { email: correo, password: "una-clave-que-ya-tenia-12", nombre: "Ya tenía", tipo: "clienta", alcance: "asignadas", clientas: [], perfiles: [] } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const alta = await altaNueva(deps, payload, { origen: "axs", correo });
    await escribirAlta(alta.altaId, { estado: "pagada" });

    const primera = await avanzarAltas(payload, deps, enHoras(1));
    const segunda = await avanzarAltas(payload, deps, enHoras(2));

    expect(primera.fallidas).toBe(0);
    expect(segunda.fallidas).toBe(0);
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "correoEnUso" });
    expect((await payload.findByID({ collection: "usuarios", id: existente.id, depth: 0, overrideAccess: true })) as Usuario).toMatchObject({ id: existente.id });
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === correo)).toEqual([]);
    expect(alta.altaId).toBeGreaterThan(0);
  });

  it("informar la transferencia desde el alta no cambia lo que la corrida avisa", async () => {
    const alta = await altaConPagoPedido("transferencia");
    deps.reloj.fijarEn(AHORA);
    const clave = alta.clave;
    expect(await informarTransferenciaDelAlta(payload, clave, "Desde el Banco de Formosa a las 10", deps)).toEqual({ estado: "informada" });

    const resumen = await avanzarAltas(payload, deps, enHoras(1));

    expect(resumen.rechazosAvisados).toBe(0);
  });
});

/** Una vez por candado de conexión: la corrida no deja ninguna transacción abierta ni una conexión del pool retenida. */
describe("el pool", () => {
  it("una corrida con varias altas no deja el pool agotado", async () => {
    for (let n = 0; n < 4; n++) await altaNueva(deps, payload);

    const resumen = await avanzarAltas(payload, deps, enHoras(25));

    expect(resumen.vencidas).toBe(4);
    // Si alguna conexión hubiera quedado tomada, estas dos esperas no podrían correr a la vez.
    await Promise.all([conCandado(payload, "pool-1", async () => 1), conCandado(payload, "pool-2", async () => 2)]);
  });
});
