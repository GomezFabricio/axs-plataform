import type { Payload, PayloadRequest } from "payload";
import { anotarCambioDeCredencial } from "../../collections/cobros/registrarParametros";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { quienOpera } from "../../collections/registroDeCambios";
import { SLUG_DE_LAS_CREDENCIALES } from "../../globals/CredencialesDeMercadoPago";
import type { CredencialesDeMercadoPago } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { ReglaIncumplida } from "../../permisos/errores";
import { TIEMPO_DE_ESPERA_MS, URL_BASE_DE_MERCADO_PAGO } from "../adaptadores/mercadoPago/cliente";
import type { Reloj } from "../puertos";
import { conCandado } from "../servicios/candado";
import { MENSAJE_SIN_CLAVE_DE_CIFRADO, claveDeCifrado, cifrar, descifrar } from "./cifrado";

/**
 * Las credenciales de la cuenta de Mercado Pago de Axs desde el panel (D92): leer las vigentes, guardarlas y borrarlas. Es lo único que
 * lee o escribe el global `credenciales-de-mercado-pago`, como actor de sistema; nada de este módulo devuelve un valor ni un cifrado a
 * quien lo llama desde una petición, ni lo escribe en un log o en un error.
 *
 * - **Guardar** (`guardarCredencial`): exige `cobros.configurarCredenciales`; sin la clave de cifrado del entorno se niega (regla 1); el
 *   token se prueba antes con `GET /users/me` de Mercado Pago, **fuera de toda transacción**, con el `fetch` que recibe (regla 6); la
 *   clave de los avisos no se puede probar y se guarda tal cual. Después, en una transacción con su candado, se escribe el cifrado y la
 *   entrada del registro de parámetros (regla 5), que se confirman o se deshacen juntos.
 * - **Leer** (`credencialesVigentes`): con las dos credenciales en la base, mandan esas; si no, el entorno (regla 7). Si están las dos y
 *   no se pueden descifrar (sin la clave, o con otra): en producción, un error sin el valor; fuera de producción, una línea en el log y el
 *   entorno (regla 8).
 */

export const CREDENCIALES = ["accessToken", "secretoDeAvisos"] as const;
export type Credencial = (typeof CREDENCIALES)[number];

export const MENSAJE_TOKEN_NO_ACEPTADO = "Mercado Pago no aceptó el token: revisá que esté completo y que sea de la cuenta de Axs.";
export const MENSAJE_DE_UNA_CREDENCIAL_INCOMPLETA = "Pegá la credencial completa, sin espacios: tiene que tener al menos 12 caracteres.";
export const MENSAJE_DE_CREDENCIALES_ILEGIBLES =
  "Hay credenciales de Mercado Pago guardadas que no se pueden descifrar: revisá CLAVE_DE_CIFRADO_DE_CREDENCIALES en el entorno del servidor.";
export const MENSAJE_SIN_NADA_QUE_BORRAR = "Esa credencial no está guardada.";

/**
 * La marca de `CredencialesIlegibles`, la misma en todas las copias de este módulo (D86): una ruta de Next y un comando cargan copias
 * distintas, y `instanceof` no las reconoce entre sí.
 */
const MARCA_DE_CREDENCIALES_ILEGIBLES = Symbol.for("axs.cobros.credencialesIlegibles");

/**
 * Hay credenciales guardadas y la clave de cifrado del entorno no las descifra (falta o es otra), en producción (D92, regla 8). Su
 * nombre dice qué pasó porque los catchers del servidor anotan solo `error.name` (la ruta de avisos, `atender.ts`, los comandos). Ni el
 * nombre ni el mensaje llevan un valor ni la clave.
 */
export class CredencialesIlegibles extends Error {
  readonly [MARCA_DE_CREDENCIALES_ILEGIBLES] = true as const;

  constructor() {
    super(MENSAJE_DE_CREDENCIALES_ILEGIBLES);
    this.name = "CredencialesIlegibles";
  }
}

