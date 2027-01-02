import { APIError, ValidationError } from "payload";
import { relationship } from "payload/shared";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  CollectionConfig,
  FieldAccess,
  PayloadRequest,
  RelationshipField,
} from "payload";
import { clientaDelEspacio } from "../panel/filtroDelEspacio";
import { clientasDelAlcance, eligeClienta, puedeElegirClienta, regla } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";
import { estaActiva, filtroDeClientas } from "../permisos/motor";
import { resolverPersona } from "../permisos/persona";
import type { Persona } from "../permisos/tipos";
import { sitioUsaArchivo, type Biblioteca } from "../secciones/archivosEnUso";
import { BLOQUES } from "../secciones/bloques";

/**
 * Lo que comparten las bibliotecas de archivos de las clientas (`medios` y `videos`): a qué
 * clienta pertenece cada archivo y quién puede verlo y tocarlo. Las dos colecciones lo importan
 * de acá, así una regla de aislamiento no queda escrita dos veces.
 *
 * Modelo de permisos (ver D6 en docs/auditoria/cambios/2026-06-chore-hardening-cms-deploy/decisiones.md
 * y la regla 12 del diseño de perfiles y permisos):
 * - read: público sin sesión y para entregar el archivo (`/api/<coleccion>/file/<archivo>`, aun con
 *   sesión de otra clienta: lo piden los sitios y los navegadores). Con sesión, en el panel, solo
 *   los archivos de las clientas de la persona y con el permiso de ver.
 * - create/update/delete: el permiso de la acción (`subir`, `editar`, `borrar`) y, al editar y
 *   borrar, solo archivos de las clientas de la persona.
 * - campo `clienta`: la elige o la cambia quien trabaja para varias clientas o para todas, siempre
 *   dentro de su alcance. Quien trabaja para una sola no la elige: el archivo queda en la suya.
 */

const MENSAJE_FUERA_DEL_ALCANCE = "Ese cliente no está entre los asignados.";
const MENSAJE_CLIENTA_INEXISTENTE = "Ese cliente no existe.";

/**
 * Lo que dicen los hooks del cliente de un documento cuando nombran qué se guarda: los archivos de las bibliotecas y,
 * con las mismas reglas, los productos (`Productos.ts`).
 */
export interface MensajesDelCliente {
  /** Quien opera no tiene ningún cliente al que asignarle el documento. */
  sinCliente: string;
  /** Quien elige cliente no eligió ninguno. */
  faltaCliente: string;
}

const MENSAJES_DE_ARCHIVO: MensajesDelCliente = {
  sinCliente: "Esta persona no tiene un cliente al que subirle archivos.",
  faltaCliente: "Hay que elegir de qué cliente es este archivo.",
};

/** Las dos bibliotecas, que dan nombre a sus permisos (`fotos.ver`, `videos.subir`). */
export type RecursoDeArchivos = "fotos" | "videos";

/**
 * La lectura de un campo solo con sesión: la lectura pública de un archivo (la que entrega el sitio y el navegador) no
 * trae el dato. La usan `clienta` (la lectura pública no expone a qué clienta pertenece cada archivo) y la miniatura de
 * un video (hasta 60000 caracteres que ningún sitio usa).
 */
export const soloConSesion: FieldAccess = ({ req }) => Boolean(req.user);

export function accesoArchivosDeClienta(recurso: RecursoDeArchivos): NonNullable<CollectionConfig["access"]> {
  const ver = regla(`${recurso}.ver`, { campoClienta: "clienta" });
  return {
    // Sin sesión y al entregar el archivo: lectura pública. Con sesión, solo lo propio.
    read: (args) => (args.isReadingStaticFile || !args.req.user ? true : ver(args)),
    create: regla(`${recurso}.subir`),
    update: regla(`${recurso}.editar`, { campoClienta: "clienta" }),
    delete: regla(`${recurso}.borrar`, { campoClienta: "clienta" }),
  };
}

function errorDeCampo(req: PayloadRequest, campo: string, mensaje: string): ValidationError {
  return new ValidationError({ errors: [{ message: mensaje, path: campo }], req }, req.t);
}

function errorDeClienta(req: PayloadRequest, mensaje: string): ValidationError {
  return errorDeCampo(req, "clienta", mensaje);
}

/** El id de una clienta, venga suelto, como texto o poblado. Lo que no es un id es `undefined`. */
function idDeClienta(valor: unknown): number | undefined {
  if (typeof valor === "number" && Number.isInteger(valor)) return valor;
  if (typeof valor === "string" && /^\d+$/.test(valor)) return Number(valor);
  if (typeof valor === "object" && valor !== null && "id" in valor) return idDeClienta(valor.id);
  return undefined;
}

/**
 * La clienta tiene que existir. La validación del campo la rechazaría igual, pero al editar con un
 * archivo nuevo llega cuando Payload ya borró el anterior. Corre sin acceso: es una comprobación
 * del dato, no de quien opera.
 */
