import { CLAVES_DE_EXTRA } from "@axs/cms-client/claves";
import type { CollectionConfig, Field } from "payload";
import { nuevaReferencia } from "../../cobros/dominio/dinero";
import { ESTADOS_DE_COBRO } from "../../cobros/dominio/estados";
import { filtroDelEspacio } from "../../panel/filtroDelEspacio";
import { ocultarSinPermiso, regla, reglaDeCampo } from "../../permisos/acceso";
import { camposQueNingunaPersonaEscribe, camposQueNoCambian, elHistorialSoloCrece, opcionesDe, noSeBorra, soloElSistemaCambia, validarPesosEnteros } from "./reglasDeLibros";

/**
 * El libro del dinero (diseño de suscripciones y cobros, sección 6): cada cosa que se le pide pagar a una clienta y cómo terminó.
 * **Nunca se borra ni se reescribe**: un cobro cambia de estado y cada cambio se agrega a su `historial`, como el registro de cambios
 * de acceso (`registroDeCambios.ts`).
 *
 * - **Aislamiento.** Leerlo es `cobros.ver` con `campoClienta: "clienta"`: sin él, una persona de un cliente leería los cobros de todos.
 * - **Nadie lo escribe.** Crear, editar y borrar son `false` para toda persona, también Axs; escribe el sistema (los servicios de
 *   cobros, con `peticionDelSistema`). El hook `soloElSistemaCambia` cierra la API local con `overrideAccess`.
 * - **No se borra**, tampoco con `overrideAccess` ni por el sistema: ningún hook de la colección lo deja pasar.
 * - **El historial solo crece**; la clienta y la referencia de un cobro no cambian nunca.
 * - **Claves únicas.** `referencia`, `idDelCobroDelDebito` (un período automático, D48) e `idDelPago` (el último intento, o el pago
 *   aprobado, que no se reemplaza: nota a D48) no se repiten:
 *   la base los rechaza y es la última barrera contra un pago procesado dos veces (D29). Los que todavía no tienen valor son nulos y
 *   conviven.
 */

const MENSAJE_DEL_BORRADO = "Los cobros no se borran.";
const MENSAJE_DEL_SISTEMA = "Los cobros los escribe solo el sistema.";
const MENSAJE_DE_LO_QUE_NO_CAMBIA = "Un cobro no cambia de cliente ni de referencia.";

export const CONCEPTOS_DE_COBRO = ["periodo", "diseno", "mitadDelDiseno", "extra"] as const;
export const MEDIOS_DE_COBRO = ["mercadoPago", "transferencia"] as const;
export const FUENTES_DE_UN_CAMBIO_DE_COBRO = ["aviso", "conciliacion", "panel"] as const;

const ETIQUETAS_DE_ESTADO = {
  pendiente: "Pendiente",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
  reembolsado: "Reembolsado",
  contracargo: "Contracargo",
  enDisputa: "En disputa",
  anulado: "Anulado",
};

