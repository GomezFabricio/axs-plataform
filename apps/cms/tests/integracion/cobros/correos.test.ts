import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { initTransaction, killTransaction } from "payload";
import type { Payload } from "payload";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { CorreoDePayload, advertirSiNoHayAdaptadorDeCorreo } from "@/cobros/adaptadores/correoDePayload";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { ESPERA_INICIAL_DE_UN_SUCESO_MS, alSuceder, anotarSuceso, entregarSucesos, estaRegistrado, olvidarOyentes } from "@/cobros/eventos";
import type { SucesoDeCobro } from "@/cobros/eventos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import type { MensajeDeCorreo } from "@/cobros/puertos";
import { aplicarPagoDelProveedor } from "@/cobros/servicios/aplicarPagoGuardado";
import {
  MENSAJE_DENTRO_DE_UNA_TRANSACCION,
  avisar,
  destinatariosDeLaClienta,
  oyenteDeCorreos,
  oyenteDeCorreosDelProceso,
} from "@/cobros/servicios/avisar";
import { crearCobroDeRenovacion, informarTransferencia, rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { CORREOS_INICIALES, TIPOS_DE_CORREO, pieDeLosCorreosALaClienta } from "@/cobros/textos";
import type { TipoDeCorreo } from "@/cobros/textos";
import type { ClavePermiso } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { Clienta, Cobro, Suscripcion } from "@/payload-types";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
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

/**
 * Los correos de cobros (diseño de suscripciones y cobros, secciones 6, 7 y 18; D26, D53, D55, nota a D81): cada suceso que la clienta o
 * Axs tienen que saber deja un correo, uno solo por `(tipo, objeto, momento)`, mandado después de confirmar por el oyente de los sucesos.
 * Ningún test manda un correo de verdad: el oyente recibe el correo en memoria de los tests.
 *
 * El servicio de las suscripciones de estos casos está pagado hasta el 10 de marzo a las 15:00 de Argentina; con 7 días de gracia, la
 * gracia termina el 17 y la conservación (60 días más) el 16 de mayo.
 */

const PAGADO_HASTA = new Date("2027-03-10T15:00:00.000-03:00").toISOString();
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const PIE = pieDeLosCorreosALaClienta(`${SITIO_DE_AXS}${RUTA_DEL_ARREPENTIMIENTO}`);
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const MOTIVO = "No encontramos esa transferencia en la cuenta de Axs.";
/** El fin de la gracia y de la conservación del período que termina el 10 de marzo, con 7 y 60 días. */
const FIN_DE_LA_GRACIA = new Date("2027-03-17T23:59:59.999-03:00").toISOString();
const CONSERVADO_HASTA = new Date("2027-05-16T23:59:59.999-03:00").toISOString();

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;
let registradoAlCargar = false;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  // Antes de que los tests reemplacen los oyentes: la configuración ya registró el de los correos.
  registradoAlCargar = estaRegistrado(oyenteDeCorreosDelProceso());
});

beforeEach(async () => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: "2027-03-10T21:30:00-03:00" });
  alSuceder(oyenteDeCorreos(() => deps));
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  // Cada test entrega solo sus sucesos: la entrega lee toda la bandeja de la base del archivo.
  await payload.db.deleteMany({ collection: "sucesos-pendientes", where: { id: { exists: true } } });
});

afterEach(async () => {
  olvidarOyentes();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await payload.updateGlobal({
    slug: "parametros",
    data: {
      cobros: { diasDeGracia: 7, correoDeAvisosDeAxs: "", correos: { pagoRecibido: CORREOS_INICIALES.pagoRecibido, sitioPausado: CORREOS_INICIALES.sitioPausado } },
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
});

interface ClientaConEquipo {
  clienta: Clienta;
  suscripcion: Suscripcion;
  titular: UsuarioDeTest;
  pagadora: string;
}

/** Una clienta con su titular y una suscripción automática activa, pagada hasta el 10 de marzo, con un débito autorizado en el falso. */
async function clientaConEquipo(datos: Partial<Suscripcion> = {}, nombre?: string): Promise<ClientaConEquipo> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: nombre ?? `Lucía Benítez ${contador}`, dominio: `lucia-${contador}.ejemplo.invalid` });
  const titular = await crearDuena(clienta);
  const pagadora = `pagadora-${contador}@ejemplo.invalid`;
  const referencia = nuevaReferencia();
  const debito = await deps.proveedor.crearSuscripcion(
    { referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: pagadora, urlDeRetorno: `${SITIO_DE_AXS}/alta`, motivo: "Servicio mensual" },
    `${referencia}-1`,
  );
  deps.proveedor.autorizarDebito(debito.id);
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "activa",
    inicioDelServicio: new Date("2027-02-10T15:00:00.000-03:00").toISOString(),
    pagadoHasta: PAGADO_HASTA,
    correoDelPagador: pagadora,
    debitos: [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true }],
    ...datos,
  });
  return { clienta, suscripcion, titular, pagadora };
}

function idDelDebito(suscripcion: Suscripcion): string {
  return suscripcion.debitos![0]!.idDelDebito!;
}

/** Lo que recibió esa dirección. */
function recibidos(para: string, correo = deps.correo): MensajeDeCorreo[] {
  return correo.enviados.filter((mensaje) => mensaje.para === para);
}

