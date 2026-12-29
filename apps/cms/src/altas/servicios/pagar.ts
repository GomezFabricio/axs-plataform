import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import type { PagoIniciado, PedidoDePago } from "@axs/cms-client";
import type { Alta, Cobro } from "../../payload-types";
import { MENSAJE_DE_CUPON_QUE_NO_VALE } from "../../cobros/dominio/cotizacion";
import { entregarSucesos } from "../../cobros/eventos";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO } from "../../cobros/puertos";
import type { DependenciasDeCobros } from "../../cobros/puertos";
import { origenDelSitioDeAxs } from "../../cobros/servicios/avisar";
import { probarCupon } from "../../cobros/servicios/cuponesFallidos";
import {
  MENSAJE_DEL_DESCARTE,
  MENSAJE_DE_LA_URL_DE_RETORNO,
  MENSAJE_DE_OTRA_SUSCRIPCION,
  MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA,
  descartarSuscripcionPendiente,
  iniciarSuscripcion,
} from "../../cobros/servicios/iniciarSuscripcion";
import { SinListaVigente, normalizarCodigoDeCupon } from "../../cobros/servicios/listaVigente";
import {
  MENSAJE_DEL_COBRO_QUE_NO_ESPERA,
  MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA,
  MENSAJE_DE_LO_QUE_SE_INFORMA,
  informarTransferencia,
} from "../../cobros/servicios/transferencias";
import { diasDeCobros, parametrosDeAltas } from "../../globals/Parametros";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { esReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { anotarEnElHistorial, cambiarEstado } from "../dominio/transiciones";
import type { EntradaDelHistorialDelAlta } from "../dominio/transiciones";
import { INTENTOS_DE_PAGO_MAXIMOS } from "../dominio/tokenDeVista";
import {
  MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR,
  MENSAJE_DE_LAS_CONDICIONES_QUE_CAMBIARON,
  MENSAJE_DE_LA_TRANSFERENCIA_YA_AVISADA,
  MENSAJE_DE_LOS_INTENTOS_DE_PAGO,
  MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA,
  MENSAJE_DE_UN_PAGO_EN_CURSO,
  MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR,
  versionDeLasCondiciones,
} from "../textos";
import { huellaDeLaClave } from "./crearAlta";
import { huellaDelPedidoDePago, reservarElPago, soltarElPago } from "./pagosEnVuelo";
import type { ReservaDeUnPago } from "./pagosEnVuelo";
import { intentosHechos, suscripcionViva } from "./suscripcionDelAlta";
import { conElAlta, puedeReabrirse, reabrir } from "./vistaPrevia";

/**
 * Pagar un alta, avisar de su transferencia y lo que comparten (diseño del alta con vista previa, secciones 9 y 15; D49, D52, D59, D64,
 * D77). **Nada del 5 que abra su transacción o llame a Mercado Pago corre dentro del candado del alta** (D64): cada `conCandado` toma
 * una conexión del pool, y anidarlos dejaría una tomada mientras espera otra. Por eso `pagarAlta` va en tres pasos:
 *
 * 1. **Con el candado** (`conElAlta`): relee el alta, mira las condiciones, el cupón, el tope de intentos y qué hay que hacer con la
 *    suscripción de antes; guarda el correo y las condiciones, pasa a `pagando` y, si el pedido trae un link nuevo, extiende `venceEl`. Confirma. Como deja
 *    `venceEl` en el futuro, ninguna limpieza vence el alta mientras corre el paso 2.
 * 2. **Sin candado**: si hace falta, `descartarSuscripcionPendiente` (B3) y después `iniciarSuscripcion`, como actor de sistema.
 * 3. **Con el candado**: guarda la `suscripcion` del alta y sus intentos, contados desde lo guardado.
 *
 * Quien llama ya comprobó que la clave tiene su forma; todo lo que decide la vigencia, el límite por clave y el candado lo hace
 * `conElAlta`. El navegador nunca manda un monto, un cliente, un sitio ni un molde: todo eso sale de lo guardado.
 */

/** Por qué se rechaza un pago o una transferencia. El mensaje es el que lee la persona. */
export type MotivoDeUnRechazoDelPago =
  | "pagada"
  | "condicionesCambiaron"
  | "cuponNoVale"
  | "pagoEnCurso"
  | "intentos"
  | "noSePudoIniciar"
  | "proveedorNoRespondio"
  | "yaInformada"
  | "sinTransferencia"
  | "loQueSeInforma";

export interface RechazoDelPago {
  estado: "rechazado";
  motivo: MotivoDeUnRechazoDelPago;
  mensaje: string;
}

/** Lo que da `pagarAlta`: el pago iniciado, o por qué no (la clave no vale, pasó un límite, o una regla del pago). */
export type ResultadoDePagar =
  | { estado: "iniciado"; pago: PagoIniciado }
  | { estado: "noVale" }
  | { estado: "demasiadas"; reiniciaEn: number }
  | RechazoDelPago;

/** Lo que da `informarTransferenciaDelAlta`. */
export type ResultadoDeInformar =
  | { estado: "informada" }
  | { estado: "noVale" }
  | { estado: "demasiadas"; reiniciaEn: number }
  | RechazoDelPago;

/** Quién queda anotado en el historial del alta: quien tiene el enlace. La persona no tiene cuenta, y su correo no va a un historial. */
const QUIEN = "persona del enlace";
const MS_DE_UNA_HORA = 3_600_000;

function rechazar(motivo: MotivoDeUnRechazoDelPago, mensaje: string): RechazoDelPago {
  return { estado: "rechazado", motivo, mensaje };
}

async function cobrosDe(req: PayloadRequest, suscripcionId: number): Promise<Cobro[]> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    where: { suscripcion: { equals: suscripcionId } },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs;
}

