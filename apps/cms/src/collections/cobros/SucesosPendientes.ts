import type { CollectionConfig, Field } from "payload";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { camposQueNingunaPersonaEscribe, noSeBorra, soloElSistemaCambia } from "./reglasDeLibros";

/**
 * La bandeja de salida de los sucesos de cobro (diseño de suscripciones y cobros, secciones 6 y 19, D53). El servicio que activa,
 * pausa o da de baja una suscripción escribe la fila en la misma transacción que el cambio; después de confirmar se entrega a los
 * oyentes, y la conciliación entrega lo que quedó sin `entregadoEn`. Un oyente puede recibir un suceso dos veces: es idempotente.
 *
 * Aunque guarda la clienta, la lee solo quien tiene `cobros.administrar` (nivel plataforma), así que no lleva `campoClienta`: ninguna
 * persona de un cliente la ve. La escribe solo el sistema y no se borra.
 */

const MENSAJE_DEL_BORRADO = "Los sucesos pendientes no se borran.";
const MENSAJE_DEL_SISTEMA = "Los sucesos pendientes los escribe solo el sistema.";

const campos: Field[] = [
  { name: "tipo", label: "Tipo", type: "text", required: true, admin: { description: "Por ejemplo suscripcionActivada." } },
  { name: "clienta", label: "Cliente", type: "relationship", relationTo: "clientas" },
  { name: "suscripcion", label: "Suscripción", type: "relationship", relationTo: "suscripciones" },
  { name: "datos", label: "Datos", type: "json" },
  { name: "creadoEn", label: "Creado el", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "entregadoEn", label: "Entregado el", type: "date", index: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "intentos", label: "Intentos", type: "number", defaultValue: 0, min: 0 },
  { name: "ultimoError", label: "Último error", type: "text" },
];

export const SucesosPendientes: CollectionConfig = {
  slug: "sucesos-pendientes",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Suceso pendiente", plural: "Sucesos pendientes" },
  typescript: { interface: "SucesoPendiente" },
  admin: {
    useAsTitle: "tipo",
    defaultColumns: ["tipo", "clienta", "creadoEn", "entregadoEn", "intentos"],
    hidden: ocultarSinPermiso("cobros.administrar"),
  },
  defaultSort: "-creadoEn",
  access: {
    read: regla("cobros.administrar"),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [soloElSistemaCambia(MENSAJE_DEL_SISTEMA)],
    beforeDelete: [noSeBorra(MENSAJE_DEL_BORRADO)],
  },
  fields: camposQueNingunaPersonaEscribe(campos),
};
