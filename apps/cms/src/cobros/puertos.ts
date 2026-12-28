import type { Periodicidad } from "@axs/cms-client/claves";
import type { Pesos } from "./dominio/dinero";
import type { EstadoDeDebito } from "./dominio/estados";

/**
 * Los puertos de cobros (diseño de suscripciones y cobros, sección 4): lo único que el dominio y los servicios saben del mundo de
 * afuera. El proveedor de pagos (Mercado Pago en producción, el falso en los tests), el correo y el reloj. Ninguno importa Payload.
 */

/** Lo que dice cada tipo de aviso que el proveedor manda por su `webhook`. */
export type TopicoDeAviso = "payment" | "subscription_preapproval" | "subscription_authorized_payment";

/** Un débito automático que se pide (`POST /preapproval`, sin plan asociado y con pago pendiente). */
export interface PedidoDeDebito {
  /** El `external_reference`: 24 caracteres al azar, sin datos personales. */
  referencia: string;
  monto: Pesos;
  periodicidad: Periodicidad;
  correoDelPagador: string;
  urlDeRetorno: string;
  /** Lo que lee la clienta en el checkout del proveedor. */
  motivo: string;
  /** Desde cuándo cobra (`start_date`): un cambio de medio de pago arranca en `pagadoHasta` (sección 8.5). Sin él, desde que se autoriza. */
  inicio?: Date;
}

export interface DebitoCreado {
  id: string;
  urlDePago: string;
}

/**
 * Los estados de un débito tal como los conoce el proveedor, dichos con nuestras palabras. Los otros dos de `EstadoDeDebito`
 * (`pedido` y `cancelando`) son nuestros: el proveedor no los tiene.
 */
export type EstadoDelDebitoEnElProveedor = Extract<EstadoDeDebito, "pendiente" | "autorizado" | "pausado" | "cancelado">;

export interface EstadoDelDebito {
  id: string;
  estado: EstadoDelDebitoEnElProveedor;
  referencia: string;
  monto: Pesos;
}

/** El cobro de un período de un débito (`authorized_payment`). `estado` es el del proveedor: `processed` no es aprobado, hay que mirar el pago. */
export interface CobroDelDebito {
  id: string;
  idDelDebito: string;
  /** El último intento de cobrar este período; nulo si todavía no hubo ninguno. */
  idDelPago: string | null;
  estado: string;
  fecha: Date;
}

/** Un cobro único (Checkout Pro, una preferencia por pago): el diseño, una mitad del diseño o un extra. */
export interface PedidoDeCobroUnico {
  referencia: string;
  titulo: string;
  monto: Pesos;
  cuotasMaximas: number;
  vigenteDesde: Date;
  venceEl: Date;
  urlDeRetorno: string;
  correoDelPagador: string;
}

export interface LinkDePago {
  id: string;
  urlDePago: string;
}

/** Un pago tal como lo ve el proveedor. `estado` es su `status` sin traducir (`estadoDeMercadoPago` lo pasa a los nuestros). */
export interface PagoDelProveedor {
  id: string;
  estado: string;
  referencia: string | null;
  idDelDebito: string | null;
  monto: Pesos;
  fecha: Date;
}

/** Un aviso tal como llegó por HTTP, sin haber mirado nada. */
export interface AvisoCrudo {
  consulta: URLSearchParams;
  cabeceras: Headers;
  cuerpo: string;
}

/**
 * Un aviso cuya firma valió. Lo que dice es solo una señal: el estado de las cosas se consulta siempre al proveedor.
 *
 * `idDelRecurso` es el `data.id` en minúsculas, que es lo que se firmó; nulo si el aviso no lo traía. `idDeLaPeticion` es el
 * `x-request-id`; nulo si no lo traía (D60: quien lo guarda arma una clave de respaldo).
 */
export interface AvisoVerificado {
  topico: string;
  idDelRecurso: string | null;
  idDeLaPeticion: string | null;
  cuerpo: string;
  /**
   * Cuánto se aleja el `ts` de la firma del reloj del proveedor, en milisegundos; nulo si el `ts` no se pudo leer. Nunca rechaza:
   * la ruta lo anota en el log si pasa de `DIFERENCIA_QUE_SE_ANOTA_MS` (D45). Opcional para que un proveedor sin `ts` no tenga
   * que inventarlo; los dos de hoy lo llenan.
   */
  diferenciaDeTs?: number | null;
  /**
   * El `ts` y la firma `v1` tal como vinieron en `x-signature`: lo firmado junto con `idDelRecurso`. Con ellos arma `guardarAviso` la
   * clave de un aviso sin `x-request-id` (D60, nota a D75), así reenviar un aviso capturado con otro cuerpo o tópico (que no se firman)
   * no deja otra fila. Opcional como `diferenciaDeTs`; los dos proveedores de hoy lo llenan.
   */
  partesFirmadas?: { ts: string; v1: string };
}

