/**
 * Los textos de los cobros (diseño de suscripciones y cobros, secciones 17 y 18): los valores iniciales de los correos, de la
 * franja del panel y de la página neutra, y las marcas que un correo puede llevar. Axs los edita desde los parámetros; lo que
 * está acá es lo que valen antes de que alguien los cambie, y lo que la migración de los parámetros guarda como valor por
 * defecto. Todos se escriben con las reglas del copy: «cliente», voseo, sin raya larga y sin relleno.
 */

/**
 * Lo que contestan los precios y la cotización cuando todavía no hay una lista de precios vigente (503). Lo lee el visitante del sitio
 * de Axs o de la pantalla de pago, así que no nombra a la lista ni dice por qué.
 */
export const MENSAJE_DE_PRECIOS_NO_DISPONIBLES = "Los precios no están disponibles por ahora. Probá de nuevo en unos minutos.";

/**
 * Lo que lee quien paga en el checkout de Mercado Pago al autorizar el débito (el `reason` del débito, sección 8.1). Es fijo para cada
 * periodicidad: un débito que se vuelve a pedir después de un corte manda exactamente el mismo cuerpo (D58, D79).
 */
export const MOTIVOS_DEL_DEBITO = { mensual: "Suscripción mensual a tu sitio de Axs", anual: "Suscripción anual a tu sitio de Axs" } as const;

/**
 * Lo que lee quien paga en el checkout de Mercado Pago al pagar el diseño (el `title` de la preferencia, sección 8.2). Un extra lleva el
 * nombre que le da la lista de precios. Es fijo: un link que se vuelve a pedir después de un corte manda el mismo cuerpo (D58).
 */
export const TITULO_DEL_DISENO = "Diseño de tu sitio a medida";

/** Las marcas que todo correo puede llevar entre llaves (sección 17). Una marca que no está acá ni en `MARCAS_POR_TIPO` no se guarda. */
export const MARCAS_DE_CORREO = ["cliente", "sitio", "monto", "fecha", "enlace"] as const;

/** El código del trámite de un arrepentimiento: lo entregan los correos del pedido, que la norma exige (sección 14, D55). */
export const MARCA_DEL_CODIGO = "codigo";
export type MarcaDeCorreo = (typeof MARCAS_DE_CORREO)[number] | typeof MARCA_DEL_CODIGO;

/**
 * Los tipos de correo de la sección 18: trece para la clienta y dos para Axs. `arrepentimientoFueraDePlazo` responde un pedido sin sesión
 * de una suscripción que ya no se puede arrepentir (D88): la norma pide entregar el código del trámite también entonces.
 */
export const TIPOS_DE_CORREO = [
  "pagoRecibido",
  "cobroFallido",
  "sitioPausado",
  "avisoDeBorrado",
  "renovacionPorTransferencia",
  "transferenciaRechazada",
  "aumento",
  "finDelDescuento",
  "bajaConfirmada",
  "arrepentimientoPedido",
  "arrepentimientoFueraDePlazo",
  "arrepentimientoRecibido",
  "resumenMensual",
  "transferenciaInformada",
  "resumenSemanal",
] as const;
export type TipoDeCorreo = (typeof TIPOS_DE_CORREO)[number];

/** Las marcas de más que lleva un tipo de correo, además de `MARCAS_DE_CORREO`: los dos del pedido de arrepentimiento llevan el código. */
const MARCAS_DE_MAS: Readonly<Partial<Record<TipoDeCorreo, readonly string[]>>> = {
  arrepentimientoPedido: [MARCA_DEL_CODIGO],
  arrepentimientoFueraDePlazo: [MARCA_DEL_CODIGO],
};

/** Las marcas que ese tipo de correo puede llevar: las cinco de siempre y las suyas. */
export function marcasPermitidasDe(tipo: TipoDeCorreo): readonly string[] {
  return [...MARCAS_DE_CORREO, ...(MARCAS_DE_MAS[tipo] ?? [])];
}

