import { createHash } from "node:crypto";
import type { Payload } from "payload";
import { CorreoDePayload } from "./adaptadores/correoDePayload";
import { ProveedorFalso, SECRETO_DE_AVISOS_DEL_FALSO } from "./adaptadores/falso";
import { ProveedorMercadoPago } from "./adaptadores/mercadoPago";
import type { RegistroDelAdaptador } from "./adaptadores/mercadoPago/cliente";
import { credencialesVigentes } from "./credenciales/credenciales";
import type { CredencialesVigentes } from "./credenciales/credenciales";
import type { AvisoCrudo, AvisoVerificado, DependenciasDeCobros, ProveedorDePagos } from "./puertos";
import { relojDelSistema } from "./reloj";

export { relojDelSistema };

/**
 * La elección del proveedor de pagos (diseño de suscripciones y cobros, sección 4, con D92):
 *
 * 1. **Las credenciales de la base** (las que Axs carga desde el panel, cifradas): con el token y la clave de los avisos guardados, Mercado
 *    Pago con esas, sin importar `PROVEEDOR_DE_PAGOS`.
 * 2. **Si no, el entorno, como hasta D92:** `PROVEEDOR_DE_PAGOS=mercadoPago` y los dos secretos (`MP_ACCESS_TOKEN`, `MP_SECRETO_DE_AVISOS`);
 *    si falta cualquiera, el falso. Con `NODE_ENV=production` y el falso, `elegirProveedor` lanza: el CMS no cobra con un proveedor de
 *    mentira. En los tests el arnés fija el falso.
 *
 * Las credenciales se leen **en cada llamada al proveedor** (`proveedorVigente`): un cambio desde el panel rige desde la siguiente, sin
 * reiniciar, en el proceso del CMS y en los comandos. Ningún secreto se escribe en un mensaje de error.
 */

export interface EntornoDeCobros {
  PROVEEDOR_DE_PAGOS?: string | undefined;
  MP_ACCESS_TOKEN?: string | undefined;
  MP_SECRETO_DE_AVISOS?: string | undefined;
  NODE_ENV?: string | undefined;
}

export interface ConfiguracionDeMercadoPago {
  accessToken: string;
  secretoDeAvisos: string;
}

export type FabricaDeMercadoPago = (configuracion: ConfiguracionDeMercadoPago) => ProveedorDePagos;

/**
 * La fábrica de producción: el adaptador de Mercado Pago con el `fetch` del proceso y los errores anotados en `registro` (por
 * omisión, la consola), siempre por `sinSecretos()`. Armarlo no llama a nadie.
 */
export function fabricaDeMercadoPago(registro?: RegistroDelAdaptador): FabricaDeMercadoPago {
  return ({ accessToken, secretoDeAvisos }) =>
    new ProveedorMercadoPago({
      token: accessToken,
      secretoDeAvisos,
      fetch: (entrada, init) => globalThis.fetch(entrada, init),
      ...(registro === undefined ? {} : { registro }),
    });
}

function hayTexto(valor: string | undefined): valor is string {
  return valor !== undefined && valor.trim() !== "";
}

export function elegirProveedor(entorno: EntornoDeCobros, fabrica: FabricaDeMercadoPago = fabricaDeMercadoPago()): ProveedorDePagos {
  const accessToken = entorno.MP_ACCESS_TOKEN;
  const secretoDeAvisos = entorno.MP_SECRETO_DE_AVISOS;
  if (entorno.PROVEEDOR_DE_PAGOS === "mercadoPago" && hayTexto(accessToken) && hayTexto(secretoDeAvisos)) {
    return fabrica({ accessToken, secretoDeAvisos });
  }
  if (entorno.NODE_ENV === "production") {
    throw new Error(
      "En producción el CMS no puede usar el proveedor de pagos falso. Hace falta PROVEEDOR_DE_PAGOS=mercadoPago con MP_ACCESS_TOKEN y MP_SECRETO_DE_AVISOS en el entorno del servidor.",
    );
  }
  return new ProveedorFalso({ secreto: hayTexto(secretoDeAvisos) ? secretoDeAvisos : SECRETO_DE_AVISOS_DEL_FALSO });
}

