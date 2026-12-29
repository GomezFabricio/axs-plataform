import { createHash } from "node:crypto";
import type { TextoDeCorreo } from "../cobros/textos";

/**
 * Los textos del alta con vista previa (diseño del alta, secciones 17 y 18): los siete correos con las marcas de cada uno y sus
 * valores iniciales, y las condiciones. Axs los edita desde los parámetros (`altas`); lo que está acá es lo que valen antes de que
 * alguien los cambie, y lo que la migración de los parámetros guarda como valor por defecto. Se escriben con las reglas del copy:
 * «cliente», voseo, sin raya larga y sin relleno.
 *
 * Las marcas se validan y se completan con las funciones de `cobros/textos.ts` (`primeraMarcaDesconocida`, `mensajeDeMarcaDesconocida`,
 * `completarMarcas`), que sirven para cualquier marca: acá no hay otra copia (D72). Ningún texto lleva `{arrepentimiento}`: el pie con
 * el enlace del arrepentimiento lo agrega quien manda el correo, con `pieDeLosCorreosALaClienta` del 5, así nadie lo saca al editar un
 * texto (D66).
 */

/**
 * Los siete correos del alta, en el orden de la sección 18. Los de los accesos y la transferencia rechazada van a la persona; el del
 * enlace, también (lo manda Axs desde el panel); los otros cuatro van a `correoDeAvisosDeAxs`.
 */
export const TIPOS_DE_CORREO_DEL_ALTA = [
  "accesos",
  "transferenciaRechazadaDelAlta",
  "consultasDelDia",
  "enlaceDeAlta",
  "altaPagada",
  "consultaRecibida",
  "topeDeVistasPrevias",
] as const;
export type TipoDeCorreoDelAlta = (typeof TIPOS_DE_CORREO_DEL_ALTA)[number];

/**
 * Las marcas que puede llevar cada correo, entre llaves (sección 18). Una marca que no está en la lista de su tipo no se guarda:
 * `{clave}` es solo de los accesos, por ejemplo. Los correos de Axs a la persona llevan además, al final y puesto por quien manda, el
 * pie del arrepentimiento: no es una marca.
 */
export const MARCAS_DE_LOS_CORREOS_DEL_ALTA: Readonly<Record<TipoDeCorreoDelAlta, readonly string[]>> = {
  accesos: ["nombre", "marca", "correo", "clave", "vence", "panel", "primerosPasos", "sitio"],
  transferenciaRechazadaDelAlta: ["nombre", "monto", "motivo"],
  consultasDelDia: ["cantidad", "lista"],
  enlaceDeAlta: ["nombre", "marca", "enlace", "vence"],
  altaPagada: ["marca", "rubro", "origen", "ficha", "aviso"],
  consultaRecibida: ["nombre", "marca", "rubro", "correo", "whatsapp", "mensaje", "ficha"],
  topeDeVistasPrevias: ["tope"],
};

export const CORREOS_INICIALES_DEL_ALTA: Readonly<Record<TipoDeCorreoDelAlta, TextoDeCorreo>> = {
  accesos: {
    asunto: "Tus accesos a {marca}",
    cuerpo:
      "Hola {nombre}. Tu sitio {marca} ya está pagado y listo para que lo completes. Entrá al panel en {panel} con el correo {correo} y esta contraseña provisoria: {clave}. Vale hasta el {vence}, y al entrar elegís una propia. Para empezar, mirá los primeros pasos: {primerosPasos}. Tu sitio está en {sitio}.",
  },
  transferenciaRechazadaDelAlta: {
    asunto: "No pudimos confirmar tu transferencia",
    cuerpo:
      "Hola {nombre}. No encontramos la transferencia de {monto} que nos avisaste. El motivo: {motivo}. Tu vista previa sigue guardada: podés volver a pagar desde tu enlace o escribirnos y lo resolvemos.",
  },
  consultasDelDia: {
    asunto: "Consultas del día: {cantidad}",
    cuerpo: "Ayer llegaron {cantidad} consultas más por el plan a medida, de las que no te avisamos una por una. Quiénes escribieron: {lista}",
  },
  enlaceDeAlta: {
    asunto: "Tu vista previa de {marca}",
    cuerpo: "Hola {nombre}. Armamos la vista previa de {marca}. Entrá desde este enlace: {enlace}. Vale hasta el {vence}.",
  },
  altaPagada: {
    asunto: "Alta pagada: {marca}",
    cuerpo: "{marca} ({rubro}) pagó su sitio. Origen: {origen}. {aviso} Ficha: {ficha}",
  },
  consultaRecibida: {
    asunto: "Consulta nueva de {nombre}",
    cuerpo:
      "{nombre} dejó una consulta por el plan a medida. Marca: {marca}. Rubro: {rubro}. Correo: {correo}. WhatsApp: {whatsapp}. Mensaje: {mensaje}. Ficha: {ficha}",
  },
  topeDeVistasPrevias: {
    asunto: "Llegamos al tope de vistas previas",
    cuerpo:
      "Hay {tope} vistas previas abiertas y el alta sola no acepta más hasta que venzan o se paguen algunas. Podés subir el tope desde los parámetros.",
  },
};

