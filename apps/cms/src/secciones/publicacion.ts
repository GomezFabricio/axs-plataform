import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook, PayloadRequest } from "payload";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { exigir } from "../permisos/acceso";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { puede } from "../permisos/motor";
import { resolverPersona } from "../permisos/persona";
import type { Persona } from "../permisos/tipos";

/**
 * Qué hace una operación sobre lo que ve el público (DP8 y DP10 del plan). Una operación sobre `sitios`
 * **publica** si deja la tabla principal con `_status: "published"`, **despublica** si la deja en
 * `"draft"` cuando estaba publicada, y no hace ninguna de las dos (`ninguno`) si solo escribe un borrador
 * o toca un sitio que no estaba publicado.
 *
 * Se decide en un `beforeOperation`, que ve `args.draft` en `create`, `update` y `restoreVersion` y corre
 * también con `overrideAccess: true`, y no desde el `data` de un cambio: restaurar como borrador una
 * versión publicada le pasa al `beforeChange` el `_status` de la versión (`restoreVersion.js:198-208`)
 * aunque solo escriba un borrador. Las reglas de publicación y de quién publica leen este efecto.
 */

export type EfectoSobreLoPublicado = "ninguno" | "publica" | "despublica";

type EstadoDeSitio = "draft" | "published" | undefined;

export const MENSAJE_DE_A_UNO = "Los sitios se editan de a uno.";

/** Lo que lee quien pide bajar el sitio sin poder: para la persona, sin la clave interna del permiso. */
export const MENSAJE_SOLO_AXS_BAJA_EL_SITIO = "Solo Axs puede bajar el sitio.";

/**
 * Quién puede bajar el sitio (despublicarlo): solo Axs, con `clientas.editar`, que es de plataforma. Es la misma pregunta
 * para el servidor (`exigirPermisoDePublicar`) y para el panel, que dibuja «Despublicar» solo a quien la responde que sí
 * (`panel/campos/DespublicarElSitio.tsx`): así el panel no ofrece lo que el servidor rechaza.
 */
export function puedeBajarElSitio(persona: Persona | null): boolean {
  return puede(persona, "clientas.editar");
}

/**
 * Despublicar solo se hace pidiéndolo. Una operación que dejaría el sitio sin publicar sin que nadie lo haya
 * pedido (guardar sin el modo borrador y sin estado cuando hay un borrador más nuevo, o restaurar sin el modo
 * borrador una versión que es un borrador) se rechaza para toda persona, Axs y el sistema incluidos.
 */
export const MENSAJE_DESPUBLICAR_SIN_PEDIRLO =
  "Esta operación dejaría el sitio sin publicar y no se pidió bajarlo. Para guardar sin publicar, guardá un borrador; para volver a una versión, restaurala como borrador.";

/**
 * Dónde se anota el efecto: en `req.context`, bajo una clave de texto. Un `WeakMap` por `req` (lo que pedía
 * el plan) no sirve: `restoreVersion` pasa a los hooks de `beforeChange` una petición derivada
 * (`isolateObjectProperty`, un `Proxy` que es otro objeto), y `createLocalReq` reemplaza `req.context` por
 * una copia cada vez que una operación local anidada recibe la petición (`utilities/createLocalReq.js`,
 * `getRequestContext`). Esa copia conserva las claves de texto (`{ ...contexto }`), pero una clave símbolo
 * no la cuenta `Object.keys`: con solo símbolos el contexto parece vacío y lo reemplaza por uno nuevo, sin
 * la anotación. Ninguna petición HTTP escribe en `req.context`; quien llama a la API local puede pasar un
 * `context`, y `anotarEfecto` lo pisa en cada `create`, `update` y `restoreVersion`.
 */
const CLAVE_DEL_EFECTO = "efectoSobreLoPublicado";
const CLAVE_DE_LA_BAJA_PEDIDA = "bajaPedida";

type ContextoConEfecto = Record<string, EfectoSobreLoPublicado | boolean | undefined>;

function contextoDe(req: PayloadRequest): ContextoConEfecto | undefined {
  return req.context as unknown as ContextoConEfecto | undefined;
}

/** El efecto anotado para la operación en curso, o `undefined` si ninguna lo anotó. */
export function efectoDeLaOperacion(req: PayloadRequest): EfectoSobreLoPublicado | undefined {
  return contextoDe(req)?.[CLAVE_DEL_EFECTO] as EfectoSobreLoPublicado | undefined;
}

/** Si la operación en curso pidió bajar el sitio (ver `pideBajarElSitio`). */
export function laBajaFuePedida(req: PayloadRequest): boolean {
  return contextoDe(req)?.[CLAVE_DE_LA_BAJA_PEDIDA] === true;
}

function anotar(req: PayloadRequest, efecto: EfectoSobreLoPublicado | undefined, bajaPedida = false): void {
  const contexto = contextoDe(req) as ContextoConEfecto;
  contexto[CLAVE_DEL_EFECTO] = efecto;
  contexto[CLAVE_DE_LA_BAJA_PEDIDA] = bajaPedida;
}