/** Con las dos credenciales de la base, Mercado Pago con esas (sin mirar `PROVEEDOR_DE_PAGOS`); si no, `elegirProveedor` con el entorno. */
export function elegirProveedorVigente(
  vigentes: CredencialesVigentes,
  entorno: EntornoDeCobros,
  fabrica: FabricaDeMercadoPago = fabricaDeMercadoPago(),
): ProveedorDePagos {
  if (vigentes.origen === "base") return fabrica({ accessToken: vigentes.accessToken, secretoDeAvisos: vigentes.secretoDeAvisos });
  return elegirProveedor(entorno, fabrica);
}

/**
 * Lo que distingue un proveedor armado de otro: de dónde salen las credenciales y cuáles son. Es un hash, así la clave del caché no guarda
 * ningún secreto.
 */
function huellaDe(vigentes: CredencialesVigentes, entorno: EntornoDeCobros): string {
  const partes =
    vigentes.origen === "base"
      ? ["base", vigentes.accessToken, vigentes.secretoDeAvisos]
      : ["entorno", entorno.PROVEEDOR_DE_PAGOS ?? "", entorno.MP_ACCESS_TOKEN ?? "", entorno.MP_SECRETO_DE_AVISOS ?? "", entorno.NODE_ENV ?? ""];
  return createHash("sha256").update(partes.join("\u0000")).digest("hex");
}

/**
 * Los proveedores armados, por huella: una instancia por cada juego de credenciales, en `globalThis` por la misma razón que los oyentes de
 * `eventos.ts` (cada ruta de Next trae su copia de los módulos, D86). El falso guarda su estado en memoria: con el entorno de siempre es
 * siempre el mismo, también después de cargar y borrar las de la base. Un cambio de credenciales arma otro en la llamada siguiente (D92,
 * regla 7). Son pocos (uno por cada juego que tuvo el proceso); por las dudas, se guardan los últimos ocho.
 */
const CLAVE_DE_LOS_PROVEEDORES = Symbol.for("axs.cobros.proveedores");
const PROVEEDORES_QUE_SE_GUARDAN = 8;

/** Los de una fábrica que no es la de producción (los tests): aparte, para que nunca se crucen con los del proceso. */
const DE_OTRAS_FABRICAS = new WeakMap<FabricaDeMercadoPago, Map<string, ProveedorDePagos>>();

function armadosDe(fabrica: FabricaDeMercadoPago | undefined): Map<string, ProveedorDePagos> {
  if (fabrica !== undefined) {
    let propios = DE_OTRAS_FABRICAS.get(fabrica);
    if (propios === undefined) DE_OTRAS_FABRICAS.set(fabrica, (propios = new Map()));
    return propios;
  }
  const global = globalThis as { [CLAVE_DE_LOS_PROVEEDORES]?: Map<string, ProveedorDePagos> };
  return (global[CLAVE_DE_LOS_PROVEEDORES] ??= new Map());
}

export interface OpcionesDelProveedorVigente {
  /** Por omisión, `process.env`, leído en cada llamada. */
  entorno?: EntornoDeCobros & Readonly<Record<string, string | undefined>>;
  /** Por omisión, la de producción con `payload.logger`. Los tests pasan la suya. */
  fabrica?: FabricaDeMercadoPago;
}

/**
 * El proveedor con las credenciales vigentes (D92, reglas 7 y 8): lee las de la base (si están las dos, mandan esas) y devuelve el armado
 * para ese juego, o lo arma. Lanza si las de la base no se descifran en producción, o si en producción no hay ni base ni entorno.
 */
export async function proveedorVigente(payload: Payload, opciones: OpcionesDelProveedorVigente = {}): Promise<ProveedorDePagos> {
  const entorno = opciones.entorno ?? process.env;
  const vigentes = await credencialesVigentes(payload, entorno);
  const armados = armadosDe(opciones.fabrica);
  const huella = huellaDe(vigentes, entorno);
  const yaArmado = armados.get(huella);
  if (yaArmado !== undefined) return yaArmado;
  const proveedor = elegirProveedorVigente(vigentes, entorno, opciones.fabrica ?? fabricaDeMercadoPago(payload.logger));
  armados.set(huella, proveedor);
  for (const vieja of armados.keys()) {
    if (armados.size <= PROVEEDORES_QUE_SE_GUARDAN) break;
    armados.delete(vieja);
  }
  return proveedor;
}

