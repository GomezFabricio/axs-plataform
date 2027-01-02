import { anclaDe } from "@axs/cms-client/claves";
import type { Accion, Ajustes } from "@axs/cms-client";

/** A dónde lleva una acción y cómo se abre. Sin React: lo usan los componentes y los tests. */
export interface EnlaceDeAccion {
  href: string;
  abreEnOtraPestana: boolean;
}

/**
 * El enlace de una acción de una sección (diseño, sección 8):
 * - `whatsapp`: el chat del sitio, `https://wa.me/<solo dígitos>`, con el mensaje inicial si lo hay. Otra pestaña.
 * - `enlace`: la dirección tal cual (el contrato ya exige `https://`). Otra pestaña.
 * - `seccion`: el ancla de esa sección, `#<ancla>` (sin el prefijo del molde), en la misma pestaña.
 */
export function enlaceDeAccion(accion: Accion, ajustes: Pick<Ajustes, "datosDeContacto">): EnlaceDeAccion {
  switch (accion.tipo) {
    case "whatsapp": {
      const base = `https://wa.me/${ajustes.datosDeContacto.whatsapp.replace(/[^0-9]/g, "")}`;
      return { href: accion.mensaje ? `${base}?text=${encodeURIComponent(accion.mensaje)}` : base, abreEnOtraPestana: true };
    }
    case "enlace":
      return { href: accion.url, abreEnOtraPestana: true };
    case "seccion":
      return { href: `#${anclaDe(accion.destino)}`, abreEnOtraPestana: false };
  }
}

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
