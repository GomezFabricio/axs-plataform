import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload } from "payload";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { alSuceder, olvidarOyentes } from "@/cobros/eventos";
import type { MensajeDeCorreo } from "@/cobros/puertos";
import { oyenteDeCorreos } from "@/cobros/servicios/avisar";
import { avanzar } from "@/cobros/servicios/avanzar";
import { servicioDisponible } from "@/cobros/servicios/servicioDisponible";
import { confirmarTransferencia, informarTransferencia, rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { CORREOS_INICIALES } from "@/cobros/textos";
import type { ClavePermiso } from "@/permisos/catalogo";
import type { Clienta, Cobro, SucesoPendiente, Suscripcion } from "@/payload-types";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearClienta,
  crearCobro,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";

/**
 * `cobros:avanzar` (diseño de suscripciones y cobros, secciones 7, 8.3, 10 y 13; D21, D39, D50, nota a D81): la única que escribe el estado
 * guardado de una suscripción y anota los sucesos de sus cambios. Compara el estado que da el reloj (`calcularEstado`) con el guardado y
 * actúa sobre la diferencia, con el candado de cada suscripción; correrla dos veces el mismo día no cambia nada la segunda.
 *
 * Las suscripciones de estos casos están pagadas hasta el 10 de marzo de 2027 a las 15:00 de Argentina: con 7 días de gracia, la gracia
 * termina el 17 a las 23:59:59,999 y la conservación (60 días más) el 16 de mayo. El servidor corre en UTC y el reloj se fija con su zona.
 * Cada test empieza sin suscripciones ni cobros: la corrida mira todas las de la base.
 */

const PAGADO_HASTA = new Date("2027-03-10T15:00:00.000-03:00").toISOString();
const FIN_DE_LA_GRACIA = new Date("2027-03-17T23:59:59.999-03:00").toISOString();
const CONSERVADO_HASTA = new Date("2027-05-16T23:59:59.999-03:00").toISOString();
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function vaciarLosCobros(): Promise<void> {
  for (const collection of ["sucesos-pendientes", "revisiones-de-cobros", "cobros", "suscripciones", "avisos-enviados"] as const) {
    await payload.db.deleteMany({ collection, where: { id: { exists: true } } });
  }
}

beforeEach(async () => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: "2027-03-11T10:00:00-03:00" });
  alSuceder(oyenteDeCorreos(() => deps));
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  await vaciarLosCobros();
});

