import type { CollectionConfig } from "payload";

/**
 * Registro de cambios de acceso: quién le dio qué a quién (diseño, sección 8). Es de solo
 * agregar: nadie lo edita ni lo borra desde el panel ni desde la API.
 *
 * Esta colección todavía no manda: todo acceso está cerrado y el panel la oculta hasta que se
 * escriba el registro (tarea 8 del plan). Las relaciones quedan vacías cuando se borra el
 * documento al que apuntan, así que la entrada guarda también, como texto, el correo del autor,
 * el de la persona y el nombre del perfil (DP13).
 */
export const CambiosDeAcceso: CollectionConfig = {
  slug: "cambios-de-acceso",
  labels: { singular: "Cambio de acceso", plural: "Registro de cambios" },
  admin: {
    hidden: true,
  },
  access: {
    create: () => false,
    read: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: "accion",
      type: "select",
      required: true,
      options: [
        { label: "Perfil creado", value: "perfilCreado" },
        { label: "Perfil editado", value: "perfilEditado" },
        { label: "Perfil borrado", value: "perfilBorrado" },
        { label: "Perfiles de una persona", value: "perfilesDePersona" },
        { label: "Alcance de una persona", value: "alcanceDePersona" },
      ],
    },
    {
      name: "autor",
      type: "relationship",
      relationTo: "usuarios",
    },
    {
      name: "porSistema",
      type: "checkbox",
      admin: {
        description: "El cambio lo hizo el sistema, no una persona.",
      },
    },
    {
      name: "perfil",
      type: "relationship",
      relationTo: "perfiles",
    },
    {
      name: "persona",
      type: "relationship",
      relationTo: "usuarios",
    },
    {
      name: "antes",
      type: "json",
    },
    {
      name: "despues",
      type: "json",
    },
    {
      name: "correoDelAutor",
      type: "text",
    },
    {
      name: "correoDeLaPersona",
      type: "text",
    },
    {
      name: "nombreDelPerfil",
      type: "text",
    },
  ],
};