/** Cuánto pueden medir las condiciones (sección 17). */
export const LARGOS_DE_LAS_CONDICIONES = { minimo: 200, maximo: 20000 } as const;

/**
 * El texto de partida de las condiciones que se aceptan al pagar (`/alta/condiciones`, sección 9). Es un borrador: Axs lo revisa con un
 * abogado antes de abrir el alta. No nombra plazos ni montos, que son parámetros y precios y cambian sin que cambie este texto.
 */
export const TEXTO_INICIAL_DE_LAS_CONDICIONES = [
  "Estas condiciones rigen el sitio que armás con Axs y que ves en tu vista previa. Antes de pagar, leelas con calma.",
  "1. Qué contratás. Un sitio web con el diseño que elegiste, publicado en una dirección de Axs, y un panel para que cargues y cambies tu contenido sin depender de nadie. Las fotos, los textos y los productos los cargás después, desde tu panel.",
  "2. Cuánto y cómo se paga. El precio es el que ves en la pantalla de pago, por mes o por año, según lo que elijas. Se paga con tarjeta o con Mercado Pago, con débito automático, o por transferencia. Si un pago no entra, tu sitio sigue en el aire unos días y después se pausa hasta que se regularice.",
  "3. La vista previa. Tu vista previa se guarda unos días para que la mires y decidas. Si no la pagás, se borra sola, junto con lo que cargaste.",
  "4. Tu contenido. Lo que cargás es tuyo. Axs lo guarda para mostrar tu sitio, y lo borra si dejás de pagar y pasa el plazo de conservación.",
  "5. Arrepentimiento y baja. Podés arrepentirte dentro del plazo que fija la ley, desde el botón de arrepentimiento del sitio de Axs, y te devolvemos lo que pagaste. Podés darte de baja cuando quieras, desde tu panel.",
  "6. Tus datos. Usamos tu nombre y tu correo para darte los accesos y avisarte de tu sitio. No los compartimos con terceros.",
  "7. Cambios. Si estas condiciones cambian, te pedimos que las leas de nuevo antes de pagar.",
].join("\n\n");

/**
 * La versión de un texto de condiciones: los primeros 12 caracteres hexadecimales de su SHA-256 (diseño, sección 9, paso 2). Lo que
 * se acepta al pagar es esa versión: si Axs cambia hasta una coma, la versión cambia y quien tenía la pantalla abierta tiene que leer
 * de nuevo.
 */
export function versionDeLasCondiciones(texto: string): string {
  return createHash("sha256").update(texto, "utf8").digest("hex").slice(0, 12);
}

/**
 * Lo que dicen las rutas públicas del formulario (diseño, secciones 7 y 15; tabla de mensajes del plan). El detalle de un pedido que no
 * valida no sale nunca: ni qué barrera falló ni qué campo de más trajo.
 */

/** Cualquier rechazo anti-bots (desafío, tiempo, un solo uso, trampa, el diario de la dirección): el mismo texto, sin decir cuál falló. */
export const MENSAJE_DEL_RECHAZO_ANTI_BOTS = "No pudimos crear tu vista previa. Probá de nuevo en un rato.";