afterEach(async () => {
  olvidarOyentes();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
  titular: UsuarioDeTest;
  pagadora: string;
}

/** Una clienta con su titular y una suscripción automática con un débito autorizado en el falso, pagada hasta el 10 de marzo. */
async function unCaso(datos: Partial<Suscripcion> = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Rocío Galeano ${contador}`, dominio: `rocio-${contador}.ejemplo.invalid` });
  const titular = await crearDuena(clienta);
  const pagadora = `pagadora-${contador}@ejemplo.invalid`;
  const referencia = nuevaReferencia();
  const automatica = (datos.medio ?? "automatico") === "automatico";
  const debito = automatica
    ? await deps.proveedor.crearSuscripcion(
        { referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: pagadora, urlDeRetorno: `${SITIO_DE_AXS}/alta`, motivo: "Servicio mensual" },
        `${referencia}-1`,
      )
    : null;
  if (debito !== null) deps.proveedor.autorizarDebito(debito.id);
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "activa",
    inicioDelServicio: new Date("2027-02-10T15:00:00.000-03:00").toISOString(),
    pagadoHasta: PAGADO_HASTA,
    correoDelPagador: pagadora,
    debitos: debito === null ? [] : [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true }],
    ...datos,
  });
  return { clienta, suscripcion, titular, pagadora };
}

async function leer(suscripcion: Pick<Suscripcion, "id">): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true });
}

async function sucesosDe(suscripcion: Pick<Suscripcion, "id">, tipo?: string): Promise<SucesoPendiente[]> {
  const { docs } = await payload.find({
    collection: "sucesos-pendientes",
    where: { and: [{ suscripcion: { equals: suscripcion.id } }, ...(tipo === undefined ? [] : [{ tipo: { equals: tipo } }])] },
    sort: "id",
    depth: 0,
    overrideAccess: true,
    pagination: false,
  });
  return docs;
}

async function revisionesDe(suscripcion: Pick<Suscripcion, "id">, tipo: string) {
  const { docs } = await payload.find({
    collection: "revisiones-de-cobros",
    where: { and: [{ suscripcion: { equals: suscripcion.id } }, { tipo: { equals: tipo } }] },
    depth: 0,
    overrideAccess: true,
    pagination: false,
  });
  return docs;
}

async function cobrosDe(suscripcion: Pick<Suscripcion, "id">): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcion.id } }, sort: "id", depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

function recibidos(para: string, asunto?: string): MensajeDeCorreo[] {
  return deps.correo.enviados.filter((mensaje) => mensaje.para === para && (asunto === undefined || mensaje.asunto === asunto));
}

/** Corre `cobros:avanzar` con el reloj en ese instante de Argentina. */
async function avanzarEl(iso: string) {
  deps.reloj.fijarEn(iso);
  return avanzar(payload, deps);
}

async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
}

describe("la secuencia de impago", () => {
  it("con el reloj en el día 8 después del vencimiento, la suscripción pasa a pausada y manda sitioPausado una vez", async () => {
    const caso = await unCaso({ estado: "enGracia" });

    const primera = await avanzarEl("2027-03-18T00:00:00-03:00");
    const despues = await leer(caso.suscripcion);
    expect(despues.estado).toBe("pausada");
    expect(despues.historial?.at(-1)).toMatchObject({ de: "enGracia", a: "pausada", quien: "sistema" });
    expect((await sucesosDe(caso.suscripcion, "suscripcionPausada")).map((fila) => fila.datos)).toEqual([
      { tipo: "suscripcionPausada", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, periodo: PAGADO_HASTA, conservadoHasta: CONSERVADO_HASTA },
    ]);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.sitioPausado.asunto)).toHaveLength(1);
    expect(recibidos(caso.pagadora, CORREOS_INICIALES.sitioPausado.asunto)).toHaveLength(1);
    expect(primera.cambiosDeEstado).toBe(1);

    // Otra vez el mismo día: nada cambia y no sale ningún correo.
    const enviados = deps.correo.enviados.length;
    const segunda = await avanzarEl("2027-03-18T09:00:00-03:00");
    const otraVez = await leer(caso.suscripcion);
    expect(otraVez.historial).toEqual(despues.historial);
    expect(otraVez.updatedAt).toBe(despues.updatedAt);
    expect(await sucesosDe(caso.suscripcion)).toHaveLength(1);
    expect(deps.correo.enviados).toHaveLength(enviados);
    expect(segunda.cambiosDeEstado).toBe(0);
  });

  it("al entrar en la gracia anota suscripcionEnGracia con el período y el fin de la gracia, y manda cobroFallido", async () => {
    const caso = await unCaso();

    await avanzarEl("2027-03-11T10:00:00-03:00");

    expect((await leer(caso.suscripcion)).estado).toBe("enGracia");
    expect((await sucesosDe(caso.suscripcion, "suscripcionEnGracia")).map((fila) => fila.datos)).toEqual([
      { tipo: "suscripcionEnGracia", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, periodo: PAGADO_HASTA, finDeLaGracia: FIN_DE_LA_GRACIA },
    ]);
    const [correo] = recibidos(caso.titular.email, CORREOS_INICIALES.cobroFallido.asunto);
    expect(correo?.texto).toContain("17 de marzo de 2027");
  });

  it("los días son de Argentina: el 17 a las 23:59 sigue en gracia y el 18 a las 00:00 se pausa, con el servidor en UTC", async () => {
    const caso = await unCaso();

    await avanzarEl("2027-03-17T23:59:00-03:00");
    expect((await leer(caso.suscripcion)).estado).toBe("enGracia");

    await avanzarEl("2027-03-18T00:00:00-03:00");
    expect((await leer(caso.suscripcion)).estado).toBe("pausada");
  });

  it("una pagada hasta el 10 a las 21:30 de Argentina (00:30 del 11 en UTC) está pausada el 18 a las 00:00, no un día después", async () => {
    const caso = await unCaso({ pagadoHasta: new Date("2027-03-10T21:30:00.000-03:00").toISOString() });

    await avanzarEl("2027-03-18T00:00:00-03:00");

    expect((await leer(caso.suscripcion)).estado).toBe("pausada");
  });

  it("abre contenidoParaBorrar al vencer la conservación y avisa diasDeAvisoAntesDeBorrar días antes", async () => {
    const caso = await unCaso({ estado: "pausada" });

    await avanzarEl("2027-05-09T23:00:00-03:00");
    expect(await sucesosDe(caso.suscripcion, "borradoProximo")).toEqual([]);

    await avanzarEl("2027-05-10T00:00:00-03:00");
    expect((await sucesosDe(caso.suscripcion, "borradoProximo")).map((fila) => fila.datos)).toEqual([
      { tipo: "borradoProximo", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, seBorraDesde: CONSERVADO_HASTA },
    ]);
    const [aviso] = recibidos(caso.titular.email, CORREOS_INICIALES.avisoDeBorrado.asunto);
    expect(aviso?.texto).toContain("16 de mayo de 2027");
    expect(await revisionesDe(caso.suscripcion, "contenidoParaBorrar")).toEqual([]);

    await avanzarEl("2027-05-17T00:00:00-03:00");
    expect((await leer(caso.suscripcion)).estado).toBe("vencida");
    expect(await revisionesDe(caso.suscripcion, "contenidoParaBorrar")).toHaveLength(1);

    // Otra corrida: ni otra revisión ni otro aviso.
    await avanzarEl("2027-05-18T00:00:00-03:00");
    expect(await revisionesDe(caso.suscripcion, "contenidoParaBorrar")).toHaveLength(1);
    expect(await sucesosDe(caso.suscripcion, "borradoProximo")).toHaveLength(1);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.avisoDeBorrado.asunto)).toHaveLength(1);
  });

  it("nunca borra un contenido", async () => {
    const caso = await unCaso({ estado: "pausada" });
    const sitio = await crearSitio(caso.clienta);

    await avanzarEl("2027-06-12T12:00:00-03:00");

    expect((await leer(caso.suscripcion)).estado).toBe("vencida");
    expect((await payload.findByID({ collection: "sitios", id: sitio.id, depth: 0, overrideAccess: true }))._status).toBe("published");
    expect((await payload.findByID({ collection: "clientas", id: caso.clienta.id, depth: 0, overrideAccess: true })).anonimizadaEn ?? null).toBeNull();
    expect(await revisionesDe(caso.suscripcion, "contenidoParaBorrar")).toHaveLength(1);
  });

  it("una baja cuyo período terminó pasa a dadaDeBaja con su suceso, y al llegar a seBorraDesde abre contenidoParaBorrar una vez", async () => {
    const caso = await unCaso({ bajaPedidaEn: new Date("2027-03-01T10:00:00-03:00").toISOString(), terminadaEn: PAGADO_HASTA, debitos: [] });

    await avanzarEl("2027-03-11T10:00:00-03:00");
    const dada = await leer(caso.suscripcion);
    expect(dada.estado).toBe("dadaDeBaja");
    expect(dada.terminadaEn).toBe(PAGADO_HASTA);
    // La sección 14: `seBorraDesde` es `pagadoHasta` más los días de conservación.
    expect(dada.seBorraDesde).toBe(new Date("2027-05-09T15:00:00.000-03:00").toISOString());
    expect((await sucesosDe(caso.suscripcion, "suscripcionDadaDeBaja")).map((fila) => fila.datos)).toEqual([
      { tipo: "suscripcionDadaDeBaja", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, causa: "baja" },
    ]);
    expect(await revisionesDe(caso.suscripcion, "contenidoParaBorrar")).toEqual([]);

    await avanzarEl("2027-05-09T16:00:00-03:00");
    await avanzarEl("2027-05-12T16:00:00-03:00");
    expect(await revisionesDe(caso.suscripcion, "contenidoParaBorrar")).toHaveLength(1);
    expect(await sucesosDe(caso.suscripcion, "suscripcionDadaDeBaja")).toHaveLength(1);
  });

  it("una cortesía sigue activa y no se toca", async () => {
    const caso = await unCaso({ medio: "cortesia", monto: 0, montoSinCupon: 0, pagadoHasta: null, inicioDelServicio: null, motivoDeCortesia: "Un sitio de muestra", debitos: [] });

    await avanzarEl("2027-07-12T12:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect(despues.estado).toBe("activa");
    expect(despues.updatedAt).toBe(caso.suscripcion.updatedAt);
    expect(await sucesosDe(caso.suscripcion)).toEqual([]);
  });
});

describe("un a medida recién publicado, sin ningún período pagado (ola final, I2)", () => {
  it.each(["automatico", "transferencia"] as const)(
    "por %s entra en la gracia sin suscripcionEnGracia ni el correo de que no se pudo cobrar, y después se pausa como siempre",
    async (medio) => {
      const caso = await unCaso({ plan: "aMedida", medio, estado: "activa", pagadoHasta: null, inicioDelServicio: PAGADO_HASTA });

      await avanzarEl("2027-03-11T10:00:00-03:00");

      expect((await leer(caso.suscripcion)).estado).toBe("enGracia");
      expect(await sucesosDe(caso.suscripcion, "suscripcionEnGracia")).toEqual([]);
      expect(recibidos(caso.titular.email, CORREOS_INICIALES.cobroFallido.asunto)).toEqual([]);
      expect(recibidos(caso.pagadora, CORREOS_INICIALES.cobroFallido.asunto)).toEqual([]);

      await avanzarEl("2027-03-18T00:00:00-03:00");
      expect((await leer(caso.suscripcion)).estado).toBe("pausada");
      expect((await sucesosDe(caso.suscripcion, "suscripcionPausada")).map((fila) => fila.datos)).toEqual([
        { tipo: "suscripcionPausada", clientaId: caso.clienta.id, suscripcionId: caso.suscripcion.id, periodo: PAGADO_HASTA, conservadoHasta: CONSERVADO_HASTA },
      ]);
      expect(recibidos(caso.titular.email, CORREOS_INICIALES.sitioPausado.asunto)).toHaveLength(1);
    },
  );
});

describe("el estado guardado que quedó viejo", () => {
  /** Una suscripción por transferencia vencida el 10, con la transferencia del período informada el 9 (sostiene la gracia, D39). */
  async function conUnaTransferenciaInformada(): Promise<{ caso: Caso; cobro: Cobro }> {
    const caso = await unCaso({ medio: "transferencia", debitos: [] });
    const cobro = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, medio: "transferencia", monto: 29900, venceEl: PAGADO_HASTA });
    deps.reloj.fijarEn("2027-03-09T10:00:00-03:00");
    await informarTransferencia(await peticionDeSistema(), cobro.id, "Transferí el 9 desde el Banco Formosa.", deps);
    return { caso, cobro };
  }

  it("después de rechazar una transferencia el guardado dice activa y el reloj pausada: avanzar escribe la pausa y su suceso", async () => {
    const { caso, cobro } = await conUnaTransferenciaInformada();
    deps.reloj.fijarEn("2027-03-20T10:00:00-03:00");
    await rechazarTransferencia(await peticionDe(await personaDeAxs(["cobros.confirmarTransferencias"])), cobro.id, "No la encontramos en la cuenta.", deps);
    expect((await leer(caso.suscripcion)).estado).toBe("activa");

    await avanzarEl("2027-03-20T11:00:00-03:00");

    expect((await leer(caso.suscripcion)).estado).toBe("pausada");
    expect(await sucesosDe(caso.suscripcion, "suscripcionPausada")).toHaveLength(1);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.sitioPausado.asunto)).toHaveLength(1);
  });

  it("si después del rechazo entra un pago, el guardado y el reloj dicen activa: avanzar no pausa ni manda la pausa", async () => {
    const { caso, cobro } = await conUnaTransferenciaInformada();
    const axs = await peticionDe(await personaDeAxs(["cobros.confirmarTransferencias"]));
    deps.reloj.fijarEn("2027-03-20T10:00:00-03:00");
    await rechazarTransferencia(axs, cobro.id, "No la encontramos en la cuenta.", deps);
    const otro = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, medio: "transferencia", monto: 29900, venceEl: PAGADO_HASTA });
    await informarTransferencia(await peticionDeSistema(), otro.id, "Transferí otra vez el 20.", deps);
    await confirmarTransferencia(axs, otro.id, deps);
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(true);

    await avanzarEl("2027-03-20T11:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect(despues.estado).toBe("activa");
    expect(despues.historial?.map((entrada) => entrada.a)).not.toContain("pausada");
    expect(await sucesosDe(caso.suscripcion, "suscripcionPausada")).toEqual([]);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.sitioPausado.asunto)).toEqual([]);
  });
});

describe("la transferencia que espera (D39)", () => {
  it("informada antes del vencimiento y confirmada días después: entra en la gracia sin el correo de que no se pudo cobrar, y al confirmarla se extiende", async () => {
    const caso = await unCaso({ medio: "transferencia", debitos: [] });
    const cobro = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, medio: "transferencia", monto: 29900, venceEl: PAGADO_HASTA });
    deps.reloj.fijarEn("2027-03-09T10:00:00-03:00");
    await informarTransferencia(await peticionDeSistema(), cobro.id, "Transferí el 9 desde el Banco Formosa.", deps);

    await avanzarEl("2027-03-11T10:00:00-03:00");
    const enGracia = await leer(caso.suscripcion);
    expect(enGracia.estado).toBe("enGracia");
    expect(await sucesosDe(caso.suscripcion, "suscripcionEnGracia")).toEqual([]);

    deps.reloj.fijarEn("2027-03-14T10:00:00-03:00");
    await confirmarTransferencia(await peticionDe(await personaDeAxs(["cobros.confirmarTransferencias"])), cobro.id, deps);
    await avanzarEl("2027-03-14T11:00:00-03:00");

    const confirmada = await leer(caso.suscripcion);
    expect(confirmada.estado).toBe("activa");
    // Informada dentro de la gracia: el período nuevo corre desde el fin del anterior (D15, D39).
    expect(confirmada.pagadoHasta).toBe(new Date("2027-04-10T15:00:00.000-03:00").toISOString());
    for (const para of [caso.titular.email, caso.pagadora]) expect(recibidos(para, CORREOS_INICIALES.cobroFallido.asunto)).toEqual([]);
  });

  it("una pausada que informa una transferencia vuelve a la gracia sin que le llegue otro cobroFallido", async () => {
    const caso = await unCaso({ medio: "transferencia", debitos: [], estado: "pausada" });
    const cobro = await crearCobro(caso.clienta, { suscripcion: caso.suscripcion.id, medio: "transferencia", monto: 29900, venceEl: PAGADO_HASTA });
    deps.reloj.fijarEn("2027-03-20T10:00:00-03:00");
    await informarTransferencia(await peticionDeSistema(), cobro.id, "Transferí el 20 desde el Banco Formosa.", deps);

    await avanzarEl("2027-03-20T11:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect(despues.estado).toBe("enGracia");
    expect(despues.historial?.at(-1)).toMatchObject({ de: "pausada", a: "enGracia", porque: "Hay una transferencia informada que espera la confirmación de Axs." });
    expect(await sucesosDe(caso.suscripcion, "suscripcionEnGracia")).toEqual([]);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.cobroFallido.asunto)).toEqual([]);
  });
});

describe("las renovaciones por transferencia", () => {
  it("diasDeAvisoDeRenovacion días antes de pagadoHasta crea el cobro del período siguiente una sola vez y manda renovacionPorTransferencia", async () => {
    const caso = await unCaso({ medio: "transferencia", debitos: [] });

    await avanzarEl("2027-03-04T23:00:00-03:00");
    expect(await cobrosDe(caso.suscripcion)).toEqual([]);

    await avanzarEl("2027-03-05T16:00:00-03:00");
    await avanzarEl("2027-03-06T10:00:00-03:00");
    const cobros = await cobrosDe(caso.suscripcion);
    expect(cobros.map((cobro) => ({ estado: cobro.estado, monto: cobro.monto, venceEl: cobro.venceEl }))).toEqual([
      { estado: "pendiente", monto: 29900, venceEl: PAGADO_HASTA },
    ]);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.renovacionPorTransferencia.asunto)).toHaveLength(1);
  });
});

describe("el cambio de plan pedido (D21, M12)", () => {
  const cambio = (datos: { plan?: "generico" | "aMedida"; periodicidad?: "mensual" | "anual" }) => ({
    ...datos,
    pedidoEn: new Date("2027-02-20T10:00:00-03:00").toISOString(),
  });

  it("vale desde el período siguiente: antes de la renovación no cambia nada, y al llegar cambia el plan, el monto y el débito", async () => {
    const caso = await unCaso({ cambioPendiente: cambio({ plan: "aMedida" }) });
    const idDelDebito = caso.suscripcion.debitos![0]!.idDelDebito!;

    await avanzarEl("2027-03-04T10:00:00-03:00");
    expect((await leer(caso.suscripcion)).plan).toBe("generico");

    await avanzarEl("2027-03-05T16:00:00-03:00");
    const despues = await leer(caso.suscripcion);
    expect({ plan: despues.plan, periodicidad: despues.periodicidad, monto: despues.monto, montoSinCupon: despues.montoSinCupon }).toEqual({
      plan: "aMedida",
      periodicidad: "mensual",
      monto: 49900,
      montoSinCupon: 49900,
    });
    expect(despues.cambioPendiente?.plan ?? null).toBeNull();
    expect((await deps.proveedor.consultarSuscripcion(idDelDebito)).monto).toBe(49900);
  });

  it("por transferencia también cambia la periodicidad, antes de crear el cobro de la renovación", async () => {
    const caso = await unCaso({ medio: "transferencia", debitos: [], cambioPendiente: cambio({ periodicidad: "anual" }) });

    await avanzarEl("2027-03-05T16:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect({ periodicidad: despues.periodicidad, monto: despues.monto }).toEqual({ periodicidad: "anual", monto: 287040 });
    expect((await cobrosDe(caso.suscripcion)).map((cobro) => cobro.monto)).toEqual([287040]);
  });

  it("en un débito automático la periodicidad no se cambia: el plan del mismo pedido sí, la periodicidad queda pedida y Axs recibe una revisión", async () => {
    const caso = await unCaso({ cambioPendiente: cambio({ plan: "aMedida", periodicidad: "anual" }) });
    const idDelDebito = caso.suscripcion.debitos![0]!.idDelDebito!;

    await avanzarEl("2027-03-05T16:00:00-03:00");
    await avanzarEl("2027-03-06T16:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect({ plan: despues.plan, periodicidad: despues.periodicidad, monto: despues.monto, pedido: despues.cambioPendiente?.periodicidad, planPedido: despues.cambioPendiente?.plan ?? null }).toEqual({
      plan: "aMedida",
      periodicidad: "mensual",
      monto: 49900,
      pedido: "anual",
      planPedido: null,
    });
    expect((await deps.proveedor.consultarSuscripcion(idDelDebito)).monto).toBe(49900);
    const revisiones = await revisionesDe(caso.suscripcion, "montoDistinto");
    expect(revisiones).toHaveLength(1);
    expect(revisiones[0]?.detalle).toContain("periodicidad");
  });

  it("solo la periodicidad pedida en un débito automático: nada cambia y queda una sola revisión abierta", async () => {
    const caso = await unCaso({ cambioPendiente: cambio({ periodicidad: "anual" }) });

    await avanzarEl("2027-03-05T16:00:00-03:00");
    await avanzarEl("2027-03-06T16:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect({ periodicidad: despues.periodicidad, monto: despues.monto, pendiente: despues.cambioPendiente?.periodicidad }).toEqual({
      periodicidad: "mensual",
      monto: 29900,
      pendiente: "anual",
    });
    expect(await revisionesDe(caso.suscripcion, "montoDistinto")).toHaveLength(1);
  });
});

describe("las corridas", () => {
  it("dos corridas a la vez no se pisan: la segunda espera el candado y no repite nada", async () => {
    const casos = [await unCaso({ estado: "enGracia" }), await unCaso({ estado: "enGracia" }), await unCaso({ estado: "activa" })];
    deps.reloj.fijarEn("2027-03-18T00:00:00-03:00");

    await Promise.all([avanzar(payload, deps), avanzar(payload, deps)]);

    for (const caso of casos) {
      const despues = await leer(caso.suscripcion);
      expect(despues.estado).toBe("pausada");
      expect(despues.historial?.filter((entrada) => entrada.a === "pausada")).toHaveLength(1);
      expect(await sucesosDe(caso.suscripcion, "suscripcionPausada")).toHaveLength(1);
      expect(recibidos(caso.titular.email, CORREOS_INICIALES.sitioPausado.asunto)).toHaveLength(1);
    }
  });

  it("si los aumentos fallan al empezar, la secuencia de impago y las renovaciones siguen", async () => {
    const pausa = await unCaso({ estado: "enGracia" });
    const renovacion = await unCaso({ medio: "transferencia", debitos: [], pagadoHasta: new Date("2027-03-20T15:00:00.000-03:00").toISOString() });
    const original = payload.find.bind(payload);
    vi.spyOn(payload, "find").mockImplementation(((opciones: { collection: string }) => {
      if (opciones.collection === "listas-de-precios") throw new Error("La base no contestó.");
      return original(opciones as never);
    }) as never);
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    const resumen = await avanzarEl("2027-03-18T00:00:00-03:00");

    expect(resumen.fallidas).toBeGreaterThanOrEqual(1);
    expect((await leer(pausa.suscripcion)).estado).toBe("pausada");
    expect(await cobrosDe(renovacion.suscripcion)).toHaveLength(1);
    expect(recibidos(pausa.titular.email, CORREOS_INICIALES.sitioPausado.asunto)).toHaveLength(1);
  });

  it("una suscripción que falla no frena a las demás", async () => {
    const queFalla = await unCaso({ estado: "enGracia" });
    const sigue = await unCaso({ estado: "enGracia" });
    const original = payload.findByID.bind(payload);
    vi.spyOn(payload, "findByID").mockImplementation(((opciones: { collection: string; id: unknown }) => {
      if (opciones.collection === "suscripciones" && opciones.id === queFalla.suscripcion.id) throw new Error("La base no contestó.");
      return original(opciones as never);
    }) as never);
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    const resumen = await avanzarEl("2027-03-18T00:00:00-03:00");

    expect(resumen.fallidas).toBeGreaterThanOrEqual(1);
    vi.restoreAllMocks();
    expect((await leer(sigue.suscripcion)).estado).toBe("pausada");
    expect((await leer(queFalla.suscripcion)).estado).toBe("enGracia");
  });
});
