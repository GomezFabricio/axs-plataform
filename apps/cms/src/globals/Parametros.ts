import type { Field, GlobalConfig, NumberField, Payload, PayloadRequest } from "payload";
import { email, number, select, text, textarea } from "payload/shared";
import type { EmailFieldValidation, NumberFieldValidation, SelectFieldValidation, TextFieldValidation, TextareaFieldValidation } from "payload/shared";
import { CLAVES_DE_MOLDE_GENERICO, MOLDES, type ClaveMoldeGenerico } from "@axs/cms-client";
import {
  CORREOS_INICIALES_DEL_ALTA,
  LARGOS_DE_LAS_CONDICIONES,
  MARCAS_DE_LOS_CORREOS_DEL_ALTA,
  TEXTO_INICIAL_DE_LAS_CONDICIONES,
  TIPOS_DE_CORREO_DEL_ALTA,
  type TipoDeCorreoDelAlta,
} from "../altas/textos";
import type { DiasDeCobro } from "../cobros/dominio/estados";
import {
  CORREOS_INICIALES,
  ESTADOS_CON_FRANJA,
  LARGOS_DE_TEXTO,
  TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TEXTOS_INICIALES_DE_LA_FRANJA,
  TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
  TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE,
  TIPOS_DE_CORREO,
  listaDeMarcas,
  marcasPermitidasDe,
  mensajeDeMarcaDesconocida,
  primeraMarcaDesconocida,
  type EstadoConFranja,
  type TextoDeCorreo,
  type TextoDeLaPaginaDelArrepentimiento,
  type TextosDeCobros,
  type TipoDeCorreo,
} from "../cobros/textos";
import { registrarCambioDeParametros, rechazarCambioDeParametrosSinTransaccion } from "../collections/cobros/registrarParametros";
import { ocultarSinPermiso, regla } from "../permisos/acceso";

/**
 * Horas que dura una contraseña provisoria cuando nace el global. Es el valor inicial del parámetro
 * `horasDeClaveProvisoria`, que después edita Axs.
 */
export const HORAS_DE_CLAVE_PROVISORIA_INICIAL = 24;

/**
 * Lo más que dura una provisoria: una semana. Una que dura más deja de ser provisoria (`decisiones.md`,
 * D10). El panel no deja guardar más; al calcular el vencimiento se vuelve a acotar, por si la base
 * guarda un valor de antes del tope.
 */
export const MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA = 168;

/**
 * Es una cantidad de horas: sin decimales y como mucho una semana. El tope va antes que la validación
 * de Payload, que también mira `max` pero responde en inglés ("169 is greater than the max allowed
 * Value of 168." en 3.93.0). Lo demás (obligatorio, mínimo) lo valida Payload.
 */
const validarCantidadDeHoras: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && valor > MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA) {
    return `Una contraseña provisoria dura como mucho ${MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA} horas (una semana).`;
  }
  const resultado = number(valor, opciones);
  if (resultado !== true) return resultado;
  return typeof valor === "number" && !Number.isInteger(valor) ? "Tiene que ser un número entero de horas." : true;
};

/**
 * Cuántos productos puede tener un cliente cuando nace el global (diseño del molde de perfumerías, sección 13). Es el valor
 * inicial del parámetro `maximoDeProductos`, que después edita Axs. Protege el peso de la página del catálogo y la base.
 */
export const MAXIMO_DE_PRODUCTOS_INICIAL = 300;

/** Los topes del parámetro: un cliente puede tener al menos un producto y nunca más de 2000. */
const TOPES_DEL_MAXIMO_DE_PRODUCTOS = { minimo: 1, maximo: 2000 } as const;

/**
 * Es una cantidad de productos: un entero entre los dos topes. El mensaje va antes que el de Payload, que también mira
 * `min` y `max` pero responde en inglés.
 */
const validarMaximoDeProductos: NumberFieldValidation = (valor, opciones) => {
  const { minimo, maximo } = TOPES_DEL_MAXIMO_DE_PRODUCTOS;
  if (typeof valor === "number" && (valor < minimo || valor > maximo || !Number.isInteger(valor))) {
    return `El máximo de productos va de ${minimo} a ${maximo}.`;
  }
  return number(valor, opciones);
};

/**
 * Los lugares que tiene un sitio de cada molde genérico cuando nace el global: cuántas secciones puede mostrar a la
 * vez (diseño, sección 4). Es el valor inicial del parámetro `lugaresPorMolde.<molde>`, que después edita Axs.
 */