/** Es un `CredencialesIlegibles` de cualquier copia de este módulo. */
export function sonCredencialesIlegibles(error: unknown): error is CredencialesIlegibles {
  return typeof error === "object" && error !== null && (error as Record<symbol, unknown>)[MARCA_DE_CREDENCIALES_ILEGIBLES] === true;
}

/** Lo más corto que se acepta: con menos, los cuatro caracteres que muestra el panel dirían casi todo el valor. */
export const LARGO_MINIMO_DE_UNA_CREDENCIAL = 12;
export const LARGO_MAXIMO_DE_UNA_CREDENCIAL = 512;
/** El token de prueba de Mercado Pago empieza así; el de producción, con `APP_USR-`. */
export const PREFIJO_DEL_TOKEN_DE_PRUEBA = "TEST-";

/** El candado de los cambios de credenciales: dos guardados a la vez no se pisan la terminación de antes en el registro. */
const CLAVE_DEL_CANDADO = "credenciales:mercadoPago";

export type EntornoDeLasCredenciales = Readonly<Record<string, string | undefined>>;

/** Lo que guardar y borrar necesitan de afuera: el `fetch` de la prueba del token, el entorno (la clave de cifrado) y el reloj. */
export interface DependenciasDeLasCredenciales {
  fetch: typeof fetch;
  entorno: EntornoDeLasCredenciales;
  reloj: Reloj;
}

/** Con qué se arma el proveedor: las dos de la base, o el entorno como hasta ahora. */
export type CredencialesVigentes = { origen: "base"; accessToken: string; secretoDeAvisos: string } | { origen: "entorno" };

/** Lo que alcanza de un logger para la línea de la regla 8 (`payload.logger` lo cumple). */
interface RegistroDeLasCredenciales {
  warn(objeto: object, mensaje: string): void;
}

/** El global tal como está guardado, con los cifrados: solo para este módulo. */
async function guardadas(payload: Payload, req?: PayloadRequest): Promise<CredencialesDeMercadoPago> {
  return payload.findGlobal({
    slug: SLUG_DE_LAS_CREDENCIALES,
    overrideAccess: true,
    showHiddenFields: true,
    depth: 0,
    ...(req === undefined ? {} : { req }),
  });
}

function cifradoDe(guardada: CredencialesDeMercadoPago, credencial: Credencial): string | null {
  const cifrado = guardada[credencial]?.cifrado;
  return typeof cifrado === "string" && cifrado !== "" ? cifrado : null;
}

/**
 * Las credenciales con que se arma el proveedor (reglas 7 y 8). Se leen en cada llamada: un cambio rige desde la siguiente, en este
 * proceso y en cualquier otro (los comandos `cobros:avanzar` y `cobros:conciliar` leen las mismas).
 */
export async function credencialesVigentes(
  payload: Payload,
  entorno: EntornoDeLasCredenciales,
  registro: RegistroDeLasCredenciales = payload.logger,
): Promise<CredencialesVigentes> {
  const guardada = await guardadas(payload);
  const token = cifradoDe(guardada, "accessToken");
  const secreto = cifradoDe(guardada, "secretoDeAvisos");
  if (token === null || secreto === null) return { origen: "entorno" };
  const clave = claveDeCifrado(entorno);
  try {
    if (clave === null) throw new Error("sin clave");
    return { origen: "base", accessToken: descifrar(token, clave, "accessToken"), secretoDeAvisos: descifrar(secreto, clave, "secretoDeAvisos") };
  } catch {
    if (entorno["NODE_ENV"] === "production") throw new CredencialesIlegibles();
    registro.warn(
      { motivo: clave === null ? "falta la clave de cifrado" : "la clave de cifrado no las descifra" },
      "Hay credenciales de Mercado Pago guardadas que no se pueden descifrar: se siguen usando las del entorno.",
    );
    return { origen: "entorno" };
  }
}

/**
 * Todo valor que ningún log puede llevar (regla 9): el token y la clave de los avisos del entorno y los guardados en la base que se
 * puedan descifrar. Nunca lanza: si la base o el descifrado fallan, quedan los del entorno.
 */
