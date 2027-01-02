import type { Payload } from "payload";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { olvidarOyentes } from "@/cobros/eventos";
import { avanzar } from "@/cobros/servicios/avanzar";
import {
  MENSAJE_DEL_DISENO_EMPEZADO,
  MENSAJE_SIN_EL_NOMBRE_DEL_SITIO,
  arrepentirse,
  arrepentirseDesdeElPanel,
  darDeBaja,
  deshacerLaBaja,
  marcarElDisenoEmpezado,
} from "@/cobros/servicios/baja";
import { abrirRevision, aplicarPagoDelProveedor } from "@/cobros/servicios/aplicarPagoGuardado";
import { cobrarElDisenoPorTransferencia, crearCobroUnico, disenoPagado } from "@/cobros/servicios/cobroUnico";
import { confirmarTransferencia, informarTransferencia } from "@/cobros/servicios/transferencias";
import { pesos } from "@/cobros/dominio/dinero";
import { MENSAJE_CON_LA_BAJA_PEDIDA, MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA, pedirDebito } from "@/cobros/servicios/iniciarSuscripcion";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { procesarAviso } from "@/cobros/servicios/procesarAviso";
import { servicioDisponible } from "@/cobros/servicios/servicioDisponible";
import type { Clienta, Cobro, RevisionDeCobro, Suscripcion } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * La baja, deshacerla y el arrepentimiento desde el panel (diseño de suscripciones y cobros, sección 14; D13, D14, D40, D43, D47, D55):
 * la baja cancela el débito en el momento y deja el sitio hasta `pagadoHasta`, que queda como `terminadaEn` en el mismo pedido, así ningún
 * pago extiende; el arrepentimiento baja el sitio en ese momento y pide la devolución a una persona de Axs. Ningún test llama a Mercado
 * Pago: el proveedor es siempre el falso. El reloj está en el 10 de marzo de 2027 a las 12:00 de Argentina, con el servidor en UTC.
 */

// Las rutas del panel entregan los sucesos con `after` de `next/server`, que solo existe dentro de una petición de Next.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const RETORNO = "https://axs.ejemplo.invalid/panel";
const MS_DE_UN_DIA = 86_400_000;

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  // Los sucesos quedan en la bandeja y se leen de la base: ningún oyente (los correos los prueba `correos.test.ts`).
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
});

function iso(instante: string): string {
  return new Date(instante).toISOString();
}

function dias(n: number, desde = AHORA): string {
  return new Date(new Date(desde).getTime() + n * MS_DE_UN_DIA).toISOString();
}

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
  titular: UsuarioDeTest;
  debito: { id: string; urlDePago: string };
  /** El cobro del primer período, aprobado. */
  primerPago: Cobro;
}

/**
 * Un cliente con su Titular y una suscripción automática mensual pagada hasta `pagadoHasta`, con su débito autorizado en el falso y el
 * cobro del primer período aprobado en `primerPago`. El nombre del sitio es el dominio del cliente.
 */
