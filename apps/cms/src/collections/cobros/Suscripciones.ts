import { CLAVES_DE_PLAN, PERIODICIDADES } from "@axs/cms-client/claves";
import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, CollectionConfig, Field } from "payload";
import { ESTADOS_DE_DEBITO, ESTADOS_DE_SUSCRIPCION } from "../../cobros/dominio/estados";
import { nuevaReferencia } from "../../cobros/dominio/dinero";
import { filtroDelEspacio } from "../../panel/filtroDelEspacio";
import { ocultarSinPermiso, regla, reglaDeCampo } from "../../permisos/acceso";
import { ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { camposQueNingunaPersonaEscribe, camposQueNoCambian, elHistorialSoloCrece, noSeBorra, opcionesDe, soloElSistemaCambia, validarPesosEnteros } from "./reglasDeLibros";

/**
 * Las suscripciones (diseño de suscripciones y cobros, sección 6): qué paga cada cliente, cada cuánto, por qué medio y hasta
 * cuándo está pagado su servicio. Una clienta tiene a lo sumo una suscripción no terminada; las anteriores quedan como historia.
 *
 * - **Aislamiento.** Leerlas es `cobros.ver` con `campoClienta: "clienta"` (la regla filtra por las clientas de la persona;
 *   `cobros.administrar` requiere `cobros.ver`, y su alcance es `todas`, D59). Sin `campoClienta` una persona de un cliente leería las
 *   de todos.
 * - **Nadie las escribe.** Crear, editar y borrar son `false` para toda persona, también el Dueño de Axs: las escriben los servicios
 *   de cobros con `peticionDelSistema`, que es el actor de sistema. El acceso de campo cierra además cada campo, y el hook
 *   `soloElSistemaCambia` cierra la API local con `overrideAccess`, donde ni el acceso de la colección ni el de los campos corren.
 *   Axs cambia una suscripción por las acciones del panel, que pasan por esos mismos servicios y dejan su entrada en `historial`.
 * - **Nadie la borra,** tampoco con `overrideAccess` ni el sistema: sin cobros, desaparece solo con su cliente, cuyo borrado usa
 *   `db.deleteMany`, que no corre hooks (`Clientas.ts`).
 * - **Una sola viva por cliente.** Lo juzga el hook con el mensaje de siempre y lo garantiza la base con un índice único parcial
 *   (la migración), para dos pedidos que llegan a la vez.
 * - **Un solo débito vigente** (D47), con otro índice único parcial. Nadie escribe `debitos` salvo las funciones de
 *   `cobros/servicios/debitos.ts`.
 * - **El historial solo crece.** Cada cambio de estado agrega su entrada; ninguna se quita ni se reescribe.
 * - **Una cortesía lleva su motivo.** Una suscripción sin cobro, que la crea quien administra los cobros.
 */

const MENSAJE_DE_VARIAS_VIVAS = "Este cliente ya tiene una suscripción.";
const MENSAJE_DE_CORTESIA = "Una cortesía lleva su motivo, de 5 a 200 caracteres.";
const MENSAJE_DEL_SISTEMA = "Las suscripciones las escribe solo el sistema.";
const MENSAJE_DE_LO_QUE_NO_CAMBIA = "Una suscripción no cambia de cliente ni de referencia.";
const MENSAJE_DEL_BORRADO = "Las suscripciones no se borran.";

/** Una suscripción en estos estados ya no cuenta como viva: la clienta puede tener otra. */
export const ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA = ["dadaDeBaja", "borrada"] as const;

const MOTIVO_MINIMO = 5;
const MOTIVO_MAXIMO = 200;

const FORMA_DE_LA_REFERENCIA = /^[a-z2-7]{24}$/;

const ETIQUETAS_DE_PLAN = { generico: "Genérico", aMedida: "A medida" };
const ETIQUETAS_DE_PERIODICIDAD = { mensual: "Mensual", anual: "Anual" };
const ETIQUETAS_DE_ESTADO = {
  pendiente: "Pendiente",
  activa: "Activa",
  enGracia: "En gracia",
  pausada: "Pausada",
  vencida: "Vencida",
  dadaDeBaja: "Dada de baja",
  borrada: "Borrada",
};
const ETIQUETAS_DE_ESTADO_DE_DEBITO = {
  pedido: "Pedido",
  pendiente: "Pendiente",
  autorizado: "Autorizado",
  pausado: "Pausado",
  cancelando: "Cancelando",
  cancelado: "Cancelado",
};

/**
 * Una cortesía lleva su motivo, de 5 a 200 caracteres. Se juzga sobre lo que quedaría guardado (lo que llega sobre lo guardado) y no
 * sobre las claves del pedido: pasar una suscripción a cortesía sin tocar el motivo también se rechaza.
 */
const pedirElMotivoDeLaCortesia: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const guardada = (originalDoc ?? {}) as Record<string, unknown>;
  const medio = data["medio"] !== undefined ? data["medio"] : guardada["medio"];
  if (medio !== "cortesia") return data;
  const motivo = data["motivoDeCortesia"] !== undefined ? data["motivoDeCortesia"] : guardada["motivoDeCortesia"];
  const largo = typeof motivo === "string" ? motivo.trim().length : 0;
  if (largo >= MOTIVO_MINIMO && (motivo as string).length <= MOTIVO_MAXIMO) return data;
  throw new ValidationError({ errors: [{ message: MENSAJE_DE_CORTESIA, path: "motivoDeCortesia" }], req }, req.t);
};

