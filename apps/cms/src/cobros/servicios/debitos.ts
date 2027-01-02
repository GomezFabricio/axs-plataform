import type { Payload, PayloadRequest } from "payload";
import { peticionDelSistema } from "../../permisos/actorDeSistema";
import type { Suscripcion } from "../../payload-types";
import type { EstadoDeDebito } from "../dominio/estados";
import type { DebitoCreado, DependenciasDeCobros, EstadoDelDebitoEnElProveedor } from "../puertos";
import { conCandado } from "./candado";

/**
 * Los débitos de una suscripción (diseño de suscripciones y cobros, secciones 6 y 8.5; D47, M6 del preflight). Una suscripción guarda
 * cada débito que pidió alguna vez y **uno solo es vigente**: solo los cobros del vigente extienden el servicio. Pedir otro (condiciones
 * nuevas, cambio de medio de pago, deshacer la baja) agrega uno y pasa el anterior a `cancelando`, y su cancelación se le pide al
 * proveedor hasta que entra (la conciliación la repite).
 *
 * **Nadie escribe `debitos` de otra forma** (D47): todo pasa por `escribirDebitos`, la única escritura del arreglo. Las funciones que
 * reciben `req` corren dentro de la transacción de quien llama, que tiene el candado de la suscripción (`conCandado`); ninguna llama
 * al proveedor. `cancelarDebitoAnterior` toma el candado ella misma y llama al proveedor afuera (D49).
 */

export type FilaDeDebito = NonNullable<Suscripcion["debitos"]>[number];

/** Los estados de un débito que ya no cobra: el que se está cancelando y el cancelado no vuelven a ser vigentes. */
const ESTADOS_QUE_NO_VUELVEN: readonly EstadoDeDebito[] = ["cancelando", "cancelado"];

async function suscripcionDe(req: PayloadRequest, suscripcionId: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true, req });
}

/** La única escritura de `debitos`. Payload reemplaza el arreglo entero: se pasan todas las filas, con su `id`. */
async function escribirDebitos(req: PayloadRequest, suscripcionId: number, debitos: FilaDeDebito[]): Promise<void> {
  await req.payload.update({
    collection: "suscripciones",
    id: suscripcionId,
    data: { debitos },
    depth: 0,
    overrideAccess: true,
    req: peticionDelSistema(req),
  });
}

/** La fila deja de ser vigente y pasa a `cancelando`, salvo que ya esté cancelada. */
function aCancelando(fila: FilaDeDebito): FilaDeDebito {
  return { ...fila, vigente: false, estado: fila.estado === "cancelado" ? "cancelado" : "cancelando" };
}

/**
 * Agrega un débito `pedido` (sin id: lo pone quien llama al proveedor). Con `vigente`, el que era vigente pasa a `cancelando` y se
 * devuelve, para pedir su cancelación después de confirmar (`cancelarDebitoAnterior`); sin él, el nuevo espera a que la clienta lo
 * autorice (`pasarAVigente`) y el vigente sigue cobrando, así la suscripción nunca queda sin débito (sección 8.5).
 */
export async function agregarDebito(
  req: PayloadRequest,
  suscripcionId: number,
  debito: { intento: number; vigente: boolean; inicio?: Date },
): Promise<FilaDeDebito | null> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  const anterior = debito.vigente ? (filas.find((fila) => fila.vigente === true) ?? null) : null;
  const nueva: FilaDeDebito = {
    intento: debito.intento,
    estado: "pedido",
    vigente: debito.vigente,
    ...(debito.inicio === undefined ? {} : { inicio: debito.inicio.toISOString() }),
  };
  await escribirDebitos(req, suscripcionId, [...filas.map((fila) => (fila === anterior ? aCancelando(fila) : fila)), nueva]);
  return anterior === null ? null : aCancelando(anterior);
}

/**
 * El débito que la clienta autorizó pasa a vigente con el estado que da el proveedor, y el que era vigente pasa a `cancelando`: se
 * devuelve para pedir su cancelación después de confirmar. Si ya era el vigente, solo cambia su estado y devuelve nulo. Un débito que
 * se está cancelando no vuelve a ser vigente (lanza).
 */
export async function pasarAVigente(
  req: PayloadRequest,
  suscripcionId: number,
  idDelDebito: string,
  estado: EstadoDelDebitoEnElProveedor = "autorizado",
): Promise<FilaDeDebito | null> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  const elegido = filas.find((fila) => fila.idDelDebito === idDelDebito);
  if (elegido === undefined) throw new RangeError("La suscripción no tiene ese débito.");
  if (ESTADOS_QUE_NO_VUELVEN.includes(elegido.estado)) throw new RangeError("Un débito que se está cancelando no vuelve a ser vigente.");

  const anterior = elegido.vigente === true ? null : (filas.find((fila) => fila.vigente === true) ?? null);
  await escribirDebitos(
    req,
    suscripcionId,
    filas.map((fila) => {
      if (fila === elegido) return { ...fila, vigente: true, estado };
      if (fila === anterior) return aCancelando(fila);
      return fila;
    }),
  );
  return anterior === null ? null : aCancelando(anterior);
}

