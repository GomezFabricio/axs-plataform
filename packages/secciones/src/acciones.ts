import { anclaDe, type Accion, type Ajustes } from "@axs/cms-client";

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
