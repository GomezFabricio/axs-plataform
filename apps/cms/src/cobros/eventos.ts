import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ACTOR_DE_SISTEMA, peticionDelSistema } from "../permisos/actorDeSistema";
import type { DependenciasDeCobros, Reloj } from "./puertos";
import { relojDelSistema } from "./reloj";

/**
 * Los sucesos de cobro (diseño de suscripciones y cobros, sección 19, D53): saber que una clienta pagó, se pausó o se dio de baja
 * sin que el proyecto 6 mire los cobros, que Axs rechazó una transferencia (D81) y lo que mandan los correos de cobros (tarea 17). Cada suceso se escribe en `sucesos-pendientes` en la misma transacción que el cambio, con
 * su clienta (la guarda de borrado de clientas mira solo ese campo). Después de confirmar se entrega a los oyentes; si el proceso
 * muere antes o un oyente falla, la conciliación lo entrega en su corrida siguiente.
 *
 * La entrega es al menos una vez: un oyente puede recibir el mismo suceso más de una vez y tiene que ser idempotente.
 */

export type SucesoDeCobro =
  | { tipo: "suscripcionActivada"; clientaId: number; suscripcionId: number; primeraVez: boolean }
  /**
   * `periodo` es el fin del período que no se pagó y `conservadoHasta` hasta cuándo se guarda el contenido, los dos instantes ISO fijados al
   * anotarlo (ronda 1 de la tarea 17): una entrega tardía no los recalcula con lo que pasó después.
   */
  | { tipo: "suscripcionPausada"; clientaId: number; suscripcionId: number; periodo: string; conservadoHasta: string }
  /**
   * La suscripción terminó (`terminadaEn` alcanzado). `causa` la pone el servicio, nunca sale de lo que escribió la clienta (ronda 1 de la
   * tarea 17): `baja` (la confirmación ya salió con `bajaPedida`), `arrepentimiento` o `descarte` (sin correo).
   */
  | { tipo: "suscripcionDadaDeBaja"; clientaId: number; suscripcionId: number; causa: CausaDeLaBaja }
  /**
   * Axs rechazó una transferencia (sección 8.3, D81): el motivo queda en el cobro (`transferencia.motivoDelRechazo`) y el correo
   * `transferenciaRechazada` lo manda quien escucha. La suscripción es nula en un cobro sin ella (el diseño, sus mitades, un extra).
   */
  | { tipo: "transferenciaRechazada"; clientaId: number; suscripcionId: number | null; cobroId: number }
  /**
   * Los que suma la tarea 17 para los correos de cobros (sección 18). Ninguno cambia lo que dicen los de arriba.
   *
   * - `pagoAprobado`: un pago extendió el período de la suscripción (débito, link o transferencia confirmada): `pagoRecibido`.
   * - `cobroRechazado`: el débito automático no pudo cobrar un período: `cobroFallido` con el fin de la gracia.
   * - `transferenciaInformada`: la clienta informó una transferencia y Axs tiene que revisarla (el correo va a Axs).
   * - `renovacionPedida`: hay un cobro nuevo del período siguiente por transferencia: `renovacionPorTransferencia`.
   * - `suscripcionEnGracia` y `borradoProximo`: los anota `cobros:avanzar` (tarea 18), el único dueño de los cambios del estado
   *   guardado (nota a D81), al entrar en la gracia y `diasDeAvisoAntesDeBorrar` días antes de `seBorraDesde` (un instante ISO).
   */
  | { tipo: "pagoAprobado"; clientaId: number; suscripcionId: number; cobroId: number }
  /** `periodo` y `finDeLaGracia`, instantes ISO fijados al anotarlo, como en `suscripcionPausada`. */
  | { tipo: "cobroRechazado"; clientaId: number; suscripcionId: number; cobroId: number; periodo: string; finDeLaGracia: string }
  | { tipo: "transferenciaInformada"; clientaId: number; suscripcionId: number | null; cobroId: number }
  | { tipo: "renovacionPedida"; clientaId: number; suscripcionId: number; cobroId: number }
  | { tipo: "suscripcionEnGracia"; clientaId: number; suscripcionId: number; periodo: string; finDeLaGracia: string }
  | { tipo: "borradoProximo"; clientaId: number; suscripcionId: number; seBorraDesde: string }
  /** La clienta pidió la baja (tarea 21): `bajaConfirmada`, con `terminaEn`, el instante ISO en que el sitio sale del aire. */
  | { tipo: "bajaPedida"; clientaId: number; suscripcionId: number; terminaEn: string };

export type TipoDeSuceso = SucesoDeCobro["tipo"];