export const LUGARES_INICIALES: Readonly<Record<ClaveMoldeGenerico, number>> = { marcaPersonal: 5, perfumes: 6, comercios: 6 };

/** Cómo se nombra cada molde genérico en la etiqueta de su parámetro de lugares. */
const NOMBRES_PARA_LOS_LUGARES: Readonly<Record<ClaveMoldeGenerico, string>> = {
  marcaPersonal: "marca personal",
  perfumes: "perfumería",
  comercios: "comercio",
};

/** Lo menos y lo más que puede tener un sitio de este molde: sus visibles mínimos y la cantidad de secciones que ofrece. */
function topesDeLugares(molde: ClaveMoldeGenerico): { minimo: number; maximo: number } {
  return { minimo: MOLDES[molde].minimoDeVisibles, maximo: Object.keys(MOLDES[molde].tipos).length };
}

/**
 * Un parámetro de lugares es una cantidad de secciones: un entero entre lo que el molde pide mostrar y lo que ofrece.
 * Los topes se leen del molde cuando se carga la configuración, así crecen solos cuando el molde suma secciones. El
 * mensaje va antes que el de Payload, que también mira `min` y `max` pero responde en inglés.
 */
function validarCantidadDeLugares(molde: ClaveMoldeGenerico): NumberFieldValidation {
  const { minimo, maximo } = topesDeLugares(molde);
  return (valor, opciones) => {
    if (typeof valor === "number" && (valor < minimo || valor > maximo)) {
      return `Un sitio de este molde necesita entre ${minimo} y ${maximo} lugares.`;
    }
    const resultado = number(valor, opciones);
    if (resultado !== true) return resultado;
    return typeof valor === "number" && !Number.isInteger(valor) ? "Tiene que ser un número entero de lugares." : true;
  };
}

function campoDeLugares(molde: ClaveMoldeGenerico): NumberField {
  const { minimo, maximo } = topesDeLugares(molde);
  return {
    name: molde,
    type: "number",
    label: `Lugares de un sitio de ${NOMBRES_PARA_LOS_LUGARES[molde]}`,
    required: true,
    defaultValue: LUGARES_INICIALES[molde],
    min: minimo,
    max: maximo,
    validate: validarCantidadDeLugares(molde),
    admin: {
      description: "Cuántas secciones puede mostrar a la vez. Un cliente suma más con sus lugares adicionales.",
    },
  };
}


/* ------------------------------------------------------------------------------------------------
 * Parámetros de cobros (diseño de suscripciones y cobros, sección 17).
 * --------------------------------------------------------------------------------------------- */

/**
 * Un parámetro numérico entero: su valor inicial, sus topes, lo que se cuenta (la unidad que dice el mensaje de un decimal) y cómo se
 * nombra. Lo usan los de cobros (días y horas) y los del alta (también consultas, altas y vistas previas).
 */
interface ParametroNumerico {
  name: string;
  label: string;
  inicial: number;
  minimo: number;
  maximo: number;
  unidad: string;
  /** El principio del mensaje de rango, con su verbo: «Los días de gracia van» de 1 a 30. */
  frase: string;
  descripcion: string;
}

/** Los parámetros de días y de horas de los cobros, con los valores iniciales y los rangos de la sección 17. */
export const PARAMETROS_NUMERICOS_DE_COBROS = [
  { name: "diasDeGracia", label: "Días de gracia", inicial: 7, minimo: 1, maximo: 30, unidad: "días", frase: "Los días de gracia van", descripcion: "Cuántos días sigue en el aire un sitio cuyo pago no entró." },
  { name: "diasDeConservacion", label: "Días de conservación", inicial: 60, minimo: 15, maximo: 365, unidad: "días", frase: "Los días de conservación van", descripcion: "Cuántos días se guarda el contenido de un sitio que ya no está pagado, antes de poder borrarlo." },
  { name: "diasDeAvisoAntesDeBorrar", label: "Días de aviso antes de borrar", inicial: 7, minimo: 1, maximo: 30, unidad: "días", frase: "Los días de aviso antes de borrar van", descripcion: "Con cuántos días de anticipación se avisa que se va a borrar el contenido." },
  { name: "diasDeAvisoDeAumento", label: "Días de aviso de un aumento", inicial: 30, minimo: 0, maximo: 90, unidad: "días", frase: "Los días de aviso de un aumento van", descripcion: "Con cuántos días de anticipación se avisa un cambio de precio. Una lista de precios nueva empieza al menos esos días después de hoy." },
  { name: "diasDeArrepentimiento", label: "Días de arrepentimiento", inicial: 10, minimo: 10, maximo: 30, unidad: "días", frase: "El plazo de arrepentimiento va", descripcion: "Cuántos días corridos tiene un cliente para arrepentirse desde su primer pago. La ley fija 10 como mínimo." },
  { name: "diasDeAvisoDeRenovacion", label: "Días de aviso de una renovación", inicial: 5, minimo: 1, maximo: 15, unidad: "días", frase: "Los días de aviso de una renovación van", descripcion: "Con cuántos días de anticipación se avisa que hay que renovar por transferencia." },
  { name: "horasDeUnLinkDePago", label: "Horas que dura un link de pago", inicial: 72, minimo: 1, maximo: 720, unidad: "horas", frase: "Las horas de un link de pago van", descripcion: "Cuánto vale un link de pago de un cobro único o del primer pago por transferencia." },
] as const satisfies readonly ParametroNumerico[];