async function cobroDe(id: number): Promise<Cobro> {
  return payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true });
}

async function cobrosDe(suscripcion: Pick<Suscripcion, "id">): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcion.id } }, depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

async function avisosEnviados(objeto: string) {
  const { docs } = await payload.find({ collection: "avisos-enviados", where: { objeto: { equals: objeto } }, depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

async function sinEntregar(): Promise<number> {
  return (await payload.count({ collection: "sucesos-pendientes", where: { entregadoEn: { exists: false } }, overrideAccess: true })).totalDocs;
}

/** Un período cobrado por el débito y aprobado: extiende la suscripción y anota `pagoAprobado`. */
async function pagarUnPeriodo(caso: ClientaConEquipo): Promise<Cobro> {
  const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "aprobado");
  expect(await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps)).toBe("aplicado");
  const [guardado] = await cobrosDe(caso.suscripcion);
  return guardado!;
}

async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
}

async function fijarCorreoDeAxs(correo: string): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { correoDeAvisosDeAxs: correo } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

/** Una transferencia del período, pendiente, sobre la suscripción del caso. */
async function transferenciaPendiente(caso: ClientaConEquipo): Promise<Cobro> {
  return crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, medio: "transferencia", monto: 31250, venceEl: PAGADO_HASTA });
}

const UNA_MARCA = /\{[^{}]*\}/;

