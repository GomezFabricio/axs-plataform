import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ACTOR_DE_SISTEMA, peticionDelSistema } from "../permisos/actorDeSistema";
import type { DependenciasDeCobros, Reloj } from "./puertos";
import { relojDelSistema } from "./reloj";

/**
 * Los sucesos de cobro (diseño de suscripciones y cobros, sección 19, D53): saber que una clienta pagó, se pausó o se dio de baja
 * sin que el proyecto 6 mire los cobros, y que Axs rechazó una transferencia (D81, para su correo). Cada suceso se escribe en `sucesos-pendientes` en la misma transacción que el cambio, con
 * su clienta (la guarda de borrado de clientas mira solo ese campo). Después de confirmar se entrega a los oyentes; si el proceso
 * muere antes o un oyente falla, la conciliación lo entrega en su corrida siguiente.
 *
 * La entrega es al menos una vez: un oyente puede recibir el mismo suceso más de una vez y tiene que ser idempotente.
 */

export type SucesoDeCobro =
  | { tipo: "suscripcionActivada"; clientaId: number; suscripcionId: number; primeraVez: boolean }
  | { tipo: "suscripcionPausada" | "suscripcionDadaDeBaja"; clientaId: number; suscripcionId: number }
  /**
   * Axs rechazó una transferencia (sección 8.3, D81): el motivo queda en el cobro (`transferencia.motivoDelRechazo`) y el correo
   * `transferenciaRechazada` lo manda quien escucha. La suscripción es nula en un cobro sin ella (el diseño, sus mitades, un extra).
   */
  | { tipo: "transferenciaRechazada"; clientaId: number; suscripcionId: number | null; cobroId: number };

export type Oyente = (suceso: SucesoDeCobro, req: PayloadRequest) => Promise<void>;

const COLECCION = "sucesos-pendientes";
const LARGO_MAXIMO_DEL_ERROR = 500;

/**
 * Los oyentes viven en `globalThis` y no en una variable del módulo: Next arma cada ruta con su propia copia de los módulos, y el
 * oyente que se registra al cargar `payload.config.ts` tiene que ser el mismo que ve la ruta que entrega.
 */
const CLAVE_DEL_REGISTRO = Symbol.for("axs.cobros.oyentes");

function registro(): Oyente[] {
  const global = globalThis as { [CLAVE_DEL_REGISTRO]?: Oyente[] };
  return (global[CLAVE_DEL_REGISTRO] ??= []);
}

/** Registra quien quiere saber de los sucesos. El proyecto 6 lo hace en `payload.config.ts`. */
export function alSuceder(oyente: Oyente): void {
  registro().push(oyente);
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

const TIPOS_DE_SUCESO = ["suscripcionActivada", "suscripcionPausada", "suscripcionDadaDeBaja", "transferenciaRechazada"];

/** El suceso que guardó `anotarSuceso`, o nulo si lo guardado no se entiende. */
function sucesoDe(datos: unknown): SucesoDeCobro | null {
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return null;
  const { tipo, clientaId, suscripcionId, cobroId } = datos as Record<string, unknown>;
  if (typeof tipo !== "string" || !TIPOS_DE_SUCESO.includes(tipo) || typeof clientaId !== "number") return null;
  if (tipo === "transferenciaRechazada") {
    return typeof cobroId === "number" && (suscripcionId === null || typeof suscripcionId === "number") ? (datos as SucesoDeCobro) : null;
  }
  if (typeof suscripcionId !== "number") return null;
  return datos as SucesoDeCobro;
}

function textoDelError(error: unknown): string {
  const texto = error instanceof Error ? error.message : String(error);
  return texto.length > LARGO_MAXIMO_DEL_ERROR ? `${texto.slice(0, LARGO_MAXIMO_DEL_ERROR)}…` : texto;
}

/**
 * Entrega a los oyentes cada suceso que todavía no tiene `entregadoEn`, en el orden en que se anotaron. Un oyente que lanza no
 * impide a los otros: la fila queda sin entregar, con un intento más y el error, y la corrida siguiente la reintenta. Cuando todos
 * terminan, la fila queda entregada. Sin ningún oyente registrado no se entrega nada: un suceso no se pierde por no haber quién lo
 * escuche.
 *
 * Devuelve cuántas filas quedaron entregadas.
 */
export async function entregarSucesos(payload: Payload, deps: Pick<DependenciasDeCobros, "reloj">): Promise<number> {
  const oyentes = [...registro()];
  if (oyentes.length === 0) return 0;

  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const { docs } = await payload.find({
    collection: COLECCION,
    where: { entregadoEn: { exists: false } },
    sort: ["creadoEn", "id"],
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });

  let entregados = 0;
  for (const fila of docs) {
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
        data: { intentos: (fila.intentos ?? 0) + 1, ultimoError: errores.join(" | ").slice(0, LARGO_MAXIMO_DEL_ERROR) },
        depth: 0,
        overrideAccess: true,
        req,
      });
    }
  }
  return entregados;
}
