import type { CollectionAfterChangeHook, CollectionBeforeOperationHook, GlobalAfterChangeHook, GlobalBeforeOperationHook, PayloadRequest } from "payload";
import { PermisoDenegado } from "../../permisos/errores";
import { diaDeCalendario } from "../../secciones/contrato/promocion";
import { quienOpera, sinPerderEntradas, type Quien } from "../registroDeCambios";
import type { ObjetoDelRegistroDeParametros } from "./CambiosDeParametros";

/**
 * Quién cambió qué parámetro o qué precio, y qué valor había (modelo de negocio, sección 10; diseño de suscripciones y cobros,
 * sección 6, D32). Los dos hooks de este archivo, el `afterChange` del global `parametros` y el de `listas-de-precios`, escriben
 * una entrada de `cambios-de-parametros` por cada campo que cambió, dentro de la transacción del cambio y con `db.create` y la
 * `req` de quien llama, como `registroDeCambios.ts`: un cambio no ocurre sin su entrada, ni una entrada sobrevive a un cambio
 * que se deshizo. Nunca con la API local anidada: un error dentro de `createOperation` hace `killTransaction` de la petición de
 * quien llama y le borra el `transactionID` (collections/operations/create.js:435), y lo que siga correría fuera de toda
 * transacción.
 *
 * Un global no tiene `afterOperation`: si una entrada no se puede escribir, el error sale del `afterChange` y Payload deshace la
 * operación (globals/operations/update.js:432). Una lista de precios sí lo tiene, y ahí hace falta `comprobarQueSeAnoto`: en una
 * edición en lote Payload junta el error de cada documento y confirma, y solo un error de `afterOperation` lo deshace.
 *
 * **Lo que se anota sale de la base, nunca del `doc` que recibe `afterChange`**, que lo da forma el `select` de quien llama. El
 * después se lee con `db.findGlobal` o `db.findOne` en la transacción; el antes es `previousDoc`, que `select` no recorta (y, en
 * un global sin fila todavía, ya trae los valores iniciales de cada campo).
 */

/** Los campos de una lista que se anotan: cada monto, el descuento anual, las cuotas del diseño y el día desde el que vale. */
const EXTRAS_DE_LA_LISTA = ["seccionAdicional", "seccionNueva", "cargaDeContenido", "dominio", "productoDeLujo"] as const;

export const CAMPOS_ANOTADOS_DE_UNA_LISTA: readonly string[] = [
  "vigenteDesde",
  "generico.mensual",
  "aMedida.mensual",
  "aMedida.diseno",
  "aMedida.cuotasDelDiseno",
  "descuentoAnual",
  ...EXTRAS_DE_LA_LISTA.map((extra) => `extras.${extra}.monto`),
];

/** Lo que Payload agrega a toda fila y no es un parámetro. */
const CAMPOS_DE_LA_FILA = new Set(["id", "createdAt", "updatedAt", "globalType"]);

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) && !(valor instanceof Date);
}

/** Un valor tal como se compara y se anota: un texto vacío o la falta de valor son lo mismo, `null`. */
function valorAnotado(valor: unknown): unknown {
  if (valor === undefined || valor === null || valor === "") return null;
  if (valor instanceof Date) return valor.toISOString();
  return valor;
}

/** Cada hoja de un documento con su camino separado por puntos (`cobros.diasDeGracia`), sin los campos de la fila. */
function aplanar(documento: unknown, camino = "", salida = new Map<string, unknown>()): Map<string, unknown> {
  if (!esRegistro(documento)) return salida;
  for (const [nombre, valor] of Object.entries(documento)) {
    if (camino === "" && CAMPOS_DE_LA_FILA.has(nombre)) continue;
    const completo = camino === "" ? nombre : `${camino}.${nombre}`;
    if (esRegistro(valor)) aplanar(valor, completo, salida);
    else salida.set(completo, valorAnotado(valor));
  }
  return salida;
}

/** Un valor de un camino de un documento: sirve para la lista, cuyos campos se piden por nombre. */
function valorDe(documento: unknown, camino: string): unknown {
  let actual: unknown = documento;
  for (const parte of camino.split(".")) {
    if (!esRegistro(actual)) return null;
    actual = actual[parte];
  }
  return valorAnotado(actual);
}

/** Los montos llegan de la base como número o como texto numérico, y la fecha como cadena: se comparan y se anotan iguales. */
function normalizarDeLaLista(camino: string, valor: unknown): unknown {
  if (valor === null) return null;
  if (camino === "vigenteDesde") {
    const fecha = new Date(String(valor));
    return Number.isNaN(fecha.getTime()) ? valor : fecha.toISOString();
  }
  return typeof valor === "string" && valor.trim() !== "" && Number.isFinite(Number(valor)) ? Number(valor) : valor;
}

interface Cambio {
  campo: string;
  antes: unknown;
  despues: unknown;
}

/**
 * Un cambio de parámetros o de una lista sin transacción no se hace, tampoco por el sistema: si la entrada no se pudiera escribir,
 * no habría nada que deshacer y el cambio quedaría guardado sin ella. Solo la API local lo pide (`disableTransaction`); por REST no
 * llega. Un global no tiene `afterOperation` donde apoyarse, así que la puerta se cierra antes de empezar.
 */
export const rechazarCambioDeParametrosSinTransaccion: GlobalBeforeOperationHook = ({ args, operation }) => {
  if (operation === "update" && (args as { disableTransaction?: unknown } | undefined)?.disableTransaction === true) {
    throw new PermisoDenegado("Un cambio de parámetros no se hace sin transacción.");
  }
};

