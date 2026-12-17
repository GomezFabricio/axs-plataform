import type { CollectionBeforeOperationHook, PayloadRequest } from "payload";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";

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

type ContextoConEfecto = Record<string, EfectoSobreLoPublicado | undefined>;

/** El efecto anotado para la operación en curso, o `undefined` si ninguna lo anotó. */
export function efectoDeLaOperacion(req: PayloadRequest): EfectoSobreLoPublicado | undefined {
  return (req.context as unknown as ContextoConEfecto | undefined)?.[CLAVE_DEL_EFECTO];
}

function anotar(req: PayloadRequest, efecto: EfectoSobreLoPublicado | undefined): void {
  (req.context as unknown as ContextoConEfecto)[CLAVE_DEL_EFECTO] = efecto;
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