async function unCaso(opciones: { pagadoHasta?: string; primerPago?: string; datos?: Partial<Suscripcion> } = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Lucía Benítez ${contador}`, dominio: `lucia-${contador}.ejemplo.invalid` });
  const titular = await crearDuena(clienta);
  const referencia = nuevaReferencia();
  const debito = await deps.proveedor.crearSuscripcion(
    { referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: RETORNO, motivo: "Servicio" },
    `${referencia}-1`,
  );
  deps.proveedor.autorizarDebito(debito.id);
  const primerPago = opciones.primerPago ?? iso("2027-03-06T12:00:00-03:00");
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "activa",
    inicioDelServicio: primerPago,
    pagadoHasta: opciones.pagadoHasta ?? dias(20),
    correoDelPagador: "lucia@ejemplo.invalid",
    urlDeRetorno: RETORNO,
    debitos: [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true, urlDePago: debito.urlDePago }],
    ...opciones.datos,
  });
  const cobro = await crearCobro(clienta, {
    suscripcion: suscripcion.id,
    concepto: "periodo",
    estado: "aprobado",
    aprobadoEn: primerPago,
    periodoDesde: primerPago,
    periodoHasta: suscripcion.pagadoHasta ?? null,
    idDelDebito: debito.id,
  });
  return { clienta, suscripcion, titular, debito, primerPago: cobro };
}

async function guardada(s: Pick<Suscripcion, "id">): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true });
}

async function sucesosDe(s: Pick<Suscripcion, "id">): Promise<unknown[]> {
  const { docs } = await payload.find({
    collection: "sucesos-pendientes",
    where: { suscripcion: { equals: s.id } },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs.map((fila) => fila.datos);
}

async function revisionesDe(s: Pick<Suscripcion, "id">, tipo: string): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({
    collection: "revisiones-de-cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { tipo: { equals: tipo } }] },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

function cancelacionesPedidas(): unknown[] {
  return deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion").map((llamada) => llamada.argumentos[0]);
}

async function guardarElAvisoDe(recurso: { id: string }, topico: string): Promise<number> {
  const aviso = deps.proveedor.verificarAviso(deps.proveedor.avisoFirmadoDe(recurso, topico));
  if (aviso === null) throw new Error("El aviso del falso tiene que verificar.");
  return (await guardarAviso(payload, aviso, deps.reloj.ahora())).id;
}

describe("la baja", () => {
  it("la baja sin el nombre exacto del sitio se rechaza con su mensaje", async () => {
    const caso = await unCaso();
    const req = await peticionDe(caso.titular);
    for (const nombreDelSitio of ["", "otro.ejemplo.invalid", caso.clienta.dominio!.toUpperCase(), `${caso.clienta.dominio}x`]) {
      const intento = darDeBaja(req, { nombreDelSitio }, deps);
      await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
      await expect(intento).rejects.toThrow(MENSAJE_SIN_EL_NOMBRE_DEL_SITIO);
    }

    const s = await guardada(caso.suscripcion);
    expect(s.bajaPedidaEn ?? null).toBeNull();
    expect(s.terminadaEn ?? null).toBeNull();
    expect(s.debitos?.[0]).toMatchObject({ estado: "autorizado", vigente: true });
    expect(cancelacionesPedidas()).toEqual([]);
  });

  it("la baja cancela el débito en el momento y el sitio sigue hasta pagadoHasta", async () => {
    const caso = await unCaso();
    const pagadoHasta = caso.suscripcion.pagadoHasta!;
    const { terminaEn } = await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: ` ${caso.clienta.dominio} `, motivo: "Cierro el local." }, deps);

    expect(terminaEn).toBe(pagadoHasta);
    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "activa", bajaPedidaEn: iso(AHORA), terminadaEn: pagadoHasta, motivoDeBaja: "Cierro el local." });
    // Cancelado en Mercado Pago ya, no al terminar el período.
    expect(cancelacionesPedidas()).toEqual([caso.debito.id]);
    expect(s.debitos?.[0]).toMatchObject({ estado: "cancelado", vigente: false });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(true);
    expect(await servicioDisponible(payload, caso.clienta.id, new Date(new Date(pagadoHasta).getTime() - 60_000))).toBe(true);
    expect(await servicioDisponible(payload, caso.clienta.id, new Date(new Date(pagadoHasta).getTime() + 1))).toBe(false);
    // La confirmación sale con la fecha en que termina; que se dio de baja, recién cuando termina.
    expect(await sucesosDe(caso.suscripcion)).toEqual([
      { tipo: "bajaPedida", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, terminaEn: pagadoHasta },
    ]);
  });

  it("después pasa a dadaDeBaja y seBorraDesde es pagadoHasta más 60 días", async () => {
    const caso = await unCaso();
    const pagadoHasta = caso.suscripcion.pagadoHasta!;
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);

    deps.reloj.fijarEn(new Date(new Date(pagadoHasta).getTime() + 3_600_000).toISOString());
    await avanzar(payload, deps);

    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "dadaDeBaja", terminadaEn: pagadoHasta, seBorraDesde: dias(60, pagadoHasta) });
    expect(await sucesosDe(caso.suscripcion)).toContainEqual({
      tipo: "suscripcionDadaDeBaja",
      clientaId: caso.clienta.id,
      suscripcionId: caso.suscripcion.id,
      causa: "baja",
    });
  });

  it("pedir la baja dos veces no cambia nada la segunda", async () => {
    const caso = await unCaso();
    const req = await peticionDe(caso.titular);
    await darDeBaja(req, { nombreDelSitio: caso.clienta.dominio!, motivo: "Primero." }, deps);
    deps.reloj.avanzar(MS_DE_UN_DIA);
    await darDeBaja(req, { nombreDelSitio: caso.clienta.dominio!, motivo: "Después." }, deps);

    expect(await guardada(caso.suscripcion)).toMatchObject({ bajaPedidaEn: iso(AHORA), motivoDeBaja: "Primero." });
    expect(await sucesosDe(caso.suscripcion)).toHaveLength(1);
  });

  it("si la cancelación del débito falla al dar de baja, la baja vale igual y el débito queda cancelando", async () => {
    const caso = await unCaso();
    deps.proveedor.fallarCancelacion(1);
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);

    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ bajaPedidaEn: iso(AHORA), terminadaEn: caso.suscripcion.pagadoHasta });
    expect(s.debitos?.[0]).toMatchObject({ estado: "cancelando", vigente: false });
  });

  it("un débito cortado se completa con su clave antes de cancelarlo", async () => {
    const caso = await unCaso();
    // El pedido del intento 2 llegó a Mercado Pago y la respuesta se perdió: la fila quedó `pedido` sin id.
    const cortado = await deps.proveedor.crearSuscripcion(
      { referencia: caso.suscripcion.referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: RETORNO, motivo: "Servicio" },
      `${caso.suscripcion.referencia}-2`,
    );
    await payload.update({
      collection: "suscripciones",
      id: caso.suscripcion.id,
      data: { debitos: [...(caso.suscripcion.debitos ?? []), { intento: 2, estado: "pedido", vigente: false }] },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);

    const filas = (await guardada(caso.suscripcion)).debitos ?? [];
    expect(filas.find((fila) => fila.intento === 2)).toMatchObject({ idDelDebito: cortado.id, estado: "cancelado", vigente: false });
    expect(cancelacionesPedidas().sort()).toEqual([caso.debito.id, cortado.id].sort());
  });

  it("la baja de una suscripción sin período pagado (una cortesía) termina en el momento", async () => {
    const caso = await unCaso({ datos: { medio: "cortesia", motivoDeCortesia: "Sitio de muestra de Axs", pagadoHasta: null, debitos: [] } });
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);

    expect(await guardada(caso.suscripcion)).toMatchObject({ estado: "dadaDeBaja", terminadaEn: iso(AHORA), seBorraDesde: dias(60) });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
    expect(await sucesosDe(caso.suscripcion)).toEqual([
      { tipo: "bajaPedida", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, terminaEn: iso(AHORA) },
      { tipo: "suscripcionDadaDeBaja", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, causa: "baja" },
    ]);
  });

  it("la Editora no da de baja ni se arrepiente", async () => {
    const caso = await unCaso();
    const editora = await crearEditora(caso.clienta);
    await expect(darDeBaja(await peticionDe(editora), { nombreDelSitio: caso.clienta.dominio! }, deps)).rejects.toBeInstanceOf(PermisoDenegado);
    await expect(arrepentirseDesdeElPanel(await peticionDe(editora), deps)).rejects.toBeInstanceOf(PermisoDenegado);
    const respuesta = await pedir("POST", "/api/cobros/panel/baja", { como: editora, json: { nombreDelSitio: caso.clienta.dominio } });
    expect(respuesta.status).toBe(403);

    const s = await guardada(caso.suscripcion);
    expect(s.bajaPedidaEn ?? null).toBeNull();
    expect(s.terminadaEn ?? null).toBeNull();
    expect(cancelacionesPedidas()).toEqual([]);
  });

  it("la ruta pide JSON y responde hasta cuándo sigue el sitio", async () => {
    const caso = await unCaso();
    expect((await pedir("POST", "/api/cobros/panel/baja", { como: caso.titular })).status).toBe(415);
    const respuesta = await pedir("POST", "/api/cobros/panel/baja", { como: caso.titular, json: { nombreDelSitio: caso.clienta.dominio, monto: 1 } });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: true, terminaEn: caso.suscripcion.pagadoHasta });
  });
});

describe("un pago después de la baja", () => {
  it("un cobro aprobado del débito entre el pedido de la baja y pagadoHasta no extiende y abre reembolsoPedido", async () => {
    const caso = await unCaso();
    // La cancelación no entra: el débito sigue vivo en Mercado Pago y cobra el período siguiente antes de que termine.
    deps.proveedor.fallarCancelacion(1);
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);
    deps.reloj.fijarEn(dias(19));

    const { cobro } = deps.proveedor.cobrarDebito(caso.debito.id, "aprobado");
    expect(await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps)).toBe("procesado");

    const s = await guardada(caso.suscripcion);
    expect(s.pagadoHasta).toBe(caso.suscripcion.pagadoHasta);
    expect(s.terminadaEn).toBe(caso.suscripcion.pagadoHasta);
    expect(await revisionesDe(caso.suscripcion, "reembolsoPedido")).toHaveLength(1);
  });

  it("un cobro aprobado del débito que llega después de la baja no extiende, la suscripción sigue dadaDeBaja y abre reembolsoPedido", async () => {
    const caso = await unCaso();
    deps.proveedor.fallarCancelacion(1);
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);
    deps.reloj.fijarEn(dias(21));
    await avanzar(payload, deps);

    const { cobro } = deps.proveedor.cobrarDebito(caso.debito.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps);

    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "dadaDeBaja", pagadoHasta: caso.suscripcion.pagadoHasta });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
    expect(await revisionesDe(caso.suscripcion, "reembolsoPedido")).toHaveLength(1);
  });
});

describe("deshacer la baja", () => {
  it("deshacer la baja antes del fin crea un débito con inicio en pagadoHasta", async () => {
    const caso = await unCaso();
    const pagadoHasta = caso.suscripcion.pagadoHasta!;
    const req = await peticionDe(caso.titular);
    await darDeBaja(req, { nombreDelSitio: caso.clienta.dominio! }, deps);
    deps.reloj.fijarEn(dias(5));

    const { urlDePago } = await deshacerLaBaja(req, deps);

    const s = await guardada(caso.suscripcion);
    expect(s.bajaPedidaEn ?? null).toBeNull();
    expect(s.terminadaEn ?? null).toBeNull();
    const nuevo = (s.debitos ?? []).find((fila) => fila.intento === 2);
    expect(nuevo).toMatchObject({ vigente: true, estado: "pendiente", inicio: pagadoHasta });
    expect(urlDePago).toBe(nuevo?.urlDePago);
    const pedido = deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").at(-1)?.argumentos[0] as { inicio?: Date };
    expect(pedido.inicio?.toISOString()).toBe(pagadoHasta);
    // Ya no está terminada: un pago del débito nuevo vuelve a extender.
    expect(await servicioDisponible(payload, caso.clienta.id, new Date(new Date(pagadoHasta).getTime() + 1))).toBe(true);
  });

  it("deshacer la baja después de pagadoHasta se rechaza y no pide ningún débito", async () => {
    const caso = await unCaso();
    const req = await peticionDe(caso.titular);
    await darDeBaja(req, { nombreDelSitio: caso.clienta.dominio! }, deps);
    deps.reloj.fijarEn(dias(20, caso.suscripcion.pagadoHasta!));
    const pedidosAntes = deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").length;

    await expect(deshacerLaBaja(req, deps)).rejects.toBeInstanceOf(ReglaIncumplida);
    expect((await guardada(caso.suscripcion)).terminadaEn).toBe(caso.suscripcion.pagadoHasta);
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion")).toHaveLength(pedidosAntes);
  });
});

describe("el arrepentimiento", () => {
  it("arrepentirse el día 10 vale y el 11 no", async () => {
    const primerPago = iso("2027-03-01T12:00:00-03:00");
    const aTiempo = await unCaso({ primerPago, pagadoHasta: iso("2027-04-01T12:00:00-03:00") });
    const tarde = await unCaso({ primerPago, pagadoHasta: iso("2027-04-01T12:00:00-03:00") });

    deps.reloj.fijarEn("2027-03-11T23:59:00-03:00");
    await arrepentirse(payload, aTiempo.suscripcion.id, deps, "panel");
    expect((await guardada(aTiempo.suscripcion)).estado).toBe("dadaDeBaja");

    deps.reloj.fijarEn("2027-03-12T00:00:00-03:00");
    const intento = arrepentirse(payload, tarde.suscripcion.id, deps, "panel");
    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow("El plazo para arrepentirse terminó el 11 de marzo de 2027.");
    const s = await guardada(tarde.suscripcion);
    expect(s).toMatchObject({ estado: "activa", terminadaEn: null });
    expect(s.debitos?.[0]).toMatchObject({ estado: "autorizado", vigente: true });
  });

  it("arrepentirse abre reembolsoPedido con el monto y servicioDisponible da falso en ese mismo momento, aunque pagadoHasta esté a 25 días", async () => {
    const caso = await unCaso({ pagadoHasta: dias(25) });
    await arrepentirse(payload, caso.suscripcion.id, deps, "panel");

    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "dadaDeBaja", terminadaEn: iso(AHORA), pagadoHasta: dias(25), seBorraDesde: dias(60) });
    expect(s.debitos?.[0]).toMatchObject({ estado: "cancelado", vigente: false });
    const [revision, ...otras] = await revisionesDe(caso.suscripcion, "reembolsoPedido");
    expect(otras).toEqual([]);
    expect(revision?.cobro).toBe(caso.primerPago.id);
    expect(revision?.detalle).toContain("$29.900");
    expect(await sucesosDe(caso.suscripcion)).toEqual([
      { tipo: "suscripcionDadaDeBaja", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, causa: "arrepentimiento" },
    ]);
  });

  it("arrepentirse después de pedir la baja baja el sitio en el momento, con la causa del arrepentimiento", async () => {
    const caso = await unCaso();
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);
    await arrepentirse(payload, caso.suscripcion.id, deps, "panel");

    expect(await guardada(caso.suscripcion)).toMatchObject({ estado: "dadaDeBaja", terminadaEn: iso(AHORA) });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
    // `avanzar` no ve ningún cambio: no anota otra baja con la causa `baja`.
    await avanzar(payload, deps);
    const causas = (await sucesosDe(caso.suscripcion)).flatMap((suceso) =>
      (suceso as { tipo: string; causa?: string }).tipo === "suscripcionDadaDeBaja" ? [(suceso as { causa: string }).causa] : [],
    );
    expect(causas).toEqual(["arrepentimiento"]);
  });

  it("un pago que llega después del arrepentimiento no extiende ni reactiva", async () => {
    const caso = await unCaso();
    deps.proveedor.fallarCancelacion(1);
    await arrepentirse(payload, caso.suscripcion.id, deps, "panel");

    const { cobro } = deps.proveedor.cobrarDebito(caso.debito.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps);

    expect(await guardada(caso.suscripcion)).toMatchObject({ estado: "dadaDeBaja", pagadoHasta: caso.suscripcion.pagadoHasta });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
    expect(await revisionesDe(caso.suscripcion, "reembolsoPedido")).toHaveLength(2);
  });

  it("desde el panel se arrepiente la suscripción del cliente del espacio, por su ruta", async () => {
    const caso = await unCaso();
    const respuesta = await pedir("POST", "/api/cobros/panel/arrepentimiento", { como: caso.titular, json: {} });
    expect(respuesta.status).toBe(200);
    expect((await guardada(caso.suscripcion)).estado).toBe("dadaDeBaja");
  });
});

describe("ningún débito sigue vivo después del fin (ronda 1)", () => {
  it("pedir un débito con la baja pedida se rechaza con su mensaje y no agrega ninguno", async () => {
    const caso = await unCaso();
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);
    const filasAntes = (await guardada(caso.suscripcion)).debitos ?? [];

    const intento = pedirDebito(payload, caso.suscripcion.id, deps, { inicio: new Date(caso.suscripcion.pagadoHasta!) });
    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_CON_LA_BAJA_PEDIDA);
    expect((await guardada(caso.suscripcion)).debitos ?? []).toEqual(filasAntes);
  });

  it("pedir un débito sobre una suscripción arrepentida con la baja pedida dice que terminó, no que se deshaga la baja", async () => {
    const caso = await unCaso();
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);
    await arrepentirse(payload, caso.suscripcion.id, deps, "panel");
    const filasAntes = (await guardada(caso.suscripcion)).debitos ?? [];

    const intento = pedirDebito(payload, caso.suscripcion.id, deps, { inicio: new Date(caso.suscripcion.pagadoHasta!) });
    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA);
    await expect(intento).rejects.toThrow("Esta suscripción ya terminó.");
    expect((await guardada(caso.suscripcion)).debitos ?? []).toEqual(filasAntes);
  });

  it("deshacer la baja y volver a darla mientras Mercado Pago contesta termina sin ningún débito vigente", async () => {
    const caso = await unCaso();
    const req = await peticionDe(caso.titular);
    await darDeBaja(req, { nombreDelSitio: caso.clienta.dominio! }, deps);
    deps.proveedor.demorar("crearSuscripcion", 300);
    const pedidosAntes = deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").length;

    // Deshacer reserva el débito nuevo y espera a Mercado Pago; en ese hueco, otra pestaña vuelve a dar de baja.
    const deshacer = deshacerLaBaja(req, deps).catch((error: unknown) => error);
    while (deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").length === pedidosAntes) {
      await new Promise((resolver) => setTimeout(resolver, 10));
    }
    await darDeBaja(await peticionDe(caso.titular), { nombreDelSitio: caso.clienta.dominio! }, deps);
    await deshacer;

    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ terminadaEn: caso.suscripcion.pagadoHasta });
    expect(s.bajaPedidaEn).not.toBeNull();
    const nuevo = (s.debitos ?? []).find((fila) => fila.intento === 2);
    expect(nuevo?.idDelDebito).toBeTruthy();
    for (const fila of s.debitos ?? []) expect(fila).toMatchObject({ vigente: false, estado: expect.stringMatching(/^cancela(ndo|do)$/) });
    expect(cancelacionesPedidas()).toContain(nuevo?.idDelDebito);
  });

  it("cobros:avanzar cancela un débito que sigue vivo en una suscripción dada de baja, al llegar y después", async () => {
    // Una que termina en esta corrida (la baja cumplida) y otra que ya estaba dada de baja, cada una con un débito que todavía cobra.
    const alLlegar = await unCaso({ datos: { bajaPedidaEn: iso("2027-03-01T10:00:00-03:00"), terminadaEn: dias(20) } });
    const yaTerminada = await unCaso({ datos: { estado: "dadaDeBaja", terminadaEn: dias(-1), seBorraDesde: dias(59) } });
    deps.reloj.fijarEn(dias(21));

    await avanzar(payload, deps);

    for (const caso of [alLlegar, yaTerminada]) {
      const s = await guardada(caso.suscripcion);
      expect(s.estado).toBe("dadaDeBaja");
      expect(s.debitos?.[0]).toMatchObject({ vigente: false, estado: "cancelado" });
      expect(cancelacionesPedidas()).toContain(caso.debito.id);
    }
  });

  it("una base que falla al pedir la cancelación después de confirmar no hace fallar la baja, que ya entró", async () => {
    const caso = await unCaso();
    const original = payload.findByID.bind(payload);
    // La primera lectura de `cancelarDebitoAnterior` (sin `req` ni `select`): la base se cae justo después de confirmar la baja.
    const espia = vi.spyOn(payload, "findByID").mockImplementation(((args: Parameters<Payload["findByID"]>[0]) => {
      if (args.collection === "suscripciones" && !("req" in args) && !("select" in args)) return Promise.reject(new Error("la base se cayó"));
      return original(args);
    }) as Payload["findByID"]);
    try {
      const respuesta = await pedir("POST", "/api/cobros/panel/baja", { como: caso.titular, json: { nombreDelSitio: caso.clienta.dominio } });
      expect(respuesta.status).toBe(200);
    } finally {
      espia.mockRestore();
    }

    // La ruta usa el reloj del sistema: `bajaPedidaEn` es la hora de la máquina.
    const s = await guardada(caso.suscripcion);
    expect(s.bajaPedidaEn).not.toBeNull();
    expect(s.terminadaEn).toBe(caso.suscripcion.pagadoHasta);
    // Queda `cancelando`: la conciliación repite la cancelación.
    expect(s.debitos?.[0]).toMatchObject({ estado: "cancelando", vigente: false });
  });
});

describe("el arrepentimiento del diseño a medida (ronda 1)", () => {
  /**
   * Un cliente a medida en la fase del diseño: su suscripción pendiente (sin período pagado ni publicación) y el diseño pagado en cobros
   * únicos sin suscripción (D80), aprobados en `pagadoEl`. Con `empezado`, Axs ya empezó el trabajo.
   */
  async function unCasoAMedida(opciones: { pagadoEl?: string; mitades?: boolean; empezado?: string; periodo?: boolean } = {}) {
    contador += 1;
    const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Estudio Benítez ${contador}`, dominio: `estudio-${contador}.ejemplo.invalid` });
    const titular = await crearDuena(clienta);
    const pagadoEl = opciones.pagadoEl ?? iso("2027-03-06T12:00:00-03:00");
    const suscripcion = await crearSuscripcion(clienta, {
      plan: "aMedida",
      estado: opciones.periodo === true ? "activa" : "pendiente",
      inicioDelServicio: opciones.periodo === true ? pagadoEl : null,
      pagadoHasta: opciones.periodo === true ? dias(26) : null,
      correoDelPagador: "estudio@ejemplo.invalid",
      urlDeRetorno: RETORNO,
      debitos: [],
      ...(opciones.empezado === undefined ? {} : { disenoEmpezadoEn: opciones.empezado }),
    });
    const diseno = opciones.mitades === true
      ? [
          await crearCobro(clienta, { concepto: "mitadDelDiseno", monto: 150000, estado: "aprobado", aprobadoEn: pagadoEl }),
          await crearCobro(clienta, { concepto: "mitadDelDiseno", monto: 150000, estado: "aprobado", aprobadoEn: pagadoEl }),
        ]
      : [await crearCobro(clienta, { concepto: "diseno", monto: 300000, estado: "aprobado", aprobadoEn: pagadoEl })];
    const periodo =
      opciones.periodo === true
        ? await crearCobro(clienta, { suscripcion: suscripcion.id, concepto: "periodo", estado: "aprobado", aprobadoEn: pagadoEl, monto: 45000 })
        : null;
    return { clienta, titular, suscripcion, diseno, periodo };
  }

  async function revisionesDelCobro(cobroId: number): Promise<RevisionDeCobro[]> {
    const { docs } = await payload.find({
      collection: "revisiones-de-cobros",
      where: { and: [{ cobro: { equals: cobroId } }, { tipo: { equals: "reembolsoPedido" } }] },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    });
    return docs;
  }

  it("antes de que Axs empiece el trabajo, arrepentirse devuelve el diseño, también desde el botón sin sesión", async () => {
    const caso = await unCasoAMedida();
    await arrepentirse(payload, caso.suscripcion.id, deps, "sinSesion");

    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "dadaDeBaja", terminadaEn: iso(AHORA) });
    expect(s.historial?.at(-1)?.quien).toBe("cliente sin sesión");
    const [revision, ...otras] = await revisionesDelCobro(caso.diseno[0]!.id);
    expect(otras).toEqual([]);
    expect(revision?.detalle).toContain("$300.000");
  });

  it("dos mitades del diseño: una devolución por cada una, y la que ya se pidió no se pide otra vez", async () => {
    const caso = await unCasoAMedida({ mitades: true });
    const [primera, segunda] = caso.diseno;
    await abrirRevision(await peticionDeSistema(), "reembolsoPedido", { clienta: caso.clienta.id, cobro: primera!.id });

    await arrepentirseDesdeElPanel(await peticionDe(caso.titular), deps);

    expect(await revisionesDelCobro(primera!.id)).toHaveLength(1);
    expect(await revisionesDelCobro(segunda!.id)).toHaveLength(1);
  });

  it("con el trabajo del diseño empezado, el diseño no se devuelve y el período sigue sus reglas", async () => {
    const conPeriodo = await unCasoAMedida({ periodo: true, empezado: iso("2027-03-08T09:00:00-03:00") });
    await arrepentirse(payload, conPeriodo.suscripcion.id, deps, "panel");
    expect(await revisionesDelCobro(conPeriodo.diseno[0]!.id)).toEqual([]);
    expect(await revisionesDelCobro(conPeriodo.periodo!.id)).toHaveLength(1);

    const soloElDiseno = await unCasoAMedida({ empezado: iso("2027-03-08T09:00:00-03:00") });
    const intento = arrepentirse(payload, soloElDiseno.suscripcion.id, deps, "panel");
    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_DEL_DISENO_EMPEZADO);
    expect((await guardada(soloElDiseno.suscripcion)).estado).toBe("pendiente");
    expect(await revisionesDelCobro(soloElDiseno.diseno[0]!.id)).toEqual([]);
  });

  it("el plazo del diseño se cuenta desde su pago: el día 10 vale y el 11 no", async () => {
    const pagadoEl = iso("2027-03-01T12:00:00-03:00");
    const aTiempo = await unCasoAMedida({ pagadoEl });
    const tarde = await unCasoAMedida({ pagadoEl });

    deps.reloj.fijarEn("2027-03-11T23:59:00-03:00");
    await arrepentirse(payload, aTiempo.suscripcion.id, deps, "panel");
    expect(await revisionesDelCobro(aTiempo.diseno[0]!.id)).toHaveLength(1);

    deps.reloj.fijarEn("2027-03-12T00:00:00-03:00");
    await expect(arrepentirse(payload, tarde.suscripcion.id, deps, "panel")).rejects.toThrow("El plazo para arrepentirse terminó el 11 de marzo de 2027.");
    expect(await revisionesDelCobro(tarde.diseno[0]!.id)).toEqual([]);
  });

  it("el cliente no escribe disenoEmpezadoEn; lo marca solo quien administra los cobros, y el cliente lo lee", async () => {
    const caso = await unCasoAMedida();
    const ahoraEscrito = iso("2027-03-09T10:00:00-03:00");

    const porRest = await pedir("PATCH", `/api/suscripciones/${caso.suscripcion.id}`, { como: caso.titular, json: { disenoEmpezadoEn: ahoraEscrito } });
    expect(porRest.status).toBe(403);
    await expect(marcarElDisenoEmpezado(await peticionDe(caso.titular), caso.suscripcion.id, deps)).rejects.toBeInstanceOf(PermisoDenegado);
    expect((await guardada(caso.suscripcion)).disenoEmpezadoEn ?? null).toBeNull();

    const deAxs = await crearAdministradorAxs();
    await marcarElDisenoEmpezado(await peticionDe(deAxs), caso.suscripcion.id, deps);
    expect((await guardada(caso.suscripcion)).disenoEmpezadoEn).toBe(iso(AHORA));

    const leida = await pedir("GET", `/api/suscripciones/${caso.suscripcion.id}`, { como: caso.titular });
    expect(((await leida.json()) as Suscripcion).disenoEmpezadoEn).toBe(iso(AHORA));
  });
});

