import { CLAVES_DE_MOLDE_GENERICO, CLAVES_DE_PLAN, ESTADOS_DEL_ALTA, OPCIONES_DE_COLOR } from "@axs/cms-client/claves";
import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionConfig, Field } from "payload";
import { nuevaReferencia } from "../cobros/dominio/dinero";
import { esTransicionValida, mensajeDeLaTransicionInvalida } from "../altas/dominio/transiciones";
import { camposQueNingunaPersonaEscribe, camposQueNoCambian, elHistorialSoloCrece, opcionesDe, soloElSistemaCambia } from "./cobros/reglasDeLibros";
import { ocultarSinPermiso, regla } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";

/**
 * Las altas (diseño del alta con vista previa, sección 6, D59, D64 y D69): una fila por alta o consulta. No va en `clientas`: una
 * consulta no tiene cliente, y lo que se guarda del formulario (el correo, la huella de la dirección) se borra cuando vence sin
 * tocar al cliente.
 *
 * - **Es de plataforma.** La lee solo quien tiene `altas.ver`, que exige alcance `todas`: ninguna persona de un cliente la ve,
 *   tampoco la de su propio cliente (lo que necesita lo ve en su panel). Por eso la regla no lleva `campoClienta`. El slug, `altas`,
 *   es el camino del REST de Payload: ninguna ruta propia usa `/api/altas` a secas (la que crea es `POST /api/altas/nueva`, D69).
 * - **Nadie la escribe por REST.** Crear, editar y borrar dan `false` para toda persona, también el Dueño de Axs: las escriben los
 *   servicios como sistema, y las acciones del panel pasan por ellos y dejan su entrada en `historial`. El acceso de campo cierra
 *   además cada campo, y `soloElSistemaCambia` cierra la API local con `overrideAccess`, donde ni el acceso de la colección ni el
 *   de los campos corren.
 * - **Las tres huellas no salen por REST,** ni para quien tiene `altas.ver` (D59): `huellaDeLaClave`, `huellaDelDesafio` y
 *   `huellaDeLaDireccion` tienen lectura `() => false`. Los servicios, que leen con `overrideAccess`, sí las ven. Como no se pueden
 *   leer, Payload tampoco deja usarlas de filtro.
 * - **Casi nadie la borra.** Solo el sistema, y solo una consulta: `altas:avanzar` limpia las de más de
 *   `altas.diasDeConservacionDeConsultas` días. Una alta genérica vencida o descartada queda como fila (el embudo la cuenta).
 * - **El estado cambia solo por las transiciones válidas** (`TRANSICIONES_DEL_ALTA`), también para el sistema.
 * - **El historial solo crece,** y la referencia, el origen y el plan no cambian nunca.
 * - **Un desafío vale una vez.** `huellaDelDesafio` y `huellaDeLaClave` son únicas (la base lo garantiza); una consulta no tiene
 *   clave y una alta de Axs no tiene desafío, así que las dos admiten faltar (en Postgres, varios `NULL` no chocan).
 */

/** Cómo salió el correo con los accesos (sección 10): `correoEnUso` es el de una persona que ya existía con ese correo. */
export const ENVIOS_DE_ACCESOS = ["pendiente", "enviado", "fallido", "correoEnUso"] as const;
export type EnvioDeAccesos = (typeof ENVIOS_DE_ACCESOS)[number];

/** Por qué la limpieza no venció un alta la última vez que la miró (sección 13). */
export const MOTIVOS_PARA_NO_VENCER = ["pagoEnCurso", "transferenciaInformada", "tocadaPorAxs"] as const;

const MENSAJE_DEL_SISTEMA = "Las altas las escribe solo el sistema.";
const MENSAJE_DE_LO_QUE_NO_CAMBIA = "Un alta no cambia de referencia, de origen ni de plan.";
const MENSAJE_DEL_BORRADO_POR_UNA_PERSONA = "Las altas las borra solo el sistema.";
const MENSAJE_DEL_BORRADO_DE_UN_ALTA = "Solo se borran las consultas viejas.";