export interface ProveedorDePagos {
  /** `POST /preapproval`, `status: pending`. La misma clave de idempotencia no crea dos débitos. */
  crearSuscripcion(pedido: PedidoDeDebito, claveDeIdempotencia: string): Promise<DebitoCreado>;
  /** `GET /preapproval/{id}`. */
  consultarSuscripcion(id: string): Promise<EstadoDelDebito>;
  /** `PUT /preapproval/{id}`: vale para los cobros que se generen después, no para uno ya generado. */
  cambiarMontoDeSuscripcion(id: string, monto: Pesos): Promise<void>;
  /** `PUT status cancelled` (definitivo). Devuelve el estado en que quedó. */
  cancelarSuscripcion(id: string): Promise<EstadoDelDebito>;
  /** `GET /authorized_payments/search`. */
  cobrosDeLaSuscripcion(id: string): Promise<CobroDelDebito[]>;
  /** `GET /authorized_payments/{id}`. */
  consultarCobroDelDebito(id: string): Promise<CobroDelDebito>;
  /** `POST /checkout/preferences`. La misma clave de idempotencia no crea dos links. */
  crearCobroUnico(pedido: PedidoDeCobroUnico, claveDeIdempotencia: string): Promise<LinkDePago>;
  /** `GET /v1/payments/{id}`. */
  consultarPago(id: string): Promise<PagoDelProveedor>;
  /** `GET /v1/payments/search` por `external_reference`. */
  pagosPorReferencia(referencia: string): Promise<PagoDelProveedor[]>;
  /** Verifica la firma del aviso; nulo si no vale. Es síncrona y no consulta nada. */
  verificarAviso(aviso: AvisoCrudo): AvisoVerificado | null;
}

export interface MensajeDeCorreo {
  para: string;
  asunto: string;
  texto: string;
}

/**
 * Lo que dice el correo de un envío: `enviado`, o `noSalio` cuando no hay un adaptador de verdad que lo mande (ronda 1 de la tarea 17). Un
 * envío que el adaptador rechaza lanza.
 */
export type ResultadoDelEnvio = "enviado" | "noSalio";

export interface Correo {
  enviar(mensaje: MensajeDeCorreo): Promise<ResultadoDelEnvio>;
}

export interface Reloj {
  ahora(): Date;
}

/** Lo que todo servicio de cobros recibe armado (DP9): los tests pasan las suyas. */
export interface DependenciasDeCobros {
  proveedor: ProveedorDePagos;
  correo: Correo;
  reloj: Reloj;
}

const MARCA_DE_UN_ERROR_DEL_PROVEEDOR = Symbol.for("axs.cobros.errorDelProveedor");

/**
 * Un error de la llamada al proveedor. `estadoHttp` es el que contestó, si contestó; `operacion`, el método del puerto que falló
 * (lo pone el adaptador de Mercado Pago). Nunca lleva el token ni datos del pagador.
 */
export class ErrorDelProveedor extends Error {
  readonly estadoHttp: number | null;
  readonly operacion: string | null;
  /** La marca de un error del proveedor, la misma en todas las copias de este módulo (ver `Symbol.hasInstance`). */
  readonly [MARCA_DE_UN_ERROR_DEL_PROVEEDOR] = true as const;

  /**
   * `instanceof ErrorDelProveedor` mira la marca y no el prototipo (D86): el proveedor es uno por proceso (`proveedor.ts`) y lo arma la
   * primera copia de los módulos que lo pide, así que sus errores son de la clase de esa copia, y una ruta de Next que carga otra copia
   * no los reconocía (una negativa de Mercado Pago quedaba como un corte). La marca es una clave de `Symbol.for`, que no viaja en un JSON
   * ni en una petición. Para una subclase (`ProveedorNoRespondio`) vale el prototipo, como siempre.
   */
  static override [Symbol.hasInstance](valor: unknown): boolean {
    if (this !== ErrorDelProveedor) return Function.prototype[Symbol.hasInstance].call(this, valor);
    return typeof valor === "object" && valor !== null && (valor as Record<symbol, unknown>)[MARCA_DE_UN_ERROR_DEL_PROVEEDOR] === true;
  }

  constructor(mensaje: string, estadoHttp: number | null = null, operacion: string | null = null) {
    super(mensaje);
    this.name = "ErrorDelProveedor";
    this.estadoHttp = estadoHttp;
    this.operacion = operacion;
  }
}

export const MENSAJE_PROVEEDOR_NO_RESPONDIO = "Mercado Pago no respondió. Probá de nuevo en unos minutos.";

/** El proveedor no contestó a tiempo o la conexión se cortó: quien llama deja la fila pendiente y reintenta con la misma clave (D58). */
export class ProveedorNoRespondio extends ErrorDelProveedor {
  constructor(operacion: string | null = null) {
    super(MENSAJE_PROVEEDOR_NO_RESPONDIO, null, operacion);
    this.name = "ProveedorNoRespondio";
  }
}
