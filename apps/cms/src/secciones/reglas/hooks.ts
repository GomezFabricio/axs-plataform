import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook, PayloadRequest } from "payload";
import { idDeRelacion } from "../../permisos/persona";
import { BLOQUES } from "../bloques";
import { efectoDeLaOperacion } from "../publicacion";
import { incumplimientosDeCadaGuardado, moldeDe, type Incumplimiento } from "./cadaGuardado";
import { incumplimientosDeForma } from "./forma";
import { armarContextoDePublicacion } from "./contexto";
import { incumplimientosDePublicacion } from "./publicacion";
import { BIBLIOTECAS, MENSAJE_DEL_ARCHIVO_AJENO, productosQueNombra, referenciasDe, type Biblioteca } from "./referencias";

/**
 * Los hooks de `sitios` que protegen el dato en cada guardado, borradores incluidos. Payload no valida
 * los campos de un borrador (`fields/hooks/beforeChange/promise.js:121`), así que estas comprobaciones
 * no pueden vivir en el `validate` ni en el `filterOptions` de los campos. Valen para todos: también
 * para el actor de sistema y con `overrideAccess: true`.
 */

const MENSAJE_PRODUCTO_AJENO = "Ese producto no es del cliente de este sitio.";

function rechazar(req: PayloadRequest, incumplimientos: Incumplimiento[]): ValidationError {
  return new ValidationError(
    { errors: incumplimientos.map(({ ruta, mensaje }) => ({ message: mensaje, path: ruta })), req },
    req.t,
  );
}

/**
 * Rechaza lo que llega con otra forma que la de la configuración (un grupo `null`, una sección que no es un
 * objeto, un checkbox que no es verdadero o falso, una fecha que no es una fecha) con un 400 que nombra el
 * campo. Es un `beforeOperation` porque Payload se cae con un 500 en los hooks de los campos, que corren
 * antes que los de `beforeChange`. Corre en `create` y `update` para todos, también con `overrideAccess: true`
 * y para el actor de sistema; la respuesta depende solo de lo que se mandó, nunca de lo guardado, así que
 * antes del acceso no dice nada que la persona no sepa. `restoreVersion` no trae datos de una persona.
 */
export const rechazarDatosMalFormados: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== "create" && operation !== "update") return args;
  const { data } = args as { data?: unknown };
  const incumplimientos = incumplimientosDeForma(data, req.payload.collections["sitios"].config.fields, BLOQUES);
  if (incumplimientos.length > 0) throw rechazar(req, incumplimientos);
  return args;
};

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
  const original = typeof originalDoc === "object" && originalDoc !== null ? (originalDoc as Record<string, unknown>) : undefined;
  const incumplimientos = incumplimientosDeCadaGuardado(documentoResultante(data, originalDoc), collection.fields, BLOQUES, original);
  if (incumplimientos.length > 0) throw rechazar(req, incumplimientos);
  return data;
};

/**
 * Las reglas de publicación (2 a 6 y 10 de la sección 6 del diseño, los lugares del plan, las acciones hacia una
 * sección y el botón del pack): corren solo cuando la operación publica. Lo decide el efecto que anotó `anotarEfecto` y no el
 * `data`: restaurar como borrador una versión publicada trae `_status: "published"` y solo escribe un
 * borrador (DP10). Sin efecto anotado, corren: fallan cerradas. Valen para todos, también para el actor de
 * sistema y con `overrideAccess: true`.
 *
 * Sin un molde que exista no hay con qué comparar: lo rechaza Payload al publicar (`molde` es obligatorio y
 * su valor tiene que ser una de sus opciones), y la regla 1 de cada guardado ya rechaza toda sección.
 */
export const reglasDePublicacion: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const efecto = efectoDeLaOperacion(req);
  if (efecto !== undefined && efecto !== "publica") return data;
  const datos = documentoResultante(data, originalDoc);
  const molde = moldeDe(datos["molde"]);
  if (!molde) return data;
  const contexto = await armarContextoDePublicacion(req.payload, datos, req);
  const incumplimientos = incumplimientosDePublicacion(datos, molde, contexto);
  if (incumplimientos.length > 0) throw rechazar(req, incumplimientos);
  return data;
};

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
    throw rechazar(req, ajenos.map((referencia) => ({ ruta: referencia.ruta, mensaje: MENSAJE_DEL_ARCHIVO_AJENO, regla: "archivoAjeno" as const })));
  }
  return data;
};

/**
 * Regla de los productos (diseño del molde de perfumerías, sección 10): todo producto que nombra una sección (los destacados)
 * es del cliente del sitio, en cada guardado y para todos, borradores incluidos: Payload no valida un borrador y el
 * `filterOptions` del campo solo decide qué ofrece el panel. Uno que no existe, uno de otro cliente y algo que no es un id se
 * rechazan con el mismo mensaje: la respuesta no dice qué ids existen (como la regla de archivos). Los productos se buscan con
 * `overrideAccess: true` y la petición de la operación (misma transacción).
 */
export const productosDeLaClientaDelSitio: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const datos = documentoResultante(data, originalDoc);
  const referencias = productosQueNombra(datos, collection.fields);
  if (referencias.length === 0) return data;

  const clientaDelSitio = idDeRelacion(datos["clienta"]);
  const ids = [...new Set(referencias.map((referencia) => referencia.id))].filter((id) => !Number.isNaN(id));
  const { docs } =
    ids.length === 0
      ? { docs: [] }
      : await req.payload.find({
          collection: "productos",
          where: { id: { in: ids } },
          depth: 0,
          limit: ids.length,
          pagination: false,
          overrideAccess: true,
          req,
        });
  const clientaDe = new Map(docs.map((doc) => [doc.id, idDeRelacion(doc.clienta)]));

  const ajenas = new Set(
    referencias
      .filter((referencia) => clientaDelSitio === undefined || clientaDe.get(referencia.id) !== clientaDelSitio)
      .map((referencia) => referencia.ruta),
  );
  if (ajenas.size > 0) throw rechazar(req, [...ajenas].map((ruta) => ({ ruta, mensaje: MENSAJE_PRODUCTO_AJENO, regla: "productoAjeno" as const })));
  return data;
};
