import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import type { Alta } from "../../payload-types";
import { diaArgentino } from "../../cobros/dominio/periodos";
import type { DependenciasDeCobros } from "../../cobros/puertos";
import { textoDePesos } from "../../cobros/servicios/avisar";
import { conCandado, conCandadoDeLaCorrida } from "../../cobros/servicios/candado";
import { correoDeAvisosDeAxs, diasDeCobros, parametrosDeAltas } from "../../globals/Parametros";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { idDeRelacion } from "../../permisos/persona";
import { anotarEnElHistorial } from "../dominio/transiciones";
import { VALOR_DE_UNA_MARCA_SIN_DATO } from "../textos";
import { SON_CONSULTAS, inicioDelDiaArgentino } from "./consultas";
import { enlaceDeLaFichaDelAlta, mandarCorreoDelAlta } from "./correos";
import { entregarAccesos, necesitaReintento, reintentarAccesos } from "./entregarAccesos";
import { hayDebitosSinCancelar, vencerAlta } from "./vencer";

/**
 * `altas:avanzar` (diseño del alta con vista previa, secciones 9, 13 y 18; D44, D48 a D52, D59, D64, D68, D72): lo que el alta hace sola cada
 * hora. Lo programa el proyecto 8; acá es una función que el comando (`src/scripts/altas/avanzar.ts`) y los tests llaman con las
 * dependencias que quieran. No manda nada si otra corrida lo está haciendo: toma el candado de toda la corrida (`conCandadoDeLaCorrida`
 * del 5) y, si lo tiene otra, responde `otraCorridaEnCurso` sin tocar nada.
 *
 * En este orden, y cada paso con su manejo de errores (una alta que falla se cuenta y no frena a las demás; la corrida siguiente vuelve a
 * mirarla):
 *
 * 1. **Transferencias rechazadas:** el correo `transferenciaRechazadaDelAlta` y la extensión de `venceEl`, una vez por cobro. Va antes de
 *    vencer: una vista previa cuyo rechazo todavía no se avisó tiene que recibir su plazo nuevo antes de que la limpieza la mire.
 * 2. **Vencidas** (`vencerAlta`): las del origen `sola` con `venceEl` pasado, y las que una corrida anterior dejó a medias.
 * 3. **Accesos:** una pagada sin entregar los recibe (`entregarAccesos`); una con el envío fallido o colgado se reintenta
 *    (`reintentarAccesos`), solo si `necesitaReintento` lo dice: `reintentarAccesos` responde `fallido` también cuando no había nada que
 *    reenviar, y sin ese filtro cada alta con sus accesos ya enviados contaría como un fallo.
 * 4. **Huellas de la dirección** de más de 24 horas, en altas y en consultas (D59).
 * 5. **Consultas viejas** (más de `diasDeConservacionDeConsultas` días) y el correo `consultasDelDia`: uno por cada día ya cerrado, con las consultas que pasaron de `consultasPorDiaSinAgrupar`.
 * 6. **El correo de las vencidas**, que quedó mientras algún débito seguía cancelándose: se borra cuando todos están cancelados.
 *
 * **La salida no lleva ningún dato personal:** el resumen son cuentas, y los logs dicen el nombre del error y nada más.
 */

export const CLAVE_DEL_CANDADO_DE_LAS_ALTAS = "altas:avanzar";

/** Cuántas altas mira cada paso por corrida: si hay más, la corrida de la hora siguiente sigue. */
const LOTE = 200;
const MS_DE_UNA_HORA = 3_600_000;
const MS_DE_UN_DIA = 24 * MS_DE_UNA_HORA;
const HORAS_DE_LA_HUELLA_DE_UNA_DIRECCION = 24;
const QUIEN_EL_SISTEMA = "sistema";
const PORQUE_SE_AVISO_EL_RECHAZO = "Axs rechazó la transferencia: se avisó a la persona y se extendió el plazo.";