/**
 * El estado de un débito tal como lo dice el proveedor, sin tocar cuál es el vigente. Un `cancelado` anota cuándo (`canceladoEn`).
 */
export async function cambiarEstadoDelDebito(
  req: PayloadRequest,
  suscripcionId: number,
  idDelDebito: string,
  estado: EstadoDelDebitoEnElProveedor,
  ahora: Date,
): Promise<void> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  if (!filas.some((fila) => fila.idDelDebito === idDelDebito)) throw new RangeError("La suscripción no tiene ese débito.");
  await escribirDebitos(
    req,
    suscripcionId,
    filas.map((fila) =>
      fila.idDelDebito === idDelDebito ? { ...fila, estado, ...(estado === "cancelado" ? { canceladoEn: ahora.toISOString() } : {}) } : fila,
    ),
  );
}

/**
 * Completa el débito de ese intento con lo que contestó el proveedor (D58, D79): escribe su id y su link, y uno `pedido` pasa a
 * `pendiente` (espera que la clienta lo autorice). Si mientras tanto pasó a otro estado (por ejemplo `cancelando`, porque otro pedido
 * lo reemplazó, o `cancelado` por una negativa, que vuelve a `cancelando`), conserva ese estado pero gana su id: sin él no se puede pedir su cancelación, y un cobro suyo no se encuentra. Si ya
 * tenía ese mismo id no cambia nada. Uno con otro id lanza: la misma clave de idempotencia no da dos débitos.
 */
export async function completarDebito(req: PayloadRequest, suscripcionId: number, intento: number, creado: DebitoCreado): Promise<FilaDeDebito> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  const elegida = filas.find((fila) => fila.intento === intento);
  if (elegida === undefined) throw new RangeError("La suscripción no tiene un débito con ese intento.");
  if (elegida.idDelDebito != null && elegida.idDelDebito !== "") {
    if (elegida.idDelDebito !== creado.id) throw new RangeError("Ese débito ya tiene otro id.");
    return elegida;
  }
  const completa: FilaDeDebito = {
    ...elegida,
    idDelDebito: creado.id,
    urlDePago: creado.urlDePago,
    // Uno que una negativa dejó `cancelado` sin id y ahora resulta creado pasa a `cancelando`: así se le pide la cancelación y ningún
    // débito creado queda vivo en Mercado Pago sin que nadie lo cancele (ronda 2, D79).
    estado: elegida.estado === "pedido" ? "pendiente" : elegida.estado === "cancelado" ? "cancelando" : elegida.estado,
    ...(elegida.estado === "cancelado" ? { vigente: false } : {}),
  };
  await escribirDebitos(req, suscripcionId, filas.map((fila) => (fila === elegida ? completa : fila)));
  return completa;
}

/**
 * Mercado Pago contestó un 4xx al pedir el débito de ese intento: no creó nada (nota a D74). Si la fila sigue sin id, pasa a `cancelado`
 * y deja de ser vigente, con `canceladoEn`: no hay nada que cancelar en Mercado Pago, y así la suscripción se puede descartar y la clienta
 * borrar (nota de la ronda 1 a D79). Si mientras tanto ganó un id, no se toca.
 */
export async function cancelarDebitoQueNoSeCreo(req: PayloadRequest, suscripcionId: number, intento: number, ahora: Date): Promise<void> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  const elegida = filas.find((fila) => fila.intento === intento);
  if (elegida === undefined || !sinId(elegida) || elegida.estado === "cancelado") return;
  await escribirDebitos(
    req,
    suscripcionId,
    filas.map((fila) => (fila === elegida ? { ...fila, estado: "cancelado", vigente: false, canceladoEn: ahora.toISOString() } : fila)),
  );
}

/**
 * Hay un débito pidiéndose (sin id y sin cancelar): el proveedor pudo haberlo creado y sin su id no se cancela. Quien lo recibe lo
 * completa con su misma clave y vuelve a probar (nota de la ronda 1 a D79).
 */
export class DebitoPidiendose extends Error {
  constructor() {
    super("Hay un débito pidiéndose sin su id: se completa antes de cancelarlo.");
    this.name = "DebitoPidiendose";
  }
}

function sinId(fila: FilaDeDebito): boolean {
  return fila.idDelDebito == null || fila.idDelDebito === "";
}

/**
 * Todos los débitos que no están cancelados pasan a `cancelando` y ninguno queda vigente: la suscripción ya no cobra (D62, descartar una
 * pendiente). Devuelve los ids de los que hay que cancelar en el proveedor, para pedirlo después de confirmar (`cancelarDebitoAnterior`).
 *
 * Lanza `DebitoPidiendose`, sin escribir nada, si alguno está pidiéndose sin id: lo agregó otro pedido que todavía espera al proveedor, y
 * pasarlo a `cancelando` sin id lo dejaría vivo en Mercado Pago sin que nadie pueda cancelarlo.
 */