/** El id del cupón de ese código, o `null` si no pide uno o no existe (de eso ya se ocupó `probarCupon`). */
async function idDelCupon(req: PayloadRequest, codigo: string | undefined): Promise<number | null> {
  const limpio = codigo?.trim() ?? "";
  if (limpio === "") return null;
  const { docs } = await req.payload.find({
    collection: "cupones",
    where: { codigo: { equals: normalizarCodigoDeCupon(limpio) } },
    limit: 1,
    depth: 0,
    select: {},
    overrideAccess: true,
    req,
  });
  return docs[0]?.id ?? null;
}

/** Lo que el paso 1 decidió hacer con el 5: qué suscripción descartar (si hay una) y lo que `iniciarSuscripcion` necesita. */
interface Plan {
  estado: "seguir";
  altaId: number;
  referencia: string;
  clientaId: number;
  /** La suscripción de antes, que hay que descartar con B3 antes de pedir la nueva. */
  descartar: number | null;
  urlDeRetorno: string;
  correo: string;
}

type Decision = Plan | Exclude<ResultadoDePagar, { estado: "iniciado" } | { estado: "noVale" }>;

/**
 * Qué hay que hacer con la suscripción que el cliente ya tiene, para este pedido (diseño, sección 9, paso 4; D52): nada nuevo (el 5
 * devuelve lo mismo), un débito nuevo en la misma, o descartarla y empezar otra. Lo último pide que no haya un cobro aprobado ni una
 * transferencia informada sin rechazar: eso es un pago en curso.
 */
type QueHacer =
  | { accion: "misma" }
  | { accion: "otroDebito" }
  | { accion: "nueva"; descartar: number | null }
  | RechazoDelPago;