async function exigirQueExiste(req: PayloadRequest, id: number): Promise<void> {
  const { totalDocs } = await req.payload.count({
    collection: "clientas",
    where: { id: { equals: id } },
    overrideAccess: true,
    req,
  });
  if (totalDocs === 0) throw errorDeClienta(req, MENSAJE_CLIENTA_INEXISTENTE);
}

/**
 * La clienta elegida tiene que ser una de las que la persona puede elegir (quien administra todas
 * puede elegir cualquiera) y tiene que existir.
 */
async function exigirClientaDelAlcance(req: PayloadRequest, persona: Persona, valor: unknown, faltaCliente: string): Promise<number> {
  const elegida = idDeClienta(valor);
  if (elegida === undefined) throw errorDeClienta(req, faltaCliente);
  const filtro = filtroDeClientas(persona);
  if (!filtro.todas && !filtro.ids.includes(elegida)) throw errorDeClienta(req, MENSAJE_FUERA_DEL_ALCANCE);
  await exigirQueExiste(req, elegida);
  return elegida;
}

/**
 * Regla 12 al subir: sin persona o con el actor de sistema (la carga inicial, las llamadas
 * internas) queda la clienta que viene. Con una sola clienta, el archivo es de esa, pida lo que
 * pida. Con varias o con todas, hay que elegir una y dentro del alcance; si el pedido no la trae,
 * llega la del espacio (el `defaultValue` del campo, DP15) y se valida igual. Solo mira el alta: al
 * crear, Payload escribe el archivo después de `beforeChange`, y el rechazo no deja rastros.
 */
export function asignarClientaAlCrear(mensajes: MensajesDelCliente): CollectionBeforeChangeHook {
  return async ({ req, data, operation }) => {
    if (operation !== "create") return data;
    if (!req.user || esActorDeSistema(req.user)) return data;
    const persona = await resolverPersona(req);
    if (!persona || !estaActiva(persona)) throw new PermisoDenegado(mensajes.sinCliente);
    const filtro = filtroDeClientas(persona);
    if (!filtro.todas && filtro.ids.length === 1) return { ...data, clienta: filtro.ids[0] };
    return { ...data, clienta: await exigirClientaDelAlcance(req, persona, data["clienta"], mensajes.faltaCliente) };
  };
}

export const asignarClientaDelArchivo = asignarClientaAlCrear(MENSAJES_DE_ARCHIVO);

/**
 * Regla 12 al editar: quien puede elegir clienta no se la puede cambiar a una que no tiene. Va en
 * `beforeOperation` y no en `beforeChange` porque al editar con un archivo nuevo Payload borra el
 * archivo anterior antes de `beforeValidate` (collections/operations/utilities/update.js:91) y el
 * acceso de campo y la validación del campo corren después: un rechazo desde ahí dejaría el
 * archivo publicado borrado. Corre en la edición por id y en la edición en lote.
 *
 * El alcance lo comprueba quien puede elegir clienta; con una sola clienta, el acceso de campo
 * descarta el valor, y sin persona o con el actor de sistema no hay alcance que cuidar. Que la
 * clienta exista se comprueba para quien elige y para toda operación con `overrideAccess` (el
 * actor de sistema y las llamadas sin usuario): la validación del campo los rechazaría igual, pero
 * con el archivo anterior ya borrado. No se comprueba para quien no elige y opera con el acceso
 * activo: este hook corre antes de la regla de acceso (update.js:74 y :108) y respondería, incluso
 * sin sesión, qué ids de clienta existen. `overrideAccess` llega al hook desde la operación
 * (buildBeforeOperation.js:11-17); una petición HTTP no lo pasa (endpoints/update.js y
 * updateByID.js) y la API local lo pasa en `true` por defecto (operations/local/update.js).
 */
export function rechazarClienteAjenoAlEditar(mensajes: MensajesDelCliente): CollectionBeforeOperationHook {
  return async ({ args, operation, overrideAccess, req }) => {
    if (operation !== "update") return;
    const { data } = args as { data?: Record<string, unknown> };
    if (!data || data["clienta"] === undefined) return;
    const persona = req.user && !esActorDeSistema(req.user) ? await resolverPersona(req) : null;
    if (puedeElegirClienta(persona) && persona) {
      await exigirClientaDelAlcance(req, persona, data["clienta"], mensajes.faltaCliente);
      return;
    }
    // Quien no puede elegir clienta y opera con el acceso activo (toda petición HTTP) no llega a
    // cambiarla: el acceso de campo descarta el valor, y rechazarlo por inexistente le diría, antes
    // de la regla de acceso, qué ids de clienta existen. Solo la operación con `overrideAccess`
    // (el actor de sistema y las llamadas sin usuario) conserva el valor hasta la validación.
    const id = idDeClienta(data["clienta"]);
    if (overrideAccess === true && id !== undefined) await exigirQueExiste(req, id);
  };
}