export async function secretosVigentes(payload: Payload, entorno: EntornoDeLasCredenciales): Promise<string[]> {
  const secretos = [entorno["MP_ACCESS_TOKEN"] ?? "", entorno["MP_SECRETO_DE_AVISOS"] ?? ""];
  try {
    const guardada = await guardadas(payload);
    const clave = claveDeCifrado(entorno);
    if (clave !== null) {
      for (const credencial of CREDENCIALES) {
        const cifrado = cifradoDe(guardada, credencial);
        if (cifrado === null) continue;
        try {
          secretos.push(descifrar(cifrado, clave, credencial));
        } catch {
          // Una que no se descifra no la usa nadie: no hay valor que tapar.
        }
      }
    }
  } catch {
    // Sin la base, los del entorno.
  }
  return secretos.filter((secreto) => secreto.trim() !== "");
}

/**
 * Prueba el token contra Mercado Pago (regla 6): `GET /users/me` con `Authorization: Bearer <token>`, con el tiempo de espera del
 * adaptador. Vale solo un 200 que trae el id de la cuenta; devuelve ese id (no es un secreto), o `null` con cualquier otro estado, sin id,
 * un corte o un tiempo agotado. Del cuerpo solo se mira el id. No anota nada: ni el token ni la respuesta.
 */
export async function cuentaDelToken(token: string, pedir: typeof fetch): Promise<string | null> {
  try {
    const respuesta = await pedir(`${URL_BASE_DE_MERCADO_PAGO}/users/me`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIEMPO_DE_ESPERA_MS),
    });
    if (respuesta.status !== 200) {
      await respuesta.body?.cancel().catch(() => undefined);
      return null;
    }
    const cuerpo: unknown = await respuesta.json();
    const id = typeof cuerpo === "object" && cuerpo !== null ? (cuerpo as { id?: unknown }).id : undefined;
    if (typeof id === "number" && Number.isSafeInteger(id) && id > 0) return String(id);
    if (typeof id === "string" && /^\d{1,16}$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0) return String(Number(id));
    return null;
  } catch {
    return null;
  }
}

/** El token vale para Mercado Pago (regla 6): `cuentaDelToken` dio una cuenta. */
export async function probarToken(token: string, pedir: typeof fetch): Promise<boolean> {
  return (await cuentaDelToken(token, pedir)) !== null;
}

/** Los últimos cuatro caracteres, como los muestra el panel y los anota el registro. */
export function terminacionDe(valor: string): string {
  return valor.slice(-4);
}

function anotada(terminacion: string | null | undefined): string | null {
  return typeof terminacion === "string" && terminacion !== "" ? `…${terminacion}` : null;
}

/**
 * La marca de `CambioDeCuentaSinConfirmar`, la misma en todas las copias de este módulo (D86): la ruta del panel la reconoce para contestar
 * 409 en vez de 400.
 */
const MARCA_DEL_CAMBIO_DE_CUENTA = Symbol.for("axs.cobros.cambioDeCuentaSinConfirmar");

/**
 * El aviso antes de cambiar de cuenta (D95, regla 11): los débitos automáticos activos quedan en la cuenta de antes, siguen cobrando ahí,
 * sus avisos ya no pasan la firma y su cancelación sale con el token nuevo.
 */
export function mensajeDelCambioDeCuenta(debitos: number): string {
  const cuantos =
    debitos === 1
      ? "Hay 1 débito automático activo: ese cliente va a tener que volver a autorizar el débito con la cuenta nueva."
      : `Hay ${debitos} débitos automáticos activos: esos clientes van a tener que volver a autorizar el débito con la cuenta nueva.`;
  return `Esta cuenta de Mercado Pago es distinta de la que se usa ahora. ${cuantos} ¿Guardar igual?`;
}