async function queHacerConLaSuscripcion(req: PayloadRequest, clientaId: number, pedido: PedidoDePago): Promise<QueHacer> {
  const viva = await suscripcionViva(req, clientaId);
  if (viva === null) return { accion: "nueva", descartar: null };
  // Una cortesía o algo que Axs ya armó para este cliente: la persona no puede resolverlo desde su pantalla.
  if (viva.medio === "cortesia") return rechazar("noSePudoIniciar", MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR);
  if (viva.estado !== "pendiente" || viva.pagadoHasta != null) return rechazar("pagada", MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA);

  const cobros = await cobrosDe(req, viva.id);
  if (cobros.some((cobro) => cobro.estado === "aprobado" || cobro.aprobadoEn != null)) return rechazar("pagoEnCurso", MENSAJE_DE_UN_PAGO_EN_CURSO);
  const informadaSinRechazar = cobros.some((cobro) => cobro.medio === "transferencia" && cobro.estado === "pendiente" && cobro.transferencia?.informadaEn != null);
  const transferenciaPendiente = cobros.some((cobro) => cobro.medio === "transferencia" && cobro.estado === "pendiente");
  const transferenciaRechazada = !transferenciaPendiente && cobros.some((cobro) => cobro.medio === "transferencia" && cobro.estado === "rechazado");

  const mismasCondiciones = viva.periodicidad === pedido.periodicidad && (idDeRelacion(viva.cupon) ?? null) === (await idDelCupon(req, pedido.codigoDeCupon));
  const otroMedio = viva.medio !== pedido.medio;
  // El 5 no cambia las condiciones de una suscripción por transferencia: otro período u otro cupón es empezar de nuevo.
  const hayQueEmpezarDeNuevo = otroMedio || transferenciaRechazada || (viva.medio === "transferencia" && !mismasCondiciones);
  if (hayQueEmpezarDeNuevo) {
    if (informadaSinRechazar) return rechazar("pagoEnCurso", MENSAJE_DE_UN_PAGO_EN_CURSO);
    return { accion: "nueva", descartar: viva.id };
  }
  return mismasCondiciones ? { accion: "misma" } : { accion: "otroDebito" };
}

/**
 * El paso 1, dentro del candado del alta: decide y escribe. Todo lo que puede rechazar el pago se mira **antes** de escribir, así un
 * rechazo no deja nada a medias. Solo lee y escribe el alta, y lee lo del 5 (nunca lo llama).
 */
async function decidirYGuardar(req: PayloadRequest, alta: Alta, pedido: PedidoDePago, ahora: Date, tomadas: ReservaDeUnPago[]): Promise<Decision> {
  const origen = origenDelSitioDeAxs();
  if (origen === null) {
    req.payload.logger.error("[pagarAlta] Falta URL_DEL_SITIO_DE_AXS (https://...): no hay adónde volver del pago.");
    return rechazar("noSePudoIniciar", MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR);
  }
  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) throw new Error("El alta no tiene cliente.");

  const parametros = await parametrosDeAltas(req);
  if (pedido.versionDeLasCondiciones !== versionDeLasCondiciones(parametros.condiciones)) {
    return rechazar("condicionesCambiaron", MENSAJE_DE_LAS_CONDICIONES_QUE_CAMBIARON);
  }

  // Con el mismo control del 5 que `cotizar`: un cupón que no vale cuenta como fallido, así «Pagar» no sirve para adivinar cupones.
  const cupon = await probarCupon(req, { plan: "generico", periodicidad: pedido.periodicidad, ...(pedido.codigoDeCupon === undefined ? {} : { codigoDeCupon: pedido.codigoDeCupon }) }, ahora);
  if (cupon.resultado === "tope") return { estado: "demasiadas", reiniciaEn: cupon.reiniciaEn };
  if (cupon.resultado === "noVale") return rechazar("cuponNoVale", cupon.mensaje);

  const decidido = await queHacerConLaSuscripcion(req, clientaId, pedido);
  if ("estado" in decidido) return decidido;

  // Un solo inicio de pago en vuelo por alta: se toma en un solo paso síncrono, después de las lecturas y antes de escribir (D52, D64).
  // Uno igual al que está en vuelo es el mismo (no empieza nada nuevo); uno distinto espera a que termine.
  const reserva = reservarElPago(alta.id, huellaDelPedidoDePago(pedido), ahora);
  if (reserva.estado === "otra") return rechazar("pagoEnCurso", MENSAJE_DE_UN_PAGO_EN_CURSO);
  if (reserva.estado === "tomada") tomadas.push(reserva.reserva);
  const quehacer: QueHacer = reserva.estado === "identica" ? { accion: "misma" } : decidido;
  const sumaUnIntento = quehacer.accion !== "misma";
  if (sumaUnIntento && (await intentosHechos(req, clientaId)) >= INTENTOS_DE_PAGO_MAXIMOS) return rechazar("intentos", MENSAJE_DE_LOS_INTENTOS_DE_PAGO);

  // Desde acá se escribe. Pasados 10 minutos, tocar «Pagar» cuenta como volver a abrir la vista previa (D46, D60).
  const vigente = puedeReabrirse(alta, ahora) ? await reabrir(req, alta, ahora) : alta;
  const { horasDeUnLinkDePago } = await diasDeCobros(req);
  // Solo si vence (las de Axs no vencen): la vista previa no vence antes que su link de pago (D37, D59).
  const hasta = ahora.getTime() + horasDeUnLinkDePago * MS_DE_UNA_HORA;
  const venceEl =
    !sumaUnIntento || vigente.venceEl === null || vigente.venceEl === undefined ? undefined : new Date(Math.max(hasta, new Date(vigente.venceEl).getTime())).toISOString();

  const porque = `Pidió pagar ${pedido.medio === "transferencia" ? "por transferencia" : "con tarjeta o Mercado Pago"} (${pedido.periodicidad}).`;
  let entrada: EntradaDelHistorialDelAlta | null = null;
  let estado: Alta["estado"] = vigente.estado;
  if (vigente.estado === "vistaPrevia") {
    const cambio = cambiarEstado(vigente, "pagando", porque, QUIEN, ahora);
    estado = cambio.estado;
    entrada = cambio.entradaDelHistorial;
  } else if (sumaUnIntento) {
    // Otro intento sobre un alta que ya estaba en `pagando`: el estado es el mismo, y el intento queda anotado.
    entrada = anotarEnElHistorial(vigente, porque, QUIEN, ahora);
  }

  await req.payload.update({
    collection: "altas",
    id: alta.id,
    data: {
      correo: pedido.correo,
      condiciones: { aceptadasEn: ahora.toISOString(), version: pedido.versionDeLasCondiciones },
      estado,
      ...(venceEl === undefined ? {} : { venceEl }),
      ...(entrada === null ? {} : { historial: [...(vigente.historial ?? []), entrada] }),
    },
    depth: 0,
    overrideAccess: true,
    req,
  });

  return {
    estado: "seguir",
    altaId: alta.id,
    referencia: alta.referencia,
    clientaId,
    descartar: quehacer.accion === "nueva" ? quehacer.descartar : null,
    urlDeRetorno: `${origen}/alta/listo/${alta.referencia}`,
    correo: pedido.correo.trim().toLowerCase(),
  };
}

