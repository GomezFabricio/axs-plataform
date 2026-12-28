import { pesos } from "../dominio/dinero";
import type { Pesos } from "../dominio/dinero";
import type { EstadoDeCobro } from "../dominio/estados";
import { ErrorDelProveedor, ProveedorNoRespondio } from "../puertos";
import type {
  AvisoCrudo,
  AvisoVerificado,
  CobroDelDebito,
  DebitoCreado,
  EstadoDelDebito,
  LinkDePago,
  PagoDelProveedor,
  PedidoDeCobroUnico,
  PedidoDeDebito,
  ProveedorDePagos,
  Reloj,
} from "../puertos";
import { firmarAviso, verificarFirma } from "./mercadoPago/firma";

/**
 * El proveedor de pagos de los tests y del desarrollo (diseño de suscripciones y cobros, sección 4). Guarda débitos, cobros y pagos
 * en memoria, deja que el test decida cada resultado y firma sus avisos como Mercado Pago, con el mismo manifiesto y el mismo HMAC
 * que verifica `verificarFirma`: así los tests pasan por la verificación real de la firma.
 *
 * No llama a ningún servicio. Cada instancia tiene su propia memoria: ningún test ve lo de otro.
 */

/** Sin secreto propio (un desarrollo sin variables), el falso firma y verifica con este. Nunca se acepta en producción: `elegirProveedor`. */
export const SECRETO_DE_AVISOS_DEL_FALSO = "secreto-de-avisos-del-proveedor-falso";

export interface OpcionesDelFalso {
  /** La clave con la que firma y verifica los avisos. */
  secreto?: string;
  reloj?: Reloj;
  /**
   * Desde qué número cuenta sus ids (cero por omisión). Dos falsos que escriben en la misma base, como los de los tests de un archivo,
   * empiezan en números distintos: sus pagos y sus débitos no chocan con las claves únicas de los cobros.
   */
  numeracionDesde?: number;
}

/** Los métodos que fallan o se demoran a pedido: todos menos `verificarAviso`, que es síncrono y no hace ninguna llamada. */
export type MetodoDelProveedor = Exclude<keyof ProveedorDePagos, "verificarAviso">;

export interface LlamadaAlFalso {
  metodo: keyof ProveedorDePagos;
  argumentos: readonly unknown[];
}

/** Cómo termina un pago que se simula: nuestros estados, menos `anulado`, que no existe en el proveedor. */
export type EstadoSimulado = Exclude<EstadoDeCobro, "anulado">;

export interface OpcionesDeUnPago {
  monto?: Pesos;
  fecha?: Date;
}

export interface OpcionesDeUnAviso {
  /** El `x-request-id`. Sin él, uno distinto por aviso; con el mismo en dos avisos, el segundo es un reintento. Nulo: el aviso no lo trae. */
  idDeLaPeticion?: string | null;
  /** El `ts` tal como va en `x-signature`. Por omisión, la hora del reloj en segundos. */
  ts?: string;
  /** Firma con este secreto en lugar del del falso (para probar un aviso de otro origen). */
  secreto?: string;
}

const STATUS_DE_UN_PAGO: Readonly<Record<EstadoSimulado, string>> = Object.freeze({
  aprobado: "approved",
  pendiente: "pending",
  rechazado: "rejected",
  reembolsado: "refunded",
  contracargo: "charged_back",
  enDisputa: "in_mediation",
});

/** El estado del cobro del débito (`authorized_payment`) según cómo terminó su último pago: `processed` no quiere decir aprobado. */
const STATUS_DE_UN_COBRO_DEL_DEBITO: Readonly<Record<EstadoSimulado, string>> = Object.freeze({
  aprobado: "processed",
  reembolsado: "processed",
  contracargo: "processed",
  enDisputa: "processed",
  rechazado: "recycling",
  pendiente: "scheduled",
});

interface DebitoGuardado extends EstadoDelDebito {
  urlDePago: string;
}

export class ProveedorFalso implements ProveedorDePagos {
  /** Cada llamada que recibió, en orden: lo que miran los tests (por ejemplo, la clave de idempotencia que se mandó). */
  readonly llamadas: LlamadaAlFalso[] = [];

  /** Privado de verdad (`#`): la clave con la que firma no se enumera ni se serializa con el objeto. */
  readonly #secreto: string;
  private readonly reloj: Reloj;

