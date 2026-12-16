import { ValidationError } from "payload";
import type { PayloadRequest, Where } from "payload";

/**
 * Lo que comparten las reglas de las personas (`reglasDePersonas.ts`) y las de los dueños y lo
 * pendiente de cada operación (`reglasDeDuenos.ts`): el documento con el cambio encima y las consultas
 * que cuentan personas y leen clientas, sin reglas de acceso y dentro de la transacción de `req`.
 */

type Registro = Record<string, unknown>;

/** La persona que quedaría: lo guardado con lo que trae el cambio encima. Lo que no viene, no cambia. */
export function conElCambio(antes: Registro, data: Registro): Registro {
  const resultado: Registro = { ...antes };
  for (const [campo, valor] of Object.entries(data)) {
    if (valor !== undefined) resultado[campo] = valor;
  }
  return resultado;
}

/** Una clienta guardada; `undefined` si no existe (la validación del campo `clientas` rechaza ese id después, con 400). */
export async function clientaGuardada(
  req: PayloadRequest,
  id: number,
): Promise<{ nombre: string; maximoDePersonas: number } | undefined> {
  const { docs } = await req.payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ? { nombre: docs[0].nombre, maximoDePersonas: docs[0].maximoDePersonas } : undefined;
}

/** Cuántas personas cumplen todo eso, sin reglas de acceso y dentro de la transacción de `req`. */
export async function cuantasPersonas(req: PayloadRequest, condiciones: Where[], sinContar?: number): Promise<number> {
  const todas = sinContar === undefined ? condiciones : [...condiciones, { id: { not_equals: sinContar } }];
  const { totalDocs } = await req.payload.count({
    collection: "usuarios",
    where: { and: todas },
    overrideAccess: true,
    req,
  });
  return totalDocs;
}

export function errorDeCampo(req: PayloadRequest, campo: string, mensaje: string): ValidationError {
  return new ValidationError({ errors: [{ message: mensaje, path: campo }], req }, req.t);
}

function mensajeDelTope(nombre: string, maximo: number): string {
  return maximo === 1
    ? `El cliente ${nombre} ya tiene la persona que incluye su plan.`
    : `El cliente ${nombre} ya tiene las ${maximo} personas que incluye su plan.`;
}

/**
 * La primera de esas clientas que pasaría su `maximoDePersonas`: las personas de tipo clienta que la
 * tienen (sin contar a `sinContar`) más `suma`. Una clienta que no existe no cuenta.
 */
export async function pasaElTope(
  req: PayloadRequest,
  clientas: readonly number[],
  sinContar: number | undefined,
  suma: number,
): Promise<ValidationError | null> {
  for (const id of clientas) {
    const clienta = await clientaGuardada(req, id);
    if (!clienta) continue;
    const personas = await cuantasPersonas(req, [{ tipo: { equals: "clienta" } }, { clientas: { in: [id] } }], sinContar);
    if (personas + suma > clienta.maximoDePersonas) {
      return errorDeCampo(req, "clientas", mensajeDelTope(clienta.nombre, clienta.maximoDePersonas));
    }
  }
  return null;
}
