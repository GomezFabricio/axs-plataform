import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, Field, PayloadRequest } from "payload";
import { idDeRelacion } from "../../permisos/persona";
import { BLOQUES } from "../bloques";
import { incumplimientosDeCadaGuardado, type Incumplimiento } from "./cadaGuardado";
import { recorrerCampos } from "./recorrer";

/**
 * Los hooks de `sitios` que protegen el dato en cada guardado, borradores incluidos. Payload no valida
 * los campos de un borrador (`fields/hooks/beforeChange/promise.js:121`), así que estas comprobaciones
 * no pueden vivir en el `validate` ni en el `filterOptions` de los campos. Valen para todos: también
 * para el actor de sistema y con `overrideAccess: true`.
 */

const MENSAJE_ARCHIVO_AJENO = "Ese archivo no es del cliente de este sitio.";

function rechazar(req: PayloadRequest, incumplimientos: Incumplimiento[]): ValidationError {
  return new ValidationError(
    { errors: incumplimientos.map(({ ruta, mensaje }) => ({ message: mensaje, path: ruta })), req },
    req.t,
  );
}

/**
 * El documento entero tal como quedaría: lo guardado con el cambio encima. Un `PATCH` trae solo lo que
 * cambia (el molde, por ejemplo, no viaja cuando se editan las secciones) y restaurar una versión trae
 * la versión: la regla se juzga siempre sobre el resultado, nunca sobre lo que llega.
 */
function documentoResultante(data: Record<string, unknown>, originalDoc: unknown): Record<string, unknown> {
  return { ...(typeof originalDoc === "object" && originalDoc !== null ? originalDoc : {}), ...data };
}

/** Reglas 1, 7, 8 y 9 de la sección 6 del diseño; lanza `ValidationError` con todos los incumplimientos. */
export const reglasDeCadaGuardado: CollectionBeforeChangeHook = ({ collection, data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const incumplimientos = incumplimientosDeCadaGuardado(documentoResultante(data, originalDoc), collection.fields, BLOQUES);
  if (incumplimientos.length > 0) throw rechazar(req, incumplimientos);
  return data;
};

type Biblioteca = "medios" | "videos";

const BIBLIOTECAS: readonly Biblioteca[] = ["medios", "videos"];

/** Un archivo que el documento usa, y el campo donde lo usa. Un valor que no es un id da `NaN`: no existe. */
interface Referencia {
  ruta: string;
  biblioteca: Biblioteca;
  id: number;
}

/**
 * Los archivos que usa el documento, leídos de la configuración (los campos `upload`) y no del nombre
 * del campo. Un campo de una sola biblioteca guarda el id; uno que admite varias guarda
 * `{ relationTo, value }`.
 */
function referenciasDe(datos: Record<string, unknown>, campos: Field[]): Referencia[] {
  const referencias: Referencia[] = [];
  for (const { ruta, campo, valor } of recorrerCampos(campos, BLOQUES, datos)) {
    if (campo.type !== "upload" || valor === null) continue;
    const deVarias = typeof campo.relationTo !== "string";
    const registro = deVarias && typeof valor === "object" ? (valor as Record<string, unknown>) : undefined;
    const biblioteca = BIBLIOTECAS.find((candidata) => candidata === (registro ? registro["relationTo"] : campo.relationTo));
    if (!biblioteca) continue;
    referencias.push({ ruta, biblioteca, id: idDeRelacion(registro ? registro["value"] : valor) ?? Number.NaN });
  }
  return referencias;
}

/** El cliente de cada archivo de la biblioteca que existe, por id. */
async function clientasDeLosArchivos(req: PayloadRequest, biblioteca: Biblioteca, ids: number[]): Promise<Map<number, number | undefined>> {
  if (ids.length === 0) return new Map();
  const { docs } = await req.payload.find({
    collection: biblioteca,
    where: { id: { in: ids } },
    depth: 0,
    limit: ids.length,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return new Map(docs.map((doc) => [doc.id, idDeRelacion(doc.clienta)]));
}

/**
 * Regla de archivos: las fotos y los videos de un sitio son del cliente del sitio. El `filterOptions` de
 * los campos lo pide al publicar, pero Payload no valida un borrador: sin esta regla, un borrador podría
 * apuntar a la foto de otro cliente y el panel de quien lo abra la mostraría. Un archivo que no existe y
 * uno de otro cliente se rechazan con el mismo mensaje: la respuesta no dice qué ids existen. Los
 * archivos se buscan con `overrideAccess: true` y la petición de la operación (misma transacción).
 */
export const archivosDeLaClientaDelSitio: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const datos = documentoResultante(data, originalDoc);
  const referencias = referenciasDe(datos, collection.fields);
  if (referencias.length === 0) return data;

  const clientaDelSitio = idDeRelacion(datos["clienta"]);
  const clientaDe = new Map<Biblioteca, Map<number, number | undefined>>();
  for (const biblioteca of BIBLIOTECAS) {
    const ids = [...new Set(referencias.filter((referencia) => referencia.biblioteca === biblioteca).map((referencia) => referencia.id))]
      .filter((id) => !Number.isNaN(id));
    clientaDe.set(biblioteca, await clientasDeLosArchivos(req, biblioteca, ids));
  }

  const ajenos = referencias.filter((referencia) => {
    const clienta = clientaDe.get(referencia.biblioteca)?.get(referencia.id);
    return clientaDelSitio === undefined || clienta === undefined || clienta !== clientaDelSitio;
  });
  if (ajenos.length > 0) {
    throw rechazar(req, ajenos.map((referencia) => ({ ruta: referencia.ruta, mensaje: MENSAJE_ARCHIVO_AJENO })));
  }
  return data;
};