  private readonly debitos = new Map<string, DebitoGuardado>();
  private readonly cobrosDelDebito = new Map<string, CobroDelDebito>();
  private readonly pagos = new Map<string, PagoDelProveedor>();
  private readonly pedidosUnicos = new Map<string, PedidoDeCobroUnico>();

  private readonly debitosPorClave = new Map<string, DebitoCreado>();
  private readonly linksPorClave = new Map<string, LinkDePago>();

  private readonly fallosPendientes = new Map<MetodoDelProveedor, { despuesDeHacerlo: boolean }>();
  private cancelacionesQueFallan = 0;
  private readonly demoras = new Map<MetodoDelProveedor, number>();

  private contador = 0;

  constructor(opciones: OpcionesDelFalso = {}) {
    this.#secreto = opciones.secreto ?? SECRETO_DE_AVISOS_DEL_FALSO;
    this.reloj = opciones.reloj ?? { ahora: () => new Date() };
    this.contador = opciones.numeracionDesde ?? 0;
  }

  /** Cuántos débitos se crearon (una clave repetida no suma). */
  get cantidadDeDebitos(): number {
    return this.debitos.size;
  }

  // El puerto.

  crearSuscripcion(pedido: PedidoDeDebito, claveDeIdempotencia: string): Promise<DebitoCreado> {
    return this.llamar("crearSuscripcion", [pedido, claveDeIdempotencia], () => {
      const previo = this.debitosPorClave.get(claveDeIdempotencia);
      if (previo !== undefined) return previo;
      const id = this.nuevoId("debito-falso");
      const urlDePago = `https://pago.falso.invalid/debito/${id}`;
      this.debitos.set(id, { id, estado: "pendiente", referencia: pedido.referencia, monto: pedido.monto, urlDePago });
      const creado = { id, urlDePago };
      this.debitosPorClave.set(claveDeIdempotencia, creado);
      return creado;
    });
  }

  consultarSuscripcion(id: string): Promise<EstadoDelDebito> {
    return this.llamar("consultarSuscripcion", [id], () => this.estadoDe(this.debito(id)));
  }

  cambiarMontoDeSuscripcion(id: string, monto: Pesos): Promise<void> {
    return this.llamar("cambiarMontoDeSuscripcion", [id, monto], () => {
      const debito = this.debito(id);
      // Mercado Pago no deja cambiar el monto de un débito pausado ni cancelado.
      if (debito.estado === "pausado" || debito.estado === "cancelado") {
        throw new ErrorDelProveedor(`No se puede cambiar el monto de un débito ${debito.estado}.`, 400);
      }
      debito.monto = monto;
    });
  }

  cancelarSuscripcion(id: string): Promise<EstadoDelDebito> {
    return this.llamar("cancelarSuscripcion", [id], () => {
      if (this.cancelacionesQueFallan > 0) {
        this.cancelacionesQueFallan -= 1;
        throw new ProveedorNoRespondio();
      }
      const debito = this.debito(id);
      debito.estado = "cancelado";
      return this.estadoDe(debito);
    });
  }

  cobrosDeLaSuscripcion(id: string): Promise<CobroDelDebito[]> {
    return this.llamar("cobrosDeLaSuscripcion", [id], () => {
      this.debito(id);
      return [...this.cobrosDelDebito.values()].filter((cobro) => cobro.idDelDebito === id);
    });
  }

  consultarCobroDelDebito(id: string): Promise<CobroDelDebito> {
    return this.llamar("consultarCobroDelDebito", [id], () => {
      const cobro = this.cobrosDelDebito.get(id);
      if (cobro === undefined) throw new ErrorDelProveedor(`No existe el cobro ${id}.`, 404);
      return cobro;
    });
  }

  crearCobroUnico(pedido: PedidoDeCobroUnico, claveDeIdempotencia: string): Promise<LinkDePago> {
    return this.llamar("crearCobroUnico", [pedido, claveDeIdempotencia], () => {
      const previo = this.linksPorClave.get(claveDeIdempotencia);
      if (previo !== undefined) return previo;
      const id = this.nuevoId("preferencia-falsa");
      const link = { id, urlDePago: `https://pago.falso.invalid/pagar/${id}` };
      this.linksPorClave.set(claveDeIdempotencia, link);
      this.pedidosUnicos.set(pedido.referencia, pedido);
      return link;
    });
  }

