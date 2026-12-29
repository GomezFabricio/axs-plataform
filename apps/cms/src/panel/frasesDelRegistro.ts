import type { AccionDeRegistro } from "../collections/registroDeCambios";

/**
 * Cómo el inicio de Axs cuenta una entrada del registro de cambios de acceso, y cuándo pasó. Módulo
 * puro: solo el tipo de la acción viene de la colección; no importa `payload`.
 */

export interface EntradaParaLaFrase {
  accion: AccionDeRegistro;
  /** El cambio lo hizo el sistema, no una persona. */
  porSistema?: boolean | null;
  /** Cómo se nombra a quien lo hizo; null si el registro ya no sabe quién fue. */
  autor: string | null;
  /** A quién le cambiaron algo; null si ya no se sabe. */
  persona: string | null;
  /** Qué perfil se tocó; null si ya no se sabe. */
  perfil: string | null;
}

const AUTOR_SISTEMA = "El sistema";
const AUTOR_DESCONOCIDO = "Alguien";
const PERSONA_DESCONOCIDA = "una persona";
const PERFIL_DESCONOCIDO = "un perfil";

/** «Fabricio restableció la contraseña de Lucía»: la frase de una entrada, con las palabras de la maqueta. */
export function fraseDelCambio(entrada: EntradaParaLaFrase): string {
  const autor = entrada.porSistema === true ? AUTOR_SISTEMA : (entrada.autor ?? AUTOR_DESCONOCIDO);
  const persona = entrada.persona ?? PERSONA_DESCONOCIDA;
  const delPerfil = entrada.perfil === null ? PERFIL_DESCONOCIDO : `el perfil ${entrada.perfil}`;
  switch (entrada.accion) {
    case "perfilCreado":
      return `${autor} creó ${delPerfil}`;
    case "perfilEditado":
      return `${autor} editó ${delPerfil}`;
    case "perfilBorrado":
      return `${autor} borró ${delPerfil}`;
    case "perfilesDePersona":
      return `${autor} cambió los perfiles de ${persona}`;
    case "alcanceDePersona":
      return `${autor} cambió los clientes de ${persona}`;
    case "claveProvisoria":
      return `${autor} restableció la contraseña de ${persona}`;
    case "contenidoBorrado":
      return `${autor} borró el contenido de un cliente`;
    case "correoDePersona":
      return `${autor} cambió el correo de ${persona}`;
  }
}

/** El ícono de Phosphor (sin el prefijo `ph-`) que acompaña cada acción en la lista del inicio. */
export function iconoDelCambio(accion: AccionDeRegistro): string {
  switch (accion) {
    case "perfilCreado":
    case "perfilEditado":
    case "perfilBorrado":
      return "identification-badge";
    case "perfilesDePersona":
      return "user-switch";
    case "alcanceDePersona":
      return "storefront";
    case "claveProvisoria":
      return "key";
    case "contenidoBorrado":
      return "trash";
    case "correoDePersona":
      return "envelope-simple";
  }
}

/** La zona de Formosa (DP24). No tiene horario de verano: es UTC-3 todo el año. */
const ZONA_HORARIA = "America/Argentina/Cordoba";

interface PartesDeLaFecha {
  anio: number;
  mes: number;
  dia: number;
  hora: string;
  minutos: string;
}

const FORMATO_DE_PARTES = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONA_HORARIA,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const FORMATO_DEL_MES = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA_HORARIA, month: "long" });

/** El día y la hora de una fecha, vistos desde Formosa. */
function partesEnFormosa(fecha: Date): PartesDeLaFecha {
  const partes = Object.fromEntries(FORMATO_DE_PARTES.formatToParts(fecha).map(({ type, value }) => [type, value]));
  return {
    anio: Number(partes["year"]),
    mes: Number(partes["month"]),
    dia: Number(partes["day"]),
    hora: String(partes["hour"]).padStart(2, "0"),
    minutos: String(partes["minute"]).padStart(2, "0"),
  };
}

/** Un número de día corrido, para saber cuántos días pasaron sin depender de la zona de quien corre el código. */
function diaCorrido({ anio, mes, dia }: PartesDeLaFecha): number {
  return Date.UTC(anio, mes - 1, dia) / 86_400_000;
}

/**
 * Cuándo pasó algo, en la hora de Formosa: «Hoy, 15:20», «Ayer, 18:42» o «12 de diciembre, 10:05» (con
 * el año si no es el de ahora). El día se cuenta en Formosa y no en UTC: pasadas las 21 allá ya es otro
 * día en UTC, y el registro no tiene que decir «Ayer» de algo que pasó hoy.
 */
export function cuandoFue(fecha: Date, ahora: Date): string {
  const cuando = partesEnFormosa(fecha);
  const hoy = partesEnFormosa(ahora);
  const hora = `${cuando.hora}:${cuando.minutos}`;
  const diasAtras = diaCorrido(hoy) - diaCorrido(cuando);
  if (diasAtras === 0) return `Hoy, ${hora}`;
  if (diasAtras === 1) return `Ayer, ${hora}`;
  const mes = FORMATO_DEL_MES.format(fecha);
  const dia = cuando.anio === hoy.anio ? `${cuando.dia} de ${mes}` : `${cuando.dia} de ${mes} de ${cuando.anio}`;
  return `${dia}, ${hora}`;
}
