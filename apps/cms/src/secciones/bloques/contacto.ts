import type { Block } from "payload";
import type { SeccionDeContacto } from "@axs/cms-client";
import type { Contacto } from "../../payload-types";
import type { ContextoDeArmado } from "../contrato/comunes";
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

/** El bloque de contacto guardado, en la forma del contrato. */
export function aContratoContacto(bloque: Contacto, _contexto: ContextoDeArmado): SeccionDeContacto {
  const { formulario, confirmacion } = bloque;
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "contacto",
    variante: bloque.variante,
    titulo: bloque.titulo,
    descripcion: bloque.descripcion,
    formulario: {
      etiquetaNombre: formulario.etiquetaNombre,
      etiquetaContacto: formulario.etiquetaContacto,
      etiquetaMensaje: formulario.etiquetaMensaje,
      textoDelBoton: formulario.textoDelBoton,
    },
    confirmacion: {
      titulo: confirmacion.titulo,
      texto: confirmacion.texto,
      textoDelEnlace: confirmacion.textoDelEnlace,
    },
  };
}