/** El aviso cuando no se pudo saber qué cuenta se usa (la prueba del token falló o el guardado no se puede leer) y hay débitos (D96). */
export function mensajeDeCuentaDesconocida(debitos: number): string {
  const cuantos =
    debitos === 1
      ? "Hay 1 débito automático activo: si la cuenta nueva es otra, ese cliente va a tener que volver a autorizar el débito."
      : `Hay ${debitos} débitos automáticos activos: si la cuenta nueva es otra, esos clientes van a tener que volver a autorizar el débito.`;
  return `No pudimos comprobar qué cuenta de Mercado Pago se usa ahora. ${cuantos} ¿Guardar igual?`;
}

/** Borrar el juego en uso sin Mercado Pago en el entorno, fuera de producción: los cobros pasarían al proveedor de prueba (D96). */
export const MENSAJE_DEL_BORRADO_SIN_RESPALDO =
  "El servidor no tiene otras credenciales de Mercado Pago: si las borrás, los cobros van a usar el proveedor de prueba. ¿Borrar igual?";

/** Lo mismo en producción: no se borra, ni confirmado (D96). */
export const MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION =
  "No se pueden borrar: el servidor no tiene otras credenciales de Mercado Pago y los cobros dejarían de funcionar. Cargá las nuevas antes.";

/**
 * No se hizo nada y el panel tiene que preguntar antes (D95, D96): otra cuenta con débitos activos, una cuenta que no se pudo comprobar con
 * débitos activos, o un borrado que deja sin Mercado Pago. Es una regla (400) con marca; la ruta del panel contesta 409.
 */
export class CambioDeCuentaSinConfirmar extends ReglaIncumplida {
  readonly [MARCA_DEL_CAMBIO_DE_CUENTA] = true as const;

  constructor(mensaje: string) {
    super(mensaje);
    this.name = "CambioDeCuentaSinConfirmar";
  }
}

/** Es un `CambioDeCuentaSinConfirmar` de cualquier copia de este módulo. */
export function esCambioDeCuentaSinConfirmar(error: unknown): error is CambioDeCuentaSinConfirmar {
  return typeof error === "object" && error !== null && (error as Record<symbol, unknown>)[MARCA_DEL_CAMBIO_DE_CUENTA] === true;
}

/**
 * Lo que decide qué cuenta usa el proveedor: si están guardados el token y la clave de los avisos, y del token, su cifrado y su cuenta.
 * Con los dos, manda el token guardado (regla 7); si no, el entorno.
 */
interface JuegoGuardado {
  token: { cifrado: string | null; cuenta: string | null };
  conSecreto: boolean;
}

function juegoDe(guardada: CredencialesDeMercadoPago): JuegoGuardado {
  const cuenta = guardada.accessToken?.cuenta;
  return {
    token: { cifrado: cifradoDe(guardada, "accessToken"), cuenta: typeof cuenta === "string" && cuenta !== "" ? cuenta : null },
    conSecreto: cifradoDe(guardada, "secretoDeAvisos") !== null,
  };
}

/** De dónde sale el token que usa el proveedor con ese juego: el guardado (con su cifrado, para saber si cambia), el del entorno, o ninguno. */
type TokenQueUsa = { origen: "base"; cifrado: string; cuenta: string | null } | { origen: "entorno" } | { origen: "ninguno" };

function entornoConMercadoPago(entorno: EntornoDeLasCredenciales): boolean {
  return (
    entorno["PROVEEDOR_DE_PAGOS"] === "mercadoPago" &&
    (entorno["MP_ACCESS_TOKEN"]?.trim() ?? "") !== "" &&
    (entorno["MP_SECRETO_DE_AVISOS"]?.trim() ?? "") !== ""
  );
}

function tokenQueUsa(juego: JuegoGuardado, entorno: EntornoDeLasCredenciales): TokenQueUsa {
  if (juego.token.cifrado !== null && juego.conSecreto) return { origen: "base", cifrado: juego.token.cifrado, cuenta: juego.token.cuenta };
  return entornoConMercadoPago(entorno) ? { origen: "entorno" } : { origen: "ninguno" };
}

