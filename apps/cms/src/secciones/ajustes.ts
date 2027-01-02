import type { Field } from "payload";
import {
  CLAVES_DE_ESTILO,
  CLAVES_DE_PALETA,
  ETIQUETAS_DE_ESTILO,
  ETIQUETAS_DE_PALETA,
} from "@axs/cms-client";
import { TEXTOS_DEL_PANEL } from "../panel/textos";
import { campoAccion, campoBoton, campoEnlace, campoIcono, campoImagen, campoTexto } from "./bloques/comunes";

/** El grupo y la pestaña del editor que lo contiene se llaman igual: una sola fuente (`TEXTOS_DEL_PANEL`). */
const PARTES = TEXTOS_DEL_PANEL.axs.editor.partes;

/**
 * Los ajustes del sitio: todo lo que no es una sección ni la identidad del documento (`clienta`,
 * `molde` y `secciones` los declara `collections/Sitios.ts`). Los nombres y la forma son los de
 * `AjustesSchema` en `@axs/cms-client`. La cabecera, el pie y el botón flotante no ocupan lugar en
 * la página: por eso son ajustes y no secciones.
 */
export const CAMPOS_DE_AJUSTES: Field[] = [
  campoTexto("nombre", "Nombre del sitio", 30),
  {
    name: "paleta",
    type: "select",
    label: "Paleta de colores",
    required: true,
    options: CLAVES_DE_PALETA.map((clave) => ({ label: ETIQUETAS_DE_PALETA[clave], value: clave })),
    // En el panel se elige viéndola: las paletas del molde con sus muestras (tarea 17b). Es presentación: la regla 1
    // sigue en el servidor.
    admin: { components: { Field: "/src/panel/campos/ElegirPaleta#ElegirPaleta" } },
  },
  {
    name: "estiloDeAnimacion",
    type: "select",
    label: "Estilo de animación",
    required: true,
    defaultValue: "suave",
    options: CLAVES_DE_ESTILO.map((clave) => ({ label: ETIQUETAS_DE_ESTILO[clave], value: clave })),
  },
  {
    // Una franja arriba del sitio: sin texto no se ve nada distinto. Vence al terminar `venceEl`, en
    // hora de Argentina (DP16).
    name: "bandera",
    type: "group",
    label: PARTES.bandera,
    fields: [
      campoTexto("texto", "Texto", 120, { obligatorio: false }),
      campoAccion("accion", undefined, false),
      {
        name: "venceEl",
        type: "date",
        label: "Vence el",
        admin: {
          description: "Se ve hasta el final de ese día. Sin fecha, no vence.",
          date: { pickerAppearance: "dayOnly" },
        },
      },
    ],
  },
  {
    name: "seo",
    type: "group",
    label: PARTES.buscadores,
    fields: [
      campoTexto("titulo", "Título", 100),
      campoTexto("descripcion", "Descripción", 290),
      campoTexto("descripcionAlCompartir", "Descripción al compartir", 160, {
        obligatorio: false,
        descripcion: "Si queda vacía, se usa la descripción.",
      }),
      { ...campoImagen("imagen", false), label: "Imagen al compartir" },
    ],
  },
  {
    name: "cabecera",
    type: "group",
    label: "Cabecera",
    fields: [campoBoton("boton", false, 20)],
  },
  {
    name: "pie",
    type: "group",
    label: "Pie",
    fields: [
      campoTexto("nombre", "Nombre", 30),
      campoTexto("descripcion", "Descripción", 220),
      {
        name: "enlaces",
        type: "array",
        label: "Enlaces",
        labels: { singular: "Enlace", plural: "Enlaces" },
        admin: { description: "Tus redes y cualquier otro enlace. Se ven en el pie del sitio, en este orden." },
        fields: [campoTexto("texto", "Texto", 40), campoIcono("icono"), { ...campoEnlace("url"), required: true }],
      },
      campoTexto("nota", "Nota", 100),
    ],
  },
  {
    name: "datosDeContacto",
    type: "group",
    label: "Datos de contacto",
    fields: [
      campoTexto("whatsapp", "WhatsApp", 30, { descripcion: "Número completo sin + ni espacios. Ej: 5493704000000" }),
      campoTexto("ubicacion", "Ubicación", 40),
      campoTexto("localidad", "Localidad", 20),
      campoTexto("codigoDePais", "Código de país", 10, { descripcion: "Dos letras. Ej: AR" }),
    ],
  },
  {
    // El sitio nunca pierde la forma de contacto: el botón flotante solo abre WhatsApp (DP6).
    name: "botonFlotante",
    type: "group",
    label: "Botón flotante de WhatsApp",
    fields: [campoAccion("accion", ["whatsapp"])],
  },
];
