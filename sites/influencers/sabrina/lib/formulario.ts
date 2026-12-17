import { enlaceDeAccion, type EnlaceDeAccion } from "@axs/secciones/acciones";
import type { Ajustes } from "@axs/cms-client";

export interface DatosDelFormulario {
  nombre: string;
  contacto: string;
  mensaje: string;
}

/**
 * El mensaje que abre WhatsApp: lo que la persona escribió y nada más, sin palabras fijas (DP5). Nombre, contacto
 * y mensaje, uno por línea; el mensaje es opcional y, si no lo escribió, no deja una línea en blanco.
 */
export function mensajeDelFormulario({ nombre, contacto, mensaje }: DatosDelFormulario): string {
  return [nombre, contacto, mensaje].map((texto) => texto.trim()).filter((texto) => texto !== "").join("\n");
}

/** El enlace de WhatsApp del sitio con el mensaje armado con lo escrito. */
export function enlaceDelFormulario(datos: DatosDelFormulario, ajustes: Pick<Ajustes, "datosDeContacto">): EnlaceDeAccion {
  return enlaceDeAccion({ tipo: "whatsapp", mensaje: mensajeDelFormulario(datos) }, ajustes);
}