/**
 * El proveedor que reciben los servicios por `dependenciasDeCobros`: cada llamada busca el vigente con `proveedorVigente` y le pasa la
 * llamada. Así `dependenciasDeCobros` sigue siendo síncrona para sus muchos llamadores (las rutas, los servicios y los dos comandos) y cada
 * llamada a Mercado Pago sale con las credenciales de ese momento.
 *
 * `verificarAviso` es síncrona y no puede leer la base: la ruta de los avisos pide antes `proveedorVigente` y verifica con ese. Acá lanza,
 * para que nadie verifique una firma con las credenciales de otro momento.
 */
export class ProveedorSegunCredenciales implements ProveedorDePagos {
  readonly #payload: Payload;
  readonly #opciones: OpcionesDelProveedorVigente;

  constructor(payload: Payload, opciones: OpcionesDelProveedorVigente = {}) {
    this.#payload = payload;
    this.#opciones = opciones;
  }

  #vigente(): Promise<ProveedorDePagos> {
    return proveedorVigente(this.#payload, this.#opciones);
  }

  async crearSuscripcion(...args: Parameters<ProveedorDePagos["crearSuscripcion"]>): ReturnType<ProveedorDePagos["crearSuscripcion"]> {
    return (await this.#vigente()).crearSuscripcion(...args);
  }

  async consultarSuscripcion(...args: Parameters<ProveedorDePagos["consultarSuscripcion"]>): ReturnType<ProveedorDePagos["consultarSuscripcion"]> {
    return (await this.#vigente()).consultarSuscripcion(...args);
  }

  async cambiarMontoDeSuscripcion(...args: Parameters<ProveedorDePagos["cambiarMontoDeSuscripcion"]>): ReturnType<ProveedorDePagos["cambiarMontoDeSuscripcion"]> {
    return (await this.#vigente()).cambiarMontoDeSuscripcion(...args);
  }

  async cancelarSuscripcion(...args: Parameters<ProveedorDePagos["cancelarSuscripcion"]>): ReturnType<ProveedorDePagos["cancelarSuscripcion"]> {
    return (await this.#vigente()).cancelarSuscripcion(...args);
  }

  async cobrosDeLaSuscripcion(...args: Parameters<ProveedorDePagos["cobrosDeLaSuscripcion"]>): ReturnType<ProveedorDePagos["cobrosDeLaSuscripcion"]> {
    return (await this.#vigente()).cobrosDeLaSuscripcion(...args);
  }

  async consultarCobroDelDebito(...args: Parameters<ProveedorDePagos["consultarCobroDelDebito"]>): ReturnType<ProveedorDePagos["consultarCobroDelDebito"]> {
    return (await this.#vigente()).consultarCobroDelDebito(...args);
  }

  async crearCobroUnico(...args: Parameters<ProveedorDePagos["crearCobroUnico"]>): ReturnType<ProveedorDePagos["crearCobroUnico"]> {
    return (await this.#vigente()).crearCobroUnico(...args);
  }

  async consultarPago(...args: Parameters<ProveedorDePagos["consultarPago"]>): ReturnType<ProveedorDePagos["consultarPago"]> {
    return (await this.#vigente()).consultarPago(...args);
  }

  async pagosPorReferencia(...args: Parameters<ProveedorDePagos["pagosPorReferencia"]>): ReturnType<ProveedorDePagos["pagosPorReferencia"]> {
    return (await this.#vigente()).pagosPorReferencia(...args);
  }

  verificarAviso(_aviso: AvisoCrudo): AvisoVerificado | null {
    throw new Error("La firma de un aviso se verifica con el proveedor vigente: pedilo con proveedorVigente(payload).");
  }
}

/**
 * Las dependencias que todo servicio de cobros recibe (DP9). El proveedor busca las credenciales vigentes en cada llamada
 * (`ProveedorSegunCredenciales`); el correo es el de Payload (L13).
 */
export function dependenciasDeCobros(payload: Payload): DependenciasDeCobros {
  return { proveedor: new ProveedorSegunCredenciales(payload), correo: new CorreoDePayload(payload), reloj: relojDelSistema };
}