/** Los estados de la suscripción que tienen franja en el panel (sección 11). */
export const ESTADOS_CON_FRANJA = ["enGracia", "pausada", "vencida"] as const;
export type EstadoConFranja = (typeof ESTADOS_CON_FRANJA)[number];

export interface TextoDeCorreo {
  asunto: string;
  cuerpo: string;
}

/** Los textos de la página que abre el enlace del correo del arrepentimiento (sección 14): qué pasa si se confirma, el botón y el final. */
export const TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO = ["explicacion", "boton", "hecho"] as const;
export type TextoDeLaPaginaDelArrepentimiento = (typeof TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO)[number];

/** Lo que leen los servicios: el texto de la página neutra, el de cada franja, el asunto y el cuerpo de cada correo y la página del enlace. */
export interface TextosDeCobros {
  textoDelSitioNoDisponible: string;
  textosDeLaFranja: Record<EstadoConFranja, string>;
  /** La franja de un débito sin autorizar: en la gracia sin ningún período pagado (un a medida recién publicado, ola final). */
  franjaDelDebitoSinAutorizar: string;
  correos: Record<TipoDeCorreo, TextoDeCorreo>;
  paginaDelArrepentimiento: Record<TextoDeLaPaginaDelArrepentimiento, string>;
}

/** Cuánto puede medir cada texto (sección 17). */
export const LARGOS_DE_TEXTO = {
  sitioNoDisponible: { minimo: 10, maximo: 200 },
  franja: { maximo: 200 },
  asunto: { maximo: 120 },
  cuerpo: { maximo: 2000 },
  datosDeTransferencia: { maximo: 500 },
  paginaDelArrepentimiento: { minimo: 3, maximo: 300 },
} as const;

export const TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE = "Este sitio no está disponible por ahora.";

export const TEXTOS_INICIALES_DE_LA_FRANJA: Readonly<Record<EstadoConFranja, string>> = {
  enGracia: "Tu pago no entró. Tu sitio sigue en el aire unos días: pagá desde acá para que no se pause.",
  pausada: "Tu sitio está pausado y los visitantes ven una página neutra. Pagá desde acá y vuelve a estar en el aire al instante.",
  vencida: "Tu suscripción venció. Pagá desde acá para recuperar tu sitio antes de que se borre su contenido.",
};

/**
 * La franja en la gracia de una suscripción por débito automático que nunca pagó un período (un a medida recién publicado, D20): no falló
 * ningún cobro, falta que la clienta autorice el débito (ola final de la revisión de la rama, I2). Texto inicial a confirmar por Fabricio.
 */
export const TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR = "Falta autorizar tu débito: hacelo desde acá para que tu sitio no se pause.";

export const TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO: Readonly<Record<TextoDeLaPaginaDelArrepentimiento, string>> = {
  explicacion: "Si confirmás, tu sitio sale del aire en este momento y te escribimos para devolverte lo que pagaste.",
  boton: "Confirmar el arrepentimiento",
  hecho: "Listo: tu arrepentimiento quedó registrado y el sitio ya salió del aire. Te escribimos por la devolución.",
};