/** Lo que dice el alta de un cliente cuyo contenido se borró (D90, ronda 1 de la tarea 22b). */
export const MENSAJE_DE_UN_CLIENTE_BORRADO = "El contenido de este cliente se borró: no puede tener una suscripción nueva.";

/**
 * Un cliente anonimizado por «Borrar el contenido» no vuelve a tener una suscripción, por ningún camino (el alta del genérico, el a medida de
 * Axs, las cortesías, una carga): quedaría con servicio y sin contenido, y su contenido ya no se podría volver a borrar. Se lee lo guardado
 * en la transacción de quien crea. El alta y el borrado toman el mismo candado `alta:<clienta>`, así un alta que llega mientras se borra
 * espera y ve el cliente anonimizado.
 */
const noSeDaDeAltaUnClienteBorrado: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  const clienta = idDeRelacion(data["clienta"]);
  if (clienta === undefined) return data;
  const guardada = await req.payload.db.findOne<{ id: number; anonimizadaEn?: string | null }>({ collection: "clientas", where: { id: { equals: clienta } }, req });
  if (guardada?.anonimizadaEn != null) throw new ReglaIncumplida(MENSAJE_DE_UN_CLIENTE_BORRADO);
  return data;
};

/**
 * Una clienta tiene a lo sumo una suscripción viva (no `dadaDeBaja` ni `borrada`). Se cuentan las demás de la misma clienta contra lo
 * que quedaría guardado. Dos pedidos a la vez los frena el índice único parcial de la base.
 */
const unaSolaViva: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const guardada = (originalDoc ?? {}) as Record<string, unknown>;
  const estado = data["estado"] !== undefined ? data["estado"] : (guardada["estado"] ?? "pendiente");
  if ((ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly unknown[]).includes(estado)) return data;
  const clienta = idDeRelacion(data["clienta"] !== undefined ? data["clienta"] : guardada["clienta"]);
  if (clienta === undefined) return data;
  const propia = idDeRelacion(guardada["id"]);
  const { totalDocs } = await req.payload.db.count({
    collection: "suscripciones",
    where: {
      and: [
        { clienta: { equals: clienta } },
        { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } },
        ...(propia === undefined ? [] : [{ id: { not_equals: propia } }]),
      ],
    },
    req,
  });
  if (totalDocs > 0) throw new ReglaIncumplida(MENSAJE_DE_VARIAS_VIVAS);
  return data;
};

