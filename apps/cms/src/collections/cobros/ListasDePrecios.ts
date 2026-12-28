import { ValidationError } from "payload";
import { number } from "payload/shared";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionConfig,
  Field,
  NumberFieldValidation,
  PayloadRequest,
} from "payload";
import { diaArgentino, sumarDias } from "../../cobros/dominio/periodos";
import { diasDeCobros } from "../../globals/Parametros";
import type { ListaDePrecios } from "../../payload-types";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { ReglaIncumplida } from "../../permisos/errores";
import { diaDeCalendario } from "../../secciones/contrato/promocion";
import { claveDelCandadoDeUnaLista, tomarOtroCandado } from "../../cobros/servicios/candado";
import { abrirElRegistro, comprobarQueSeAnoto, rechazarLoteSinTransaccion } from "../registroDeCambios";
import { registrarCambioDeUnaLista, rechazarCambioDeUnaListaSinTransaccion } from "./registrarParametros";

/**
 * Las listas de precios (diseño de suscripciones y cobros, secciones 5 y 13): una fila por lista con su `vigenteDesde`, un día
 * de Argentina. Vale la última lista cuya fecha ya llegó (`listaVigente`); un precio nuevo es una lista nueva, y así la historia
 * de precios queda sola.
 *
 * - Leerla: `parametros.ver`. Crearla, editarla y borrarla: `precios.editar`. Los dos son de nivel plataforma: ninguna persona de
 *   un cliente las ve (la clienta ve los precios por la API pública de la tarea 13, que no pasa por acá).
 * - Una lista que ya empezó (D31) o que ya se avisó (`primerAvisoEn` escrito, D51) no se edita ni se borra. Lo juzgan los hooks
 *   `beforeChange` y `beforeDelete`, no el acceso: con `overrideAccess` el acceso no corre y lo mismo vale para el sistema. Los dos toman
 *   el candado de la lista y la releen de la base antes de juzgar: `cobros:avanzar` escribe `primerAvisoEn` con ese mismo candado, así
 *   una edición que corre a la vez que el primer aviso nunca se confirma después del correo con los precios de antes (arrastre de la
 *   tarea 4). `cobros:avanzar` escribe `primerAvisoEn` con `payload.update` y `overrideAccess` en una lista que todavía no rige, y directo
 *   en la base (`payload.db.update`) si el aviso sale tarde, con la lista ya vigente.
 * - Una lista nueva empieza al menos `diasDeAvisoDeAumento` días después de hoy (el parámetro de `parametros`, sección 17), para
 *   avisar a los clientes (sección 13). La primera de todas, no.
 * - Cada monto que cambia deja una entrada en `cambios-de-parametros`, en la misma transacción (`registrarParametros.ts`).
 */

const MENSAJE_DE_LISTA_VIGENTE = "Una lista de precios que ya empezó no se cambia: creá una nueva.";
const MENSAJE_DE_LISTA_AVISADA = "Una lista de precios que ya se avisó no se cambia: creá una nueva.";
const MENSAJE_DE_PESOS = "Los precios van en pesos enteros, sin centavos.";
const MENSAJE_DE_PRECIO_MINIMO = "Un precio es de 1 peso o más.";

function mensajeDeLaFechaCercana(dias: number): string {
  return `Una lista nueva tiene que empezar al menos ${dias} días después de hoy, para avisar a los clientes.`;
}

/**
 * Es un monto en pesos: un entero de 1 en adelante. El mensaje va antes que el de Payload, que también mira el tipo pero responde
 * en inglés.
 */
const validarPesos: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && !Number.isInteger(valor)) return MENSAJE_DE_PESOS;
  if (typeof valor === "number" && valor < 1) return MENSAJE_DE_PRECIO_MINIMO;
  return number(valor, opciones);
};

const validarCuotas: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && (!Number.isInteger(valor) || valor < 1 || valor > 12)) {
    return "Las cuotas del diseño van de 1 a 12.";
  }
  return number(valor, opciones);
};

const validarDescuentoAnual: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && (!Number.isInteger(valor) || valor < 0 || valor > 90)) {
    return "El descuento anual va de 0 a 90 por ciento.";
  }
  return number(valor, opciones);
};

const campoDePesos = (name: string, label: string): Field => ({
  name,
  type: "number",
  label,
  required: true,
  min: 1,
  validate: validarPesos,
  admin: { step: 1, description: "En pesos enteros, sin centavos." },
});