/** Un número entero entre dos topes. El mensaje va antes que el de Payload, que también mira `min` y `max` pero responde en inglés. */
function validarParametroNumerico(parametro: ParametroNumerico): NumberFieldValidation {
  return (valor, opciones) => {
    if (typeof valor === "number" && (valor < parametro.minimo || valor > parametro.maximo)) {
      return `${parametro.frase} de ${parametro.minimo} a ${parametro.maximo}.`;
    }
    const resultado = number(valor, opciones);
    if (resultado !== true) return resultado;
    return typeof valor === "number" && !Number.isInteger(valor) ? `Tiene que ser un número entero de ${parametro.unidad}.` : true;
  };
}

/** El campo de un parámetro numérico, con su valor inicial, sus topes y su mensaje en castellano. Es el mismo armado para cobros y para el alta (D72). */
function campoNumerico(parametro: ParametroNumerico): NumberField {
  return {
    name: parametro.name,
    type: "number",
    label: parametro.label,
    required: true,
    defaultValue: parametro.inicial,
    min: parametro.minimo,
    max: parametro.maximo,
    validate: validarParametroNumerico(parametro),
    admin: { step: 1, description: parametro.descripcion },
  };
}

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validarCorreoDeAvisos: EmailFieldValidation = (valor, opciones) => {
  if (typeof valor === "string" && valor.trim() !== "" && !CORREO_VALIDO.test(valor.trim())) {
    return "El correo de los avisos para Axs no es una dirección válida.";
  }
  return typeof valor === "string" && valor.trim() === "" ? true : email(valor, opciones);
};

const validarDatosDeTransferencia: TextareaFieldValidation = (valor, opciones) => {
  const { maximo } = LARGOS_DE_TEXTO.datosDeTransferencia;
  if (typeof valor === "string" && valor.length > maximo) return `Los datos de la transferencia tienen hasta ${maximo} caracteres.`;
  return textarea(valor, opciones);
};

const validarTextoDelSitioNoDisponible: TextFieldValidation = (valor, opciones) => {
  const { minimo, maximo } = LARGOS_DE_TEXTO.sitioNoDisponible;
  if (typeof valor === "string" && (valor.trim().length < minimo || valor.length > maximo)) {
    return `El texto de la página neutra va de ${minimo} a ${maximo} caracteres.`;
  }
  return text(valor, opciones);
};

const validarTextoDeLaPaginaDelArrepentimiento: TextFieldValidation = (valor, opciones) => {
  const { minimo, maximo } = LARGOS_DE_TEXTO.paginaDelArrepentimiento;
  if (typeof valor === "string" && (valor.trim().length < minimo || valor.length > maximo)) {
    return `Cada texto de la página del arrepentimiento va de ${minimo} a ${maximo} caracteres.`;
  }
  return text(valor, opciones);
};

const validarTextoDeLaFranja: TextFieldValidation = (valor, opciones) => {
  const { maximo } = LARGOS_DE_TEXTO.franja;
  if (typeof valor === "string" && valor.length > maximo) return `El texto de la franja tiene hasta ${maximo} caracteres.`;
  return text(valor, opciones);
};

/**
 * Lo que está mal en el asunto o el cuerpo de un correo: más largo que el máximo o con una marca que ese tipo de correo no tiene.
 * `permitidas` son las marcas del tipo: en cobros, `{cliente}`, `{sitio}`, `{monto}`, `{fecha}` y `{enlace}` valen en todos y
 * `{codigo}`, solo en los dos del pedido de arrepentimiento (`marcasPermitidasDe`); en el alta, las de cada correo
 * (`MARCAS_DE_LOS_CORREOS_DEL_ALTA`). `null` si está bien.
 */