export const CORREOS_INICIALES: Readonly<Record<TipoDeCorreo, TextoDeCorreo>> = {
  pagoRecibido: {
    asunto: "Recibimos tu pago",
    cuerpo:
      "Hola {cliente}. Recibimos tu pago de {monto} por {sitio}. Tu sitio queda pagado hasta el {fecha}. Gracias por seguir con nosotros.",
  },
  cobroFallido: {
    asunto: "No pudimos cobrar tu suscripción",
    cuerpo:
      "Hola {cliente}. No pudimos cobrar {monto} por {sitio}. Tu sitio sigue en el aire hasta el {fecha}. Revisá tu tarjeta o cambiá el medio de pago desde tu panel: {enlace}",
  },
  sitioPausado: {
    asunto: "Pausamos tu sitio",
    cuerpo:
      "Hola {cliente}. Como el pago de {sitio} no entró, el sitio está pausado y quien lo visita ve una página neutra. En cuanto entre el pago vuelve a estar en el aire. Pagá desde tu panel: {enlace}",
  },
  avisoDeBorrado: {
    asunto: "Vamos a borrar el contenido de tu sitio",
    cuerpo:
      "Hola {cliente}. El contenido de {sitio} se borra el {fecha} si no se regulariza el pago. Antes de esa fecha podés descargarlo desde tu panel: {enlace}",
  },
  renovacionPorTransferencia: {
    asunto: "Se acerca tu próximo pago",
    cuerpo:
      "Hola {cliente}. {sitio} está pagado hasta el {fecha}. Para renovar, transferí {monto} y avisanos desde tu panel: {enlace}",
  },
  transferenciaRechazada: {
    asunto: "No pudimos confirmar tu transferencia",
    cuerpo:
      "Hola {cliente}. No encontramos la transferencia de {monto} por {sitio}. Revisá los datos y volvé a informarla desde tu panel: {enlace}",
  },
  aumento: {
    asunto: "Cambia el precio de tu suscripción",
    cuerpo:
      "Hola {cliente}. Desde el {fecha} la suscripción de {sitio} pasa a {monto} por período. El detalle está en tu panel: {enlace}",
  },
  finDelDescuento: {
    asunto: "Termina el descuento de tu suscripción",
    cuerpo:
      "Hola {cliente}. El descuento de la suscripción de {sitio} termina el {fecha}. Desde ahí pagás {monto} por período. El detalle está en tu panel: {enlace}",
  },
  bajaConfirmada: {
    asunto: "Confirmamos la baja de tu sitio",
    cuerpo:
      "Hola {cliente}. Confirmamos la baja de {sitio}. El sitio sigue en el aire hasta el {fecha}. Podés descargar tu contenido desde tu panel: {enlace}",
  },
  arrepentimientoPedido: {
    asunto: "Confirmá tu arrepentimiento",
    cuerpo:
      "Hola {cliente}. Pediste arrepentirte de la contratación de {sitio}. Tu código de trámite es {codigo}. Para confirmarlo entrá a este enlace, que vale hasta el {fecha}: {enlace}",
  },
  arrepentimientoFueraDePlazo: {
    asunto: "Recibimos tu pedido de arrepentimiento",
    cuerpo:
      "Hola {cliente}. Recibimos tu pedido de arrepentimiento de la contratación de {sitio}. Tu código de trámite es {codigo}. No lo podemos tomar, por el motivo que va abajo, y tu sitio sigue como hasta ahora. Si querés irte, podés darlo de baja desde tu panel: {enlace}",
  },
  arrepentimientoRecibido: {
    asunto: "Recibimos tu arrepentimiento",
    cuerpo:
      "Hola {cliente}. Recibimos tu arrepentimiento de la contratación de {sitio} y el sitio ya salió del aire. Te escribimos por la devolución de {monto}. El detalle está en tu panel: {enlace}",
  },
  resumenMensual: {
    asunto: "Tu resumen del mes",
    cuerpo:
      "Hola {cliente}. Así quedó {sitio} este mes: está pagado hasta el {fecha} y el próximo cobro es de {monto}. El detalle está en tu panel: {enlace}",
  },
  transferenciaInformada: {
    asunto: "Una transferencia para confirmar",
    cuerpo: "{cliente} informó una transferencia de {monto} por {sitio} el {fecha}. Confirmala o rechazala desde el panel: {enlace}",
  },
  resumenSemanal: {
    asunto: "Resumen semanal de cobros",
    cuerpo: "Esta semana hay cobros para revisar y suscripciones que cambiaron de estado. Entrá a verlos: {enlace}",
  },
};

