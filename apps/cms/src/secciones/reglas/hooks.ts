import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook, Field, PayloadRequest } from "payload";
import { idDeRelacion } from "../../permisos/persona";
import { BLOQUES } from "../bloques";
import { efectoDeLaOperacion } from "../publicacion";
import { incumplimientosDeCadaGuardado, moldeDe, type Incumplimiento } from "./cadaGuardado";
import { incumplimientosDeForma } from "./forma";
// REGLA TRANSITORIA (D78): este import, que carga `adaptadorViejo` (y con él `@axs/secciones/paletas`) solo por el
// slug, se va con la regla en la tarea 13.
import { SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO } from "../contrato/adaptadorViejo";
import { incumplimientosDelSitioViejo, incumplimientosDePublicacion } from "./publicacion";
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
  const incumplimientos = incumplimientosDeCadaGuardado(documentoResultante(data, originalDoc), collection.fields, BLOQUES);
  if (incumplimientos.length > 0) throw rechazar(req, incumplimientos);
  return data;
};

/** ¿El cliente del documento es el que sirve `/api/sitios/sabrina`? Solo se pregunta al publicar. Se quita en la tarea 13. */
async function esElSitioQueSirveElContratoViejo(req: PayloadRequest, datos: Record<string, unknown>): Promise<boolean> {
  const id = idDeRelacion(datos["clienta"]);
  if (id === undefined) return false;
  const { docs } = await req.payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0]?.slug === SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO;
}

/**
 * Las reglas de publicación (2 a 6 y 10 de la sección 6 del diseño, las acciones hacia una sección y el botón
 * del pack): corren solo cuando la operación publica. Lo decide el efecto que anotó `anotarEfecto` y no el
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
  const incumplimientos = incumplimientosDePublicacion(datos, molde);
  // REGLA TRANSITORIA, SE QUITA EN LA TAREA 13: el sitio que todavía lee el contrato de hoy.
  if (await esElSitioQueSirveElContratoViejo(req, datos)) incumplimientos.push(...incumplimientosDelSitioViejo(datos, molde));
  if (incumplimientos.length > 0) throw rechazar(req, incumplimientos);
  return data;
};

type Biblioteca = "medios" | "videos";

/** El id más alto que guarda la base (`serial`, 4 bytes). */
const ID_MAXIMO = 2_147_483_647;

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
    const id = idDeRelacion(registro ? registro["value"] : valor);
    // Solo un entero que cabe en la columna es un id posible: otro (1.5, un número enorme) no existe, y
    // preguntarle a la base por él rompe con un 500.
    referencias.push({ ruta, biblioteca, id: id !== undefined && Number.isInteger(id) && id > 0 && id <= ID_MAXIMO ? id : Number.NaN });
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