/**
 * Quien pide bajar el sitio lo dice con el estado: guardar sin el modo borrador con `_status: "draft"`. Es lo
 * único que cuenta como pedirlo (también lo manda el botón de despublicar del panel): restaurar una versión que
 * es un borrador, o guardar sin decir el estado cuando hay un borrador más nuevo, bajan el sitio sin que nadie
 * lo haya dicho.
 */
export function pideBajarElSitio(operacion: "create" | "update" | "restoreVersion", estadoPedido: EstadoDeSitio): boolean {
  return operacion === "update" && estadoPedido === "draft";
}

/**
 * El efecto de una operación, a partir de lo que Payload hace en 3.93.0:
 * - `create`: con `draft` Payload fuerza el borrador (`create.js:101-103`); sin él, el estado pedido
 *   (el de un campo sin completar es `draft`).
 * - `update`: con `draft` y sin pedir `published`, solo se escribe una versión nueva y la tabla principal
 *   no cambia (`utilities/update.js:41`). En cualquier otro caso se escribe la tabla principal con el
 *   `_status` pedido o, si el pedido no lo trae, el de la última versión, que es de donde Payload completa
 *   el documento (`updateByID.js:123`, `getLatestCollectionVersion`): un `PATCH` sin `draft` ni `_status`
 *   sobre un sitio con un borrador más nuevo escribe la tabla principal en borrador y despublica.
 * - `restoreVersion`: con `draft` solo una versión nueva; sin él, la tabla principal queda con el
 *   `_status` de la versión (`restoreVersion.js:240-247`).
 * Si el estado resultante no se conoce, se trata como una publicación: las reglas fallan cerradas.
 */
export function calcularEfecto(entrada: {
  operacion: "create" | "update" | "restoreVersion";
  draft: boolean;
  /** `args.data._status`, o el `_status` de la versión al restaurar. */
  estadoPedido: EstadoDeSitio;
  estadoDeLaUltimaVersion: EstadoDeSitio;
  /** El de la tabla principal antes de la operación. */
  estadoPublicado: EstadoDeSitio;
}): EfectoSobreLoPublicado {
  const { operacion, draft, estadoPedido, estadoDeLaUltimaVersion, estadoPublicado } = entrada;
  if (operacion === "create") return !draft && estadoPedido === "published" ? "publica" : "ninguno";
  if (draft && (operacion === "restoreVersion" || estadoPedido !== "published")) return "ninguno";
  const resultante = operacion === "restoreVersion" ? estadoPedido : (estadoPedido ?? estadoDeLaUltimaVersion);
  if (resultante !== "draft") return "publica";
  return estadoPublicado === "published" ? "despublica" : "ninguno";
}

function estadoDe(valor: unknown): EstadoDeSitio {
  return valor === "published" || valor === "draft" ? valor : undefined;
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

/** Los argumentos de las tres operaciones que cambian lo publicado, en lo que este hook necesita. */
interface ArgumentosDeLaOperacion {
  id?: string | number;
  data?: unknown;
  draft?: boolean;
}

/** La fila de la tabla principal, leída de la base: un sitio que no existe da `undefined` sin romper la transacción. */
async function filaPublicadaDe(req: PayloadRequest, id: string | number): Promise<Record<string, unknown> | undefined> {
  const fila = await req.payload.db.findOne({ collection: "sitios", where: { id: { equals: id } }, req });
  return esRegistro(fila) ? fila : undefined;
}

/** El estado de la última versión de un sitio; sin versiones, el de la tabla principal (como lo hace Payload). */
async function estadoDeLaUltimaVersionDe(req: PayloadRequest, id: string | number, fila: Record<string, unknown> | undefined): Promise<EstadoDeSitio> {
  const { docs } = await req.payload.db.findVersions({
    collection: "sitios",
    limit: 1,
    pagination: false,
    req,
    sort: "-updatedAt",
    where: { and: [{ parent: { equals: id } }, { latest: { equals: true } }] },
  });
  const ultima = docs[0] as { version?: Record<string, unknown> } | undefined;
  return estadoDe(ultima?.version?.["_status"]) ?? estadoDe(fila?.["_status"]);
}

/**
 * Anota el efecto de `create`, `update` y `restoreVersion` para que lo lean los hooks de después. Es el
 * primer `beforeOperation` de `sitios` y corre también con `overrideAccess: true`. Lee con la base y la
 * petición de la operación (misma transacción), no con la API local: un error de una operación anidada
 * mata la transacción de quien la llama, y un sitio que no existe tiene que llegar a Payload para que
 * responda su 404.
 *
 * Editar varios sitios de una vez (`update` con `where`) se rechaza para toda persona salvo el actor de
 * sistema (DP8): cada sitio tendría su propio efecto y un solo `req` no lo puede guardar. Sin `overrideAccess`
 * lo frena antes `disableBulkEdit`. El del sistema no anota nada, y sin efecto anotado las reglas de
 * publicación corren (DP10).
 */
export const anotarEfecto: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== "create" && operation !== "update" && operation !== "restoreVersion") return args;
  // Una anotación de una operación anterior de la misma petición no vale para esta.
  anotar(req, undefined);

  const { id, data, draft } = args as ArgumentosDeLaOperacion;
  const estadoPedido = esRegistro(data) ? estadoDe(data["_status"]) : undefined;

  if (operation === "create") {
    anotar(req, calcularEfecto({ operacion: "create", draft: Boolean(draft), estadoPedido, estadoDeLaUltimaVersion: undefined, estadoPublicado: undefined }));
    return args;
  }

  if (operation === "update") {
    if (id === undefined || id === null) {
      if (!esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_DE_A_UNO);
      return args;
    }
    const fila = await filaPublicadaDe(req, id);
    const estadoDeLaUltimaVersion = await estadoDeLaUltimaVersionDe(req, id, fila);
    anotar(
      req,
      calcularEfecto({ operacion: "update", draft: Boolean(draft), estadoPedido, estadoDeLaUltimaVersion, estadoPublicado: estadoDe(fila?.["_status"]) }),
      pideBajarElSitio("update", estadoPedido),
    );
    return args;
  }

  // restoreVersion: el `id` es el de la versión; el estado pedido, el de esa versión.
  if (id === undefined || id === null) return args;
  const { docs } = await req.payload.db.findVersions({ collection: "sitios", limit: 1, pagination: false, req, where: { id: { equals: id } } });
  const version = docs[0] as { parent?: string | number; version?: Record<string, unknown> } | undefined;
  if (!version || version.parent === undefined) return args;
  const fila = await filaPublicadaDe(req, version.parent);
  anotar(
    req,
    calcularEfecto({
      operacion: "restoreVersion",
      draft: Boolean(draft),
      estadoPedido: estadoDe(version.version?.["_status"]),
      estadoDeLaUltimaVersion: undefined,
      estadoPublicado: estadoDe(fila?.["_status"]),
    }),
  );
  return args;
};