function mismoToken(a: TokenQueUsa, b: TokenQueUsa): boolean {
  if (a.origen !== b.origen) return false;
  return a.origen !== "base" || (b.origen === "base" && a.cifrado === b.cifrado);
}

/** La cuenta de un token en uso: un id, `desconocida` (hay token pero su prueba falló o no se puede leer) o `ninguna` (no hay token). */
type CuentaQueUsa = { cuenta: string } | "desconocida" | "ninguna";

/**
 * La cuenta del token que usa el proveedor (D95): del guardado, su id de al lado (uno de antes de D95 sin id se descifra y se prueba); del
 * entorno, la prueba de su token, una sola vez por pedido. Nunca abre una transacción.
 */
function resolvedorDeCuentas(deps: DependenciasDeLasCredenciales): (token: TokenQueUsa) => Promise<CuentaQueUsa> {
  let delEntorno: Promise<string | null> | null = null;
  return async (token) => {
    if (token.origen === "ninguno") return "ninguna";
    let id: string | null;
    if (token.origen === "entorno") {
      id = await (delEntorno ??= cuentaDelToken(deps.entorno["MP_ACCESS_TOKEN"]?.trim() ?? "", deps.fetch));
    } else if (token.cuenta !== null) {
      id = token.cuenta;
    } else {
      const clave = claveDeCifrado(deps.entorno);
      try {
        id = clave === null ? null : await cuentaDelToken(descifrar(token.cifrado, clave, "accessToken"), deps.fetch);
      } catch {
        id = null;
      }
    }
    return id === null ? "desconocida" : { cuenta: id };
  };
}

/** Lo que el registro anota de una cuenta: su id como número, `desconocida` o nada. */
function cuentaAnotada(cuenta: CuentaQueUsa): number | string | null {
  if (cuenta === "ninguna") return null;
  return cuenta === "desconocida" ? "desconocida" : Number(cuenta.cuenta);
}

/** El cambio de cuenta que anota el registro. */
interface CambioDeCuenta {
  antes: number | string | null;
  despues: number | string | null;
}

/**
 * Compara el token que usa el proveedor hoy con el que usaría después del cambio (guardar o borrar una credencial), y si cambia, sus
 * cuentas (D95, D96). Sin `confirmado`, lanza `CambioDeCuentaSinConfirmar` y no se hace nada cuando:
 * - las dos cuentas se saben, son distintas y hay débitos atados a la de hoy;
 * - alguna no se pudo comprobar y hay débitos;
 * - el cambio deja sin Mercado Pago (borrar el juego en uso sin el entorno): fuera de producción pregunta siempre; en producción se niega,
 *   también confirmado.
 * Sin token hoy no hay con qué comparar. Devuelve el cambio para el registro, o `null` si no hay nada que anotar.
 */
async function exigirConfirmacionDelCambio(
  payload: Payload,
  despues: (antes: JuegoGuardado) => JuegoGuardado,
  deps: DependenciasDeLasCredenciales,
  confirmado: boolean,
): Promise<CambioDeCuenta | null> {
  const juegoDeHoy = juegoDe(await guardadas(payload));
  const deHoy = tokenQueUsa(juegoDeHoy, deps.entorno);
  const nuevo = tokenQueUsa(despues(juegoDeHoy), deps.entorno);
  if (deHoy.origen === "ninguno" || mismoToken(deHoy, nuevo)) return null;
  const cuentaDe = resolvedorDeCuentas(deps);
  const cuentaDeHoy = await cuentaDe(deHoy);

  if (nuevo.origen === "ninguno") {
    if (deps.entorno["NODE_ENV"] === "production") throw new ReglaIncumplida(MENSAJE_DEL_BORRADO_SIN_RESPALDO_EN_PRODUCCION);
    if (!confirmado) throw new CambioDeCuentaSinConfirmar(MENSAJE_DEL_BORRADO_SIN_RESPALDO);
    return { antes: cuentaAnotada(cuentaDeHoy), despues: null };
  }

  const cuentaNueva = await cuentaDe(nuevo);
  const seSaben = cuentaDeHoy !== "desconocida" && cuentaNueva !== "desconocida";
  if (seSaben && cuentaDeHoy !== "ninguna" && cuentaNueva !== "ninguna" && cuentaDeHoy.cuenta === cuentaNueva.cuenta) return null;
  const debitos = await debitosAutomaticosActivos(payload);
  if (seSaben) {
    if (debitos > 0 && !confirmado) throw new CambioDeCuentaSinConfirmar(mensajeDelCambioDeCuenta(debitos));
    return { antes: cuentaAnotada(cuentaDeHoy), despues: cuentaAnotada(cuentaNueva) };
  }
  if (debitos === 0) return null;
  if (!confirmado) throw new CambioDeCuentaSinConfirmar(mensajeDeCuentaDesconocida(debitos));
  return { antes: cuentaAnotada(cuentaDeHoy), despues: cuentaAnotada(cuentaNueva) };
}