const FORMA_DE_LA_REFERENCIA = /^[a-z2-7]{24}$/;
const LARGO_MAXIMO_DEL_RUBRO_LIBRE = 60;
const LARGO_MAXIMO_DEL_MENSAJE = 1000;

export const ETIQUETAS_DE_ORIGEN = { sola: "La persona sola", axs: "Axs" };
const ETIQUETAS_DE_PLAN = { generico: "Genérico", aMedida: "A medida" };
const ETIQUETAS_DE_ESTADO = {
  vistaPrevia: "Vista previa",
  pagando: "Pagando",
  pagada: "Pagada",
  vencida: "Vencida",
  descartada: "Descartada",
  consulta: "Consulta",
  contactada: "Contactada",
};
export const ETIQUETAS_DE_RUBRO = { marcaPersonal: "Marca personal", perfumes: "Perfumería", comercios: "Comercio" };
const ETIQUETAS_DE_ENVIO = { pendiente: "Pendiente", enviado: "Enviado", fallido: "Fallido", correoEnUso: "Correo ya en uso" };
const ETIQUETAS_DE_MOTIVO = { pagoEnCurso: "Pago en curso", transferenciaInformada: "Transferencia informada", tocadaPorAxs: "Tocada por Axs" };

/**
 * Cambiar de estado solo por una transición que está en `TRANSICIONES_DEL_ALTA`. Se juzga contra lo guardado (`originalDoc`): pasar
 * el estado que ya tiene, junto con otros cambios, no es una transición. Al crear no se mira: nace en el estado que le da quien la
 * arma (una alta genérica en `vistaPrevia`, una consulta en `consulta`).
 */
const soloTransicionesValidas: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  if (operation !== "update") return data;
  const nuevo: unknown = data["estado"];
  const guardado = (originalDoc as { estado?: unknown } | undefined)?.estado;
  if (nuevo === undefined || nuevo === guardado) return data;
  const conocido = (valor: unknown): valor is (typeof ESTADOS_DEL_ALTA)[number] => (ESTADOS_DEL_ALTA as readonly unknown[]).includes(valor);
  // Un valor que no es un estado lo rechaza el campo, con su mensaje; acá solo se juzgan los que lo son.
  if (!conocido(nuevo) || !conocido(guardado)) return data;
  if (!esTransicionValida(guardado, nuevo)) throw new ReglaIncumplida(mensajeDeLaTransicionInvalida(guardado, nuevo));
  return data;
};

/**
 * Borrar una alta lo hace solo el sistema, y solo si es una consulta (plan a medida). Vale también con `overrideAccess`: el acceso
 * de la colección ya cierra el REST, y sin esta barrera cualquiera con la API local borraría el embudo.
 */
const soloElSistemaBorraConsultas: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (!esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_DEL_BORRADO_POR_UNA_PERSONA);
  const guardada = await req.payload.db.findOne<{ id: number; plan?: string | null; estado?: string | null }>({ collection: "altas", where: { id: { equals: id } }, req });
  // Una consulta es del plan a medida, o la que dejó quien quería el genérico con el alta cerrada (estado `consulta` o `contactada`, sin
  // cliente ni sitio): las dos las limpia `altas:avanzar`. Una alta genérica con cliente, aunque esté vencida, no se borra nunca.
  const esUnaConsulta = guardada?.plan === "aMedida" || guardada?.estado === "consulta" || guardada?.estado === "contactada";
  if (guardada !== null && guardada !== undefined && !esUnaConsulta) throw new ReglaIncumplida(MENSAJE_DEL_BORRADO_DE_UN_ALTA);
};