/** Las marcas entre llaves de un texto, en el orden en que aparecen. Una llave sin cierre o con otra cosa adentro no es una marca. */
export function marcasDe(texto: string): string[] {
  return [...texto.matchAll(/\{([^{}]*)\}/g)].map((coincidencia) => coincidencia[1] ?? "");
}

/** La primera marca de un texto que no está entre las permitidas (por omisión, `MARCAS_DE_CORREO`), o `null` si todas existen. */
export function primeraMarcaDesconocida(texto: string, permitidas: readonly string[] = MARCAS_DE_CORREO): string | null {
  return marcasDe(texto).find((marca) => !permitidas.includes(marca)) ?? null;
}

/** Las marcas escritas entre llaves y en castellano: «{a}, {b} y {c}». */
export function listaDeMarcas(permitidas: readonly string[]): string {
  const nombradas = permitidas.map((permitida) => `{${permitida}}`);
  const ultima = nombradas.pop();
  // Con una sola marca no hay nada que unir: sin esto sale « y {tope}».
  if (nombradas.length === 0) return ultima ?? "";
  return `${nombradas.join(", ")} y ${ultima}`;
}

/** «La marca {x} no existe. Se pueden usar {a}, {b} y {c}.» con las marcas permitidas. */
export function mensajeDeMarcaDesconocida(marca: string, permitidas: readonly string[] = MARCAS_DE_CORREO): string {
  return `La marca {${marca}} no existe. Se pueden usar ${listaDeMarcas(permitidas)}.`;
}

/**
 * Reemplaza cada marca del texto por su valor, en una sola pasada: un valor que lleve una marca escrita (el nombre de un sitio
 * con llaves, por ejemplo) no se vuelve a reemplazar. Una marca sin valor se deja como está. Sirve para cualquier marca, no solo las
 * de los cobros: los correos del alta la usan con las suyas (D72). Qué marcas puede llevar cada tipo lo juzga quien lo guarda.
 */
export function completarMarcas(texto: string, valores: Readonly<Partial<Record<string, string>>>): string {
  return texto.replace(/\{([^{}]*)\}/g, (marca, nombre: string) => {
    const valor = Object.hasOwn(valores, nombre) ? valores[nombre] : undefined;
    return typeof valor === "string" ? valor : marca;
  });
}

/** Los correos que van a Axs (sección 18), a `correoDeAvisosDeAxs`. Todos los demás van a la clienta. */
export const CORREOS_PARA_AXS = ["transferenciaInformada", "resumenSemanal"] as const satisfies readonly TipoDeCorreo[];

export function esCorreoParaAxs(tipo: TipoDeCorreo): boolean {
  return (CORREOS_PARA_AXS as readonly TipoDeCorreo[]).includes(tipo);
}

/**
 * El pie de todo correo a la clienta: el enlace al botón de arrepentimiento del sitio de Axs (sección 18, D55). No es un parámetro y
 * ningún cuerpo editable lo lleva: lo agrega quien manda el correo, así nadie lo saca al editar un texto.
 */
export function pieDeLosCorreosALaClienta(enlace: string): string {
  return `Si te querés arrepentir de la contratación, usá el botón de arrepentimiento: ${enlace}`;
}

/**
 * La línea con el motivo que escribió Axs al rechazar una transferencia (D81): va después del cuerpo del correo `transferenciaRechazada`,
 * que no tiene una marca para él (sumarla cambiaría el valor inicial guardado por la migración de los parámetros).
 */
export function lineaDelMotivoDelRechazo(motivo: string): string {
  return `Motivo: ${motivo}`;
}

/**
 * La línea con lo que la clienta paga hoy, después del cuerpo del correo `aumento` (sección 13: «su precio de hoy, el nuevo y desde
 * cuándo»). Como la del motivo de un rechazo, va fija: el cuerpo no tiene una marca para el precio de hoy, y sumarla cambiaría el valor
 * inicial que guardó la migración de los parámetros.
 */