/**
 * Los débitos automáticos que siguen atados a la cuenta de hoy (D95, D96): los `autorizado`, `pausado`, `pendiente` (un link que el cliente
 * todavía puede autorizar) y `cancelando` (su cancelación todavía no entró y se repite con el token de hoy), de suscripciones que no
 * terminaron. Cuenta clientes: una suscripción con varios cuenta una vez.
 */
export const ESTADOS_DE_UN_DEBITO_ATADO_A_LA_CUENTA = ["autorizado", "pausado", "pendiente", "cancelando"] as const;

export async function debitosAutomaticosActivos(payload: Payload): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: "suscripciones",
    where: {
      and: [{ "debitos.estado": { in: [...ESTADOS_DE_UN_DEBITO_ATADO_A_LA_CUENTA] } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }],
    },
    overrideAccess: true,
  });
  return totalDocs;
}

/** Lo que se escribe de una credencial: el documento entero de su grupo. */
type GrupoGuardado = NonNullable<CredencialesDeMercadoPago["accessToken"]>;

/** Los dos grupos tal como están, para escribir el documento entero: así reemplazar una nunca toca la otra. */
function comoEstan(guardada: CredencialesDeMercadoPago): Record<Credencial, GrupoGuardado> {
  const grupo = (credencial: Credencial): GrupoGuardado => {
    const actual = guardada[credencial] ?? {};
    return {
      cifrado: actual.cifrado ?? null,
      terminacion: actual.terminacion ?? null,
      ...(credencial === "accessToken"
        ? { esDePrueba: (actual as GrupoGuardado).esDePrueba ?? null, cuenta: (actual as GrupoGuardado).cuenta ?? null }
        : {}),
      cambiadoPor: actual.cambiadoPor ?? null,
      cambiadoEn: actual.cambiadoEn ?? null,
    };
  };
  return { accessToken: grupo("accessToken"), secretoDeAvisos: grupo("secretoDeAvisos") };
}

/**
 * Escribe `nuevo` para `credencial` y su entrada del registro en una transacción con su candado: se confirman o se deshacen juntas. Escribe
 * el actor de sistema; la entrada y `cambiadoPor` nombran a la persona de `persona`. Con `cambioDeCuenta`, una entrada más: la cuenta de
 * antes y la nueva (sus ids, nunca un secreto).
 */
async function escribir(
  persona: PayloadRequest,
  credencial: Credencial,
  nuevo: GrupoGuardado,
  despues: string | null,
  cambioDeCuenta: CambioDeCuenta | null = null,
): Promise<void> {
  const quien = await quienOpera(persona);
  await conCandado(persona.payload, CLAVE_DEL_CANDADO, async (delSistema) => {
    const antes = await guardadas(delSistema.payload, delSistema);
    const datos = { ...comoEstan(antes), [credencial]: { ...nuevo, cambiadoPor: quien.correo } };
    await delSistema.payload.updateGlobal({
      slug: SLUG_DE_LAS_CREDENCIALES,
      data: datos,
      overrideAccess: true,
      showHiddenFields: true,
      depth: 0,
      req: delSistema,
    });
    await anotarCambioDeCredencial(delSistema, quien, { campo: credencial, antes: anotada(antes[credencial]?.terminacion), despues });
    // Los ids van como número (son enteros seguros, `cuentaDelToken`; la columna JSON los guardaría así igual), o `desconocida`.
    if (cambioDeCuenta !== null) await anotarCambioDeCredencial(delSistema, quien, { campo: "cuenta", ...cambioDeCuenta });
  });
}

