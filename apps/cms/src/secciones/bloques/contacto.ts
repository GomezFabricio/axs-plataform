import type { Block } from "payload";
import { bloqueDe, campoTexto } from "./comunes";

/**
 * El formulario de contacto. No lleva acción propia: siempre abre el WhatsApp del sitio con lo que
 * la persona escribió (DP5). Las etiquetas, el texto del botón y la confirmación se cargan acá.
 */
export const BLOQUE_CONTACTO: Block = bloqueDe("contacto", [
  campoTexto("titulo", "Título", 60),
  campoTexto("descripcion", "Descripción", 230),
  {
    name: "formulario",
    type: "group",
    label: "Formulario",
    fields: [
      campoTexto("etiquetaNombre", "Título del campo del nombre", 20),
      campoTexto("etiquetaContacto", "Título del campo de contacto", 40),
      campoTexto("etiquetaMensaje", "Título del campo del mensaje", 30),
      campoTexto("textoDelBoton", "Texto del botón", 30),
    ],
  },
  {
    name: "confirmacion",
    type: "group",
    label: "Mensaje al enviar",
    fields: [
      campoTexto("titulo", "Título", 50),
      campoTexto("texto", "Texto", 90),
      campoTexto("textoDelEnlace", "Texto del enlace a WhatsApp", 60),
    ],
  },
]);