export const CAUSAS_DE_LA_BAJA = ["baja", "arrepentimiento", "descarte"] as const;
export type CausaDeLaBaja = (typeof CAUSAS_DE_LA_BAJA)[number];

export type Oyente = (suceso: SucesoDeCobro, req: PayloadRequest) => Promise<void>;

const COLECCION = "sucesos-pendientes";
const LARGO_MAXIMO_DEL_ERROR = 500;

/**
 * Con estos intentos fallidos un suceso deja de entregarse solo (ola final de la revisión de la rama, M3): uno que falla siempre (el de un
 * cliente que ya no está) no se relee y se reintenta en cada entrega para siempre. La fila queda sin `entregadoEn`, con sus intentos y su
 * último error, a la vista de Axs en «Sucesos pendientes»; el mismo tope que los avisos de pago.
 */
export const INTENTOS_DE_UN_SUCESO = 5;

/** La primera espera después de un intento fallido; cada una dobla la anterior (5, 10, 20 y 40 minutos). */
export const ESPERA_INICIAL_DE_UN_SUCESO_MS = 5 * 60_000;

/**
 * Desde cuándo se puede volver a intentar un suceso que ya falló `intentos` veces: `creadoEn` más la suma de las esperas hasta ahí
 * (`ESPERA_INICIAL_DE_UN_SUCESO_MS` por 2^intentos − 1). Se cuenta desde que se anotó, con el reloj de cobros, porque la fila no guarda cuándo
 * fue el último intento: si las entregas se atrasan (la conciliación no corrió), los intentos que quedan salen en las corridas siguientes.
 */
export function proximoIntentoDeUnSuceso(creadoEn: Date, intentos: number): Date {
  return new Date(creadoEn.getTime() + ESPERA_INICIAL_DE_UN_SUCESO_MS * (2 ** intentos - 1));
}

/**
 * Los oyentes viven en `globalThis` y no en una variable del módulo: Next arma cada ruta con su propia copia de los módulos, y el
 * oyente que se registra al cargar `payload.config.ts` tiene que ser el mismo que ve la ruta que entrega.
 */
const CLAVE_DEL_REGISTRO = Symbol.for("axs.cobros.oyentes");

function registro(): Oyente[] {
  const global = globalThis as { [CLAVE_DEL_REGISTRO]?: Oyente[] };
  return (global[CLAVE_DEL_REGISTRO] ??= []);
}

/**
 * Registra quien quiere saber de los sucesos. El proyecto 6 lo hace en `payload.config.ts`. Registrar otra vez el mismo oyente no lo
 * duplica: la configuración se puede cargar más de una vez en el mismo proceso.
 */
export function alSuceder(oyente: Oyente): void {
  if (!registro().includes(oyente)) registro().push(oyente);
}

/** Si ese oyente está registrado. Es para los tests: ningún código de producción lo llama. */
export function estaRegistrado(oyente: Oyente): boolean {
  return registro().includes(oyente);
}

/** Saca todos los oyentes. Es para los tests: ningún código de producción lo llama. */
export function olvidarOyentes(): void {
  registro().length = 0;
}

/**
 * Escribe el suceso en la bandeja, dentro de la transacción de `req` si tiene una: si se deshace, el suceso no queda. Lo escribe
 * como sistema, por la colección (corren sus reglas). La hora sale del reloj; sin uno, el del sistema.
 */
export async function anotarSuceso(req: PayloadRequest, suceso: SucesoDeCobro, reloj: Reloj = relojDelSistema): Promise<void> {
  await req.payload.create({
    collection: COLECCION,
    data: {
      tipo: suceso.tipo,
      clienta: suceso.clientaId,
      ...(suceso.suscripcionId === null ? {} : { suscripcion: suceso.suscripcionId }),
      datos: { ...suceso },
      creadoEn: reloj.ahora().toISOString(),
      intentos: 0,
    },
    depth: 0,
    overrideAccess: true,
    req: peticionDelSistema(req),
  });
}

type Forma = "numero" | "numeroONulo" | "booleano" | "instante" | "causa";

/** Lo que lleva cada tipo de suceso además de `tipo` y `clientaId`, y de qué forma: lo que se guardó se lee con esto. */
const CAMPOS_DE_CADA_SUCESO: Readonly<Record<TipoDeSuceso, Readonly<Record<string, Forma>>>> = {
  suscripcionActivada: { suscripcionId: "numero", primeraVez: "booleano" },
  suscripcionPausada: { suscripcionId: "numero", periodo: "instante", conservadoHasta: "instante" },
  suscripcionDadaDeBaja: { suscripcionId: "numero", causa: "causa" },
  transferenciaRechazada: { suscripcionId: "numeroONulo", cobroId: "numero" },
  pagoAprobado: { suscripcionId: "numero", cobroId: "numero" },
  cobroRechazado: { suscripcionId: "numero", cobroId: "numero", periodo: "instante", finDeLaGracia: "instante" },
  transferenciaInformada: { suscripcionId: "numeroONulo", cobroId: "numero" },
  renovacionPedida: { suscripcionId: "numero", cobroId: "numero" },
  suscripcionEnGracia: { suscripcionId: "numero", periodo: "instante", finDeLaGracia: "instante" },
  borradoProximo: { suscripcionId: "numero", seBorraDesde: "instante" },
  bajaPedida: { suscripcionId: "numero", terminaEn: "instante" },
};