export function lineaDelPrecioDeHoy(monto: string): string {
  return `Hoy pagás ${monto} por período.`;
}

function vecesOVez(cantidad: number): string {
  return cantidad === 1 ? "1 vez" : `${cantidad} veces`;
}

function productosOProducto(cantidad: number): string {
  return cantidad === 1 ? "1 producto" : `${cantidad} productos`;
}

/**
 * La línea del resumen mensual con lo que la clienta actualizó en el mes (sección 15, D16): cuántas veces publicó su sitio, cuántos
 * productos cambió y la fecha de su última publicación. Va fija después del cuerpo, por la misma razón que la del precio de hoy.
 */
export function lineaDelResumenMensual(actividad: { publicaciones: number; productos: number; ultimaPublicacion: string | null }): string {
  const delMes = `En el mes publicaste tu sitio ${vecesOVez(actividad.publicaciones)} y cambiaste ${productosOProducto(actividad.productos)}.`;
  const ultima = actividad.ultimaPublicacion === null ? "Todavía no publicaste tu sitio." : `La última publicación fue el ${actividad.ultimaPublicacion}.`;
  return `${delMes} ${ultima}`;
}

/** La línea del resumen semanal de Axs (sección 15): las revisiones abiertas y las suscripciones que cambiaron de estado en la semana. */
export function lineaDelResumenSemanal(resumen: { revisionesAbiertas: number; cambiosDeEstado: number }): string {
  return `Revisiones abiertas: ${resumen.revisionesAbiertas}. Suscripciones que cambiaron de estado en la semana: ${resumen.cambiosDeEstado}.`;
}

/**
 * Lo que responde siempre el pedido de arrepentimiento sin sesión (sección 14, D55), coincida o no con una suscripción: la respuesta no dice
 * si un correo o un sitio existen.
 */
export const MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO = "Recibimos tu pedido. Te mandamos un correo con el código del trámite.";

/** Lo que muestra un enlace de confirmación usado, vencido o inventado: los tres igual, sin ningún dato del pedido. */
export const MENSAJE_DEL_ENLACE_QUE_NO_SIRVE = "Este enlace ya no sirve. Pedí el arrepentimiento de nuevo.";

/** El título de las páginas mínimas del arrepentimiento sin sesión (el pedido sin JavaScript y el enlace del correo). */
export const TITULO_DE_LAS_PAGINAS_DEL_ARREPENTIMIENTO = "Arrepentimiento de la contratación";

/** El enlace de vuelta de esas páginas, a `URL_DEL_SITIO_DE_AXS`. */
export const TEXTO_DEL_ENLACE_DE_VUELTA = "Volver al sitio de Axs";

/** Lo que dice la página de un formulario sin JavaScript al que le falta un campo o lo trae mal. */
export const MENSAJES_DE_LOS_CAMPOS_DEL_ARREPENTIMIENTO = {
  correo: "Escribí el correo con el que pagaste.",
  sitio: "Escribí el nombre o la dirección de tu sitio.",
} as const;

/** Lo que dice la página de un formulario sin JavaScript que pasó el límite de pedidos por hora. */
export const MENSAJE_DE_DEMASIADOS_PEDIDOS = "Hiciste muchos pedidos seguidos. Probá de nuevo en un rato.";

/** Lo que dice la página de un pedido sin JavaScript que no se pudo recibir (demasiado grande, o un error del CMS), sin el detalle. */
export const MENSAJE_DEL_PEDIDO_QUE_NO_ENTRO = "No pudimos recibir tu pedido. Probá de nuevo en unos minutos.";

/** Lo que dice la página del enlace cuando confirmar no se pudo terminar (un corte del CMS): el enlace sigue sirviendo. */
export const MENSAJE_DE_LA_CONFIRMACION_QUE_NO_ENTRO = "No pudimos confirmar tu arrepentimiento. Probá de nuevo en unos minutos con el mismo enlace.";