/**
 * Quién puede lo que la operación hace sobre lo publicado (DP9 del plan): publicar pide `sitio.publicar`, en los
 * tres caminos (guardar como publicado, guardar sin el modo borrador, restaurar una versión publicada) y también
 * al crear un sitio ya publicado; bajar el sitio, que solo Axs puede, pide `clientas.editar` (`puedeBajarElSitio`, con un
 * mensaje propio, `MENSAJE_SOLO_AXS_BAJA_EL_SITIO`, que lee un cliente y no nombra la clave). Corre también con
 * `overrideAccess: true` y es la barrera de los caminos que la regla de acceso no distingue de un borrador: un
 * `PATCH` sin `draft=true`. El actor de sistema no necesita una excepción propia: el motor lo resuelve, por
 * referencia, como una persona de Axs con todos los permisos, y `exigir` lo deja pasar. Sin efecto anotado se
 * trata como una publicación (falla cerrada).
 *
 * Va en `beforeChange` y no en `beforeOperation`: Payload corre los `beforeOperation` antes de la regla de acceso
 * (`updateByID.js`, `restoreVersion.js`, `create.js`), y este hook responde con un mensaje que depende de lo que la
 * operación haría sobre el sitio (si está publicado, si hay un borrador más nuevo, de qué estado es la versión).
 * Antes del acceso, una persona de otro cliente, o una petición sin sesión, distinguiría ese mensaje del 403
 * genérico de Payload y sabría eso de un sitio ajeno. Después del acceso solo llega quien puede tocar ese sitio.
 *
 * Lo que bajaría el sitio sin pedirlo no se juzga acá: lo rechaza `rechazarDespublicarSinPedirlo`, para que quien
 * edita su propio sitio sin poder bajarlo lea qué le falta en lugar de un permiso que ni tendría que pedir.
 */
export const exigirPermisoDePublicar: CollectionBeforeChangeHook = async ({ data, req }) => {
  const efecto = efectoDeLaOperacion(req);
  if (efecto === "ninguno") return data;
  if (efecto === "despublica") {
    if (laBajaFuePedida(req) && !puedeBajarElSitio(await resolverPersona(req))) throw new PermisoDenegado(MENSAJE_SOLO_AXS_BAJA_EL_SITIO);
    return data;
  }
  await exigir(req, "sitio.publicar");
  return data;
};

/**
 * Rechaza, para toda persona y también para el actor de sistema, una operación que bajaría el sitio sin que se
 * lo haya pedido (`MENSAJE_DESPUBLICAR_SIN_PEDIRLO`). Va en `beforeChange`, después del acceso: antes de él, una
 * persona de otro cliente sabría, por la diferencia entre este rechazo y un 403, si el sitio de otro tiene un
 * borrador más nuevo que lo publicado.
 */
export const rechazarDespublicarSinPedirlo: CollectionBeforeChangeHook = ({ data, req }) => {
  if (efectoDeLaOperacion(req) === "despublica" && !laBajaFuePedida(req)) {
    throw new ReglaIncumplida(MENSAJE_DESPUBLICAR_SIN_PEDIRLO);
  }
  return data;
};