/** Si la clave es de un alta ya pagada: lo único que `conElAlta` no abre y que, para quien tiene la clave, tiene su mensaje (diseño, paso 1). */
async function esDeUnAltaPagada(payload: Payload, clave: string): Promise<boolean> {
  const req = await createLocalReq({}, payload);
  const fila = await payload.db.findOne<Alta>({ collection: "altas", where: { huellaDeLaClave: { equals: huellaDeLaClave(clave, payload.secret) } }, req });
  return fila !== null && fila !== undefined && fila.estado === "pagada";
}

/**
 * Lo que sale de un error del 5 o de Mercado Pago, traducido a lo que se le dice a la persona. Un error que no es de esos sube: es un
 * defecto, y la ruta responde 500 sin su mensaje. El registro lleva el texto del 5 (fijo, sin datos personales) y nada más.
 */
function rechazoDeUnErrorDelCinco(payload: Payload, error: unknown): RechazoDelPago | null {
  if (error instanceof ErrorDelProveedor) return rechazar("proveedorNoRespondio", MENSAJE_PROVEEDOR_NO_RESPONDIO);
  if (error instanceof SinListaVigente) {
    payload.logger.error("[pagarAlta] No hay lista de precios vigente.");
    return rechazar("noSePudoIniciar", MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR);
  }
  if (!esReglaIncumplida(error)) return null;
  switch (error.message) {
    // Una transferencia informada o un pago aprobado entró entre el paso 1 y el 2: ahora hay un pago en curso.
    case MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA:
    case MENSAJE_DEL_DESCARTE:
    case MENSAJE_DE_OTRA_SUSCRIPCION:
      return rechazar("pagoEnCurso", MENSAJE_DE_UN_PAGO_EN_CURSO);
    case MENSAJE_DE_CUPON_QUE_NO_VALE:
      return rechazar("cuponNoVale", MENSAJE_DE_CUPON_QUE_NO_VALE);
    case MENSAJE_DE_LA_URL_DE_RETORNO:
      payload.logger.error("[pagarAlta] La dirección del sitio de Axs no está en URLS_DE_RETORNO_PERMITIDAS (y tiene que ser https).");
      return rechazar("noSePudoIniciar", MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR);
    default:
      payload.logger.error({ motivo: error.message }, "[pagarAlta] El 5 rechazó el pedido de pago.");
      return rechazar("noSePudoIniciar", MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR);
  }
}