describe("cada cambio deja su correo", () => {
  it("un cobro fallido manda cobroFallido con el monto y el fin de la gracia", async () => {
    const caso = await clientaConEquipo();
    const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "rechazado", { monto: 31250 as never });
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps);
    await entregarSucesos(payload, deps);

    const [mensaje, ...otros] = recibidos(caso.titular.email);
    expect(otros).toEqual([]);
    expect(mensaje?.asunto).toBe(CORREOS_INICIALES.cobroFallido.asunto);
    expect(mensaje?.texto).toContain("$31.250");
    expect(mensaje?.texto).toContain("17 de marzo de 2027");
    expect(mensaje?.texto).toContain(caso.clienta.nombre);
  });

  it("ningún correo lleva datos de la tarjeta ni el motivo técnico del rechazo", async () => {
    const caso = await clientaConEquipo();
    const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "rechazado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps);
    await entregarSucesos(payload, deps);

    const [mensaje] = recibidos(caso.titular.email);
    expect(mensaje).toBeDefined();
    for (const dato of [pago.id, cobro.id, idDelDebito(caso.suscripcion), pago.estado, "rejected", "cc_rejected", "tarjeta terminada"]) {
      expect(`${mensaje!.asunto}\n${mensaje!.texto}`).not.toContain(dato);
    }
  });

  it("un pago aprobado manda pagoRecibido con el monto y hasta cuándo quedó pagado", async () => {
    const caso = await clientaConEquipo();
    await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);

    const [mensaje, ...otros] = recibidos(caso.pagadora);
    expect(otros).toEqual([]);
    expect(mensaje?.asunto).toBe(CORREOS_INICIALES.pagoRecibido.asunto);
    expect(mensaje?.texto).toContain("$29.900");
    expect(mensaje?.texto).toContain("10 de abril de 2027");
  });

  it("un cobro del débito que no entró y la entrada en la gracia del mismo período mandan un solo cobroFallido", async () => {
    const caso = await clientaConEquipo();
    const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "rechazado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps);
    await anotarSuceso(await peticionDeSistema(), {
      tipo: "suscripcionEnGracia",
      clientaId: caso.clienta.id,
      suscripcionId: caso.suscripcion.id,
      periodo: PAGADO_HASTA,
      finDeLaGracia: FIN_DE_LA_GRACIA,
    });
    await entregarSucesos(payload, deps);

    expect(recibidos(caso.titular.email).map((mensaje) => mensaje.asunto)).toEqual([CORREOS_INICIALES.cobroFallido.asunto]);
  });

  it("un cobro rechazado de una suscripción que todavía no empezó no anota cobroRechazado", async () => {
    const caso = await clientaConEquipo({ estado: "pendiente", pagadoHasta: null, inicioDelServicio: null });
    const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "rechazado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps);

    const { totalDocs } = await payload.count({
      collection: "sucesos-pendientes",
      where: { and: [{ suscripcion: { equals: caso.suscripcion.id } }, { tipo: { equals: "cobroRechazado" } }] },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(0);
  });

  it("un cobroFallido que se entrega después de que el cobro entró no sale", async () => {
    const caso = await clientaConEquipo();
    const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "rechazado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps);
    // La primera entrega no puede mandar nada (falta la dirección del sitio de Axs): el suceso queda pendiente.
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    await entregarSucesos(payload, deps);
    expect(deps.correo.enviados).toEqual([]);

    // Mercado Pago reintenta y el pago entra: el período siguiente queda pagado.
    deps.reloj.avanzar(2 * 86_400_000);
    const segundo = deps.proveedor.reintentarCobro(cobro.id, "aprobado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: segundo.cobro, pago: segundo.pago }, "aviso", deps);
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
    await entregarSucesos(payload, deps);

    expect(recibidos(caso.titular.email).map((mensaje) => mensaje.asunto)).toEqual([CORREOS_INICIALES.pagoRecibido.asunto]);
    expect((await avisosEnviados(`suscripcion:${caso.suscripcion.id}`)).map((fila) => fila.tipo)).toEqual([]);
    expect(await sinEntregar()).toBe(0);
  });

  it("un cobroRechazado cuyo cobro ya no está rechazado no manda nada, aunque el período siga sin pagarse", async () => {
    const caso = await clientaConEquipo();
    const cobro = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, estado: "aprobado" });
    const base = { clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id };
    await anotarSuceso(await peticionDeSistema(), { tipo: "cobroRechazado", ...base, cobroId: cobro.id, periodo: PAGADO_HASTA, finDeLaGracia: FIN_DE_LA_GRACIA });
    await entregarSucesos(payload, deps);

    expect(deps.correo.enviados).toEqual([]);
    expect(await sinEntregar()).toBe(0);
  });

  it("un aviso de un período que ya se pagó no sale: ni el cobro rechazado, ni la gracia, ni la pausa", async () => {
    const caso = await clientaConEquipo();
    const rechazado = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, estado: "rechazado" });
    const anterior = new Date("2027-02-10T15:00:00.000-03:00").toISOString();
    const base = { clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id };
    const req = await peticionDeSistema();
    await anotarSuceso(req, { tipo: "cobroRechazado", ...base, cobroId: rechazado.id, periodo: anterior, finDeLaGracia: FIN_DE_LA_GRACIA });
    await anotarSuceso(req, { tipo: "suscripcionEnGracia", ...base, periodo: anterior, finDeLaGracia: FIN_DE_LA_GRACIA });
    await anotarSuceso(req, { tipo: "suscripcionPausada", ...base, periodo: anterior, conservadoHasta: CONSERVADO_HASTA });
    await entregarSucesos(payload, deps);

    expect(deps.correo.enviados).toEqual([]);
    expect(await sinEntregar()).toBe(0);
  });

  it("la clave y las fechas de cobroFallido son las del período que se anotó, aunque los parámetros cambien antes de entregarlo", async () => {
    const caso = await clientaConEquipo();
    const { cobro, pago } = deps.proveedor.cobrarDebito(idDelDebito(caso.suscripcion), "rechazado");
    await aplicarPagoDelProveedor(payload, { cobroDelDebito: cobro, pago }, "aviso", deps);
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { diasDeGracia: 10 } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await entregarSucesos(payload, deps);

    const [suceso] = (
      await payload.find({
        collection: "sucesos-pendientes",
        where: { and: [{ suscripcion: { equals: caso.suscripcion.id } }, { tipo: { equals: "cobroRechazado" } }] },
        depth: 0,
        overrideAccess: true,
        pagination: false,
      })
    ).docs;
    expect(suceso?.datos).toMatchObject({ periodo: PAGADO_HASTA, finDeLaGracia: FIN_DE_LA_GRACIA });
    expect((await avisosEnviados(`suscripcion:${caso.suscripcion.id}`)).map((fila) => [fila.tipo, fila.momento])).toEqual([
      ["cobroFallido", `periodo:${PAGADO_HASTA}`],
    ]);
    expect(recibidos(caso.titular.email)[0]?.texto).toContain("17 de marzo de 2027");
  });

  it("el rechazo de una transferencia manda transferenciaRechazada con el motivo que escribió Axs", async () => {
    const caso = await clientaConEquipo({ medio: "transferencia", debitos: [] });
    const cobro = await transferenciaPendiente(caso);
    await informarTransferencia(await peticionDeSistema(), cobro.id, "Transferí el 9 desde el Banco de Formosa.", deps);
    await rechazarTransferencia(await peticionDe(await personaDeAxs(["cobros.confirmarTransferencias"])), cobro.id, MOTIVO, deps);
    await entregarSucesos(payload, deps);

    const [mensaje, ...otros] = recibidos(caso.titular.email);
    expect(otros).toEqual([]);
    expect(mensaje?.asunto).toBe(CORREOS_INICIALES.transferenciaRechazada.asunto);
    expect(mensaje?.texto).toContain("$31.250");
    expect(mensaje?.texto).toContain(`Motivo: ${MOTIVO}`);
  });

  it("una renovación por transferencia manda renovacionPorTransferencia con el monto y el vencimiento", async () => {
    const caso = await clientaConEquipo({ medio: "transferencia", debitos: [] });
    deps.reloj.fijarEn("2027-03-06T10:00:00-03:00");
    const renovacion = await crearCobroDeRenovacion(await peticionDeSistema(), caso.suscripcion, deps);
    expect(renovacion?.creado).toBe(true);
    // Pedirla otra vez devuelve la misma y no avisa de nuevo.
    await crearCobroDeRenovacion(await peticionDeSistema(), caso.suscripcion, deps);
    await entregarSucesos(payload, deps);

    const [mensaje, ...otros] = recibidos(caso.titular.email);
    expect(otros).toEqual([]);
    expect(mensaje?.asunto).toBe(CORREOS_INICIALES.renovacionPorTransferencia.asunto);
    expect(mensaje?.texto).toContain("$29.900");
    expect(mensaje?.texto).toContain("10 de marzo de 2027");
  });

  it("los pasos de la secuencia que anota cobros:avanzar mandan su correo, con la fecha que corresponde a cada uno", async () => {
    const caso = await clientaConEquipo();
    const req = await peticionDeSistema();
    const base = { clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id };
    await anotarSuceso(req, { tipo: "suscripcionEnGracia", ...base, periodo: PAGADO_HASTA, finDeLaGracia: FIN_DE_LA_GRACIA });
    await anotarSuceso(req, { tipo: "suscripcionPausada", ...base, periodo: PAGADO_HASTA, conservadoHasta: CONSERVADO_HASTA });
    await anotarSuceso(req, { tipo: "borradoProximo", ...base, seBorraDesde: new Date("2027-05-16T23:59:59.999-03:00").toISOString() });
    await entregarSucesos(payload, deps);

    const porAsunto = new Map(recibidos(caso.titular.email).map((mensaje) => [mensaje.asunto, mensaje.texto]));
    expect([...porAsunto.keys()]).toEqual([CORREOS_INICIALES.cobroFallido.asunto, CORREOS_INICIALES.sitioPausado.asunto, CORREOS_INICIALES.avisoDeBorrado.asunto]);
    expect(porAsunto.get(CORREOS_INICIALES.cobroFallido.asunto)).toContain("17 de marzo de 2027");
    expect(porAsunto.get(CORREOS_INICIALES.avisoDeBorrado.asunto)).toContain("16 de mayo de 2027");
  });

  it("pedir la baja manda bajaConfirmada con el día en que termina, aunque la clienta haya escrito «arrepentimiento» de motivo", async () => {
    const caso = await clientaConEquipo({ motivoDeBaja: "arrepentimiento", bajaPedidaEn: PAGADO_HASTA });
    await anotarSuceso(await peticionDeSistema(), { tipo: "bajaPedida", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, terminaEn: PAGADO_HASTA });
    // Cuando la baja se cumple, el suceso dice que fue una baja: el motivo que escribió la clienta no cambia el correo.
    await anotarSuceso(await peticionDeSistema(), { tipo: "suscripcionDadaDeBaja", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, causa: "baja" });
    await entregarSucesos(payload, deps);

    expect(recibidos(caso.titular.email).map((mensaje) => mensaje.asunto)).toEqual([CORREOS_INICIALES.bajaConfirmada.asunto]);
    expect(recibidos(caso.titular.email)[0]?.texto).toContain("10 de marzo de 2027");
  });

  it("el arrepentimiento manda arrepentimientoRecibido y el descarte nada, por la causa que pone el servicio", async () => {
    const arrepentida = await clientaConEquipo({ estado: "dadaDeBaja", terminadaEn: PAGADO_HASTA });
    const descartada = await clientaConEquipo({ estado: "dadaDeBaja", motivoDeBaja: "descartada", terminadaEn: PAGADO_HASTA });
    const req = await peticionDeSistema();
    await anotarSuceso(req, { tipo: "suscripcionDadaDeBaja", clientaId: arrepentida.clienta.id, suscripcionId: arrepentida.suscripcion.id, causa: "arrepentimiento" });
    await anotarSuceso(req, { tipo: "suscripcionDadaDeBaja", clientaId: descartada.clienta.id, suscripcionId: descartada.suscripcion.id, causa: "descarte" });
    await entregarSucesos(payload, deps);

    expect(recibidos(arrepentida.titular.email).map((mensaje) => mensaje.asunto)).toEqual([CORREOS_INICIALES.arrepentimientoRecibido.asunto]);
    expect(recibidos(descartada.titular.email)).toEqual([]);
    expect(await sinEntregar()).toBe(0);
  });

  it("el arrepentimiento entregado otra vez no manda otro correo aunque la suscripción haya cambiado después", async () => {
    // Sin `terminadaEn`, la clave de antes era `updatedAt`, y cualquier escritura de la suscripción la cambiaba.
    const caso = await clientaConEquipo({ estado: "dadaDeBaja", terminadaEn: null });
    const suceso: SucesoDeCobro = { tipo: "suscripcionDadaDeBaja", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, causa: "arrepentimiento" };
    await anotarSuceso(await peticionDeSistema(), suceso);
    await entregarSucesos(payload, deps);
    await new Promise((resolver) => setTimeout(resolver, 5));
    await payload.update({ collection: "suscripciones", id: caso.suscripcion.id, data: { motivoDeBaja: "Otro motivo" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await anotarSuceso(await peticionDeSistema(), suceso);
    await entregarSucesos(payload, deps);

    expect(recibidos(caso.titular.email).map((mensaje) => mensaje.asunto)).toEqual([CORREOS_INICIALES.arrepentimientoRecibido.asunto]);
  });
});

describe("una sola vez y después de confirmar", () => {
  it("el mismo suceso dos veces manda un correo", async () => {
    const caso = await clientaConEquipo();
    const cobro = await pagarUnPeriodo(caso);
    const otraVez: SucesoDeCobro = { tipo: "pagoAprobado", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, cobroId: cobro.id };
    await anotarSuceso(await peticionDeSistema(), otraVez);
    // Dos entregas a la vez (la de la ruta y la de la conciliación) tampoco lo repiten.
    await Promise.all([entregarSucesos(payload, deps), entregarSucesos(payload, deps)]);
    await entregarSucesos(payload, deps);

    expect(recibidos(caso.titular.email)).toHaveLength(1);
    expect(recibidos(caso.pagadora)).toHaveLength(1);
    expect(await avisosEnviados(`cobro:${cobro.id}`)).toHaveLength(1);
    expect(await sinEntregar()).toBe(0);
  });

  it("la fila se inserta antes de mandar, y el correo sale con la transacción del pago ya confirmada", async () => {
    const caso = await clientaConEquipo();
    const vistos: Array<{ filas: number; transacciones: number }> = [];
    const sesiones = (payload.db as unknown as PostgresAdapter).sessions;
    deps.correo.enviar = async () => {
      vistos.push({ filas: (await avisosEnviados(`cobro:${(await cobrosDe(caso.suscripcion))[0]!.id}`)).length, transacciones: Object.keys(sesiones).length });
      return "enviado";
    };
    await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);

    expect(vistos).toEqual([
      { filas: 1, transacciones: 0 },
      { filas: 1, transacciones: 0 },
    ]);
  });

  it("avisar no corre dentro de una transacción", async () => {
    const caso = await clientaConEquipo();
    const req = await peticionDeSistema();
    await initTransaction(req);
    try {
      await expect(
        avisar(req, { tipo: "pagoRecibido", objeto: `suscripcion:${caso.suscripcion.id}`, momento: "adentro", para: [caso.pagadora], valores: {} }, deps),
      ).rejects.toThrow(MENSAJE_DENTRO_DE_UNA_TRANSACCION);
    } finally {
      await killTransaction(req);
    }
    expect(deps.correo.enviados).toEqual([]);
    expect(await avisosEnviados(`suscripcion:${caso.suscripcion.id}`)).toEqual([]);
  });

  it("si el envío falla, el cobro no se deshace y no se reintenta", async () => {
    const caso = await clientaConEquipo();
    let intentos = 0;
    deps.correo.enviar = async () => {
      intentos += 1;
      throw new Error(`El servidor de correo rechazó a ${caso.pagadora}.`);
    };
    const registro = vi.spyOn(payload.logger, "error");
    const cobro = await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);
    const intentosDeLaPrimera = intentos;

    // El mismo suceso otra vez (la conciliación): ya tiene su fila, no se manda de nuevo.
    await anotarSuceso(await peticionDeSistema(), { tipo: "pagoAprobado", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, cobroId: cobro.id });
    await entregarSucesos(payload, deps);

    expect(intentosDeLaPrimera).toBe(2);
    expect(intentos).toBe(2);
    expect((await cobroDe(cobro.id)).estado).toBe("aprobado");
    expect((await payload.findByID({ collection: "suscripciones", id: caso.suscripcion.id, depth: 0, overrideAccess: true })).pagadoHasta).toBe(
      new Date("2027-04-10T15:00:00.000-03:00").toISOString(),
    );
    expect(await sinEntregar()).toBe(0);
    const [fila] = await avisosEnviados(`cobro:${cobro.id}`);
    expect(fila?.enviadoEn ?? null).toBeNull();
    // Un rechazo del adaptador no es un correo que no salió: no queda marcado para mandarse después.
    expect(fila?.noSalio).toBe(false);
    // El log dice qué falló, sin el destinatario ni el monto.
    expect(registro).toHaveBeenCalled();
    expect(JSON.stringify(registro.mock.calls)).not.toMatch(/@|29\.?900/);
  });

  it("un correo que no salió por falta de adaptador queda sin enviadoEn y no se vuelve a mandar", async () => {
    const caso = await clientaConEquipo();
    let intentos = 0;
    deps.correo.enviar = async () => {
      intentos += 1;
      return "noSalio";
    };
    const errores = vi.spyOn(payload.logger, "error");
    const cobro = await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);
    await anotarSuceso(await peticionDeSistema(), { tipo: "pagoAprobado", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, cobroId: cobro.id });
    await entregarSucesos(payload, deps);

    expect(intentos).toBe(2);
    const [fila, ...otras] = await avisosEnviados(`cobro:${cobro.id}`);
    expect(otras).toEqual([]);
    expect(fila?.enviadoEn ?? null).toBeNull();
    expect(fila?.noSalio).toBe(true);
    expect(await sinEntregar()).toBe(0);
    // No es un error: el CMS todavía no tiene adaptador (lo dice el arranque).
    expect(errores).not.toHaveBeenCalled();
  });

  describe("un aviso que pide salir cuando haya adaptador (reintentarSiNoSalio)", () => {
    async function unAviso(caso: ClientaConEquipo, momento: string) {
      const valores = { cliente: caso.clienta.nombre, sitio: "lucia.ejemplo.invalid", monto: "$31.900", fecha: "10 de abril de 2027", enlace: `${SITIO_DE_AXS}/x` };
      return { tipo: "aumento" as TipoDeCorreo, objeto: `suscripcion:${caso.suscripcion.id}`, momento, para: [caso.pagadora], valores };
    }

    it("el que no salió por falta de adaptador sale una vez cuando hay adaptador, y queda enviado", async () => {
      const caso = await clientaConEquipo();
      const req = await peticionDeSistema();
      const aviso = await unAviso(caso, "lista:sin-adaptador");
      const sinAdaptador = { ...deps, correo: { enviar: async () => "noSalio" as const } };

      expect(await avisar(req, aviso, sinAdaptador, { reintentarSiNoSalio: true })).toBe("falloElEnvio");
      expect(await avisar(req, aviso, deps)).toBe("yaEnviado");
      expect(deps.correo.enviados).toEqual([]);

      expect(await avisar(req, aviso, deps, { reintentarSiNoSalio: true })).toBe("enviado");
      expect(await avisar(req, aviso, deps, { reintentarSiNoSalio: true })).toBe("yaEnviado");
      expect(recibidos(caso.pagadora)).toHaveLength(1);
      const [fila, ...otras] = await avisosEnviados(aviso.objeto);
      expect(otras).toEqual([]);
      expect(fila?.noSalio).toBe(false);
      expect(fila?.enviadoEn).toBe(deps.reloj.ahora().toISOString());
    });

    it("el que el adaptador rechazó no se reintenta nunca", async () => {
      const caso = await clientaConEquipo();
      const req = await peticionDeSistema();
      const aviso = await unAviso(caso, "lista:rechazado");
      const queRechaza = { ...deps, correo: { enviar: async () => Promise.reject(new Error("El servidor de correo no acepta el pedido.")) } };
      vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

      expect(await avisar(req, aviso, queRechaza, { reintentarSiNoSalio: true })).toBe("falloElEnvio");
      expect(await avisar(req, aviso, deps, { reintentarSiNoSalio: true })).toBe("yaEnviado");
      expect(deps.correo.enviados).toEqual([]);
      const [fila] = await avisosEnviados(aviso.objeto);
      expect(fila?.noSalio).toBe(false);
      expect(fila?.enviadoEn ?? null).toBeNull();
    });

    it("dos corridas a la vez sobre el que no salió lo mandan una sola vez", async () => {
      const caso = await clientaConEquipo();
      const req = await peticionDeSistema();
      const aviso = await unAviso(caso, "lista:a-la-vez");
      await avisar(req, aviso, { ...deps, correo: { enviar: async () => "noSalio" as const } });

      const resultados = await Promise.all([
        avisar(await peticionDeSistema(), aviso, deps, { reintentarSiNoSalio: true }),
        avisar(await peticionDeSistema(), aviso, deps, { reintentarSiNoSalio: true }),
      ]);

      expect(resultados.sort()).toEqual(["enviado", "yaEnviado"]);
      expect(recibidos(caso.pagadora)).toHaveLength(1);
    });

    it("si cuando lo vuelve a intentar sigue sin adaptador, queda marcado otra vez para la corrida siguiente", async () => {
      const caso = await clientaConEquipo();
      const req = await peticionDeSistema();
      const aviso = await unAviso(caso, "lista:sigue-sin");
      const sinAdaptador = { ...deps, correo: { enviar: async () => "noSalio" as const } };
      await avisar(req, aviso, sinAdaptador);

      expect(await avisar(req, aviso, sinAdaptador, { reintentarSiNoSalio: true })).toBe("falloElEnvio");
      expect((await avisosEnviados(aviso.objeto))[0]?.noSalio).toBe(true);
      expect(await avisar(req, aviso, deps, { reintentarSiNoSalio: true })).toBe("enviado");
    });
  });

  it("sin la dirección del sitio de Axs un correo a la clienta no sale y el suceso queda para la corrida siguiente", async () => {
    const caso = await clientaConEquipo();
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);
    expect(deps.correo.enviados).toEqual([]);
    expect(await sinEntregar()).toBe(1);

    vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
    // La corrida siguiente, pasada la espera de un suceso que falló una vez.
    deps.reloj.avanzar(ESPERA_INICIAL_DE_UN_SUCESO_MS);
    await entregarSucesos(payload, deps);
    expect(recibidos(caso.titular.email)).toHaveLength(1);
    expect(await sinEntregar()).toBe(0);
  });
});

