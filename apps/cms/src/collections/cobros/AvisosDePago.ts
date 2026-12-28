import type { CollectionBeforeChangeHook, CollectionConfig, Field } from "payload";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { ReglaIncumplida } from "../../permisos/errores";
import { camposQueNingunaPersonaEscribe, noSeBorra, opcionesDe, soloElSistemaCambia } from "./reglasDeLibros";

/**
 * El libro de avisos (diseño de suscripciones y cobros, sección 6, D28): **cada aviso con firma válida se guarda antes de contestarle
 * a Mercado Pago**, en su propia transacción, y se procesa después. Un aviso con firma inválida no se guarda: cualquiera podría
 * llenar la base con basura.
 *
 * - Lo lee solo quien tiene `cobros.administrar`, un permiso de nivel plataforma: ninguna persona de un cliente ve un aviso, que
 *   nombra pagos de todos. No lleva `clienta`, por eso no tiene `campoClienta`.
 * - Nadie lo escribe por la API: lo escribe el sistema (la ruta de avisos y la conciliación). Lo que llegó (`topico`, `idDelRecurso`,
 *   `idDeLaPeticion`, `recibidoEn` y `cuerpo`) no se reescribe; cambian el estado, los intentos y el error.
 * - `idDeLaPeticion` es único: el mismo aviso repetido no crea otra fila (D60).
 * - No se borra, tampoco con `overrideAccess` ni por el sistema.
 */

const MENSAJE_DEL_BORRADO = "Los avisos de pago no se borran.";
const MENSAJE_DEL_SISTEMA = "Los avisos de pago los escribe solo el sistema.";
const MENSAJE_DE_LO_QUE_LLEGO = "Un aviso de pago guardado no cambia lo que llegó.";
const MENSAJE_DEL_CUERPO = "El cuerpo de un aviso no pasa de 16 KB.";

/** El cuerpo de un aviso, tal como llegó, no pasa de 16 KB (sección 6). */
export const BYTES_MAXIMOS_DEL_CUERPO = 16 * 1024;

export const ESTADOS_DE_UN_AVISO = ["recibido", "procesado", "ignorado", "fallido"] as const;

/** Lo que llegó en el aviso: una vez guardado, no cambia. Se juzga contra lo guardado y no contra las claves del pedido. */
const CAMPOS_QUE_LLEGARON = ["topico", "idDelRecurso", "idDeLaPeticion", "recibidoEn", "cuerpo"] as const;

function mismoValor(a: unknown, b: unknown): boolean {
  const normal = (valor: unknown): string => JSON.stringify(valor === undefined ? null : valor instanceof Date ? valor.toISOString() : valor);
  if (typeof a === "string" && typeof b === "string" && /^\d{4}-\d{2}-\d{2}T/.test(a) && /^\d{4}-\d{2}-\d{2}T/.test(b)) {
    return Date.parse(a) === Date.parse(b);
  }
  return normal(a) === normal(b);
}

const conservarLoQueLlego: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  if (operation !== "update") return data;
  const guardado = (originalDoc ?? {}) as Record<string, unknown>;
  for (const campo of CAMPOS_QUE_LLEGARON) {
    if (data[campo] !== undefined && !mismoValor(data[campo], guardado[campo])) throw new ReglaIncumplida(MENSAJE_DE_LO_QUE_LLEGO);
  }
  return data;
};

const campos: Field[] = [
  {
    name: "topico",
    label: "Tópico",
    type: "text",
    required: true,
    admin: { description: "payment, subscription_preapproval, subscription_authorized_payment u otro: se guarda igual y se ignora." },
  },
  { name: "idDelRecurso", label: "Id del recurso", type: "text", index: true, admin: { description: "El data.id del aviso." } },
  {
    name: "idDeLaPeticion",
    label: "Id de la petición",
    type: "text",
    required: true,
    unique: true,
    admin: { description: "El x-request-id. Sin él, el SHA-256 del tópico, el data.id y el cuerpo (D60)." },
  },
  { name: "recibidoEn", label: "Recibido el", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "procesadoEn", label: "Procesado el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  {
    name: "estado",
    label: "Estado",
    type: "select",
    required: true,
    defaultValue: "recibido",
    index: true,
    options: opcionesDe(ESTADOS_DE_UN_AVISO, { recibido: "Recibido", procesado: "Procesado", ignorado: "Ignorado", fallido: "Fallido" }),
  },
  { name: "intentos", label: "Intentos", type: "number", defaultValue: 0, min: 0 },
  { name: "ultimoError", label: "Último error", type: "text", admin: { description: "El error sin datos de la clienta ni del pago." } },
  {
    name: "cuerpo",
    label: "Cuerpo",
    type: "json",
    validate: (valor: unknown) => (valor === undefined || valor === null || Buffer.byteLength(JSON.stringify(valor)) <= BYTES_MAXIMOS_DEL_CUERPO ? true : MENSAJE_DEL_CUERPO),
    admin: { description: "El JSON tal como llegó, hasta 16 KB." },
  },
];

export const AvisosDePago: CollectionConfig = {
  slug: "avisos-de-pago",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Aviso de pago", plural: "Avisos de pago" },
  typescript: { interface: "AvisoDePago" },
  admin: {
    useAsTitle: "idDeLaPeticion",
    defaultColumns: ["recibidoEn", "topico", "idDelRecurso", "estado", "intentos"],
    hidden: ocultarSinPermiso("cobros.administrar"),
  },
  defaultSort: "-recibidoEn",
  access: {
    read: regla("cobros.administrar"),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [soloElSistemaCambia(MENSAJE_DEL_SISTEMA), conservarLoQueLlego],
    beforeDelete: [noSeBorra(MENSAJE_DEL_BORRADO)],
  },
  fields: camposQueNingunaPersonaEscribe(campos),
};