/**
 * Guarda una credencial desde el panel (reglas 1, 4, 5, 6 y 11): la persona de `req` tiene que tener `cobros.configurarCredenciales`. Las
 * dos se reemplazan por separado. Si guardarla cambia la cuenta que usa el proveedor (un token de otra cuenta, o la clave de los avisos que
 * completa un juego de otra cuenta que la del entorno) y hay débitos atados a la de hoy, no se guarda sin `confirmarCambioDeCuenta`: lanza
 * `CambioDeCuentaSinConfirmar` con el aviso. No devuelve nada: ni el valor ni el cifrado salen de acá.
 */
export async function guardarCredencial(
  req: PayloadRequest,
  pedido: { credencial: Credencial; valor: string; confirmarCambioDeCuenta?: boolean },
  deps: DependenciasDeLasCredenciales,
): Promise<void> {
  await exigir(req, "cobros.configurarCredenciales");
  const valor = pedido.valor.trim();
  if (valor.length < LARGO_MINIMO_DE_UNA_CREDENCIAL || valor.length > LARGO_MAXIMO_DE_UNA_CREDENCIAL || /\s/.test(valor)) {
    throw new ReglaIncumplida(MENSAJE_DE_UNA_CREDENCIAL_INCOMPLETA);
  }
  const clave = claveDeCifrado(deps.entorno);
  if (clave === null) throw new ReglaIncumplida(MENSAJE_SIN_CLAVE_DE_CIFRADO);

  // Todo esto antes de abrir ninguna transacción: son llamadas a Mercado Pago (D49).
  let cuenta: string | null = null;
  if (pedido.credencial === "accessToken") {
    cuenta = await cuentaDelToken(valor, deps.fetch);
    if (cuenta === null) throw new ReglaIncumplida(MENSAJE_TOKEN_NO_ACEPTADO);
  }
  const delToken = cuenta;
  // Después de guardar: el token nuevo con su cuenta, o la clave de los avisos puesta (que puede completar el juego).
  const cambioDeCuenta = await exigirConfirmacionDelCambio(
    req.payload,
    (hoy) => (pedido.credencial === "accessToken" ? { ...hoy, token: { cifrado: "nuevo", cuenta: delToken } } : { ...hoy, conSecreto: true }),
    deps,
    pedido.confirmarCambioDeCuenta === true,
  );

  const terminacion = terminacionDe(valor);
  const nuevo: GrupoGuardado = {
    cifrado: cifrar(valor, clave, pedido.credencial),
    terminacion,
    ...(pedido.credencial === "accessToken" ? { esDePrueba: valor.startsWith(PREFIJO_DEL_TOKEN_DE_PRUEBA), cuenta } : {}),
    cambiadoEn: deps.reloj.ahora().toISOString(),
  };
  await escribir(req, pedido.credencial, nuevo, anotada(terminacion), cambioDeCuenta);
}

/**
 * Borra una credencial guardada (con el mismo permiso): sin ella el CMS vuelve a las del entorno. Queda quién la borró y cuándo, en el
 * global y en el registro, con la terminación que tenía y el después vacío. Si eso cambia la cuenta que usa el proveedor (el juego guardado
 * era de otra cuenta que la del entorno) y hay débitos atados a la de hoy, pide la misma confirmación que guardar (D95).
 */