/** Lo mismo para una lista sola: creada, o cambiada por id. Los lotes los juzga `rechazarLoteSinTransaccion`. */
export const rechazarCambioDeUnaListaSinTransaccion: CollectionBeforeOperationHook = ({ args, operation }) => {
  const { id, disableTransaction } = args as { id?: unknown; disableTransaction?: unknown };
  if (disableTransaction === true && (operation === "create" || (operation === "update" && id !== undefined))) {
    throw new PermisoDenegado("Un cambio de una lista de precios no se hace sin transacción.");
  }
};

/** Escribe una entrada con `db.create`, en la transacción de `req`, sin hooks de colección. */
async function escribirEntrada(
  req: PayloadRequest,
  quien: Quien,
  entrada: { objeto: ObjetoDelRegistroDeParametros; referencia: string | null } & Cambio,
): Promise<void> {
  const ahora = new Date().toISOString();
  await req.payload.db.create({
    collection: "cambios-de-parametros",
    data: {
      objeto: entrada.objeto,
      referencia: entrada.referencia,
      campo: entrada.campo,
      antes: entrada.antes ?? null,
      despues: entrada.despues ?? null,
      autor: quien.autor,
      porSistema: quien.porSistema,
      correoDelAutor: quien.correo,
      en: ahora,
      createdAt: ahora,
      updatedAt: ahora,
    },
    req,
    returning: false,
  });
}

/** Una entrada por campo que cambió, una tras otra: una petición hace una operación que cambia algo a la vez. */
async function anotarLosCambios(
  req: PayloadRequest,
  objeto: ObjetoDelRegistroDeParametros,
  referencia: string | null,
  cambios: Cambio[],
): Promise<void> {
  if (cambios.length === 0) return;
  // Quien opera se lee una vez por cambio: es el mismo para todas sus entradas.
  const quien = await quienOpera(req);
  for (const cambio of cambios) await escribirEntrada(req, quien, { objeto, referencia, ...cambio });
}

/**
 * La entrada de un cambio de una credencial de Mercado Pago de Axs (D92, regla 5): quién (`quien`, la persona que lo pidió, no el actor
 * de sistema que escribe), cuándo, qué credencial (`campo`) y la terminación de antes y la nueva, **nunca el valor**; o, con `campo`
 * `cuenta`, el id de la cuenta de Mercado Pago de antes y el de la nueva (D95), que no son secretos. Va con `db.create`
 * en la transacción de `req`, como las de los parámetros: el cambio no ocurre sin su entrada.
 */
export async function anotarCambioDeCredencial(
  req: PayloadRequest,
  quien: Quien,
  cambio: { campo: string; antes: string | number | null; despues: string | number | null },
): Promise<void> {
  await escribirEntrada(req, quien, { objeto: "credencialesDeMercadoPago", referencia: null, ...cambio });
}

/**
 * Dos valores de un parámetro son el mismo: iguales, o dos listas de textos con los mismos elementos en el mismo orden (los rubros
 * abiertos del alta, un `select` con `hasMany`). Sin lo segundo, guardar la misma lista dejaría una entrada cada vez: cada lectura
 * de la base arma una lista nueva y `!==` las ve distintas.
 */
function mismoValor(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((elemento, indice) => elemento === b[indice]);
}

/** Los campos de `despues` cuyo valor no es el de `antes`, en el orden de `despues`, más los que se quitaron. */
function cambiosEntre(antes: Map<string, unknown>, despues: Map<string, unknown>): Cambio[] {
  const cambios: Cambio[] = [];
  for (const [campo, valor] of despues) {
    const anterior = antes.get(campo) ?? null;
    if (!mismoValor(anterior, valor)) cambios.push({ campo, antes: anterior, despues: valor });
  }
  for (const [campo, valor] of antes) {
    if (!despues.has(campo) && valor !== null) cambios.push({ campo, antes: valor, despues: null });
  }
  return cambios;
}

/**
 * Después de guardar los parámetros: una entrada por campo que cambió, con el valor de antes (el inicial, si todavía no había
 * fila) y el que quedó guardado.
 */
export const registrarCambioDeParametros: GlobalAfterChangeHook = async ({ previousDoc, req }) => {
  const guardado = await req.payload.db.findGlobal({ slug: "parametros", req });
  await anotarLosCambios(req, "parametros", null, cambiosEntre(aplanar(previousDoc), aplanar(guardado)));
};

/**
 * Después de guardar una lista de precios: una entrada por cada monto, el descuento anual, las cuotas del diseño y el día de
 * vigencia que cambió. Una lista nueva deja una entrada por cada uno, con el antes vacío. Si una entrada no se pudo escribir, marca
 * la petición para que `comprobarQueSeAnoto` rechace la operación entera.
 */
export const registrarCambioDeUnaLista: CollectionAfterChangeHook = ({ doc, previousDoc, operation, req }) =>
  sinPerderEntradas(req, async () => {
    const guardada = await req.payload.db.findOne<Registro & { id: number }>({
      collection: "listas-de-precios",
      where: { id: { equals: (doc as { id: number }).id } },
      req,
    });
    const antes = operation === "create" ? {} : previousDoc;
    const cambios: Cambio[] = [];
    for (const campo of CAMPOS_ANOTADOS_DE_UNA_LISTA) {
      const anterior = normalizarDeLaLista(campo, valorDe(antes, campo));
      const posterior = normalizarDeLaLista(campo, valorDe(guardada, campo));
      if (anterior !== posterior) cambios.push({ campo, antes: anterior, despues: posterior });
    }
    const dia = typeof valorDe(guardada, "vigenteDesde") === "string" ? diaDeCalendario(String(valorDe(guardada, "vigenteDesde"))) : null;
    await anotarLosCambios(req, "listaDePrecios", dia, cambios);
    return doc;
  });