/**
 * Inicia el pago de un alta con la clave de su enlace (diseño, sección 9, pasos 1 a 8), en las tres fases de D64. Devuelve a dónde va la
 * persona (el link de Mercado Pago, o los datos para transferir), o por qué no: la clave no vale (el mismo `noVale` de siempre, también
 * para una vencida o descartada), pasó el límite por clave o el de los cupones fallidos, o una regla del pago con su mensaje.
 *
 * **Idempotente:** pedirlo dos veces igual da el mismo link y no suma intentos (el 5 devuelve lo mismo). Cada pedido que crea una
 * suscripción o un débito nuevos suma un intento, hasta 3 (D52). Un pago que no se pudo iniciar en el paso 2 deja el intento gastado:
 * es el costo de no tener ningún candado abierto mientras se habla con Mercado Pago (D64).
 */
async function pasosDelPago(payload: Payload, clave: string, pedido: PedidoDePago, deps: DependenciasDeCobros, tomadas: ReservaDeUnPago[]): Promise<ResultadoDePagar> {
  const ahora = deps.reloj.ahora();

  // Paso 1, con el candado. El límite de 5 por hora por clave se cuenta acá, solo para una clave que existe.
  const primero = await conElAlta(payload, clave, ahora, (req, alta) => decidirYGuardar(req, alta, pedido, ahora, tomadas), "pagar");
  if (primero.estado === "noVale") return (await esDeUnAltaPagada(payload, clave)) ? rechazar("pagada", MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA) : { estado: "noVale" };
  if (primero.estado === "demasiadas") return primero;
  const decision = primero.valor;
  if (decision.estado !== "seguir") return decision;

  // Paso 2, sin ningún candado: B3 si hay que empezar de nuevo, y la suscripción. Como actor de sistema.
  const sistema = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  let pago: PagoIniciado;
  try {
    if (decision.descartar !== null) await descartarSuscripcionPendiente(sistema, decision.descartar, deps);
    const iniciada = await iniciarSuscripcion(
      sistema,
      {
        clientaId: decision.clientaId,
        plan: "generico",
        periodicidad: pedido.periodicidad,
        medio: pedido.medio,
        ...(pedido.codigoDeCupon === undefined ? {} : { codigoDeCupon: pedido.codigoDeCupon }),
        correoDelPagador: decision.correo,
        urlDeRetorno: decision.urlDeRetorno,
      },
      deps,
    );
    pago =
      iniciada.medio === "automatico"
        ? { medio: "automatico", urlDePago: iniciada.urlDePago }
        : { medio: "transferencia", datosDeTransferencia: iniciada.datosDeTransferencia, monto: iniciada.monto, venceEl: iniciada.venceEl };
  } catch (error: unknown) {
    const rechazo = rechazoDeUnErrorDelCinco(payload, error);
    if (rechazo === null) throw error;
    // Un pedido de débito que el proveedor no contestó ya dejó su fila: el intento está hecho y se anota igual.
    await guardarLoHecho(payload, clave, ahora);
    return rechazo;
  }

  await guardarLoHecho(payload, clave, ahora);
  return { estado: "iniciado", pago };
}

/**
 * Inicia el pago de un alta: `pasosDelPago` con la reserva de «un solo inicio de pago en vuelo por alta» (`pagosEnVuelo.ts`), que se
 * suelta al terminar, con un resultado o con un error, y también si el paso 1 falla después de tomarla (por ejemplo, al confirmar).
 */
export async function pagarAlta(payload: Payload, clave: string, pedido: PedidoDePago, deps: DependenciasDeCobros): Promise<ResultadoDePagar> {
  const tomadas: ReservaDeUnPago[] = [];
  try {
    return await pasosDelPago(payload, clave, pedido, deps, tomadas);
  } finally {
    for (const reserva of tomadas) soltarElPago(reserva);
  }
}