export async function pasarDebitosACancelando(req: PayloadRequest, suscripcionId: number): Promise<string[]> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  if (filas.some((fila) => sinId(fila) && fila.estado !== "cancelado")) throw new DebitoPidiendose();
  if (filas.length > 0) await escribirDebitos(req, suscripcionId, filas.map(aCancelando));
  return filas
    .filter((fila) => fila.estado !== "cancelado")
    .map((fila) => fila.idDelDebito)
    .filter((id): id is string => typeof id === "string" && id !== "");
}

/**
 * Los débitos con id que todavía pueden cobrar (ni `cancelando` ni `cancelado`) pasan a `cancelando` y dejan de ser vigentes; devuelve
 * sus ids, para pedir la cancelación después de confirmar (`cancelarDebitoAnterior`). Es la red de seguridad de una suscripción dada de
 * baja (ronda 1 de la tarea 21): ningún débito vivo queda cobrando después del fin. A diferencia de `pasarDebitosACancelando`, no lanza por
 * uno sin id: no se puede cancelar en el proveedor, y frenar no lo arreglaría. Si no hay ninguno vivo no escribe nada.
 */
export async function pasarACancelandoLosQueCobran(req: PayloadRequest, suscripcionId: number): Promise<string[]> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  const vivos = filas.filter((fila) => !sinId(fila) && !ESTADOS_QUE_NO_VUELVEN.includes(fila.estado));
  if (vivos.length === 0) return [];
  await escribirDebitos(req, suscripcionId, filas.map((fila) => (vivos.includes(fila) ? aCancelando(fila) : fila)));
  return vivos.map((fila) => fila.idDelDebito!);
}

/**
 * Una cancelación que la conciliación repitió y no entró (sección 10, D47): suma uno a `intentosDeCancelar` del débito, si sigue
 * `cancelando`. Devuelve cuántos lleva, o nulo si ya no está `cancelando` (otro proceso la confirmó mientras tanto) y no hay nada que
 * contar. Corre con la `req` de quien tiene el candado de la suscripción.
 */
export async function anotarCancelacionQueNoEntro(req: PayloadRequest, suscripcionId: number, idDelDebito: string): Promise<number | null> {
  const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
  const fila = filas.find((una) => una.idDelDebito === idDelDebito);
  if (fila === undefined || fila.estado !== "cancelando") return null;
  const intentos = (fila.intentosDeCancelar ?? 0) + 1;
  await escribirDebitos(req, suscripcionId, filas.map((una) => (una === fila ? { ...una, intentosDeCancelar: intentos } : una)));
  return intentos;
}

/**
 * Cancela un débito que ya no tiene que cobrar (D47): lo pasa a `cancelando` (si no lo estaba) y deja de ser vigente, confirma, le
 * pide la cancelación al proveedor **fuera de la transacción** y, si el proveedor dice `cancelado`, lo anota con `canceladoEn`. Si la
 * llamada falla o se corta, el débito queda `cancelando` y la conciliación la repite (sección 10); no lanza por eso.
 *
 * Devuelve cómo quedó el débito.
 */
export async function cancelarDebitoAnterior(
  payload: Payload,
  suscripcionId: number,
  idDelDebito: string,
  deps: Pick<DependenciasDeCobros, "proveedor" | "reloj">,
): Promise<"cancelando" | "cancelado"> {
  const { referencia } = await payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true });

  const antes = await conCandado(payload, referencia, async (req) => {
    const filas = (await suscripcionDe(req, suscripcionId)).debitos ?? [];
    const fila = filas.find((una) => una.idDelDebito === idDelDebito);
    if (fila === undefined) throw new RangeError("La suscripción no tiene ese débito.");
    if (fila.estado === "cancelado") return "cancelado" as const;
    if (fila.estado !== "cancelando" || fila.vigente === true) {
      await escribirDebitos(req, suscripcionId, filas.map((una) => (una === fila ? aCancelando(una) : una)));
    }
    return "cancelando" as const;
  });
  if (antes === "cancelado") return "cancelado";

  let estadoEnElProveedor: EstadoDelDebitoEnElProveedor;
  try {
    estadoEnElProveedor = (await deps.proveedor.cancelarSuscripcion(idDelDebito)).estado;
  } catch {
    // Un corte o un error del proveedor: queda `cancelando` y la conciliación lo vuelve a pedir.
    return "cancelando";
  }
  if (estadoEnElProveedor !== "cancelado") return "cancelando";

  return conCandado(payload, referencia, async (req) => {
    const fila = ((await suscripcionDe(req, suscripcionId)).debitos ?? []).find((una) => una.idDelDebito === idDelDebito);
    if (fila?.estado === "cancelando") await cambiarEstadoDelDebito(req, suscripcionId, idDelDebito, "cancelado", deps.reloj.ahora());
    return "cancelado" as const;
  });
}