/** Cada plan y cada extra: el nombre y la descripción que muestra el sitio de Axs, y su monto. */
const camposDeTexto: Field[] = [
  { name: "nombre", type: "text", label: "Nombre", required: true, maxLength: 80, admin: { description: "Cómo se llama en el sitio de Axs." } },
  { name: "descripcion", type: "textarea", label: "Descripción", required: true, maxLength: 500 },
];

function campoDeExtra(name: string, label: string): Field {
  return {
    name,
    type: "group",
    label,
    fields: [
      ...camposDeTexto,
      campoDePesos("monto", "Monto"),
      {
        name: "desde",
        type: "checkbox",
        label: "El monto es «desde»",
        defaultValue: false,
        admin: { description: "El precio final depende del trabajo: el sitio muestra «desde» antes del monto." },
      },
    ],
  };
}

/** `AAAA-MM-DD` del día de Argentina que guarda el campo de fecha, o `null` si no se lee. */
function diaDeLaLista(valor: unknown): string | null {
  return typeof valor === "string" ? diaDeCalendario(valor) : null;
}

/**
 * ¿Esa lista ya no se puede cambiar? Devuelve el mensaje, o `null` si todavía se puede. Falla cerrado: una fecha que no se lee se
 * trata como una lista que ya empezó. La vigente se juzga primero: una lista ya empezada se llama así aunque también se haya avisado.
 */
function motivoDeCierre(lista: { vigenteDesde?: unknown; primerAvisoEn?: unknown }, ahora: Date): string | null {
  const dia = diaDeLaLista(lista.vigenteDesde);
  if (dia === null || dia <= diaArgentino(ahora)) return MENSAJE_DE_LISTA_VIGENTE;
  if (lista.primerAvisoEn) return MENSAJE_DE_LISTA_AVISADA;
  return null;
}

/**
 * La lista guardada, leída de la base con la petición de quien la cambia. Con una transacción (un cambio de una lista siempre la tiene:
 * `rechazarCambioDeUnaListaSinTransaccion`), antes toma el candado de la lista, el mismo con que `cobros:avanzar` escribe el primer aviso:
 * así lee lo que ese aviso ya confirmó, y el aviso espera a que este cambio termine.
 */
async function listaGuardada(req: PayloadRequest, id: number | string): Promise<ListaDePrecios | null> {
  if (req.transactionID !== undefined) await tomarOtroCandado(req, claveDelCandadoDeUnaLista(id));
  return req.payload.db.findOne<ListaDePrecios>({ collection: "listas-de-precios", where: { id: { equals: id } }, req });
}

/**
 * Una lista que ya empezó o que ya se avisó no se edita (D31, D51). Se juzga sobre lo guardado, releído con el candado de la lista
 * (`originalDoc`, que `select` no recorta, se leyó antes de esperarlo), nunca sobre lo que llega.
 */
export const rechazarEditarUnaListaCerrada: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update") return data;
  const id = (originalDoc as { id?: number | string } | undefined)?.id;
  const guardada = (id === undefined ? null : await listaGuardada(req, id)) ?? originalDoc ?? {};
  const motivo = motivoDeCierre(guardada as Record<string, unknown>, new Date());
  if (motivo !== null) throw new ReglaIncumplida(motivo);
  return data;
};

/** Lo que `delete` lee de la lista: lo guardado, con la petición de quien borra (la `doc` de un hook de borrado no se recibe). */
export const rechazarBorrarUnaListaCerrada: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const guardada = await listaGuardada(req, id);
  if (!guardada) return;
  const motivo = motivoDeCierre(guardada, new Date());
  if (motivo !== null) throw new ReglaIncumplida(motivo);
};

/**
 * Una lista nueva empieza al menos `diasDeAvisoDeAumento` días adelante (sección 13), también cuando se le cambia la fecha a una
 * que todavía no rige. La primera de todas queda afuera. Una edición que deja la fecha como estaba no se juzga: la lista pudo
 * entrar en la ventana de aviso mientras esperaba, y corregirle un precio no cambia el aviso.
 */