describe("a quién", () => {
  it("la Editora no recibe correos de cobros", async () => {
    const caso = await clientaConEquipo();
    const editora = await crearEditora(caso.clienta);
    const conPerfilPropio = await crearPersona({
      tipo: "clienta",
      clientas: [caso.clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["cobros.ver"] })],
    });
    const deOtroCliente = await crearDuena(await crearClienta());
    await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);

    expect(recibidos(editora.email)).toEqual([]);
    expect(recibidos(deOtroCliente.email)).toEqual([]);
    expect(deps.correo.enviados.map((mensaje) => mensaje.para).sort()).toEqual([caso.pagadora, caso.titular.email, conPerfilPropio.email].sort());
  });

  it("las personas que reciben son las del cliente con cobros.ver, por el permiso y no por el perfil", async () => {
    const caso = await clientaConEquipo();
    const conPerfilPropio = await crearPersona({
      tipo: "clienta",
      clientas: [caso.clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["cobros.ver"] })],
    });
    await crearEditora(caso.clienta);
    await crearPersona({ tipo: "clienta", clientas: [caso.clienta], perfiles: [] });

    expect((await destinatariosDeLaClienta(await peticionDeSistema(), caso.clienta.id)).sort()).toEqual([caso.titular.email, conPerfilPropio.email].sort());
  });

  it("los correos de Axs van a correoDeAvisosDeAxs y sin él no se mandan", async () => {
    const caso = await clientaConEquipo({ medio: "transferencia", debitos: [] });
    await fijarCorreoDeAxs(CORREO_DE_AXS);
    await informarTransferencia(await peticionDeSistema(), (await transferenciaPendiente(caso)).id, "Transferí el 9 desde el Banco de Formosa.", deps);
    await entregarSucesos(payload, deps);

    const [mensaje, ...otros] = deps.correo.enviados;
    expect(otros).toEqual([]);
    expect(mensaje).toMatchObject({ para: CORREO_DE_AXS, asunto: CORREOS_INICIALES.transferenciaInformada.asunto });
    expect(mensaje?.texto).toContain("$31.250");
    expect(mensaje?.texto).toContain(caso.clienta.nombre);
    // El de Axs no lleva el pie de la clienta.
    expect(mensaje?.texto).not.toContain(PIE);

    await fijarCorreoDeAxs("");
    const registro = vi.spyOn(payload.logger, "info");
    await informarTransferencia(await peticionDeSistema(), (await transferenciaPendiente(caso)).id, "Otra transferencia.", deps);
    await entregarSucesos(payload, deps);
    expect(deps.correo.enviados).toHaveLength(1);
    expect(await sinEntregar()).toBe(0);
    expect(JSON.stringify(registro.mock.calls)).not.toContain("@");
  });
});