describe("el plazo del diseño, después de la re-revisión de la tarea 21", () => {
  /** Un cliente a medida con su suscripción pendiente y los cobros del diseño que se le pasan, aprobados cuando dice cada uno. */
  async function unCasoConDisenos(aprobados: string[], datos: Partial<Suscripcion> = {}) {
    contador += 1;
    const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Taller Benítez ${contador}`, dominio: `taller-${contador}.ejemplo.invalid` });
    const suscripcion = await crearSuscripcion(clienta, {
      plan: "aMedida",
      estado: "pendiente",
      inicioDelServicio: null,
      pagadoHasta: null,
      correoDelPagador: "taller@ejemplo.invalid",
      urlDeRetorno: RETORNO,
      debitos: [],
      ...datos,
    });
    const disenos = [];
    for (const aprobadoEn of aprobados) disenos.push(await crearCobro(clienta, { concepto: "diseno", monto: 300000, estado: "aprobado", aprobadoEn }));
    return { clienta, suscripcion, disenos };
  }

  async function devolucionesDe(cobroId: number): Promise<RevisionDeCobro[]> {
    const { docs } = await payload.find({
      collection: "revisiones-de-cobros",
      where: { and: [{ cobro: { equals: cobroId } }, { tipo: { equals: "reembolsoPedido" } }] },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    });
    return docs;
  }

  it("cuenta solo el diseño pagado después de crear la suscripción: el de una suscripción anterior no le vence el plazo", async () => {
    // El primero se pagó (y se devolvió) en una suscripción anterior, antes de que esta existiera; el segundo, hace cuatro días.
    const caso = await unCasoConDisenos([iso("2026-06-01T12:00:00-03:00"), iso("2027-03-06T12:00:00-03:00")]);
    const [anterior, deAhora] = caso.disenos;

    await arrepentirse(payload, caso.suscripcion.id, deps, "sinSesion");

    expect((await guardada(caso.suscripcion)).estado).toBe("dadaDeBaja");
    expect(await devolucionesDe(deAhora!.id)).toHaveLength(1);
    expect(await devolucionesDe(anterior!.id)).toEqual([]);
  });

  it("con el sitio ya publicado por primera vez, el diseño no se devuelve aunque nadie marcó el trabajo empezado", async () => {
    const soloElDiseno = await unCasoConDisenos([iso("2027-03-06T12:00:00-03:00")], { inicioDelServicio: iso("2027-03-08T12:00:00-03:00") });
    const intento = arrepentirse(payload, soloElDiseno.suscripcion.id, deps, "sinSesion");
    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_DEL_DISENO_EMPEZADO);
    expect((await guardada(soloElDiseno.suscripcion)).estado).toBe("pendiente");
    expect(await devolucionesDe(soloElDiseno.disenos[0]!.id)).toEqual([]);

    const conPeriodo = await unCasoConDisenos([iso("2027-03-06T12:00:00-03:00")], {
      estado: "activa",
      inicioDelServicio: iso("2027-03-08T12:00:00-03:00"),
      pagadoHasta: dias(28),
    });
    const periodo = await crearCobro(conPeriodo.clienta, {
      suscripcion: conPeriodo.suscripcion.id,
      concepto: "periodo",
      estado: "aprobado",
      aprobadoEn: iso("2027-03-08T12:00:00-03:00"),
      monto: 45000,
    });
    await arrepentirse(payload, conPeriodo.suscripcion.id, deps, "panel");
    expect(await devolucionesDe(periodo.id)).toHaveLength(1);
    expect(await devolucionesDe(conPeriodo.disenos[0]!.id)).toEqual([]);
  });
});

describe("los cobros únicos pendientes al arrepentirse (ola final, D40, D43)", () => {
  it("arrepentirse anula el diseño y los extras pendientes; uno informado queda, y confirmarlo después no lo aplica y abre reembolsoPedido", async () => {
    const caso = await unCaso();
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "Alias axs.cobros." } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const deAxs = await peticionDe(await crearAdministradorAxs());
    try {
      const extra = await crearCobroUnico(deAxs, { clientaId: caso.clienta.id, concepto: "extra", extra: "dominio", medio: "mercadoPago" }, deps);
      const mitades = await cobrarElDisenoPorTransferencia(deAxs, caso.clienta.id, deps);
      await informarTransferencia(await peticionDe(caso.titular), mitades.primeraMitad.cobroId, "Desde el Banco de Formosa.", deps);

      await arrepentirse(payload, caso.suscripcion.id, deps, "panel");

      const estadoDe = async (id: number) => (await payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true })).estado;
      expect([await estadoDe(extra.cobroId), await estadoDe(mitades.segundaMitad.cobroId), await estadoDe(mitades.primeraMitad.cobroId)]).toEqual([
        "anulado",
        "anulado",
        "pendiente",
      ]);

      // El link del extra anulado que se paga igual: no se aplica y se devuelve.
      const { referencia } = await payload.findByID({ collection: "cobros", id: extra.cobroId, depth: 0, overrideAccess: true });
      await aplicarPagoDelProveedor(payload, { pago: deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(15000) }) }, "aviso", deps);
      // La mitad informada antes del arrepentimiento que Axs confirma después: tampoco se aplica, y se devuelve.
      const confirma = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos: ["cobros.confirmarTransferencias"] })] });
      await confirmarTransferencia(await peticionDe(confirma), mitades.primeraMitad.cobroId, deps);

      const mitad = await payload.findByID({ collection: "cobros", id: mitades.primeraMitad.cobroId, depth: 0, overrideAccess: true });
      expect(mitad).toMatchObject({ estado: "anulado", aprobadoEn: null });
      expect(mitad.transferencia?.confirmadaPor).toBe(confirma.id);
      expect(await estadoDe(extra.cobroId)).toBe("anulado");
      expect(await disenoPagado(await peticionDeSistema(), caso.clienta.id)).toBe(false);
      const { docs } = await payload.find({
        collection: "revisiones-de-cobros",
        where: { and: [{ tipo: { equals: "reembolsoPedido" } }, { cobro: { in: [extra.cobroId, mitades.primeraMitad.cobroId] } }] },
        depth: 0,
        overrideAccess: true,
        pagination: false,
      });
      expect(docs.map((revision) => revision.cobro).sort()).toEqual([extra.cobroId, mitades.primeraMitad.cobroId].sort());
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }
  });
});
