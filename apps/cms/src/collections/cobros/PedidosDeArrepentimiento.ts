import type { CollectionBeforeChangeHook, CollectionConfig, Field } from "payload";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { PermisoDenegado } from "../../permisos/errores";
import { camposQueNingunaPersonaEscribe, noSeBorra, soloElSistemaCambia } from "./reglasDeLibros";

/**
 * Los pedidos de arrepentimiento sin sesión (diseño de suscripciones y cobros, sección 14; D55, tarea 21b): uno por cada pedido que llega al
 * botón del sitio de Axs, coincida o no con una suscripción. Guarda el correo y el sitio tal como llegaron, la suscripción si coincidió, el
 * código del trámite (lo que la norma pide entregar; no da de baja nada) y, si se mandó el enlace de confirmación, **solo la huella** de su
 * token (SHA-256), cuándo vence y cuándo se usó. El token mismo viaja solo en el correo: con la base en la mano no se confirma nada.
 *
 * Lo lee solo quien tiene `cobros.administrar` (nivel plataforma: el correo de quien pide es un dato personal) y lo escribe solo el sistema.
 * No se borra. Una vez guardado, lo único que cambia es `usadoEn`, y una sola vez: un enlace usado no vuelve a servir.
 */

const MENSAJE_DEL_SISTEMA = "Los pedidos de arrepentimiento los escribe solo el sistema.";
const MENSAJE_DEL_BORRADO = "Los pedidos de arrepentimiento no se borran.";
export const MENSAJE_DEL_PEDIDO_QUE_NO_CAMBIA = "Un pedido de arrepentimiento no cambia: solo se marca usado, una vez.";

/** Los campos que se escriben al crear el pedido y no cambian después. */
const CAMPOS_QUE_NO_CAMBIAN = ["pedidoEn", "correo", "sitio", "suscripcion", "codigo", "huellaDelToken", "venceEn"] as const;

function igual(a: unknown, b: unknown): boolean {
  const comparable = (valor: unknown): unknown => {
    if (valor === undefined || valor === null || valor === "") return null;
    if (typeof valor === "object" && valor !== null && "id" in valor) return (valor as { id: unknown }).id;
    if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}T/.test(valor)) return Date.parse(valor);
    return valor;
  };
  return comparable(a) === comparable(b);
}

/**
 * Al cambiar un pedido guardado, solo se puede escribir `usadoEn` donde estaba vacío. Se juzga contra lo guardado (`originalDoc`) con el
 * pedido ya mezclado, no por qué claves trae (Payload completa los campos que faltan), y corre también con `overrideAccess`.
 */
const soloSeMarcaUsadoUnaVez: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  if (operation !== "update" || originalDoc === undefined) return data;
  const cambia = CAMPOS_QUE_NO_CAMBIAN.some((campo) => campo in data && !igual(data[campo], originalDoc[campo]));
  const usadoAntes = originalDoc["usadoEn"] != null;
  if (cambia || (usadoAntes && "usadoEn" in data && !igual(data["usadoEn"], originalDoc["usadoEn"]))) {
    throw new PermisoDenegado(MENSAJE_DEL_PEDIDO_QUE_NO_CAMBIA);
  }
  return data;
};

const campos: Field[] = [
  {
    name: "pedidoEn",
    label: "Pedido el",
    type: "date",
    required: true,
    index: true,
    admin: { date: { pickerAppearance: "dayAndTime" }, description: "Con el reloj de los cobros: con él se cuentan los pedidos de un día." },
  },
  { name: "correo", label: "Correo", type: "text", required: true, admin: { description: "Tal como llegó en el pedido." } },
  { name: "sitio", label: "Sitio", type: "text", required: true, admin: { description: "El nombre o la dirección, tal como llegó." } },
  {
    name: "suscripcion",
    label: "Suscripción",
    type: "relationship",
    relationTo: "suscripciones",
    index: true,
    admin: { description: "Con la que coincidieron el correo y el sitio. Vacía si no coincidió ninguna." },
  },
  { name: "codigo", label: "Código del trámite", type: "text", required: true, unique: true },
  {
    name: "huellaDelToken",
    label: "Huella del enlace",
    type: "text",
    unique: true,
    admin: { description: "El SHA-256 del token del enlace de confirmación. El token no se guarda." },
  },
  { name: "venceEn", label: "El enlace vence", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "usadoEn", label: "El enlace se usó", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
];

export const PedidosDeArrepentimiento: CollectionConfig = {
  slug: "pedidos-de-arrepentimiento",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Pedido de arrepentimiento", plural: "Pedidos de arrepentimiento" },
  typescript: { interface: "PedidoDeArrepentimiento" },
  admin: {
    useAsTitle: "codigo",
    defaultColumns: ["codigo", "sitio", "suscripcion", "pedidoEn", "usadoEn"],
    hidden: ocultarSinPermiso("cobros.administrar"),
  },
  access: {
    read: regla("cobros.administrar"),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [soloElSistemaCambia(MENSAJE_DEL_SISTEMA), soloSeMarcaUsadoUnaVez],
    beforeDelete: [noSeBorra(MENSAJE_DEL_BORRADO)],
  },
  fields: camposQueNingunaPersonaEscribe(campos),
};
