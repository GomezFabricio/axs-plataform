import type { PayloadRequest } from "payload";

/**
 * El molde del sitio que se está creando, para las reglas de los productos que nacen con él (diseño del molde de comercios, 5.4).
 *
 * Las reglas de `productos` que dependen del molde (la marca, la etiqueta de cada opción, el género y la familia, los datos de perfume)
 * leen el molde del sitio del cliente **de la base**, nunca de lo que llega. Pero los productos de ejemplo de la plantilla se crean
 * antes de que se guarde el sitio, en su misma transacción (`ponerLosProductosDeEjemplo`): para esa base el cliente todavía no tiene
 * sitio y sus productos se juzgarían como los de perfumes. El hook de la plantilla, que ya conoce el molde del sitio que va a guardar,
 * se lo anota a la petición mientras los crea y lo saca al terminar. Vive en `req.context`, que solo llena el código del servidor: un
 * pedido HTTP no puede escribirlo. Cuenta únicamente para ese cliente y mientras dura la creación de los productos.
 */

const CLAVE = "moldeDelSitioQueNace";

interface MoldeQueNace {
  clienta: number;
  molde: unknown;
}

function esMoldeQueNace(valor: unknown): valor is MoldeQueNace {
  return typeof valor === "object" && valor !== null && typeof (valor as MoldeQueNace).clienta === "number" && "molde" in valor;
}

/** El molde anotado para ese cliente, o `undefined` si no hay ninguno anotado para él (entonces el molde sale de la base). */
export function moldeDelSitioQueNace(req: PayloadRequest, clienta: number): { molde: unknown } | undefined {
  const anotado: unknown = req.context?.[CLAVE];
  return esMoldeQueNace(anotado) && anotado.clienta === clienta ? { molde: anotado.molde } : undefined;
}

/** Corre `accion` con el molde del sitio que nace anotado en la petición, y lo saca al terminar, también si falla. */
export async function conElMoldeDelSitioQueNace<T>(req: PayloadRequest, clienta: number, molde: unknown, accion: () => Promise<T>): Promise<T> {
  const anterior = req.context;
  req.context = { ...anterior, [CLAVE]: { clienta, molde } satisfies MoldeQueNace };
  try {
    return await accion();
  } finally {
    // `create` reemplaza el objeto del contexto por una copia: se saca la clave de la que haya quedado, sin tocar lo demás.
    const { [CLAVE]: _anotado, ...resto } = (req.context ?? {}) as Record<string, unknown>;
    req.context = resto;
  }
}
