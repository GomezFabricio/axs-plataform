import type { Block } from "payload";
import { bloqueDe, campoTexto } from "./comunes";

/**
 * El formulario de contacto. No lleva acción propia: siempre abre el WhatsApp del sitio con lo que
 * la persona escribió (DP5). Las etiquetas, el texto del botón y la confirmación se cargan acá.
 */
export const BLOQUE_CONTACTO: Block = bloqueDe("contacto", [
  campoTexto("titulo", "Título"),
  campoTexto("descripcion", "Descripción"),
  {
    name: "formulario",
    type: "group",
    label: "Formulario",
    fields: [
      campoTexto("etiquetaNombre", "Título del campo del nombre"),
      campoTexto("etiquetaContacto", "Título del campo de contacto"),
      campoTexto("etiquetaMensaje", "Título del campo del mensaje"),
      campoTexto("textoDelBoton", "Texto del botón"),
    ],
  },
  {
    name: "confirmacion",
    type: "group",
    label: "Mensaje al enviar",
    fields: [
      campoTexto("titulo", "Título"),
      campoTexto("texto", "Texto"),
      campoTexto("textoDelEnlace", "Texto del enlace a WhatsApp"),
    ],
  },
]);