function problemaDelTextoDeCorreo(permitidas: readonly string[], parte: "asunto" | "cuerpo", valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const { maximo } = LARGOS_DE_TEXTO[parte];
  if (valor.length > maximo) return `El ${parte} de un correo tiene hasta ${maximo} caracteres.`;
  const desconocida = primeraMarcaDesconocida(valor, permitidas);
  return desconocida === null ? null : mensajeDeMarcaDesconocida(desconocida, permitidas);
}

const validarAsuntoDeCorreo = (permitidas: readonly string[]): TextFieldValidation => (valor, opciones) =>
  problemaDelTextoDeCorreo(permitidas, "asunto", valor) ?? text(valor, opciones);

const validarCuerpoDeCorreo = (permitidas: readonly string[]): TextareaFieldValidation => (valor, opciones) =>
  problemaDelTextoDeCorreo(permitidas, "cuerpo", valor) ?? textarea(valor, opciones);

/** Cómo se nombra cada tipo de correo en el panel. */
const NOMBRES_DE_LOS_CORREOS: Readonly<Record<TipoDeCorreo, string>> = {
  pagoRecibido: "Pago recibido",
  cobroFallido: "Cobro que no entró",
  sitioPausado: "Sitio pausado",
  avisoDeBorrado: "Aviso de borrado del contenido",
  renovacionPorTransferencia: "Renovación por transferencia",
  transferenciaRechazada: "Transferencia rechazada",
  aumento: "Aumento de precio",
  finDelDescuento: "Fin de un descuento",
  bajaConfirmada: "Baja confirmada",
  arrepentimientoPedido: "Arrepentimiento pedido",
  arrepentimientoFueraDePlazo: "Arrepentimiento pedido fuera de plazo",
  arrepentimientoRecibido: "Arrepentimiento recibido",
  resumenMensual: "Resumen mensual",
  transferenciaInformada: "Transferencia informada (para Axs)",
  resumenSemanal: "Resumen semanal (para Axs)",
};

const NOMBRES_DE_LOS_TEXTOS_DE_LA_PAGINA: Readonly<Record<TextoDeLaPaginaDelArrepentimiento, string>> = {
  explicacion: "Qué pasa si se confirma",
  boton: "Botón para confirmar",
  hecho: "Después de confirmar",
};

const NOMBRES_DE_LAS_FRANJAS: Readonly<Record<EstadoConFranja, string>> = {
  enGracia: "Franja con el pago atrasado",
  pausada: "Franja con el sitio pausado",
  vencida: "Franja con la suscripción vencida",
};

/**
 * El grupo de un correo editable: su asunto y su cuerpo, con el valor inicial y las marcas que ese tipo permite. Es el mismo armado
 * para los correos de cobros y los del alta (D72).
 */
const campoDeCorreo = (tipo: string, etiqueta: string, inicial: TextoDeCorreo, permitidas: readonly string[]): Field => ({
  name: tipo,
  type: "group",
  label: etiqueta,
  fields: [
    {
      name: "asunto",
      type: "text",
      label: "Asunto",
      required: true,
      defaultValue: inicial.asunto,
      validate: validarAsuntoDeCorreo(permitidas),
    },
    {
      name: "cuerpo",
      type: "textarea",
      label: "Cuerpo",
      required: true,
      defaultValue: inicial.cuerpo,
      validate: validarCuerpoDeCorreo(permitidas),
      admin: {
        description: `Se pueden usar ${listaDeMarcas(permitidas)}.`,
      },
    },
  ],
});