function tieneLaForma(valor: unknown, forma: Forma): boolean {
  if (forma === "numero") return typeof valor === "number";
  if (forma === "numeroONulo") return valor === null || typeof valor === "number";
  if (forma === "booleano") return typeof valor === "boolean";
  if (forma === "causa") return typeof valor === "string" && (CAUSAS_DE_LA_BAJA as readonly string[]).includes(valor);
  return typeof valor === "string" && !Number.isNaN(Date.parse(valor));
}

/** El suceso que guardó `anotarSuceso`, o nulo si lo guardado no se entiende. */
function sucesoDe(datos: unknown): SucesoDeCobro | null {
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return null;
  const registroGuardado = datos as Record<string, unknown>;
  const { tipo, clientaId } = registroGuardado;
  if (typeof tipo !== "string" || !Object.hasOwn(CAMPOS_DE_CADA_SUCESO, tipo) || typeof clientaId !== "number") return null;
  const campos = CAMPOS_DE_CADA_SUCESO[tipo as TipoDeSuceso];
  return Object.entries(campos).every(([campo, forma]) => tieneLaForma(registroGuardado[campo], forma)) ? (datos as SucesoDeCobro) : null;
}

function textoDelError(error: unknown): string {
  const texto = error instanceof Error ? error.message : String(error);
  return texto.length > LARGO_MAXIMO_DEL_ERROR ? `${texto.slice(0, LARGO_MAXIMO_DEL_ERROR)}…` : texto;
}

/**
 * Entrega a los oyentes cada suceso que todavía no tiene `entregadoEn`, en el orden en que se anotaron. Un oyente que lanza no
 * impide a los otros: la fila queda sin entregar, con un intento más y el error, y una corrida siguiente la reintenta cuando pasó su espera
 * (`proximoIntentoDeUnSuceso`), hasta `INTENTOS_DE_UN_SUCESO` intentos. Cuando todos terminan, la fila queda entregada. Sin ningún oyente
 * registrado no se entrega nada: un suceso no se pierde por no haber quién lo escuche.
 *
 * Devuelve cuántas filas quedaron entregadas.
 */
export async function entregarSucesos(payload: Payload, deps: Pick<DependenciasDeCobros, "reloj">): Promise<number> {
  const oyentes = [...registro()];
  if (oyentes.length === 0) return 0;

  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const { docs } = await payload.find({
    collection: COLECCION,
    where: { and: [{ entregadoEn: { exists: false } }, { intentos: { less_than: INTENTOS_DE_UN_SUCESO } }] },
    sort: ["creadoEn", "id"],
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });

  const ahora = deps.reloj.ahora();
  let entregados = 0;
  for (const fila of docs) {
    const intentos = fila.intentos ?? 0;
    if (intentos > 0 && proximoIntentoDeUnSuceso(new Date(fila.creadoEn), intentos).getTime() > ahora.getTime()) continue;
    const suceso = sucesoDe(fila.datos);
    const errores: string[] = [];
    if (suceso === null) {
      errores.push("El suceso guardado no se entiende.");
    } else {
      for (const oyente of oyentes) {
        try {
          await oyente(suceso, req);
        } catch (error) {
          errores.push(textoDelError(error));
        }
      }
    }

    if (errores.length === 0) {
      await payload.update({ collection: COLECCION, id: fila.id, data: { entregadoEn: deps.reloj.ahora().toISOString() }, depth: 0, overrideAccess: true, req });
      entregados += 1;
    } else {
      await payload.update({
        collection: COLECCION,
        id: fila.id,
        data: { intentos: intentos + 1, ultimoError: errores.join(" | ").slice(0, LARGO_MAXIMO_DEL_ERROR) },
        depth: 0,
        overrideAccess: true,
        req,
      });
      if (intentos + 1 >= INTENTOS_DE_UN_SUCESO) {
        payload.logger.error({ suceso: fila.id, tipo: fila.tipo }, "Un suceso de cobros no se pudo entregar en cinco intentos: queda en «Sucesos pendientes».");
      }
    }
  }
  return entregados;
}
