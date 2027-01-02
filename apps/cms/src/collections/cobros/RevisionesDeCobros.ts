import { tienePeriodicidadQueNoSeAplica } from "../../cobros/dominio/estados";
import { TIPOS_DE_REVISION } from "../../cobros/dominio/pagos";
import type { Suscripcion } from "../../payload-types";
import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";
import { filtroDelEspacio } from "../../panel/filtroDelEspacio";
import { exigir, ocultarSinPermiso, regla } from "../../permisos/acceso";
import { esActorDeSistema } from "../../permisos/actorDeSistema";
import { ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { soloElSistemaEscribeEnUnLibro } from "../registroDeCambios";
import { noSeBorra, opcionesDe } from "./reglasDeLibros";

/**
 * La bandeja «Para revisar» de Axs (diseño de suscripciones y cobros, sección 6): lo que el sistema encontró y no debe resolver solo.
 *
 * - Leerla y resolverla es `cobros.administrar`, con `campoClienta: "clienta"` como toda colección con un cliente. Crearla, no: la
 *   crea el sistema, y ninguna persona borra una.
 * - Una persona cambia solo `resueltaEn` y `nota`; `resueltaPor` lo pone el hook con quien resuelve, no quien lo pida. Cualquier otro
 *   campo se rechaza (el acceso de campo no corre con `overrideAccess`, por eso lo juzga el hook, contra lo guardado). El sistema sí
 *   cambia el resto.
 * - Resolver un `reembolsoPedido` pide además `cobros.confirmarTransferencias`: es el permiso que deja marcar un reembolso (sección 16).
 * - Una `montoDistinto` de una periodicidad pedida que el débito automático no toma no se resuelve por acá: desde «Para revisar»
 *   (`resolverRevision`, que escribe como sistema) se resuelve y se cancela el pedido a la vez.
 */

const MENSAJE_DEL_BORRADO = "Las revisiones de cobros no se borran.";
const MENSAJE_DEL_SISTEMA = "Las revisiones de cobros las escribe solo el sistema.";
const MENSAJE_DE_LO_QUE_NO_CAMBIA = "De una revisión solo se cambia su resolución y su nota.";
export const MENSAJE_DE_LA_PERIODICIDAD_PEDIDA =
  "Esta revisión se resuelve desde «Para revisar»: ahí se cancela la periodicidad pedida, que si no vuelve a abrirla cada día.";

/** Lo que una persona puede cambiar de una revisión. */
const CAMPOS_DE_LA_RESOLUCION = new Set(["resueltaEn", "resueltaPor", "nota"]);

/** Campos que Payload agrega a toda fila o que la petición refleja sin cambiarlos. */
const CAMPOS_DE_LA_FILA = new Set(["id", "createdAt", "updatedAt"]);

function mismoValor(a: unknown, b: unknown): boolean {
  const comparable = (valor: unknown): unknown => {
    const id = idDeRelacion(valor);
    if (id !== undefined) return id;
    if (valor === undefined || valor === null || valor === "") return null;
    if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}T/.test(valor)) return Date.parse(valor);
    return valor;
  };
  return comparable(a) === comparable(b);
}

const resolverComoPersona: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update" || esActorDeSistema(req.user)) return data;
  const guardada = (originalDoc ?? {}) as Record<string, unknown>;
  for (const [campo, valor] of Object.entries(data)) {
    if (CAMPOS_DE_LA_RESOLUCION.has(campo) || CAMPOS_DE_LA_FILA.has(campo)) continue;
    if (!mismoValor(valor, guardada[campo])) throw new ReglaIncumplida(MENSAJE_DE_LO_QUE_NO_CAMBIA);
  }
  const resueltaEn = data["resueltaEn"] !== undefined ? data["resueltaEn"] : guardada["resueltaEn"];
  // Marcar hecho un reembolso pide `cobros.confirmarTransferencias` (sección 16), también por la API: con solo `cobros.administrar` se ve,
  // pero no se cierra (el panel lo hace con `marcarReembolso`).
  const laResuelve = !mismoValor(resueltaEn, guardada["resueltaEn"]);
  if (guardada["tipo"] === "reembolsoPedido" && laResuelve) await exigir(req, "cobros.confirmarTransferencias");
  // Una `montoDistinto` de una periodicidad pedida que el débito no toma tiene una sola puerta: «Para revisar», que la cancela en la misma
  // transacción (D89 ronda 1). Cerrada por la API, la periodicidad seguiría pedida y `cobros:avanzar` abriría otra cada día.
  if (guardada["tipo"] === "montoDistinto" && laResuelve && resueltaEn) {
    const suscripcionId = idDeRelacion(guardada["suscripcion"]);
    const s =
      suscripcionId === undefined
        ? null
        : await req.payload.db.findOne<Suscripcion>({ collection: "suscripciones", where: { id: { equals: suscripcionId } }, req });
    if (s !== null && tienePeriodicidadQueNoSeAplica(s)) throw new ReglaIncumplida(MENSAJE_DE_LA_PERIODICIDAD_PEDIDA);
  }
  const resolvio = idDeRelacion(guardada["resueltaPor"]) ?? null;
  const quien = idDeRelacion(req.user) ?? null;
  data["resueltaPor"] = resueltaEn ? (resolvio ?? quien) : null;
  return data;
};

export const RevisionesDeCobros: CollectionConfig = {
  slug: "revisiones-de-cobros",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote: las acciones en masa del panel arman su `where` sin el filtro del espacio.
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Revisión de cobros", plural: "Revisiones de cobros" },
  typescript: { interface: "RevisionDeCobro" },
  admin: {
    useAsTitle: "tipo",
    defaultColumns: ["tipo", "clienta", "detalle", "resueltaEn", "createdAt"],
    hidden: ocultarSinPermiso("cobros.administrar"),
    baseFilter: filtroDelEspacio("clienta"),
  },
  defaultSort: "-createdAt",
  access: {
    read: regla("cobros.administrar", { campoClienta: "clienta" }),
    create: () => false,
    update: regla("cobros.administrar", { campoClienta: "clienta" }),
    delete: () => false,
  },
  hooks: {
    beforeChange: [soloElSistemaEscribeEnUnLibro(MENSAJE_DEL_SISTEMA), resolverComoPersona],
    beforeDelete: [noSeBorra(MENSAJE_DEL_BORRADO)],
  },
  fields: [
    { name: "tipo", label: "Tipo", type: "select", required: true, index: true, options: opcionesDe(TIPOS_DE_REVISION) },
    { name: "clienta", label: "Cliente", type: "relationship", relationTo: "clientas", index: true },
    { name: "detalle", label: "Detalle", type: "textarea" },
    { name: "cobro", label: "Cobro", type: "relationship", relationTo: "cobros" },
    { name: "suscripcion", label: "Suscripción", type: "relationship", relationTo: "suscripciones" },
    {
      name: "resueltaEn",
      label: "Resuelta el",
      type: "date",
      index: true,
      admin: { date: { pickerAppearance: "dayAndTime" }, description: "Vacía mientras la revisión sigue abierta." },
    },
    { name: "resueltaPor", label: "Resuelta por", type: "relationship", relationTo: "usuarios", admin: { readOnly: true } },
    { name: "nota", label: "Nota", type: "textarea" },
  ],
};
