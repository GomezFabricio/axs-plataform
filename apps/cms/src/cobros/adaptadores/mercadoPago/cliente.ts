import type { z } from "zod";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO, ProveedorNoRespondio } from "../../puertos";

/**
 * La llamada HTTP a la API de Mercado Pago (diseño de suscripciones y cobros, sección 4, D24): `fetch` y Zod, sin el SDK. Cada
 * llamada lleva `Authorization: Bearer <token>`, `X-Idempotency-Key` si es un `POST`, y se corta a los 10 segundos, sin ningún
 * reintento: si Mercado Pago no contesta, la operación falla con el mensaje de la tabla y la conciliación arregla lo que quede a
 * medias.
 *
 * Un 4xx o un 5xx, una respuesta que no es JSON o que no tiene la forma que esperamos lanzan `ErrorDelProveedor`; un tiempo
 * agotado o una conexión cortada, `ProveedorNoRespondio`. El detalle va al log, siempre por `sinSecretos()`: nunca el token, el
 * secreto de avisos, el cuerpo de la petición (lleva el correo del pagador) ni los valores de la respuesta.
 */

export const URL_BASE_DE_MERCADO_PAGO = "https://api.mercadopago.com";
export const TIEMPO_DE_ESPERA_MS = 10_000;

/** Lo único que el adaptador necesita de un logger (`payload.logger` lo cumple). */
export interface RegistroDelAdaptador {
  warn(objeto: object, mensaje: string): void;
}

const OCULTO = "[oculto]";
const CORREO_OCULTO = "[correo]";
const CLAVES_QUE_SE_OCULTAN = /^(authorization|x-signature)$/i;
const UN_CORREO = /[^\s@"'<>()[\],;:]+@[^\s@"'<>()[\],;:]+\.[^\s@"'<>()[\],;:]+/g;

/**
 * Una copia de `valor` que se puede anotar: sin `Authorization` (ni `x-signature`), con cada aparición de un secreto tapada en
 * cualquier texto, a cualquier profundidad, y sin correos. Todo log del adaptador pasa por acá.
 */
export function sinSecretos(valor: unknown, secretos: readonly string[]): unknown {
  const presentes = secretos.filter((secreto) => secreto !== "");
  const limpiar = (dato: unknown): unknown => {
    if (typeof dato === "string") {
      let texto = dato;
      for (const secreto of presentes) texto = texto.split(secreto).join(OCULTO);
      return texto.replace(UN_CORREO, CORREO_OCULTO);
    }
    if (Array.isArray(dato)) return dato.map(limpiar);
    if (typeof dato === "object" && dato !== null) {
      return Object.fromEntries(
        Object.entries(dato).map(([clave, interior]) => [clave, CLAVES_QUE_SE_OCULTAN.test(clave) ? OCULTO : limpiar(interior)]),
      );
    }
    return dato;
  };
  return limpiar(valor);
}

export interface PedidoHttp {
  /** El método del puerto que llama: va en el error y en el log. */
  operacion: string;
  metodo: "GET" | "POST" | "PUT";
  /** La ruta con sus partes ya escapadas, por ejemplo `/preapproval/abc`. */
  ruta: string;
  consulta?: URLSearchParams;
  cuerpo?: unknown;
  /** Obligatoria en un `POST`: la misma clave no crea dos veces lo mismo (DP5, D58). */
  claveDeIdempotencia?: string;
}

export interface OpcionesDelCliente {
  token: string;
  fetch: typeof fetch;
  urlBase: string;
  registro: RegistroDelAdaptador;
  /** Lo que nunca puede salir en un log: el token y el secreto de avisos. */
  secretos: readonly string[];
}

/**
 * Del error que devuelve Mercado Pago, solo su código y su mensaje: el resto puede traer datos del pagador. Primero se tapan los
 * secretos y después se corta: cortar antes podría dejar un pedazo del token que el reemplazo por valor ya no encuentra.
 */
