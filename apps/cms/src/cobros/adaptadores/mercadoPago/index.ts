import type { z } from "zod";
import type { Pesos } from "../../dominio/dinero";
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
} from "../../puertos";
import { ClienteDeMercadoPago, URL_BASE_DE_MERCADO_PAGO } from "./cliente";
import type { RegistroDelAdaptador } from "./cliente";
import {
  esquemaDeLoCreado,
  esquemaDeUnDebitoCualquiera,
  esquemaDeUnaPagina,
  esquemaDelCobroDelDebito,
  esquemaDelDebito,
  esquemaDelPago,
} from "./esquemas";
import { verificarFirma } from "./firma";

/**
 * El proveedor de pagos de producción (diseño de suscripciones y cobros, secciones 4 y 8): la API REST de Mercado Pago por
 * `fetch`, sin el SDK (D24). Cada método es una llamada; la respuesta se valida con Zod y se devuelve en las palabras del puerto.
 * La firma de los avisos es la misma `verificarFirma` que usa el falso (M5), con el secreto de avisos, que no es el token.
 *
 * Los tests le pasan un `fetch` que solo contesta su tabla: ningún test llama a Mercado Pago.
 */

export interface OpcionesDeMercadoPago {
  /** `MP_ACCESS_TOKEN`: va solo en `Authorization`. */
  token: string;
  /** `MP_SECRETO_DE_AVISOS`: la clave secreta de los webhooks, distinta del token. */
  secretoDeAvisos: string;
  fetch: typeof fetch;
  /** `https://api.mercadopago.com` por omisión. */
  urlBase?: string;
  /** Dónde se anotan los errores, siempre por `sinSecretos()`. Por omisión, la consola. */
  registro?: RegistroDelAdaptador;
  /** Para calcular cuánto se aleja el `ts` de un aviso. Por omisión, el del sistema. */
  reloj?: Reloj;
}

const MONEDA = "ARS";
/** Cuántos resultados se piden por página en las búsquedas (el máximo de `/v1/payments/search`). */
const POR_PAGINA = 50;
/** Hasta dónde se pagina (el `offset` más alto que acepta `/v1/payments/search`). */
const ULTIMO_OFFSET = 10_000;

/** Cada cuántos meses cobra un débito según la periodicidad (D6: el anual es un cobro cada 12 meses). */
const MESES_POR_PERIODO = { mensual: 1, anual: 12 } as const;

const registroDeConsola: RegistroDelAdaptador = {
  warn(objeto, mensaje) {
    console.warn(mensaje, objeto);
  },
};

/** Una parte de la ruta, escapada: un id nunca cambia a qué recurso se llama. */
function parte(valor: string): string {
  return encodeURIComponent(valor);
}

export class ProveedorMercadoPago implements ProveedorDePagos {
  readonly #cliente: ClienteDeMercadoPago;
  // Privado de verdad (`#`): no se enumera ni se serializa con el objeto.
  readonly #secretoDeAvisos: string;
  readonly #reloj: Reloj;