export const pedirLosDiasDeAviso: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const dia = diaDeLaLista(data["vigenteDesde"]);
  if (operation === "update" && dia !== null && dia === diaDeLaLista((originalDoc as Record<string, unknown> | undefined)?.["vigenteDesde"])) return data;
  if (operation === "create" && (await hayOtrasListas(req)) === false) return data;
  const { diasDeAvisoDeAumento: dias } = await diasDeCobros(req);
  const primerDiaPosible = diaArgentino(sumarDias(new Date(), dias));
  // Una fecha que falta o no se lee la rechaza la validación del campo, que corre después de este hook.
  if (dia === null || dia >= primerDiaPosible) return data;
  throw new ValidationError({ errors: [{ message: mensajeDeLaFechaCercana(dias), path: "vigenteDesde" }], req }, req.t);
};

async function hayOtrasListas(req: PayloadRequest): Promise<boolean> {
  const { totalDocs } = await req.payload.db.count({ collection: "listas-de-precios", req });
  return totalDocs > 0;
}

export const ListasDePrecios: CollectionConfig = {
  slug: "listas-de-precios",
  labels: { singular: "Lista de precios", plural: "Precios" },
  typescript: { interface: "ListaDePrecios" },
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote: cada lista se juzga sola y el panel no tiene por qué ofrecer el lote.
  disableBulkEdit: true,
  disableBulkDelete: true,
  admin: {
    useAsTitle: "vigenteDesde",
    defaultColumns: ["vigenteDesde", "generico.mensual", "aMedida.mensual", "descuentoAnual"],
    hidden: ocultarSinPermiso("parametros.ver"),
  },
  defaultSort: "-vigenteDesde",
  access: {
    read: regla("parametros.ver"),
    create: regla("precios.editar"),
    update: regla("precios.editar"),
    delete: regla("precios.editar"),
  },
  hooks: {
    beforeOperation: [abrirElRegistro, rechazarLoteSinTransaccion("varias listas de precios"), rechazarCambioDeUnaListaSinTransaccion],
    beforeChange: [rechazarEditarUnaListaCerrada, pedirLosDiasDeAviso],
    beforeDelete: [rechazarBorrarUnaListaCerrada],
    // El registro de cambios se escribe dentro de la transacción de la operación (registrarParametros.ts).
    afterChange: [registrarCambioDeUnaLista],
    afterOperation: [comprobarQueSeAnoto],
  },
  fields: [
    {
      name: "vigenteDesde",
      type: "date",
      label: "Vigente desde",
      required: true,
      index: true,
      admin: {
        description: "El día en que empieza a valer, en hora de Argentina. Tiene que dar tiempo de avisar a los clientes.",
        date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" },
      },
    },
    {
      name: "primerAvisoEn",
      type: "date",
      label: "Primer aviso",
      // Lo escribe solo `cobros:avanzar` al mandar el primer aviso de aumento (D51): nadie lo cambia desde el panel ni por la API.
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, description: "Cuándo se mandó el primer aviso a los clientes. Desde ahí la lista no se cambia." },
    },
    {
      name: "generico",
      type: "group",
      label: "Plan genérico",
      fields: [...camposDeTexto, campoDePesos("mensual", "Precio mensual")],
    },
    {
      name: "aMedida",
      type: "group",
      label: "Plan a medida",
      fields: [
        ...camposDeTexto,
        campoDePesos("mensual", "Precio mensual"),
        campoDePesos("diseno", "Precio del diseño"),
        {
          name: "cuotasDelDiseno",
          type: "number",
          label: "Cuotas del diseño",
          required: true,
          min: 1,
          max: 12,
          validate: validarCuotas,
          admin: { step: 1 },
        },
      ],
    },
    {
      name: "descuentoAnual",
      type: "number",
      label: "Descuento anual (por ciento)",
      required: true,
      min: 0,
      max: 90,
      validate: validarDescuentoAnual,
      admin: { step: 1, description: "Lo que se descuenta de doce meses cuando el cliente paga por año." },
    },
    {
      name: "extras",
      type: "group",
      label: "Extras",
      fields: [
        campoDeExtra("seccionAdicional", "Sección adicional"),
        campoDeExtra("seccionNueva", "Sección nueva a medida"),
        campoDeExtra("cargaDeContenido", "Carga del contenido"),
        campoDeExtra("dominio", "Configuración del dominio"),
        campoDeExtra("productoDeLujo", "Producto nuevo en una sección de lujo"),
      ],
    },
  ],
};