/** El alta sola cerrada, un rubro cerrado o el tope total de vistas previas: el formulario pasa a la consulta. */
export const MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA = "Ahora no podemos armar más vistas previas. Dejanos tus datos y te escribimos.";

/** Un pedido que no es JSON, no tiene la forma o trae algo que no es suyo. */
export const MENSAJE_DEL_PEDIDO_NO_VALIDO = "Pedido no válido";

/**
 * Una clave o una referencia que no vale, en la página y en la API (Foco 1): una clave que no existe, de un alta vencida, pagada o
 * descartada, un token de otra alta o de otro host. Es siempre el mismo texto, con el mismo estado, para que nadie sepa cuál fue.
 */
export const MENSAJE_DEL_ENLACE_QUE_NO_VALE = "Este enlace venció o no existe.";

/** Cambiar la paleta del borrador por una que el molde del sitio no ofrece (también por una que no es de ningún molde). */
export const MENSAJE_DE_LA_PALETA_DE_OTRO_MOLDE = "Esa paleta no es de este molde.";

/** Lo que va en una marca de un correo cuando la persona no dejó el dato (el WhatsApp, el mensaje, el rubro). */
export const VALOR_DE_UNA_MARCA_SIN_DATO = "sin dato";

/**
 * Lo que dicen las rutas del pago (diseño, sección 9; tabla de mensajes del plan). Salen tal cual a la persona: ninguno nombra un dato de
 * Mercado Pago, un cliente ni una variable de entorno (esos quedan en el registro, sin datos personales).
 */

/** Pagar un alta que ya se pagó: la clave sigue siendo suya, y los accesos ya salieron o están por salir. */
export const MENSAJE_DE_UNA_VISTA_PREVIA_PAGADA = "Esta vista previa ya está pagada. Te mandamos los accesos por correo.";

/** La versión de las condiciones que la persona leyó ya no es la de hoy. */
export const MENSAJE_DE_LAS_CONDICIONES_QUE_CAMBIARON = "Las condiciones cambiaron. Leelas de nuevo antes de pagar.";

/** Cambiar de medio mientras hay un cobro aprobado o una transferencia informada y sin rechazar (D52). */
export const MENSAJE_DE_UN_PAGO_EN_CURSO = "Ya hay un pago en curso. Esperá a que se confirme.";

/** El cuarto intento de pago (D52). */
export const MENSAJE_DE_LOS_INTENTOS_DE_PAGO = "Ya probaste varias veces. Escribinos y lo resolvemos.";

/** El 5 rechazó el pedido (la dirección de vuelta que no permite, una lista de precios que falta): la persona no puede arreglarlo (D59). */
export const MENSAJE_DEL_PAGO_QUE_NO_SE_PUDO_INICIAR = "No pudimos iniciar el pago. Escribinos.";

/** «Ya transferí» sobre una transferencia ya informada, con otro texto (el mismo texto no cambia nada, D77). */
export const MENSAJE_DE_LA_TRANSFERENCIA_YA_AVISADA = "Ya nos avisaste de esta transferencia.";

/** «Ya transferí» sin una transferencia que esperar: nunca se pidió pagar por ese medio, o el cobro ya no espera. */
export const MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR = "Todavía no hay una transferencia para avisar. Elegí pagar por transferencia.";

/** Lo que dice la marca `{aviso}` del correo `altaPagada` (diseño, sección 10): cómo terminó la entrega de los accesos. */

/** Los accesos salieron al correo del alta. */
export const TEXTO_DEL_CORREO_CON_LOS_ACCESOS_ENVIADOS = "Los accesos salieron al correo del alta.";

/** La persona se creó y el correo no salió: Axs lo ve en «Pagadas» y lo reenvía (sección 10). */
export const TEXTO_DEL_CORREO_QUE_NO_SALIO = "La cuenta se creó y los accesos no salieron: reenvialos desde «Pagadas».";

/** El correo del alta ya era de una cuenta (sección 10, D21): no se la tocó y Axs lo resuelve a mano. */
export const TEXTO_DEL_CORREO_QUE_YA_TENIA_CUENTA =
  "Ese correo ya tenía una cuenta y no se la tocó: sumala al cliente o cambiá el correo del alta desde «Pagadas».";