export async function borrarCredencial(
  req: PayloadRequest,
  credencial: Credencial,
  deps: DependenciasDeLasCredenciales,
  opciones: { confirmarCambioDeCuenta?: boolean } = {},
): Promise<void> {
  await exigir(req, "cobros.configurarCredenciales");
  if (cifradoDe(await guardadas(req.payload), credencial) === null) throw new ReglaIncumplida(MENSAJE_SIN_NADA_QUE_BORRAR);
  const cambioDeCuenta = await exigirConfirmacionDelCambio(
    req.payload,
    (hoy) => (credencial === "accessToken" ? { ...hoy, token: { cifrado: null, cuenta: null } } : { ...hoy, conSecreto: false }),
    deps,
    opciones.confirmarCambioDeCuenta === true,
  );
  const vacio: GrupoGuardado = {
    cifrado: null,
    terminacion: null,
    ...(credencial === "accessToken" ? { esDePrueba: null, cuenta: null } : {}),
    cambiadoEn: deps.reloj.ahora().toISOString(),
  };
  await escribir(req, credencial, vacio, null, cambioDeCuenta);
}

/** Lo que el panel muestra de una credencial: nunca el valor ni el cifrado. */
export interface EstadoDeUnaCredencial {
  configurada: boolean;
  terminacion: string | null;
  /** Solo del token: si empieza con `TEST-`. */
  esDePrueba: boolean | null;
  cambiadaPor: string | null;
  cambiadaEn: string | null;
}

export interface EstadoDeLasCredenciales {
  accessToken: EstadoDeUnaCredencial;
  secretoDeAvisos: EstadoDeUnaCredencial;
  /** Están las dos en la base: mandan esas. */
  completasEnLaBase: boolean;
  /** El entorno tiene `PROVEEDOR_DE_PAGOS=mercadoPago` y los dos secretos: sin las de la base, se usan esas. */
  enElEntorno: boolean;
  /** El servidor tiene `CLAVE_DE_CIFRADO_DE_CREDENCIALES`: sin ella no se puede guardar. */
  hayClaveDeCifrado: boolean;
  /**
   * Cada credencial guardada se descifra con la clave del entorno (sin ninguna guardada, también). Una clave con forma válida pero distinta
   * de la que se usó para guardarlas da `false`: en producción el proveedor lanza `CredencialesIlegibles` (regla 8).
   */
  legibles: boolean;
}

/** El estado para la vista «Cobros · Mercado Pago», armado como sistema y sin ningún cifrado. Quien lo pide ya pasó por `exigirVista`. */
export async function estadoDeLasCredenciales(payload: Payload, entorno: EntornoDeLasCredenciales): Promise<EstadoDeLasCredenciales> {
  const guardada = await guardadas(payload);
  const estado = (credencial: Credencial): EstadoDeUnaCredencial => {
    const grupo = guardada[credencial] ?? {};
    const configurada = cifradoDe(guardada, credencial) !== null;
    return {
      configurada,
      terminacion: configurada ? (grupo.terminacion ?? null) : null,
      esDePrueba: credencial === "accessToken" && configurada ? ((grupo as GrupoGuardado).esDePrueba ?? false) : null,
      cambiadaPor: grupo.cambiadoPor ?? null,
      cambiadaEn: grupo.cambiadoEn ?? null,
    };
  };
  const conTexto = (nombre: string): boolean => (entorno[nombre]?.trim() ?? "") !== "";
  const clave = claveDeCifrado(entorno);
  const legibles = CREDENCIALES.every((credencial) => {
    const cifrado = cifradoDe(guardada, credencial);
    if (cifrado === null) return true;
    if (clave === null) return false;
    try {
      descifrar(cifrado, clave, credencial);
      return true;
    } catch {
      return false;
    }
  });
  const accessToken = estado("accessToken");
  const secretoDeAvisos = estado("secretoDeAvisos");
  return {
    accessToken,
    secretoDeAvisos,
    completasEnLaBase: accessToken.configurada && secretoDeAvisos.configurada,
    enElEntorno: entorno["PROVEEDOR_DE_PAGOS"] === "mercadoPago" && conTexto("MP_ACCESS_TOKEN") && conTexto("MP_SECRETO_DE_AVISOS"),
    hayClaveDeCifrado: clave !== null,
    legibles,
  };
}