const camposDeCobros: Field[] = [
  ...PARAMETROS_NUMERICOS_DE_COBROS.map(campoNumerico),
  {
    name: "datosDeTransferencia",
    type: "textarea",
    label: "Datos para transferir",
    validate: validarDatosDeTransferencia,
    admin: { description: "Alias, CBU y titular. Sin datos no se ofrece la transferencia." },
  },
  {
    name: "correoDeAvisosDeAxs",
    type: "email",
    label: "Correo de los avisos para Axs",
    validate: validarCorreoDeAvisos,
    admin: { description: "A dónde van los avisos para Axs. Sin correo no se mandan." },
  },
  {
    name: "textoDelSitioNoDisponible",
    type: "text",
    label: "Texto de la página neutra",
    required: true,
    defaultValue: TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE,
    validate: validarTextoDelSitioNoDisponible,
    admin: { description: "Lo que ve quien visita un sitio que no está pagado." },
  },
  {
    name: "textosDeLaFranja",
    type: "group",
    label: "Textos de la franja del panel",
    fields: [
      ...ESTADOS_CON_FRANJA.map(
        (estado): Field => ({
          name: estado,
          type: "text",
          label: NOMBRES_DE_LAS_FRANJAS[estado],
          required: true,
          defaultValue: TEXTOS_INICIALES_DE_LA_FRANJA[estado],
          validate: validarTextoDeLaFranja,
        }),
      ),
      {
        name: "debitoSinAutorizar",
        type: "text",
        label: "Franja con el débito sin autorizar",
        required: true,
        defaultValue: TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
        validate: validarTextoDeLaFranja,
        admin: { description: "En la gracia de un débito automático que todavía no cobró ningún período, como un sitio a medida recién publicado." },
      },
    ],
  },
  {
    name: "paginaDelArrepentimiento",
    type: "group",
    label: "Página del enlace de arrepentimiento",
    admin: { description: "Lo que ve quien abre el enlace del correo para confirmar el arrepentimiento sin iniciar sesión." },
    fields: TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.map(
      (texto): Field => ({
        name: texto,
        type: "text",
        label: NOMBRES_DE_LOS_TEXTOS_DE_LA_PAGINA[texto],
        required: true,
        defaultValue: TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO[texto],
        validate: validarTextoDeLaPaginaDelArrepentimiento,
      }),
    ),
  },
  {
    name: "correos",
    type: "group",
    label: "Correos de cobros",
    admin: { description: "Asunto y cuerpo de cada correo. Una marca que no existe no se guarda." },
    fields: TIPOS_DE_CORREO.map((tipo) => campoDeCorreo(tipo, NOMBRES_DE_LOS_CORREOS[tipo], CORREOS_INICIALES[tipo], marcasPermitidasDe(tipo))),
  },
];

/* ------------------------------------------------------------------------------------------------
 * Parámetros del alta con vista previa (diseño del alta, sección 17).
 * --------------------------------------------------------------------------------------------- */

/** Los parámetros numéricos del alta, con los valores iniciales y los rangos de la sección 17 (los motivos, en D12, D13, D20, D26, D46 y D59). */
export const PARAMETROS_NUMERICOS_DEL_ALTA = [
  { name: "diasDeLaVistaPrevia", label: "Días de la vista previa", inicial: 7, minimo: 1, maximo: 30, unidad: "días", frase: "Los días de la vista previa van", descripcion: "Cuántos días se guarda una vista previa sin pagar antes de borrarse." },
  { name: "horasDeUnaVistaPreviaNoReabierta", label: "Horas de una vista previa que nadie volvió a abrir", inicial: 24, minimo: 1, maximo: 168, unidad: "horas", frase: "Las horas de una vista previa que nadie volvió a abrir van", descripcion: "Cuánto dura una vista previa del alta sola que su persona no volvió a abrir. Una que se reabre dura los días de la vista previa." },
  { name: "consultasPorDiaSinAgrupar", label: "Consultas por día antes de agruparlas", inicial: 10, minimo: 1, maximo: 100, unidad: "consultas", frase: "Las consultas por día sin agrupar van", descripcion: "Cuántas consultas del día llegan a tu correo una por una. Las que pasan de ahí se juntan en un solo aviso por día." },
  { name: "altasPorDireccionPorDia", label: "Altas por dirección por día", inicial: 5, minimo: 1, maximo: 50, unidad: "altas", frase: "Las altas por dirección por día van", descripcion: "Cuántas vistas previas puede armar por día una misma dirección de internet." },
  { name: "consultasPorDireccionPorDia", label: "Consultas por dirección por día", inicial: 5, minimo: 1, maximo: 50, unidad: "consultas", frase: "Las consultas por dirección por día van", descripcion: "Cuántas consultas del plan a medida puede dejar por día una misma dirección de internet." },
  { name: "vistasPreviasAbiertasMaximas", label: "Vistas previas abiertas como máximo", inicial: 300, minimo: 10, maximo: 5000, unidad: "vistas previas", frase: "Las vistas previas abiertas como máximo van", descripcion: "Cuántas vistas previas sin pagar puede haber a la vez. Al llegar, el alta sola deja de armar otras hasta que venzan o se paguen algunas." },
  { name: "horasDeLaClaveDeLosAccesos", label: "Horas que dura la contraseña de los accesos", inicial: 72, minimo: 1, maximo: 168, unidad: "horas", frase: "Las horas de la contraseña de los accesos van", descripcion: "Cuánto vale la contraseña provisoria que llega en el correo de los accesos. Una semana es el tope de cualquier provisoria." },
  { name: "diasDeConservacionDeConsultas", label: "Días de conservación de las consultas", inicial: 180, minimo: 30, maximo: 730, unidad: "días", frase: "Los días de conservación de las consultas van", descripcion: "Cuántos días se guarda una consulta del plan a medida antes de borrarse." },
] as const satisfies readonly ParametroNumerico[];

