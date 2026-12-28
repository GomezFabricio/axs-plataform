import { number } from "payload/shared";
import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, Field, NumberFieldValidation, Option } from "payload";
import { esActorDeSistema } from "../../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";

/**
 * Las reglas que comparten las colecciones del libro de cobros (diseño de suscripciones y cobros, sección 6): `suscripciones`,
 * `cobros`, `avisos-de-pago`, `revisiones-de-cobros`, `avisos-enviados` y `sucesos-pendientes`. Las tres barreras de un libro
 * (no se edita lo que ya se escribió, no se borra, solo lo escribe el sistema) están en `registroDeCambios.ts`; acá están las que
 * piden estas colecciones además: que el sistema sea el único que cambia una fila, que el historial solo crezca y que ciertos
 * campos no se muevan nunca.
 *
 * Todas son hooks de colección y no accesos de campo, porque el acceso de campo no corre con `overrideAccess: true`: una regla
 * que importa se juzga también acá, contra lo guardado (`originalDoc`) y no contra qué claves trae el pedido.
 */

/**
 * Crear o cambiar una fila lo hace solo el actor de sistema, reconocido por referencia. El acceso de la colección ya cierra el REST;
 * con `overrideAccess` el acceso no corre, y sin este hook cualquier persona con la API local escribiría un cobro.
 */
export function soloElSistemaCambia(mensaje: string): CollectionBeforeChangeHook {
  return ({ data, operation, req }) => {
    if ((operation === "create" || operation === "update") && !esActorDeSistema(req.user)) throw new PermisoDenegado(mensaje);
    return data;
  };
}

/** Una fila que no se borra, tampoco con `overrideAccess` ni por el sistema. */
export function noSeBorra(mensaje: string): CollectionBeforeDeleteHook {
  return () => {
    throw new PermisoDenegado(mensaje);
  };
}

export const MENSAJE_DEL_HISTORIAL = "El historial solo se agrega: no se quita ni se cambia una entrada.";

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Un valor tal como se compara: la falta de valor y el texto vacío son lo mismo, y una fecha es su instante. */
function comparable(valor: unknown): unknown {
  if (valor === undefined || valor === null || valor === "") return null;
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}T/.test(valor)) {
    const instante = Date.parse(valor);
    return Number.isNaN(instante) ? valor : instante;
  }
  if (valor instanceof Date) return valor.getTime();
  return valor;
}

/** ¿Es la misma entrada del historial? Compara los campos que dice `campos`, no el `id` que Payload le pone a cada fila. */
function mismaEntrada(a: unknown, b: unknown, campos: readonly string[]): boolean {
  if (!esRegistro(a) || !esRegistro(b)) return false;
  return campos.every((campo) => comparable(a[campo]) === comparable(b[campo]));
}

/**
 * El historial solo crece (secciones 6 y 7): lo que llega tiene que empezar por las entradas guardadas, iguales y en su orden. Se
 * juzga contra `originalDoc`, que `select` no recorta. Un cambio que no menciona el historial no lo toca y pasa.
 */
export function elHistorialSoloCrece(campos: readonly string[]): CollectionBeforeChangeHook {
  return ({ data, operation, originalDoc }) => {
    if (operation !== "update" || data["historial"] === undefined) return data;
    const guardado = esRegistro(originalDoc) && Array.isArray(originalDoc["historial"]) ? (originalDoc["historial"] as unknown[]) : [];
    const nuevo = data["historial"];
    if (!Array.isArray(nuevo) || nuevo.length < guardado.length || guardado.some((entrada, i) => !mismaEntrada(entrada, nuevo[i], campos))) {
      throw new ReglaIncumplida(MENSAJE_DEL_HISTORIAL);
    }
    return data;
  };
}

/**
 * Campos que, una vez guardados, no cambian: la clienta y la referencia. Una fila de cobros que cambia de cliente es dinero que
 * cambia de dueño, y la referencia es lo que Mercado Pago devuelve para reconocerla. Se juzga contra lo guardado: pasar el mismo
 * valor no es un cambio.
 */
export function camposQueNoCambian(campos: readonly string[], mensaje: string): CollectionBeforeChangeHook {
  return ({ data, operation, originalDoc }) => {
    if (operation !== "update" || !esRegistro(originalDoc)) return data;
    for (const campo of campos) {
      if (data[campo] === undefined) continue;
      const nuevo = idDeRelacion(data[campo]) ?? data[campo];
      const guardado = idDeRelacion(originalDoc[campo]) ?? originalDoc[campo];
      if (nuevo !== guardado) throw new ReglaIncumplida(mensaje);
    }
    return data;
  };
}

const MENSAJE_DE_PESOS = "Un monto va en pesos enteros, sin centavos.";

/** Un monto en pesos: un entero desde 0 (una cortesía no cobra). El mensaje va antes que el de Payload, que responde en inglés. */
export const validarPesosEnteros: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && (!Number.isInteger(valor) || valor < 0)) return MENSAJE_DE_PESOS;
  return number(valor, opciones);
};

/**
 * Cierra cada campo de primer nivel a toda persona, en alta y en edición: lo escribe el sistema con `overrideAccess`, que no corre el
 * acceso de campo. Es la segunda barrera de una colección cuyo acceso ya cierra `create` y `update`.
 */
export function camposQueNingunaPersonaEscribe(campos: Field[]): Field[] {
  return campos.map(
    (campo) => ({ ...campo, access: { ...("access" in campo ? campo.access : {}), create: () => false, update: () => false } }) as Field,
  );
}

/** Las opciones de un `select` a partir de sus valores, con la etiqueta de cada uno (el valor, si falta). */
export const opcionesDe = (valores: readonly string[], etiquetas: Record<string, string> = {}): Option[] =>
  valores.map((value) => ({ value, label: etiquetas[value] ?? value }));