export interface ResumenDeAvanzar {
  /** Transferencias rechazadas avisadas a la persona (con su plazo nuevo). */
  rechazosAvisados: number;
  vencidas: number;
  descartadas: number;
  /** Las que la limpieza no tocó, por motivo. */
  salteadas: { pagoEnCurso: number; transferenciaInformada: number; tocadaPorAxs: number };
  accesosEntregados: number;
  accesosReintentados: number;
  /** Accesos cuyo correo no salió, en la entrega o en el reintento: la corrida siguiente lo vuelve a intentar hasta el tope. */
  accesosQueNoSalieron: number;
  huellasBorradas: number;
  /** Correos de altas vencidas que ya no hacen falta (todos sus débitos están cancelados). */
  correosBorrados: number;
  consultasBorradas: number;
  /** Si salió el correo `consultasDelDia` en esta corrida. */
  consultasDelDia: boolean;
  fallidas: number;
  /** Otra corrida tenía el candado: esta no hizo nada. */
  otraCorridaEnCurso: boolean;
}

function resumenVacio(): ResumenDeAvanzar {
  return {
    rechazosAvisados: 0,
    vencidas: 0,
    descartadas: 0,
    salteadas: { pagoEnCurso: 0, transferenciaInformada: 0, tocadaPorAxs: 0 },
    accesosEntregados: 0,
    accesosReintentados: 0,
    accesosQueNoSalieron: 0,
    huellasBorradas: 0,
    correosBorrados: 0,
    consultasBorradas: 0,
    consultasDelDia: false,
    fallidas: 0,
    otraCorridaEnCurso: false,
  };
}

/** Lo único de un error que llega al log: su nombre. El mensaje puede traer el correo o el nombre de una persona. */
function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

function anotarLaFalla(payload: Payload, resumen: Pick<ResumenDeAvanzar, "fallidas">, error: unknown, que: string): void {
  resumen.fallidas += 1;
  payload.logger.error({ error: nombreDelError(error) }, `altas:avanzar: ${que}`);
}

function sistema(payload: Payload): Promise<PayloadRequest> {
  return createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
}

async function leerElAlta(payload: Payload, altaId: number, req?: PayloadRequest): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true, ...(req === undefined ? {} : { req }) });
}

/**
 * El aviso de una alta cuya transferencia Axs rechazó. Primero el correo (que sale una sola vez por cobro: si el proceso muere entre el
 * correo y lo que sigue, la corrida siguiente lo ve como ya enviado y solo escribe), y después, con el candado, la marca del aviso y el
 * plazo nuevo. Devuelve si avisó.
 */