/** Una huella: el resumen de un dato que no se guarda. Nadie la lee por REST; los servicios la leen como sistema. */
function campoDeHuella(nombre: string, etiqueta: string, descripcion: string, opciones: { unica: boolean; indice?: boolean }): Field {
  return {
    name: nombre,
    label: etiqueta,
    type: "text",
    ...(opciones.unica ? { unique: true } : {}),
    ...(opciones.indice === true ? { index: true } : {}),
    access: { read: () => false },
    admin: { description: descripcion, readOnly: true },
  };
}

const campos: Field[] = [
  {
    name: "referencia",
    label: "Referencia",
    type: "text",
    required: true,
    unique: true,
    defaultValue: () => nuevaReferencia(),
    validate: (valor: string | null | undefined) =>
      typeof valor === "string" && FORMA_DE_LA_REFERENCIA.test(valor) ? true : "La referencia son 24 caracteres al azar.",
    admin: { description: "El identificador público de la vista previa (`/alta/listo/<referencia>`). Nunca lleva datos personales." },
  },
  campoDeHuella("huellaDeLaClave", "Huella de la clave", "El resumen de la clave del enlace: la clave no se guarda. Única.", { unica: true }),
  campoDeHuella("huellaDelDesafio", "Huella del desafío", "El resumen del desafío anti-bots que se usó: un desafío vale una vez. Única.", { unica: true }),
  { name: "origen", label: "Origen", type: "select", required: true, options: opcionesDe(["sola", "axs"], ETIQUETAS_DE_ORIGEN) },
  { name: "plan", label: "Plan", type: "select", required: true, options: opcionesDe(CLAVES_DE_PLAN, ETIQUETAS_DE_PLAN) },
  {
    name: "estado",
    label: "Estado",
    type: "select",
    required: true,
    defaultValue: "vistaPrevia",
    index: true,
    options: opcionesDe(ESTADOS_DEL_ALTA, ETIQUETAS_DE_ESTADO),
  },
  { name: "rubro", label: "Rubro", type: "select", options: opcionesDe(CLAVES_DE_MOLDE_GENERICO, ETIQUETAS_DE_RUBRO) },
  { name: "rubroLibre", label: "Rubro (texto libre)", type: "text", maxLength: LARGO_MAXIMO_DEL_RUBRO_LIBRE },
  { name: "nombre", label: "Nombre", type: "text" },
  { name: "marca", label: "Marca", type: "text" },
  {
    name: "colores",
    label: "Colores",
    type: "select",
    hasMany: true,
    options: OPCIONES_DE_COLOR.map((opcion) => ({ value: opcion.clave, label: opcion.etiqueta })),
  },
  { name: "prefiereOscuro", label: "Prefiere fondo oscuro", type: "checkbox" },
  {
    name: "correo",
    label: "Correo",
    type: "text",
    // Se guarda recortado y en minúsculas, lo escriba quien lo escriba: así se compara con el de una persona que ya existe. Un hook de
    // campo corre también con `overrideAccess`.
    hooks: { beforeChange: [({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value)] },
    admin: { description: "Un dato personal: nunca va a un log. Se borra cuando la alta vence." },
  },
  { name: "whatsapp", label: "WhatsApp", type: "text" },
  { name: "mensaje", label: "Mensaje", type: "textarea", maxLength: LARGO_MAXIMO_DEL_MENSAJE },
  { name: "clienta", label: "Cliente", type: "relationship", relationTo: "clientas" },
  { name: "sitio", label: "Sitio", type: "relationship", relationTo: "sitios" },
  { name: "suscripcion", label: "Suscripción", type: "relationship", relationTo: "suscripciones" },
  {
    name: "venceEl",
    label: "Vence el",
    type: "date",
    index: true,
    admin: { date: { pickerAppearance: "dayAndTime" }, description: "Hasta cuándo vale la vista previa. Vacío en las de Axs: no vencen solas." },
  },
  {
    name: "condiciones",
    label: "Condiciones",
    type: "group",
    fields: [
      { name: "aceptadasEn", label: "Aceptadas el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "version", label: "Versión", type: "text" },
    ],
  },
  {
    name: "accesos",
    label: "Accesos",
    type: "group",
    fields: [
      { name: "envio", label: "Envío", type: "select", options: opcionesDe(ENVIOS_DE_ACCESOS, ETIQUETAS_DE_ENVIO) },
      { name: "entregadosEn", label: "Entregados el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "persona", label: "Persona", type: "relationship", relationTo: "usuarios" },
      { name: "intentos", label: "Intentos", type: "number", min: 0 },
    ],
  },
  campoDeHuella(
    "huellaDeLaDireccion",
    "Huella de la dirección",
    "El resumen de la dirección de quien la pidió, para el límite diario. `altas:avanzar` la borra a las 24 horas.",
    { unica: false },
  ),
  {
    name: "reabiertaEn",
    label: "Reabierta el",
    type: "date",
    admin: { date: { pickerAppearance: "dayAndTime" }, description: "La primera vez que alguien pidió el resumen más de 10 minutos después de crearla." },
  },
  { name: "intentosDePago", label: "Intentos de pago", type: "number", defaultValue: 0, min: 0, admin: { description: "Cuántas veces «Pagar» pidió un débito o una suscripción nuevos." } },
  {
    name: "transferenciaRechazada",
    label: "Transferencia rechazada",
    type: "group",
    fields: [
      { name: "avisadaEn", label: "Avisada el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "cobro", label: "Cobro", type: "relationship", relationTo: "cobros" },
    ],
  },
  { name: "creadaPor", label: "Creada por", type: "relationship", relationTo: "usuarios" },
  {
    name: "historial",
    label: "Historial",
    type: "array",
    admin: { description: "Cada cambio de estado. Solo se agrega." },
    fields: [
      { name: "en", label: "Cuándo", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "de", label: "De", type: "select", options: opcionesDe(ESTADOS_DEL_ALTA, ETIQUETAS_DE_ESTADO) },
      { name: "a", label: "A", type: "select", required: true, options: opcionesDe(ESTADOS_DEL_ALTA, ETIQUETAS_DE_ESTADO) },
      { name: "porque", label: "Por qué", type: "text" },
      { name: "quien", label: "Quién", type: "text" },
    ],
  },
  { name: "saltadaPorque", label: "La limpieza la saltó por", type: "select", options: opcionesDe(MOTIVOS_PARA_NO_VENCER, ETIQUETAS_DE_MOTIVO) },
  {
    name: "venciendoDesde",
    label: "Venciendo desde",
    type: "date",
    admin: {
      date: { pickerAppearance: "dayAndTime" },
      description:
        "La limpieza empezó a vencerla y espera el descarte del cobro fuera del candado. Mientras está escrito, cuenta como vencida para sus rutas y el panel (D64).",
    },
  },
];

export const Altas: CollectionConfig = {
  slug: "altas",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote: las acciones en masa del panel no pasan por los servicios.
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Alta", plural: "Altas" },
  typescript: { interface: "Alta" },
  admin: {
    useAsTitle: "referencia",
    defaultColumns: ["referencia", "estado", "plan", "origen", "rubro", "venceEl"],
    hidden: ocultarSinPermiso("altas.ver"),
  },
  defaultSort: "-createdAt",
  // El límite diario cuenta las altas de una dirección desde hace 24 horas: `huellaDeLaDireccion` y `createdAt` juntas.
  indexes: [{ fields: ["huellaDeLaDireccion", "createdAt"] }],
  access: {
    read: regla("altas.ver"),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      soloElSistemaCambia(MENSAJE_DEL_SISTEMA),
      camposQueNoCambian(["referencia", "origen", "plan"], MENSAJE_DE_LO_QUE_NO_CAMBIA),
      elHistorialSoloCrece(["en", "de", "a", "porque", "quien"]),
      soloTransicionesValidas,
    ],
    beforeDelete: [soloElSistemaBorraConsultas],
  },
  fields: camposQueNingunaPersonaEscribe(campos),
};