  consultarPago(id: string): Promise<PagoDelProveedor> {
    return this.llamar("consultarPago", [id], () => {
      const pago = this.pagos.get(id);
      if (pago === undefined) throw new ErrorDelProveedor(`No existe el pago ${id}.`, 404);
      return pago;
    });
  }

  pagosPorReferencia(referencia: string): Promise<PagoDelProveedor[]> {
    return this.llamar("pagosPorReferencia", [referencia], () =>
      [...this.pagos.values()].filter((pago) => pago.referencia === referencia),
    );
  }

  verificarAviso(aviso: AvisoCrudo): AvisoVerificado | null {
    this.llamadas.push({ metodo: "verificarAviso", argumentos: [aviso] });
    return verificarFirma(aviso, this.#secreto, this.reloj.ahora());
  }

  // Lo que decide el test.

  /**
   * Un pago de un cobro único (`referencia` es la del cobro): el monto sale del link que se pidió con esa referencia, o de
   * `opciones.monto` si no hubo link; la fecha, del reloj. Los pagos de un débito se simulan con `cobrarDebito`.
   */
  simularPago(referencia: string, estado: EstadoSimulado, opciones: OpcionesDeUnPago = {}): PagoDelProveedor {
    const monto = opciones.monto ?? this.pedidosUnicos.get(referencia)?.monto;
    if (monto === undefined) throw new RangeError(`No hay un link con la referencia ${referencia}: pasá el monto del pago.`);
    return this.guardarPago({ referencia, idDelDebito: null, estado, monto, fecha: opciones.fecha ?? this.reloj.ahora() });
  }

  /** El débito pasa a autorizado: la clienta lo aprobó en el checkout. */
  autorizarDebito(id: string): EstadoDelDebito {
    const debito = this.debito(id);
    debito.estado = "autorizado";
    return this.estadoDe(debito);
  }

  /** El proveedor cobra un período del débito: crea el cobro del débito y su pago. Solo cobra un débito autorizado. */
  cobrarDebito(id: string, estado: EstadoSimulado, opciones: OpcionesDeUnPago = {}): { cobro: CobroDelDebito; pago: PagoDelProveedor } {
    const debito = this.debito(id);
    if (debito.estado !== "autorizado") throw new ErrorDelProveedor(`Un débito ${debito.estado} no cobra.`, 400);
    const pago = this.guardarPago({
      referencia: debito.referencia,
      idDelDebito: id,
      estado,
      monto: opciones.monto ?? debito.monto,
      fecha: opciones.fecha ?? this.reloj.ahora(),
    });
    const cobro: CobroDelDebito = {
      id: this.nuevoId("cobro-falso"),
      idDelDebito: id,
      idDelPago: pago.id,
      estado: STATUS_DE_UN_COBRO_DEL_DEBITO[estado],
      fecha: pago.fecha,
    };
    this.cobrosDelDebito.set(cobro.id, cobro);
    return { cobro, pago };
  }

  /** Otro intento de cobrar el mismo período: un pago nuevo en el mismo cobro del débito, que pasa a ser su último pago. */
  reintentarCobro(idDelCobro: string, estado: EstadoSimulado, opciones: OpcionesDeUnPago = {}): { cobro: CobroDelDebito; pago: PagoDelProveedor } {
    const anterior = this.cobrosDelDebito.get(idDelCobro);
    if (anterior === undefined) throw new ErrorDelProveedor(`No existe el cobro ${idDelCobro}.`, 404);
    const debito = this.debito(anterior.idDelDebito);
    const pago = this.guardarPago({
      referencia: debito.referencia,
      idDelDebito: debito.id,
      estado,
      monto: opciones.monto ?? debito.monto,
      fecha: opciones.fecha ?? this.reloj.ahora(),
    });
    const cobro: CobroDelDebito = { ...anterior, idDelPago: pago.id, estado: STATUS_DE_UN_COBRO_DEL_DEBITO[estado], fecha: pago.fecha };
    this.cobrosDelDebito.set(cobro.id, cobro);
    return { cobro, pago };
  }

  /**
   * El pago cambia en el proveedor (un reembolso, un contracargo, una disputa): desde ahora lo dicen el pago y su cobro del débito, si
   * tiene uno. Lo que alguien ya leyó no cambia (el pago se reemplaza, no se modifica): así un test arma una lectura vieja.
   */
  cambiarEstadoDelPago(id: string, estado: EstadoSimulado): PagoDelProveedor {
    const anterior = this.pagos.get(id);
    if (anterior === undefined) throw new ErrorDelProveedor(`No existe el pago ${id}.`, 404);
    const pago: PagoDelProveedor = { ...anterior, estado: STATUS_DE_UN_PAGO[estado] };
    this.pagos.set(id, pago);
    for (const cobro of this.cobrosDelDebito.values()) {
      if (cobro.idDelPago === id) this.cobrosDelDebito.set(cobro.id, { ...cobro, estado: STATUS_DE_UN_COBRO_DEL_DEBITO[estado] });
    }
    return pago;
  }

  /** El aviso que mandaría Mercado Pago por un pago, un débito o un cobro del débito, con su firma. */
  avisoFirmadoDe(recurso: { readonly id: string }, topico: string, opciones: OpcionesDeUnAviso = {}): AvisoCrudo {
    const idDeLaPeticion = opciones.idDeLaPeticion === undefined ? this.nuevoId("peticion-falsa") : opciones.idDeLaPeticion;
    const ts = opciones.ts ?? String(Math.floor(this.reloj.ahora().getTime() / 1000));
    const v1 = firmarAviso({ dataId: recurso.id, idDeLaPeticion, ts }, opciones.secreto ?? this.#secreto);

    const consulta = new URLSearchParams({ "data.id": recurso.id, type: topico });
    const cabeceras = new Headers({ "x-signature": `ts=${ts},v1=${v1}` });
    if (idDeLaPeticion !== null) cabeceras.set("x-request-id", idDeLaPeticion);
    return { consulta, cabeceras, cuerpo: JSON.stringify({ type: topico, data: { id: recurso.id } }) };
  }

  /** La próxima llamada a ese método falla como si el proveedor no contestara. Con `despuesDeHacerlo`, lo pedido queda hecho y se pierde la respuesta. */
  fallarLaProximaLlamada(metodo: MetodoDelProveedor, opciones: { despuesDeHacerlo?: boolean } = {}): void {
    this.fallosPendientes.set(metodo, { despuesDeHacerlo: opciones.despuesDeHacerlo ?? false });
  }

  /** Las próximas `veces` cancelaciones fallan sin cancelar nada. */
  fallarCancelacion(veces: number): void {
    this.cancelacionesQueFallan = veces;
  }

  /** Cada llamada a ese método espera `milisegundos` antes de contestar. Cero lo saca. */
  demorar(metodo: MetodoDelProveedor, milisegundos: number): void {
    if (milisegundos <= 0) this.demoras.delete(metodo);
    else this.demoras.set(metodo, milisegundos);
  }

  // Por dentro.

  private async llamar<T>(metodo: MetodoDelProveedor, argumentos: readonly unknown[], accion: () => T): Promise<T> {
    this.llamadas.push({ metodo, argumentos });
    const fallo = this.fallosPendientes.get(metodo);
    if (fallo !== undefined) {
      this.fallosPendientes.delete(metodo);
      if (!fallo.despuesDeHacerlo) throw new ProveedorNoRespondio();
      accion();
      throw new ProveedorNoRespondio();
    }
    const demora = this.demoras.get(metodo);
    if (demora !== undefined) await new Promise((resolver) => setTimeout(resolver, demora));
    return accion();
  }

  private debito(id: string): DebitoGuardado {
    const debito = this.debitos.get(id);
    if (debito === undefined) throw new ErrorDelProveedor(`No existe el débito ${id}.`, 404);
    return debito;
  }

  private estadoDe(debito: DebitoGuardado): EstadoDelDebito {
    return { id: debito.id, estado: debito.estado, referencia: debito.referencia, monto: debito.monto };
  }

  private guardarPago(datos: {
    referencia: string;
    idDelDebito: string | null;
    estado: EstadoSimulado;
    monto: Pesos;
    fecha: Date;
  }): PagoDelProveedor {
    // Los ids de pago son numéricos, como los de Mercado Pago.
    const id = String(1_000_000 + this.siguiente());
    const pago: PagoDelProveedor = {
      id,
      estado: STATUS_DE_UN_PAGO[datos.estado],
      referencia: datos.referencia,
      idDelDebito: datos.idDelDebito,
      monto: pesos(datos.monto),
      fecha: datos.fecha,
    };
    this.pagos.set(id, pago);
    return pago;
  }

  private nuevoId(prefijo: string): string {
    return `${prefijo}-${this.siguiente()}`;
  }

  private siguiente(): number {
    this.contador += 1;
    return this.contador;
  }
}