const campos: Field[] = [
  {
    name: "clienta",
    label: "Cliente",
    type: "relationship",
    relationTo: "clientas",
    required: true,
    index: true,
  },
  { name: "plan", label: "Plan", type: "select", required: true, options: opcionesDe(CLAVES_DE_PLAN, ETIQUETAS_DE_PLAN) },
  { name: "periodicidad", label: "Periodicidad", type: "select", required: true, options: opcionesDe(PERIODICIDADES, ETIQUETAS_DE_PERIODICIDAD) },
  {
    name: "medio",
    label: "Medio de pago",
    type: "select",
    required: true,
    options: opcionesDe(["automatico", "transferencia", "cortesia"], { automatico: "Débito automático", transferencia: "Transferencia", cortesia: "Cortesía" }),
  },
  {
    name: "estado",
    label: "Estado",
    type: "select",
    required: true,
    defaultValue: "pendiente",
    index: true,
    options: opcionesDe(ESTADOS_DE_SUSCRIPCION, ETIQUETAS_DE_ESTADO),
  },
  {
    name: "monto",
    label: "Monto de cada período",
    type: "number",
    required: true,
    min: 0,
    validate: validarPesosEnteros,
    admin: { step: 1, description: "En pesos, ya con el cupón." },
  },
  {
    name: "montoSinCupon",
    label: "Precio de lista",
    type: "number",
    required: true,
    min: 0,
    validate: validarPesosEnteros,
    admin: { step: 1, description: "El precio que valía al contratar o en el último reajuste." },
  },
  { name: "cupon", label: "Cupón", type: "relationship", relationTo: "cupones" },
  { name: "descuento", label: "Descuento del cupón", type: "number", admin: { description: "Copia del cupón: cambiar o apagar el cupón no cambia lo contratado." } },
  { name: "periodosConDescuento", label: "Períodos con descuento", type: "number" },
  { name: "pagadoHasta", label: "Pagado hasta", type: "date", index: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "inicioDelServicio", label: "Inicio del servicio", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  {
    name: "referencia",
    label: "Referencia",
    type: "text",
    required: true,
    unique: true,
    defaultValue: () => nuevaReferencia(),
    validate: (valor: string | null | undefined) =>
      typeof valor === "string" && FORMA_DE_LA_REFERENCIA.test(valor) ? true : "La referencia son 24 caracteres al azar.",
    admin: { description: "El external_reference en Mercado Pago. Nunca lleva datos personales." },
  },
  {
    name: "debitos",
    label: "Débitos",
    type: "array",
    admin: { description: "Uno por cada débito que se pidió alguna vez. A lo sumo uno es vigente (D47)." },
    fields: [
      {
        name: "idDelDebito",
        label: "Id en Mercado Pago",
        type: "text",
        unique: true,
        admin: { description: "El id del preapproval. Vacío hasta que Mercado Pago contesta." },
      },
      { name: "intento", label: "Intento", type: "number", required: true, min: 1 },
      {
        name: "estado",
        label: "Estado",
        type: "select",
        required: true,
        options: opcionesDe(ESTADOS_DE_DEBITO, ETIQUETAS_DE_ESTADO_DE_DEBITO),
      },
      { name: "vigente", label: "Vigente", type: "checkbox", defaultValue: false },
      { name: "urlDePago", label: "Dirección de pago", type: "text" },
      { name: "inicio", label: "Inicio", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "canceladoEn", label: "Cancelado el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      {
        name: "intentosDeCancelar",
        label: "Cancelaciones que no entraron",
        type: "number",
        min: 0,
        admin: { description: "Cuántas veces la conciliación pidió cancelar este débito sin que entrara. Con cinco abre una revisión." },
      },
    ],
  },
  { name: "bajaPedidaEn", label: "Baja pedida el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "motivoDeBaja", label: "Motivo de la baja", type: "text" },
  {
    name: "terminadaEn",
    label: "Terminada el",
    type: "date",
    admin: {
      date: { pickerAppearance: "dayAndTime" },
      description: "Cuándo terminó el servicio por baja, arrepentimiento o borrado. Con esto escrito, ningún pago extiende (D40).",
    },
  },
  {
    name: "disenoEmpezadoEn",
    label: "Diseño empezado el",
    type: "date",
    // Lo lee quien ve los cobros (la colección ya lo pide). Nadie lo escribe por la API: lo marca `marcarElDisenoEmpezado`, con
    // `cobros.administrar`, como el sistema (D87, ronda 1).
    access: { read: reglaDeCampo("cobros.ver") },
    admin: {
      date: { pickerAppearance: "dayAndTime" },
      description: "Desde cuándo Axs trabaja en el diseño a medida. Con esto escrito, el arrepentimiento ya no devuelve el diseño (D14). Lo marca solo quien administra los cobros.",
    },
  },
  {
    name: "motivoDeCortesia",
    label: "Motivo de la cortesía",
    type: "text",
    admin: { description: "Obligatorio cuando el medio es cortesía: de 5 a 200 caracteres." },
  },
  { name: "seBorraDesde", label: "El contenido se puede borrar desde", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  {
    name: "correoDelPagador",
    label: "Correo de quien paga",
    type: "text",
    // Un dato personal: lo lee solo quien tiene `cobros.ver` (y el sistema, que lee con `overrideAccess`). Nunca va a un log.
    access: { read: reglaDeCampo("cobros.ver") },
    // Se guarda recortado y en minúsculas, lo escriba quien lo escriba (el alta, el panel de Axs, el proyecto 6): así lo compara el
    // arrepentimiento sin sesión. Un hook de campo corre también con `overrideAccess` (ronda 1 de la tarea 21b).
    hooks: { beforeChange: [({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value)] },
    admin: { description: "El correo con que se pidió el débito. Con él se repite un pedido que se cortó (D79)." },
  },
  {
    name: "urlDeRetorno",
    label: "Dirección de vuelta del pago",
    type: "text",
    access: { read: reglaDeCampo("cobros.ver") },
    admin: { description: "A dónde vuelve quien paga desde Mercado Pago. Es una de las direcciones permitidas (D60)." },
  },
  {
    name: "cambioPendiente",
    label: "Cambio de plan pedido",
    type: "group",
    admin: { description: "Vale desde el período siguiente (D21)." },
    fields: [
      { name: "plan", label: "Plan", type: "select", options: opcionesDe(CLAVES_DE_PLAN, ETIQUETAS_DE_PLAN) },
      { name: "periodicidad", label: "Periodicidad", type: "select", options: opcionesDe(PERIODICIDADES, ETIQUETAS_DE_PERIODICIDAD) },
      { name: "pedidoEn", label: "Pedido el", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "pedidoPor", label: "Pedido por", type: "relationship", relationTo: "usuarios" },
    ],
  },
  {
    name: "historial",
    label: "Historial",
    type: "array",
    admin: { description: "Cada cambio de estado. Solo se agrega." },
    fields: [
      { name: "en", label: "Cuándo", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
      { name: "de", label: "De", type: "select", options: opcionesDe(ESTADOS_DE_SUSCRIPCION, ETIQUETAS_DE_ESTADO) },
      { name: "a", label: "A", type: "select", required: true, options: opcionesDe(ESTADOS_DE_SUSCRIPCION, ETIQUETAS_DE_ESTADO) },
      { name: "porque", label: "Por qué", type: "text" },
      { name: "quien", label: "Quién", type: "text" },
    ],
  },
];

export const Suscripciones: CollectionConfig = {
  slug: "suscripciones",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote: las acciones en masa del panel arman su `where` sin el filtro del espacio.
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Suscripción", plural: "Suscripciones" },
  typescript: { interface: "Suscripcion" },
  admin: {
    useAsTitle: "referencia",
    defaultColumns: ["clienta", "plan", "periodicidad", "medio", "estado", "pagadoHasta"],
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
      elHistorialSoloCrece(["en", "de", "a", "porque", "quien"]),
      pedirElMotivoDeLaCortesia,
      noSeDaDeAltaUnClienteBorrado,
      unaSolaViva,
    ],
    beforeDelete: [noSeBorra(MENSAJE_DEL_BORRADO)],
  },
  fields: camposQueNingunaPersonaEscribe(campos),
};