/** Cómo se nombra cada rubro que el alta sola puede abrir. */
export const NOMBRES_DE_LOS_RUBROS: Readonly<Record<ClaveMoldeGenerico, string>> = {
  marcaPersonal: "Marca personal",
  perfumes: "Perfumería",
  comercios: "Comercio",
};

/** Los rubros abiertos no quedan vacíos. El mensaje va antes que el de Payload, que pide el campo en inglés. */
const validarRubrosAbiertos: SelectFieldValidation = (valor, opciones) =>
  Array.isArray(valor) && valor.length === 0 ? "Tiene que quedar al menos un rubro abierto." : select(valor, opciones);

const validarCondiciones: TextareaFieldValidation = (valor, opciones) => {
  const { minimo, maximo } = LARGOS_DE_LAS_CONDICIONES;
  if (typeof valor === "string" && (valor.trim().length < minimo || valor.length > maximo)) {
    return `Las condiciones van de ${minimo} a ${maximo} caracteres.`;
  }
  return textarea(valor, opciones);
};

/** Cómo se nombra cada correo del alta en el panel. */
const NOMBRES_DE_LOS_CORREOS_DEL_ALTA: Readonly<Record<TipoDeCorreoDelAlta, string>> = {
  accesos: "Accesos (para quien pagó)",
  transferenciaRechazadaDelAlta: "Transferencia rechazada (para quien pagó)",
  consultasDelDia: "Consultas del día (para Axs)",
  enlaceDeAlta: "Enlace a la vista previa (lo manda Axs)",
  altaPagada: "Alta pagada (para Axs)",
  consultaRecibida: "Consulta recibida (para Axs)",
  topeDeVistasPrevias: "Tope de vistas previas (para Axs)",
};

const camposDeAltas: Field[] = [
  {
    name: "altaSolaAbierta",
    type: "checkbox",
    label: "Alta sola abierta",
    required: true,
    defaultValue: true,
    admin: { description: "Apaga el alta sola sin tocar el código. Cerrada, quien entra deja sus datos y Axs lo contacta." },
  },
  {
    name: "rubrosAbiertos",
    type: "select",
    hasMany: true,
    required: true,
    label: "Rubros abiertos",
    defaultValue: [...CLAVES_DE_MOLDE_GENERICO],
    options: CLAVES_DE_MOLDE_GENERICO.map((clave) => ({ label: NOMBRES_DE_LOS_RUBROS[clave], value: clave })),
    validate: validarRubrosAbiertos,
    admin: { description: "Qué rubros acepta el alta sola. Tiene que quedar al menos uno." },
  },
  ...PARAMETROS_NUMERICOS_DEL_ALTA.map(campoNumerico),
  {
    name: "condiciones",
    type: "textarea",
    label: "Condiciones",
    required: true,
    defaultValue: TEXTO_INICIAL_DE_LAS_CONDICIONES,
    validate: validarCondiciones,
    admin: {
      description:
        "Lo que se acepta al pagar y lo que muestra /alta/condiciones. Es un texto de partida: revisalo con un abogado antes de abrir el alta. Cambiarlo, aunque sea una coma, hace que quien tenía la pantalla de pago abierta tenga que leerlo de nuevo.",
    },
  },
  {
    name: "correos",
    type: "group",
    label: "Correos del alta",
    admin: {
      description:
        "Asunto y cuerpo de cada correo. Una marca que no existe no se guarda. Los correos para quien pagó llevan siempre, al final, el enlace del arrepentimiento: lo agrega el sistema.",
    },
    fields: TIPOS_DE_CORREO_DEL_ALTA.map((tipo) =>
      campoDeCorreo(tipo, NOMBRES_DE_LOS_CORREOS_DEL_ALTA[tipo], CORREOS_INICIALES_DEL_ALTA[tipo], MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo]),
    ),
  },
];

/**
 * Los parámetros de la plataforma: decisiones de negocio que cambian sin que cambie el producto
 * (CLAUDE.md, "Parámetros"). Son de Axs: los permisos son de nivel plataforma, así que solo los
 * tiene quien administra todas las clientas.
 */