function resumenDelError(texto: string, secretos: readonly string[]): { error?: string; message?: string } | null {
  const tapadoYCortado = (valor: string, largo: number): string => (sinSecretos(valor, secretos) as string).slice(0, largo);
  try {
    const cuerpo: unknown = JSON.parse(texto);
    if (typeof cuerpo !== "object" || cuerpo === null) return null;
    const { error, message } = cuerpo as Record<string, unknown>;
    return {
      ...(typeof error === "string" ? { error: tapadoYCortado(error, 200) } : {}),
      ...(typeof message === "string" ? { message: tapadoYCortado(message, 500) } : {}),
    };
  } catch {
    return null;
  }
}

export class ClienteDeMercadoPago {
  // Privados de verdad (`#`): el token no se enumera ni se serializa con el objeto.
  readonly #token: string;
  readonly #fetch: typeof fetch;
  readonly #urlBase: string;
  readonly #registro: RegistroDelAdaptador;
  readonly #secretos: readonly string[];

  constructor(opciones: OpcionesDelCliente) {
    this.#token = opciones.token;
    this.#fetch = opciones.fetch;
    this.#urlBase = opciones.urlBase.replace(/\/+$/, "");
    this.#registro = opciones.registro;
    this.#secretos = opciones.secretos;
  }

  /** Hace la llamada y devuelve la respuesta validada con `esquema`. */
  async pedir<T>(pedido: PedidoHttp, esquema: z.ZodType<T>): Promise<T> {
    const consulta = pedido.consulta?.toString() ?? "";
    const url = `${this.#urlBase}${pedido.ruta}${consulta === "" ? "" : `?${consulta}`}`;
    const cabeceras = new Headers({ Authorization: `Bearer ${this.#token}` });
    if (pedido.cuerpo !== undefined) cabeceras.set("Content-Type", "application/json");
    if (pedido.metodo === "POST") {
      if (pedido.claveDeIdempotencia === undefined || pedido.claveDeIdempotencia === "") {
        throw new RangeError(`Un POST a Mercado Pago lleva su clave de idempotencia (${pedido.operacion}).`);
      }
      cabeceras.set("X-Idempotency-Key", pedido.claveDeIdempotencia);
    }

    const anotar = (detalle: Record<string, unknown>, mensaje: string): void => {
      const linea = { operacion: pedido.operacion, metodo: pedido.metodo, url, cabeceras: Object.fromEntries(cabeceras.entries()), ...detalle };
      this.#registro.warn(sinSecretos(linea, this.#secretos) as object, mensaje);
    };

    let estadoHttp: number;
    let texto: string;
    try {
      const respuesta = await this.#fetch(url, {
        method: pedido.metodo,
        headers: cabeceras,
        ...(pedido.cuerpo === undefined ? {} : { body: JSON.stringify(pedido.cuerpo) }),
        signal: AbortSignal.timeout(TIEMPO_DE_ESPERA_MS),
      });
      estadoHttp = respuesta.status;
      texto = await respuesta.text();
    } catch (error) {
      // Solo el nombre del error: su mensaje puede repetir la URL o lo que haya en la conexión.
      anotar({ estadoHttp: null, causa: error instanceof Error ? error.name : typeof error }, "Mercado Pago no respondió.");
      throw new ProveedorNoRespondio(pedido.operacion);
    }

    if (estadoHttp < 200 || estadoHttp > 299) {
      anotar({ estadoHttp, respuesta: resumenDelError(texto, this.#secretos) }, "Mercado Pago respondió con un error.");
      throw new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp, pedido.operacion);
    }

    let datos: unknown;
    try {
      datos = JSON.parse(texto);
    } catch {
      anotar({ estadoHttp, causa: "respuestaQueNoEsJson" }, "Mercado Pago respondió algo que no es JSON.");
      throw new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp, pedido.operacion);
    }

    const leido = esquema.safeParse(datos);
    if (!leido.success) {
      // Dónde y qué falló, nunca el valor que vino: puede ser un dato del pagador.
      const problemas = leido.error.issues.map((problema) => ({ ruta: problema.path.join("."), codigo: problema.code }));
      anotar({ estadoHttp, problemas }, "La respuesta de Mercado Pago no tiene la forma esperada.");
      throw new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp, pedido.operacion);
    }
    return leido.data;
  }
}
