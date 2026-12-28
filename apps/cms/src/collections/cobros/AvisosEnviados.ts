import type { CollectionConfig, Field } from "payload";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { camposQueNingunaPersonaEscribe, noSeBorra, soloElSistemaCambia } from "./reglasDeLibros";

/**
 * Un correo de cobros por suceso (diseño de suscripciones y cobros, sección 6, D26): clave única `(tipo, objeto, momento)`, por
 * ejemplo `cobroFallido`, la suscripción 12 y el período 2027-03-01. El servicio inserta la fila antes de enviar; si la fila ya
 * estaba, no envía. Así reintentar la secuencia o la conciliación nunca manda dos veces el mismo aviso.
 *
 * Lo lee solo quien tiene `cobros.administrar` (nivel plataforma) y lo escribe solo el sistema. No se borra: borrar la fila
 * dejaría mandar el aviso otra vez.
 */

const MENSAJE_DEL_BORRADO = "Los avisos enviados no se borran.";
const MENSAJE_DEL_SISTEMA = "Los avisos enviados los escribe solo el sistema.";

const campos: Field[] = [
  { name: "tipo", label: "Tipo", type: "text", required: true, admin: { description: "Por ejemplo cobroFallido." } },
  { name: "objeto", label: "Objeto", type: "text", required: true, admin: { description: "A qué se refiere el aviso: por ejemplo la suscripción 12." } },
  { name: "momento", label: "Momento", type: "text", required: true, admin: { description: "Cuándo ocurrió: por ejemplo el período 2027-03-01." } },
  { name: "enviadoEn", label: "Enviado el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
];

export const AvisosEnviados: CollectionConfig = {
  slug: "avisos-enviados",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Aviso enviado", plural: "Avisos enviados" },
  typescript: { interface: "AvisoEnviado" },
  admin: {
    useAsTitle: "tipo",
    defaultColumns: ["tipo", "objeto", "momento", "enviadoEn"],
    hidden: ocultarSinPermiso("cobros.administrar"),
  },
  indexes: [{ fields: ["tipo", "objeto", "momento"], unique: true }],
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