export const Parametros: GlobalConfig = {
  slug: "parametros",
  label: "Parámetros",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents` (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  admin: {
    hidden: ocultarSinPermiso("parametros.ver"),
  },
  access: {
    read: regla("parametros.ver"),
    update: regla("parametros.editar"),
  },
  hooks: {
    beforeOperation: [rechazarCambioDeParametrosSinTransaccion],
    // Una entrada por campo que cambió, en la misma transacción (registrarParametros.ts).
    afterChange: [registrarCambioDeParametros],
  },
  fields: [
    {
      name: "horasDeClaveProvisoria",
      type: "number",
      label: "Horas que dura una contraseña provisoria",
      required: true,
      defaultValue: HORAS_DE_CLAVE_PROVISORIA_INICIAL,
      min: 1,
      max: MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA,
      validate: validarCantidadDeHoras,
    },
    {
      name: "maximoDeProductos",
      type: "number",
      label: "Máximo de productos de un cliente",
      required: true,
      defaultValue: MAXIMO_DE_PRODUCTOS_INICIAL,
      min: TOPES_DEL_MAXIMO_DE_PRODUCTOS.minimo,
      max: TOPES_DEL_MAXIMO_DE_PRODUCTOS.maximo,
      validate: validarMaximoDeProductos,
      admin: {
        step: 1,
        description: "Cuántos productos puede cargar cada cliente, activos o no. Al llegar, el panel no deja crear otro.",
      },
    },
    {
      name: "lugaresPorMolde",
      type: "group",
      label: "Lugares por molde",
      fields: CLAVES_DE_MOLDE_GENERICO.map(campoDeLugares),
    },
    { name: "cobros", type: "group", label: "Cobros", fields: camposDeCobros },
    { name: "altas", type: "group", label: "Altas", fields: camposDeAltas },
  ],
};

/**
 * Cuántas horas dura una contraseña provisoria. Lee el global como sistema, con la petición de quien
 * llama (así comparte su transacción). Si todavía no se guardó ningún valor, Payload devuelve el
 * `defaultValue` del campo, que es el inicial (payload/dist/fields/hooks/afterRead/promise.js:240-249).
 */
export async function horasDeClaveProvisoria(req: PayloadRequest): Promise<number> {
  const parametros = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  return parametros.horasDeClaveProvisoria;
}

/**
 * Cuántos lugares tiene un sitio de ese molde, sin los adicionales de su cliente. Lee el global como sistema, con la
 * petición de quien llama si la hay (así comparte su transacción). Si todavía no se guardó ningún valor, Payload
 * devuelve el `defaultValue` del campo, que es el inicial.
 */
export async function lugaresDeMolde(payload: Payload, molde: ClaveMoldeGenerico, req?: PayloadRequest): Promise<number> {
  const parametros = await payload.findGlobal({ slug: "parametros", overrideAccess: true, ...(req ? { req } : {}) });
  return parametros.lugaresPorMolde[molde];
}

/**
 * Cuántos productos puede tener un cliente. Lee el global como sistema, con la petición de quien llama (así comparte su
 * transacción). Si todavía no se guardó ningún valor, Payload devuelve el `defaultValue` del campo, que es el inicial.
 */
export async function maximoDeProductos(req: PayloadRequest): Promise<number> {
  const parametros = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  return parametros.maximoDeProductos;
}

/**
 * Los días de los cobros. Lee el global como sistema, con la petición de quien llama (así comparte su transacción). Si todavía no
 * se guardó ningún valor, Payload devuelve el `defaultValue` del campo, que es el inicial.
 */
export async function diasDeCobros(
  req: PayloadRequest,
): Promise<DiasDeCobro & { diasDeAvisoAntesDeBorrar: number; diasDeAvisoDeAumento: number; diasDeAvisoDeRenovacion: number; horasDeUnLinkDePago: number }> {
  const { cobros } = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  return {
    diasDeGracia: cobros.diasDeGracia,
    diasDeConservacion: cobros.diasDeConservacion,
    diasDeArrepentimiento: cobros.diasDeArrepentimiento,
    diasDeAvisoAntesDeBorrar: cobros.diasDeAvisoAntesDeBorrar,
    diasDeAvisoDeAumento: cobros.diasDeAvisoDeAumento,
    diasDeAvisoDeRenovacion: cobros.diasDeAvisoDeRenovacion,
    horasDeUnLinkDePago: cobros.horasDeUnLinkDePago,
  };
}

/** Los textos de los cobros: la página neutra, cada franja, el asunto y el cuerpo de cada correo y la página del enlace del arrepentimiento. */
export async function textosDeCobros(req: PayloadRequest): Promise<TextosDeCobros> {
  const { cobros } = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  const correos = Object.fromEntries(
    TIPOS_DE_CORREO.map((tipo) => [tipo, { asunto: cobros.correos[tipo].asunto, cuerpo: cobros.correos[tipo].cuerpo }]),
  ) as TextosDeCobros["correos"];
  const textosDeLaFranja = Object.fromEntries(
    ESTADOS_CON_FRANJA.map((estado) => [estado, cobros.textosDeLaFranja[estado]]),
  ) as TextosDeCobros["textosDeLaFranja"];
  const paginaDelArrepentimiento = Object.fromEntries(
    TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.map((texto) => [texto, cobros.paginaDelArrepentimiento[texto]]),
  ) as TextosDeCobros["paginaDelArrepentimiento"];
  return {
    textoDelSitioNoDisponible: cobros.textoDelSitioNoDisponible,
    textosDeLaFranja,
    franjaDelDebitoSinAutorizar: cobros.textosDeLaFranja.debitoSinAutorizar,
    correos,
    paginaDelArrepentimiento,
  };
}

/** Los datos para transferir (alias, CBU y titular), o `null` si Axs no cargó ninguno: sin datos no se ofrece la transferencia. */
export async function datosDeTransferencia(req: PayloadRequest): Promise<string | null> {
  const { cobros } = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  const datos = cobros.datosDeTransferencia?.trim();
  return datos ? datos : null;
}

/** A dónde van los avisos para Axs, o `null` si no hay correo cargado: sin él no se mandan. */
export async function correoDeAvisosDeAxs(req: PayloadRequest): Promise<string | null> {
  const { cobros } = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  const correo = cobros.correoDeAvisosDeAxs?.trim();
  return correo ? correo : null;
}

/** El texto de la página neutra de un sitio sin servicio (sección 18). Con la petición de quien llama si la hay. */
export async function textoDelSitioNoDisponible(payload: Payload, req?: PayloadRequest): Promise<string> {
  const { cobros } = await payload.findGlobal({ slug: "parametros", overrideAccess: true, ...(req ? { req } : {}) });
  return cobros.textoDelSitioNoDisponible;
}

/** Lo que el alta lee de los parámetros: la puerta, los rubros, los límites, las condiciones y el texto de cada correo. */
export interface ParametrosDeAltas {
  altaSolaAbierta: boolean;
  rubrosAbiertos: ClaveMoldeGenerico[];
  diasDeLaVistaPrevia: number;
  horasDeUnaVistaPreviaNoReabierta: number;
  consultasPorDiaSinAgrupar: number;
  altasPorDireccionPorDia: number;
  consultasPorDireccionPorDia: number;
  vistasPreviasAbiertasMaximas: number;
  horasDeLaClaveDeLosAccesos: number;
  diasDeConservacionDeConsultas: number;
  condiciones: string;
  correos: Record<TipoDeCorreoDelAlta, TextoDeCorreo>;
}

/**
 * Los parámetros del alta. Lee el global como sistema, con la petición de quien llama (así comparte su transacción). Si todavía no se
 * guardó ningún valor, Payload devuelve el `defaultValue` del campo, que es el inicial. Los rubros salen en el orden en que se
 * guardaron y solo con los moldes genéricos que existen.
 */
export async function parametrosDeAltas(req: PayloadRequest): Promise<ParametrosDeAltas> {
  const { altas } = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  const correos = Object.fromEntries(
    TIPOS_DE_CORREO_DEL_ALTA.map((tipo) => [tipo, { asunto: altas.correos[tipo].asunto, cuerpo: altas.correos[tipo].cuerpo }]),
  ) as ParametrosDeAltas["correos"];
  return {
    altaSolaAbierta: altas.altaSolaAbierta,
    rubrosAbiertos: altas.rubrosAbiertos.filter((rubro): rubro is ClaveMoldeGenerico => (CLAVES_DE_MOLDE_GENERICO as readonly string[]).includes(rubro)),
    diasDeLaVistaPrevia: altas.diasDeLaVistaPrevia,
    horasDeUnaVistaPreviaNoReabierta: altas.horasDeUnaVistaPreviaNoReabierta,
    consultasPorDiaSinAgrupar: altas.consultasPorDiaSinAgrupar,
    altasPorDireccionPorDia: altas.altasPorDireccionPorDia,
    consultasPorDireccionPorDia: altas.consultasPorDireccionPorDia,
    vistasPreviasAbiertasMaximas: altas.vistasPreviasAbiertasMaximas,
    horasDeLaClaveDeLosAccesos: altas.horasDeLaClaveDeLosAccesos,
    diasDeConservacionDeConsultas: altas.diasDeConservacionDeConsultas,
    condiciones: altas.condiciones,
    correos,
  };
}