async function avisarUnRechazo(payload: Payload, deps: DependenciasDeCobros, alta: Alta, ahora: Date): Promise<boolean> {
  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) return false;
  const { docs } = await payload.find({
    collection: "cobros",
    where: { and: [{ clienta: { equals: clientaId } }, { medio: { equals: "transferencia" } }, { estado: { equals: "rechazado" } }] },
    sort: "-id",
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const cobro = docs[0];
  if (cobro === undefined) return false;
  const yaAvisada = (a: Alta): boolean => idDeRelacion(a.transferenciaRechazada?.cobro) === cobro.id && !!a.transferenciaRechazada?.avisadaEn;
  if (yaAvisada(alta)) return false;
  const correo = alta.correo?.trim() ?? "";
  if (correo === "") return false;

  const motivo = cobro.transferencia?.motivoDelRechazo?.trim();
  await mandarCorreoDelAlta(
    await sistema(payload),
    "transferenciaRechazadaDelAlta",
    {
      objeto: `cobro:${cobro.id}`,
      momento: "rechazada",
      para: [correo],
      valores: { nombre: alta.nombre?.trim() || VALOR_DE_UNA_MARCA_SIN_DATO, monto: textoDePesos(cobro.monto), motivo: motivo || VALOR_DE_UNA_MARCA_SIN_DATO },
    },
    deps,
  );

  return conCandado(payload, alta.referencia, async (req) => {
    const actual = await leerElAlta(payload, alta.id, req);
    if (actual.estado !== "pagando" || (actual.venciendoDesde !== null && actual.venciendoDesde !== undefined) || yaAvisada(actual)) return false;
    // La vista previa no vence antes que su link de pago nuevo (D37, D59); la de Axs no vence y no tiene plazo que extender.
    const { horasDeUnLinkDePago } = await diasDeCobros(req);
    const hasta = ahora.getTime() + horasDeUnLinkDePago * MS_DE_UNA_HORA;
    const venceEl = actual.venceEl === null || actual.venceEl === undefined ? undefined : new Date(Math.max(hasta, new Date(actual.venceEl).getTime())).toISOString();
    await req.payload.update({
      collection: "altas",
      id: actual.id,
      data: {
        transferenciaRechazada: { avisadaEn: ahora.toISOString(), cobro: cobro.id },
        ...(venceEl === undefined ? {} : { venceEl }),
        historial: [...(actual.historial ?? []), anotarEnElHistorial(actual, PORQUE_SE_AVISO_EL_RECHAZO, QUIEN_EL_SISTEMA, ahora)],
      },
      depth: 0,
      overrideAccess: true,
      req,
    });
    return true;
  });
}

/**
 * Avisa, a cada alta `pagando` cuyo cobro de transferencia pasó a `rechazado`, con `transferenciaRechazadaDelAlta` al correo del alta, y le
 * extiende `venceEl` en `horasDeUnLinkDePago`: una sola vez por cobro (D51, D68). El correo del 5 (`transferenciaRechazada`) no sale para un
 * cliente en alta: el rechazo se lo avisa el alta con el enlace que la persona ya tiene. Un alta que falla se cuenta y no frena a las demás.
 */
export async function avisarTransferenciasRechazadas(payload: Payload, deps: DependenciasDeCobros, ahora: Date): Promise<{ avisadas: number; fallidas: number }> {
  const resultado = { avisadas: 0, fallidas: 0 };
  const { docs } = await payload.find({
    collection: "altas",
    where: { and: [{ plan: { equals: "generico" } }, { estado: { equals: "pagando" } }, { venciendoDesde: { exists: false } }] },
    sort: "id",
    limit: LOTE,
    depth: 0,
    overrideAccess: true,
  });
  for (const alta of docs) {
    try {
      if (await avisarUnRechazo(payload, deps, alta, ahora)) resultado.avisadas += 1;
    } catch (error: unknown) {
      resultado.fallidas += 1;
      payload.logger.error({ error: nombreDelError(error) }, "altas:avanzar: no se pudo avisar de una transferencia rechazada.");
    }
  }
  return resultado;
}

async function vencerLasVencidas(payload: Payload, deps: DependenciasDeCobros, ahora: Date, resumen: ResumenDeAvanzar): Promise<void> {
  const { docs } = await payload.find({
    collection: "altas",
    where: {
      and: [
        { plan: { equals: "generico" } },
        { estado: { in: ["vistaPrevia", "pagando"] } },
        // Las del origen `sola` con el plazo pasado, y las que una corrida anterior dejó a medias (sea cual sea su origen).
        { or: [{ and: [{ origen: { equals: "sola" } }, { venceEl: { less_than_equal: ahora.toISOString() } }] }, { venciendoDesde: { exists: true } }] },
      ],
    },
    sort: "id",
    limit: LOTE,
    depth: 0,
    overrideAccess: true,
  });
  for (const alta of docs) {
    try {
      const resultado = await vencerAlta(payload, alta.id, deps, ahora);
      if (resultado === "vencida") resumen.vencidas += 1;
      else if (resultado === "descartada") resumen.descartadas += 1;
      else if (resultado !== "vigente") resumen.salteadas[resultado.salteada] += 1;
    } catch (error: unknown) {
      anotarLaFalla(payload, resumen, error, "no se pudo vencer un alta: la corrida siguiente la vuelve a mirar.");
    }
  }
}

async function darLosAccesos(payload: Payload, deps: DependenciasDeCobros, ahora: Date, resumen: ResumenDeAvanzar): Promise<void> {
  const entregadasAhora = new Set<number>();
  // Una pagada sin entregar. `correoEnUso` no escribe `entregadosEn` (no se entregó nada): Axs lo resuelve a mano, y no se insiste.
  const { docs: sinEntregar } = await payload.find({
    collection: "altas",
    where: { and: [{ plan: { equals: "generico" } }, { estado: { equals: "pagada" } }, { "accesos.entregadosEn": { exists: false } }] },
    sort: "id",
    limit: LOTE,
    depth: 0,
    overrideAccess: true,
  });
  for (const alta of sinEntregar.filter((fila) => fila.accesos?.envio !== "correoEnUso")) {
    try {
      const resultado = await entregarAccesos(payload, alta.id, deps);
      entregadasAhora.add(alta.id);
      if (resultado === "entregados") resumen.accesosEntregados += 1;
      else if (resultado === "fallido") resumen.accesosQueNoSalieron += 1;
    } catch (error: unknown) {
      anotarLaFalla(payload, resumen, error, "no se pudieron entregar los accesos de un alta pagada.");
    }
  }

  // Un envío fallido o colgado se reintenta con otra provisoria, hasta el tope de intentos. `reintentarAccesos` vuelve a comprobarlo bajo el
  // candado; acá se filtra para no contar como fallo lo que no tenía nada que reenviar.
  const { docs: conEnvioPendiente } = await payload.find({
    collection: "altas",
    where: { and: [{ plan: { equals: "generico" } }, { estado: { equals: "pagada" } }, { "accesos.envio": { in: ["fallido", "pendiente"] } }] },
    sort: "id",
    limit: LOTE,
    depth: 0,
    overrideAccess: true,
  });
  for (const alta of conEnvioPendiente.filter((fila) => !entregadasAhora.has(fila.id) && necesitaReintento(fila, ahora))) {
    try {
      const resultado = await reintentarAccesos(payload, alta.id, deps);
      if (resultado === "reenviados") resumen.accesosReintentados += 1;
      else if (resultado === "fallido") resumen.accesosQueNoSalieron += 1;
    } catch (error: unknown) {
      anotarLaFalla(payload, resumen, error, "no se pudieron reintentar los accesos de un alta pagada.");
    }
  }
}

/** Borra la huella de la dirección de las altas y las consultas de más de 24 horas: el límite diario no necesita más (D59). */
async function olvidarLasHuellas(payload: Payload, ahora: Date): Promise<number> {
  const limite = new Date(ahora.getTime() - HORAS_DE_LA_HUELLA_DE_UNA_DIRECCION * MS_DE_UNA_HORA).toISOString();
  // Directo a la base: la huella tiene lectura cerrada para toda API, y acá se filtra por ella.
  const { docs } = await payload.db.find<{ id: number }>({
    collection: "altas",
    where: { and: [{ huellaDeLaDireccion: { exists: true } }, { createdAt: { less_than: limite } }] },
    select: { id: true },
    sort: "id",
    limit: LOTE,
    pagination: false,
  });
  for (const { id } of docs) {
    await payload.update({ collection: "altas", id, data: { huellaDeLaDireccion: null }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  }
  return docs.length;
}

/** Borra las consultas de más de `diasDeConservacionDeConsultas` días: lo único que se borra de `altas`. */
async function borrarLasConsultasViejas(payload: Payload, ahora: Date): Promise<number> {
  const { diasDeConservacionDeConsultas } = await parametrosDeAltas(await sistema(payload));
  const limite = new Date(ahora.getTime() - diasDeConservacionDeConsultas * MS_DE_UN_DIA).toISOString();
  const { docs } = await payload.db.find<{ id: number }>({
    collection: "altas",
    where: { and: [SON_CONSULTAS, { createdAt: { less_than: limite } }] },
    select: { id: true },
    sort: "id",
    limit: LOTE,
    pagination: false,
  });
  for (const { id } of docs) await payload.delete({ collection: "altas", id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  return docs.length;
}

/** Cuántos días para atrás mira `consultasDelDia`: un día que pasó sin corrida (el comando caído) se avisa en la siguiente. */
const DIAS_QUE_SE_MIRAN_PARA_ATRAS = 3;

/**
 * El correo `consultasDelDia` (D59): pasadas `consultasPorDiaSinAgrupar` consultas en un día de Argentina, las que llegan ya no salen una
 * por una (`avisarDeLaConsulta`). De cada **día ya cerrado** sale **un** correo a `correoDeAvisosDeAxs` con las que pasaron de ese número
 * (las primeras ya salieron solas): la primera corrida después de la medianoche lo manda, con la cuenta y quién escribió, y la clave
 * `(consultasDelDia, consultas, <día>)` hace que no salga dos veces. Mirar el día cerrado y no el de hoy es lo que deja entrar en el
 * correo las que llegan tarde. Devuelve si salió alguno en esta corrida.
 */
async function avisarLasConsultasDelDia(payload: Payload, deps: DependenciasDeCobros, ahora: Date): Promise<boolean> {
  const req = await sistema(payload);
  const { consultasPorDiaSinAgrupar } = await parametrosDeAltas(req);
  const inicioDeHoy = inicioDelDiaArgentino(ahora).getTime();
  let salio = false;
  for (let atras = 1; atras <= DIAS_QUE_SE_MIRAN_PARA_ATRAS; atras++) {
    const desde = new Date(inicioDeHoy - atras * MS_DE_UN_DIA);
    const hasta = new Date(inicioDeHoy - (atras - 1) * MS_DE_UN_DIA);
    const { docs } = await payload.db.find<Alta>({
      collection: "altas",
      where: { and: [SON_CONSULTAS, { createdAt: { greater_than_equal: desde.toISOString() } }, { createdAt: { less_than: hasta.toISOString() } }] },
      sort: "createdAt",
      pagination: false,
    });
    const agrupadas = docs.slice(consultasPorDiaSinAgrupar);
    if (agrupadas.length === 0) continue;
    const para = await correoDeAvisosDeAxs(req);
    if (para === null) {
      payload.logger.info("Pasaron las consultas del día sin agrupar y no hay un correo de avisos de Axs: el resumen no sale.");
      return salio;
    }
    const lista = agrupadas.map((consulta) => `- ${consulta.nombre?.trim() || VALOR_DE_UNA_MARCA_SIN_DATO}: ${enlaceDeLaFichaDelAlta(payload, consulta.id)}`).join("\n");
    const resultado = await mandarCorreoDelAlta(
      req,
      "consultasDelDia",
      { objeto: "consultas", momento: diaArgentino(desde), para: [para], valores: { cantidad: String(agrupadas.length), lista: `\n${lista}` } },
      deps,
    );
    if (resultado === "enviado") salio = true;
  }
  return salio;
}

/**
 * El correo de una alta vencida o descartada se borró recién cuando todos los débitos de su cliente estén cancelados (D59). Sin suscripción
 * ni cliente, no hay nada que esperar.
 */
async function borrarLosCorreosQueYaNoHacenFalta(payload: Payload): Promise<number> {
  const { docs } = await payload.find({
    collection: "altas",
    where: { and: [{ estado: { in: ["vencida", "descartada"] } }, { correo: { exists: true } }] },
    sort: "id",
    limit: LOTE,
    depth: 0,
    overrideAccess: true,
  });
  let borrados = 0;
  for (const alta of docs) {
    const clientaId = idDeRelacion(alta.clienta);
    const suscripciones =
      clientaId === undefined
        ? []
        : (await payload.find({ collection: "suscripciones", where: { clienta: { equals: clientaId } }, pagination: false, depth: 0, overrideAccess: true })).docs;
    if (hayDebitosSinCancelar(suscripciones)) continue;
    await payload.update({ collection: "altas", id: alta.id, data: { correo: null }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    borrados += 1;
  }
  return borrados;
}

async function correr(payload: Payload, deps: DependenciasDeCobros, ahora: Date): Promise<ResumenDeAvanzar> {
  const resumen = resumenVacio();

  try {
    const avisadas = await avisarTransferenciasRechazadas(payload, deps, ahora);
    resumen.rechazosAvisados = avisadas.avisadas;
    resumen.fallidas += avisadas.fallidas;
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudieron avisar las transferencias rechazadas.");
  }

  try {
    await vencerLasVencidas(payload, deps, ahora, resumen);
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudieron buscar las altas por vencer.");
  }

  try {
    await darLosAccesos(payload, deps, ahora, resumen);
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudieron buscar los accesos por entregar.");
  }

  try {
    resumen.huellasBorradas = await olvidarLasHuellas(payload, ahora);
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudieron borrar las huellas de las direcciones.");
  }

  try {
    resumen.consultasBorradas = await borrarLasConsultasViejas(payload, ahora);
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudieron borrar las consultas viejas.");
  }

  try {
    resumen.consultasDelDia = await avisarLasConsultasDelDia(payload, deps, ahora);
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudo avisar las consultas del día.");
  }

  try {
    resumen.correosBorrados = await borrarLosCorreosQueYaNoHacenFalta(payload);
  } catch (error: unknown) {
    anotarLaFalla(payload, resumen, error, "no se pudieron borrar los correos de las altas vencidas.");
  }
  return resumen;
}

/**
 * Corre `altas:avanzar` en `ahora` (ver arriba). Devuelve qué hizo, sin datos de nadie. Dos corridas a la vez no se pisan: la que no
 * tiene el candado de la corrida responde `otraCorridaEnCurso` y no toca nada.
 */
export async function avanzarAltas(payload: Payload, deps: DependenciasDeCobros, ahora: Date): Promise<ResumenDeAvanzar> {
  const corrida = await conCandadoDeLaCorrida(payload, CLAVE_DEL_CANDADO_DE_LAS_ALTAS, () => correr(payload, deps, ahora));
  return corrida.tomado ? corrida.resultado : { ...resumenVacio(), otraCorridaEnCurso: true };
}
