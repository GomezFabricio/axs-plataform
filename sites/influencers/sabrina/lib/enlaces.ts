import { enlaceDeAccion, type EnlaceDeAccion } from "@axs/secciones/acciones";
import type { Accion, Ajustes } from "@axs/cms-client";

/**
 * Los atributos de un `<a>` para una acción: los que se abren en otra pestaña llevan `target` y `rel`; el salto a
 * una sección de la misma página no.
 */
export function atributosDeEnlace(enlace: EnlaceDeAccion): { href: string; target?: "_blank"; rel?: "noopener" } {
  return enlace.abreEnOtraPestana ? { href: enlace.href, target: "_blank", rel: "noopener" } : { href: enlace.href };
}

/** Los atributos del `<a>` de una acción, directo desde la acción y los ajustes. */
export function atributosDeAccion(accion: Accion, ajustes: Pick<Ajustes, "datosDeContacto">) {
  return atributosDeEnlace(enlaceDeAccion(accion, ajustes));
}

/** El ícono de un botón según lo que hace: WhatsApp lleva el de WhatsApp (el de hoy), el resto una flecha. */
export function iconoDeAccion(accion: Accion): string {
  return accion.tipo === "whatsapp" ? "whatsapp-logo" : "arrow-right";
}