const campos: Field[] = [
  { name: "clienta", label: "Cliente", type: "relationship", relationTo: "clientas", required: true, index: true },
  {
    name: "suscripcion",
    label: "Suscripción",
    type: "relationship",
    relationTo: "suscripciones",
    admin: { description: "Vacía en el diseño y en los extras, que se cobran aunque no haya una suscripción activa." },
  },
  {
    name: "concepto",
    label: "Concepto",
    type: "select",
    required: true,
    options: opcionesDe(CONCEPTOS_DE_COBRO, { periodo: "Período", diseno: "Diseño", mitadDelDiseno: "Mitad del diseño", extra: "Extra" }),
  },
  {
    name: "extra",
    label: "Extra",
    type: "select",
    options: opcionesDe(CLAVES_DE_EXTRA, {
      seccionAdicional: "Sección adicional",
      seccionNueva: "Sección nueva a medida",
      cargaDeContenido: "Carga del contenido",
      dominio: "Configuración del dominio",
      productoDeLujo: "Producto nuevo en una sección de lujo",
    }),
    admin: { description: "La clave del extra, si el concepto es uno." },
  },
  { name: "monto", label: "Monto", type: "number", required: true, min: 0, validate: validarPesosEnteros, admin: { step: 1, description: "En pesos." } },
  { name: "periodoDesde", label: "Período desde", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "periodoHasta", label: "Período hasta", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  {
    name: "medio",
    label: "Medio",
    type: "select",
    required: true,
    options: opcionesDe(MEDIOS_DE_COBRO, { mercadoPago: "Mercado Pago", transferencia: "Transferencia" }),
  },
  {
    name: "estado",
    label: "Estado",
    type: "select",
    required: true,
    defaultValue: "pendiente",
    index: true,
    options: opcionesDe(ESTADOS_DE_COBRO, ETIQUETAS_DE_ESTADO),
  },
  {
    name: "idDelCobroDelDebito",
    label: "Id del cobro del débito",
    type: "text",
    unique: true,
    admin: { description: "En un período automático, el id del cobro del débito (authorized_payment): es la clave del período (D48)." },
  },
  { name: "idDelDebito", label: "Id del débito", type: "text", admin: { description: "De qué débito vino." } },
  {
    name: "idDelPago",
    label: "Id del pago",
    type: "text",
    unique: true,
    admin: { description: "El id del pago en Mercado Pago: el último intento o, si el cobro se aprobó, el del pago aprobado, que no se reemplaza. Los intentos rechazados anteriores no se guardan." },
  },
  {
    name: "referencia",
    label: "Referencia",
    type: "text",
    required: true,
    unique: true,
    defaultValue: () => nuevaReferencia(),
    validate: (valor: string | null | undefined) =>
      typeof valor === "string" && /^[a-z2-7]{24}$/.test(valor) ? true : "La referencia son 24 caracteres al azar.",
    admin: { description: "El external_reference de un cobro único." },
  },
  {
    name: "aprobadoEn",
    label: "Aprobado el",
    type: "date",
    admin: { date: { pickerAppearance: "dayAndTime" }, description: "Se escribe una vez, la primera vez que el cobro pasa a aprobado." },
  },
  {
    name: "diasAdelantados",
    label: "Días adelantados",
    type: "number",
    admin: { description: "En un pago automático que llegó tarde, cuántos días del período siguiente pagó por adelantado (D41)." },
  },
  { name: "venceEl", label: "Vence el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" }, description: "Hasta cuándo se puede pagar (link o transferencia)." } },
  {
    name: "idDelLink",
    label: "Id del link",
    type: "text",
    admin: { description: "En un cobro único por Mercado Pago, el id de la preferencia. Vacío mientras el link está pedido y Mercado Pago no contestó (D58)." },
  },
  { name: "urlDePago", label: "Dirección de pago", type: "text", admin: { description: "El link de Checkout Pro que abre quien paga." } },
  {
    name: "transferencia",
    label: "Transferencia",
    type: "group",
    fields: [
      { name: "informadaEn", label: "Informada el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "datosQueInformo", label: "Lo que informó", type: "text", maxLength: 300 },
      { name: "confirmadaPor", label: "Confirmada por", type: "relationship", relationTo: "usuarios" },
      { name: "confirmadaEn", label: "Confirmada el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      {
        name: "correoDeQuienResolvio",
        label: "Correo de quien la confirmó o la rechazó",
        type: "text",
        // Una copia en texto (D81): `confirmadaPor` queda vacía si se borra a la persona, como en `cambios-de-acceso`. Es el correo de
        // alguien de Axs, no del cliente: lo lee solo quien administra los cobros.
        access: { read: reglaDeCampo("cobros.administrar") },
        admin: { description: "Queda aunque se borre a la persona. Lo ve solo quien administra los cobros." },
      },
      { name: "motivoDelRechazo", label: "Motivo del rechazo", type: "text", maxLength: 300, admin: { description: "Lo que Axs le dice al cliente al rechazarla." } },
    ],
  },
  { name: "factura", label: "Factura", type: "textarea", admin: { description: "Texto libre que llena Axs al emitir la factura a mano." } },
  {
    name: "historial",
    label: "Historial",
    type: "array",
    admin: { description: "Cada cambio de estado del cobro. Solo se agrega." },
    fields: [
      { name: "en", label: "Cuándo", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "de", label: "De", type: "select", options: opcionesDe(ESTADOS_DE_COBRO, ETIQUETAS_DE_ESTADO) },
      { name: "a", label: "A", type: "select", required: true, options: opcionesDe(ESTADOS_DE_COBRO, ETIQUETAS_DE_ESTADO) },
      {
        name: "fuente",
        label: "Fuente",
        type: "select",
        options: opcionesDe(FUENTES_DE_UN_CAMBIO_DE_COBRO, { aviso: "Aviso", conciliacion: "Conciliación", panel: "Panel" }),
      },
      { name: "quien", label: "Quién", type: "text" },
    ],
  },
];

export const Cobros: CollectionConfig = {
  slug: "cobros",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote: las acciones en masa del panel arman su `where` sin el filtro del espacio.
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Cobro", plural: "Cobros" },
  typescript: { interface: "Cobro" },
  admin: {
    useAsTitle: "referencia",
    defaultColumns: ["clienta", "concepto", "monto", "medio", "estado", "aprobadoEn"],
    hidden: ocultarSinPermiso("cobros.ver"),
    baseFilter: filtroDelEspacio("clienta"),
  },
  access: {
    read: regla("cobros.ver", { campoClienta: "clienta" }),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      soloElSistemaCambia(MENSAJE_DEL_SISTEMA),
      camposQueNoCambian(["clienta", "referencia"], MENSAJE_DE_LO_QUE_NO_CAMBIA),
      elHistorialSoloCrece(["en", "de", "a", "fuente", "quien"]),
    ],
    beforeDelete: [noSeBorra(MENSAJE_DEL_BORRADO)],
  },
  fields: camposQueNingunaPersonaEscribe(campos),
};