export const rechazarClientaFueraDelAlcance = rechazarClienteAjenoAlEditar(MENSAJES_DE_ARCHIVO);

/**
 * Al reemplazar el archivo, un texto obligatorio (`textoAlternativo` en las fotos, `nombre` en los
 * videos) que llega vacío, solo con espacios o nulo se rechaza antes de que Payload borre el
 * archivo anterior: la validación del campo corre después de la baja (update.js:91 y :198) y el
 * sitio quedaría con un archivo roto. Solo mira ese campo y solo si la edición trae un archivo; el
 * resto de las validaciones sigue siendo de Payload. Una edición que no nombra el campo no se toca.
 */
export function rechazarTextoVacioAlReemplazar(campo: string, mensaje: string): CollectionBeforeOperationHook {
  return ({ args, operation, req }) => {
    if (operation !== "update" || !req.file) return;
    const { data } = args as { data?: Record<string, unknown> };
    if (!data || !(campo in data)) return;
    const valor = data[campo];
    const vacio = valor === null || (typeof valor === "string" && valor.trim() === "");
    if (vacio) throw errorDeCampo(req, campo, mensaje);
  };
}

/** Campo `clienta` de un archivo. `descripcion` es la ayuda que se ve en el panel. */
export function campoClientaDelArchivo(descripcion: string): RelationshipField {
  return {
    name: "clienta",
    label: "Cliente",
    type: "relationship",
    relationTo: "clientas",
    admin: {
      description: descripcion,
    },
    // Al crear dentro del espacio de una clienta, esa es la clienta si el pedido no trae una (o el
    // acceso de campo la descarta). Es solo un valor por defecto (DP15): quien decide sigue siendo
    // `asignarClientaDelArchivo`, que la valida contra el alcance como a cualquier otra. Payload no
    // lo usa al editar: ahí rellena con la clienta guardada.
    defaultValue: clientaDelEspacio,
    // Las opciones son las clientas de la persona (todas, para quien administra todas). Sin
    // persona (las llamadas internas, como la carga inicial) o con el actor de sistema no
    // restringe: una petición sin persona no llega a escribir, el acceso de la colección lo niega.
    filterOptions: clientasDelAlcance,
    // Payload valida el valor contra `filterOptions` consultando `clientas` con el acceso de la
    // persona, y eso exigiría `clientas.ver` para subir o editar cualquier archivo. La comprobación
    // es la misma, pero la consulta de las opciones corre sin acceso: el alcance ya lo fija
    // `filterOptions`, y quien sube una foto no tiene por qué poder listar clientas.
    validate: (valor, opciones) => relationship(valor, { ...opciones, overrideAccess: true }),
    access: {
      // La lectura pública no expone a qué clienta pertenece cada archivo.
      read: soloConSesion,
      // Quien tiene una sola clienta no elige: el hook `asignarClientaDelArchivo` fija la suya.
      create: eligeClienta(),
      update: eligeClienta(),
    },
  };
}

/**
 * Impide borrar un archivo que un sitio usa, con `mensaje` como error. Mira todos los sitios: lo
 * publicado de cada uno y su último borrador, que puede guardar un archivo de otro cliente porque
 * Payload no valida los borradores. Las versiones viejas no cuentan: restaurar una cuyo archivo se
 * borró deja el campo vacío y publicarla falla por obligatorio. La base lo rechazaría igual (FK NOT
 * NULL), pero Payload ya habría eliminado el archivo del disco y el sitio quedaría con el archivo roto.
 */
export function impedirBorrarArchivoEnUso(biblioteca: Biblioteca, mensaje: string): CollectionBeforeDeleteHook {
  return async ({ req, id }) => {
    const { payload } = req;
    // Los campos de archivo se leen de la configuración de `sitios`, no del nombre del campo.
    const campos = payload.collections["sitios"].config.fields;
    let enUso = false;
    for (const draft of [false, true]) {
      if (enUso) break;
      const { docs } = await payload.find({
        collection: "sitios",
        draft,
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
      });
      enUso = docs.some((sitio) => sitioUsaArchivo(sitio, campos, BLOQUES, biblioteca, id));
    }
    // Una foto también puede ser la de un producto (D48 del molde de perfumerías), su foto de prueba o la de su decant.
    // `sitioUsaArchivo` mira solo un documento de sitio, así que los productos se cuentan aparte, activos o no: si la
    // foto se borrara, la base dejaría el producto sin foto y uno activo quedaría con la silueta en el sitio.
    if (!enUso && biblioteca === "medios") {
      const { totalDocs } = await payload.count({
        collection: "productos",
        where: { or: [{ imagen: { equals: id } }, { imagenDePrueba: { equals: id } }, { imagenDelDecant: { equals: id } }] },
        overrideAccess: true,
        req,
      });
      enUso = totalDocs > 0;
    }
    if (enUso) throw new APIError(mensaje, 400, undefined, true);
  };
}