describe("los textos", () => {
  it("cambiar el asunto en los parámetros cambia el correo", async () => {
    const caso = await clientaConEquipo();
    await payload.updateGlobal({
      slug: "parametros",
      data: { cobros: { correos: { pagoRecibido: { ...CORREOS_INICIALES.pagoRecibido, asunto: "Ya está tu pago de {monto}" } } } },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    await pagarUnPeriodo(caso);
    await entregarSucesos(payload, deps);

    expect(recibidos(caso.titular.email)[0]?.asunto).toBe("Ya está tu pago de $29.900");
  });

  it("todo correo a la clienta lleva al pie el enlace al botón de arrepentimiento y ninguno una marca sin completar", async () => {
    const caso = await clientaConEquipo();
    // Un cuerpo editado con las cinco marcas: cualquier texto que Axs escriba con ellas sale completo, y el pie no se pierde.
    await payload.updateGlobal({
      slug: "parametros",
      data: { cobros: { correos: { sitioPausado: { asunto: "Pausamos {sitio}", cuerpo: "{cliente}, {sitio}, {monto}, {fecha}, {enlace}." } } } },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const cobro = await pagarUnPeriodo(caso);
    const transferencia = await transferenciaPendiente(caso);
    await informarTransferencia(await peticionDeSistema(), transferencia.id, "Transferí el 9.", deps);
    await rechazarTransferencia(await peticionDe(await personaDeAxs(["cobros.confirmarTransferencias"])), transferencia.id, MOTIVO, deps);
    const req = await peticionDeSistema();
    const base = { clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id };
    // El período que sigue sin pagar es el que el pago dejó (el 10 de abril), con un cobro del débito rechazado.
    const periodo = new Date("2027-04-10T15:00:00.000-03:00").toISOString();
    const rechazado = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, estado: "rechazado" });
    expect(cobro.estado).toBe("aprobado");
    for (const suceso of [
      { tipo: "cobroRechazado", ...base, cobroId: rechazado.id, periodo, finDeLaGracia: FIN_DE_LA_GRACIA },
      { tipo: "suscripcionPausada", ...base, periodo, conservadoHasta: CONSERVADO_HASTA },
      { tipo: "borradoProximo", ...base, seBorraDesde: PAGADO_HASTA },
      { tipo: "renovacionPedida", ...base, cobroId: transferencia.id },
      { tipo: "bajaPedida", ...base, terminaEn: periodo },
    ] satisfies SucesoDeCobro[]) {
      await anotarSuceso(req, suceso);
    }
    await entregarSucesos(payload, deps);

    const mensajes = recibidos(caso.pagadora);
    // Los sucesos se entregan por `creadoEn`, que sale de relojes distintos en este test: se comparan sin orden.
    const asuntos = mensajes.map((mensaje) => mensaje.asunto).sort();
    expect(asuntos).toEqual([
      CORREOS_INICIALES.pagoRecibido.asunto,
      CORREOS_INICIALES.transferenciaRechazada.asunto,
      CORREOS_INICIALES.cobroFallido.asunto,
      `Pausamos ${caso.clienta.dominio}`,
      CORREOS_INICIALES.avisoDeBorrado.asunto,
      CORREOS_INICIALES.renovacionPorTransferencia.asunto,
      CORREOS_INICIALES.bajaConfirmada.asunto,
    ].sort());
    for (const mensaje of mensajes) {
      expect(mensaje.texto.endsWith(`\n\n${PIE}`)).toBe(true);
      expect(`${mensaje.asunto}${mensaje.texto}`).not.toMatch(UNA_MARCA);
      expect(mensaje.texto).not.toContain("—");
    }
    expect(mensajes.find((mensaje) => mensaje.asunto.startsWith("Pausamos"))?.texto).toContain(`${caso.clienta.nombre}, ${caso.clienta.dominio}, $29.900, `);
  });

  it("ningún cuerpo inicial trae el pie ni una raya larga: el pie lo agrega el correo", () => {
    for (const tipo of TIPOS_DE_CORREO) {
      expect(CORREOS_INICIALES[tipo].cuerpo).not.toContain(RUTA_DEL_ARREPENTIMIENTO);
      expect(`${CORREOS_INICIALES[tipo].asunto}${CORREOS_INICIALES[tipo].cuerpo}`).not.toContain("—");
    }
  });

  it("el pedido de arrepentimiento sin su {codigo} no sale, y con él sale completo", async () => {
    const caso = await clientaConEquipo();
    const req = await peticionDeSistema();
    const valores = { cliente: caso.clienta.nombre, sitio: "lucia.ejemplo.invalid", monto: "$29.900", fecha: "11 de marzo de 2027", enlace: `${SITIO_DE_AXS}/x` };
    const pedido = { tipo: "arrepentimientoPedido" as TipoDeCorreo, objeto: `suscripcion:${caso.suscripcion.id}`, momento: "pedido:1", para: [caso.pagadora] };

    await expect(avisar(req, { ...pedido, valores }, deps)).rejects.toThrow("Al correo arrepentimientoPedido le falta el valor de {codigo}.");
    expect(deps.correo.enviados).toEqual([]);
    expect(await avisosEnviados(pedido.objeto)).toEqual([]);

    expect(await avisar(req, { ...pedido, valores: { ...valores, codigo: "K7Q2M9TX" } }, deps)).toBe("enviado");
    const [mensaje] = recibidos(caso.pagadora);
    expect(mensaje?.texto).toContain("K7Q2M9TX");
    expect(mensaje?.texto).not.toMatch(UNA_MARCA);
    expect(mensaje?.texto.endsWith(PIE)).toBe(true);
    expect(await avisar(req, { ...pedido, valores: { ...valores, codigo: "K7Q2M9TX" } }, deps)).toBe("yaEnviado");
  });
});

describe("los valores con llaves", () => {
  it("un nombre o un motivo con llaves sale tal cual, sin leerse como una marca", async () => {
    const caso = await clientaConEquipo({ medio: "transferencia", debitos: [] }, "Casa {Ñandú} {monto}");
    const cobro = await transferenciaPendiente(caso);
    await informarTransferencia(await peticionDeSistema(), cobro.id, "Transferí el 9.", deps);
    await rechazarTransferencia(await peticionDe(await personaDeAxs(["cobros.confirmarTransferencias"])), cobro.id, "Falta el comprobante {fecha}.", deps);
    await entregarSucesos(payload, deps);

    const [mensaje] = recibidos(caso.titular.email);
    expect(mensaje?.texto).toContain("Hola Casa {Ñandú} {monto}.");
    expect(mensaje?.texto).toContain("Motivo: Falta el comprobante {fecha}.");
    expect(mensaje?.texto.match(/\$31\.250/g)).toHaveLength(1);
  });
});

describe("el correo de Payload", () => {
  it("con un adaptador manda por payload.sendEmail, de a un destinatario", async () => {
    const sendEmail = vi.fn(async () => undefined);
    const info = vi.fn();
    const correo = new CorreoDePayload({ email: { name: "smtp" } as never, sendEmail: sendEmail as never, logger: { info } as never });
    expect(await correo.enviar({ para: "lucia@ejemplo.invalid", asunto: "Recibimos tu pago", texto: "Hola." })).toBe("enviado");
    expect(sendEmail).toHaveBeenCalledWith({ to: "lucia@ejemplo.invalid", subject: "Recibimos tu pago", text: "Hola." });
    expect(info).not.toHaveBeenCalled();
  });

  it("sin adaptador no lo manda, y su línea del log no lleva el destinatario, el asunto ni el texto", async () => {
    expect(payload.email.name).toBe("console");
    const registro = vi.spyOn(payload.logger, "info");
    const sendEmail = vi.spyOn(payload, "sendEmail");
    expect(await new CorreoDePayload(payload).enviar({ para: "lucia@ejemplo.invalid", asunto: "Tu pago de $29.900", texto: "Hola, pagaste $29.900." })).toBe(
      "noSalio",
    );
    expect(sendEmail).not.toHaveBeenCalled();
    expect(registro).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(registro.mock.calls)).not.toMatch(/@|29\.?900|Hola/);
  });

  it("en producción, el arranque sin adaptador de correo deja una advertencia sin ningún destinatario", () => {
    const warn = vi.fn();
    const sinAdaptador = { email: { name: "console" }, logger: { warn } } as never;
    advertirSiNoHayAdaptadorDeCorreo(sinAdaptador, { NODE_ENV: "production" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(warn.mock.calls)).not.toContain("@");

    advertirSiNoHayAdaptadorDeCorreo(sinAdaptador, { NODE_ENV: "development" });
    advertirSiNoHayAdaptadorDeCorreo({ email: { name: "smtp" }, logger: { warn } } as never, { NODE_ENV: "production" });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("la configuración de Payload registra el oyente de los correos", () => {
    expect(registradoAlCargar).toBe(true);
  });

  it("las dependencias de cobros mandan con el correo de Payload", () => {
    expect(dependenciasDeCobros(payload).correo).toBeInstanceOf(CorreoDePayload);
  });
});