/**
 * El paso 3, con el candado: guarda en el alta la suscripción que quedó viva y cuántos intentos se hicieron, **contados desde lo
 * guardado** (`intentosHechos`) y no sumados por cada pedido: dos «Pagar» a la vez que el 5 resuelve en una misma suscripción son un
 * intento (D52). Si el alta dejó de valer mientras tanto (Axs la descartó), el pago ya existe y la limpieza lo resuelve (D49): la persona
 * recibe igual su link.
 */
async function guardarLoHecho(payload: Payload, clave: string, ahora: Date): Promise<void> {
  await conElAlta(payload, clave, ahora, async (req, alta) => {
    const clientaId = idDeRelacion(alta.clienta);
    if (clientaId === undefined) return;
    const viva = await suscripcionViva(req, clientaId);
    const intentos = await intentosHechos(req, clientaId);
    const cambios = {
      ...(intentos === (alta.intentosDePago ?? 0) ? {} : { intentosDePago: intentos }),
      ...(viva === null || idDeRelacion(alta.suscripcion) === viva.id ? {} : { suscripcion: viva.id }),
    };
    if (Object.keys(cambios).length === 0) return;
    await req.payload.update({ collection: "altas", id: alta.id, data: cambios, depth: 0, overrideAccess: true, req });
  });
}

/** La transferencia pendiente del cliente, la que se informa: su `cobroId`, o `null` si no hay (nunca eligió ese medio, o ya no espera). */
async function cobroDeLaTransferencia(req: PayloadRequest, alta: Alta): Promise<number | null> {
  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) return null;
  const viva = await suscripcionViva(req, clientaId);
  if (viva === null || viva.medio !== "transferencia") return null;
  const cobro = (await cobrosDe(req, viva.id)).find((candidato) => candidato.medio === "transferencia" && candidato.estado === "pendiente");
  return cobro?.id ?? null;
}

/**
 * «Ya transferí» (diseño, sección 9, «Transferencia»; D64, D77): con el candado, comprueba el alta y lee el `cobroId` de su transferencia;
 * después, sin candado, `informarTransferencia` del 5 como sistema y `entregarSucesos`, que manda a Axs el correo `transferenciaInformada`.
 * Informar otra vez el mismo texto no cambia nada y responde lo mismo; otro texto sobre una ya informada responde su mensaje. Los accesos
 * llegan cuando Axs confirma, no cuando la persona informa. Si entregar los sucesos falla, el aviso lo entrega la conciliación.
 */
export async function informarTransferenciaDelAlta(payload: Payload, clave: string, datos: string, deps: DependenciasDeCobros): Promise<ResultadoDeInformar> {
  const ahora = deps.reloj.ahora();

  const primero = await conElAlta(payload, clave, ahora, (req, alta) => cobroDeLaTransferencia(req, alta), "transferencia");
  if (primero.estado !== "vigente") return primero;
  const cobroId = primero.valor;
  if (cobroId === null) return rechazar("sinTransferencia", MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR);

  const sistema = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  try {
    await informarTransferencia(sistema, cobroId, datos, deps);
  } catch (error: unknown) {
    if (!esReglaIncumplida(error)) throw error;
    switch (error.message) {
      case MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA:
        return rechazar("yaInformada", MENSAJE_DE_LA_TRANSFERENCIA_YA_AVISADA);
      case MENSAJE_DEL_COBRO_QUE_NO_ESPERA:
        return rechazar("sinTransferencia", MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR);
      case MENSAJE_DE_LO_QUE_SE_INFORMA:
        return rechazar("loQueSeInforma", MENSAJE_DE_LO_QUE_SE_INFORMA);
      default:
        throw error;
    }
  }

  // Ya está confirmado: un correo que no sale no deshace nada, y la conciliación lo entrega después.
  await entregarSucesos(payload, deps).catch((error: unknown) =>
    payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, "[informarTransferenciaDelAlta] no se pudieron entregar los sucesos: los entrega la conciliación."),
  );
  return { estado: "informada" };
}