  constructor(opciones: OpcionesDeMercadoPago) {
    // Con una clave vacía cualquiera calcula la firma de un aviso, y `sinSecretos` no tiene qué tapar. El mensaje no lleva valores.
    if (opciones.token.trim() === "" || opciones.secretoDeAvisos.trim() === "") {
      throw new RangeError("El adaptador de Mercado Pago necesita el token de acceso y el secreto de avisos, sin dejarlos en blanco.");
    }
    this.#secretoDeAvisos = opciones.secretoDeAvisos;
    this.#reloj = opciones.reloj ?? { ahora: () => new Date() };
    this.#cliente = new ClienteDeMercadoPago({
      token: opciones.token,
      fetch: opciones.fetch,
      urlBase: opciones.urlBase ?? URL_BASE_DE_MERCADO_PAGO,
      registro: opciones.registro ?? registroDeConsola,
      secretos: [opciones.token, opciones.secretoDeAvisos],
    });
  }

  async crearSuscripcion(pedido: PedidoDeDebito, claveDeIdempotencia: string): Promise<DebitoCreado> {
    const creado = await this.#cliente.pedir(
      {
        operacion: "crearSuscripcion",
        metodo: "POST",
        ruta: "/preapproval",
        claveDeIdempotencia,
        cuerpo: {
          reason: pedido.motivo,
          external_reference: pedido.referencia,
          payer_email: pedido.correoDelPagador,
          auto_recurring: {
            frequency: MESES_POR_PERIODO[pedido.periodicidad],
            frequency_type: "months",
            transaction_amount: pedido.monto,
            currency_id: MONEDA,
            ...(pedido.inicio === undefined ? {} : { start_date: pedido.inicio.toISOString() }),
          },
          back_url: pedido.urlDeRetorno,
          status: "pending",
        },
      },
      esquemaDeLoCreado,
    );
    return { id: creado.id, urlDePago: creado.init_point };
  }

  consultarSuscripcion(id: string): Promise<EstadoDelDebito> {
    return this.#cliente.pedir({ operacion: "consultarSuscripcion", metodo: "GET", ruta: `/preapproval/${parte(id)}` }, esquemaDelDebito);
  }

  async cambiarMontoDeSuscripcion(id: string, monto: Pesos): Promise<void> {
    await this.#cliente.pedir(
      {
        operacion: "cambiarMontoDeSuscripcion",
        metodo: "PUT",
        ruta: `/preapproval/${parte(id)}`,
        cuerpo: { auto_recurring: { transaction_amount: monto, currency_id: MONEDA } },
      },
      esquemaDeUnDebitoCualquiera,
    );
  }

  cancelarSuscripcion(id: string): Promise<EstadoDelDebito> {
    return this.#cliente.pedir(
      { operacion: "cancelarSuscripcion", metodo: "PUT", ruta: `/preapproval/${parte(id)}`, cuerpo: { status: "cancelled" } },
      esquemaDelDebito,
    );
  }

  cobrosDeLaSuscripcion(id: string): Promise<CobroDelDebito[]> {
    return this.buscarTodo("cobrosDeLaSuscripcion", "/authorized_payments/search", { preapproval_id: id }, esquemaDelCobroDelDebito);
  }

  consultarCobroDelDebito(id: string): Promise<CobroDelDebito> {
    return this.#cliente.pedir(
      { operacion: "consultarCobroDelDebito", metodo: "GET", ruta: `/authorized_payments/${parte(id)}` },
      esquemaDelCobroDelDebito,
    );
  }

  /** Una preferencia de Checkout Pro sin efectivo y con la vigencia del link (D56); sin `notification_url` (D46). */
  async crearCobroUnico(pedido: PedidoDeCobroUnico, claveDeIdempotencia: string): Promise<LinkDePago> {
    const creado = await this.#cliente.pedir(
      {
        operacion: "crearCobroUnico",
        metodo: "POST",
        ruta: "/checkout/preferences",
        claveDeIdempotencia,
        cuerpo: {
          items: [{ id: pedido.referencia, title: pedido.titulo, quantity: 1, unit_price: pedido.monto, currency_id: MONEDA }],
          payer: { email: pedido.correoDelPagador },
          payment_methods: { installments: pedido.cuotasMaximas, excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] },
          external_reference: pedido.referencia,
          back_urls: { success: pedido.urlDeRetorno, pending: pedido.urlDeRetorno, failure: pedido.urlDeRetorno },
          expires: true,
          expiration_date_from: pedido.vigenteDesde.toISOString(),
          expiration_date_to: pedido.venceEl.toISOString(),
        },
      },
      esquemaDeLoCreado,
    );
    return { id: creado.id, urlDePago: creado.init_point };
  }

  consultarPago(id: string): Promise<PagoDelProveedor> {
    return this.#cliente.pedir({ operacion: "consultarPago", metodo: "GET", ruta: `/v1/payments/${parte(id)}` }, esquemaDelPago);
  }

  pagosPorReferencia(referencia: string): Promise<PagoDelProveedor[]> {
    return this.buscarTodo(
      "pagosPorReferencia",
      "/v1/payments/search",
      { external_reference: referencia, sort: "date_created", criteria: "asc" },
      esquemaDelPago,
    );
  }

  verificarAviso(aviso: AvisoCrudo): AvisoVerificado | null {
    const verificado = verificarFirma(aviso, this.#secretoDeAvisos, this.#reloj.ahora());
    if (verificado === null) return null;
    const { diferenciaDeTs: _diferencia, ...delAviso } = verificado;
    return delAviso;
  }

  /** Pide todas las páginas de una búsqueda, de a `POR_PAGINA`, hasta tener el total que dice Mercado Pago. */
  private async buscarTodo<T>(
    operacion: string,
    ruta: string,
    filtros: Record<string, string>,
    resultado: z.ZodType<T>,
  ): Promise<T[]> {
    const esquema = esquemaDeUnaPagina(resultado);
    const todos: T[] = [];
    for (let offset = 0; offset <= ULTIMO_OFFSET; offset += POR_PAGINA) {
      const consulta = new URLSearchParams({ ...filtros, offset: String(offset), limit: String(POR_PAGINA) });
      const pagina = await this.#cliente.pedir({ operacion, metodo: "GET", ruta, consulta }, esquema);
      todos.push(...(pagina.results as T[]));
      if (pagina.results.length === 0 || todos.length >= pagina.paging.total) break;
    }
    return todos;
  }
}
