import type { CollectionConfig } from "payload";
import { CATALOGO } from "../permisos/catalogo";

/**
 * Perfiles: conjuntos de permisos que se asignan a las personas (diseño, sección 4).
 *
 * Esta colección todavía no manda: todo acceso está cerrado y el panel la oculta hasta que las
 * reglas de acceso pasen al motor de permisos (tarea 6 del plan). Mientras tanto la escribe
 * solo el código, con `overrideAccess`.
 *
 * `permisos` es un `select` con `hasMany`: en Postgres eso es un tipo enumerado, así que la base
 * solo admite las claves del catálogo (DP3). Quitar una clave del código viene con una migración
 * que borra antes las filas que la guardan.
 */
export const Perfiles: CollectionConfig = {
  slug: "perfiles",
  labels: { singular: "Perfil", plural: "Perfiles" },
  // Sin esto Payload singulariza el slug solo y el tipo sale como `Perfile`.
  typescript: { interface: "Perfil" },
  admin: {
    useAsTitle: "nombre",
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
      name: "nombre",
      type: "text",
      required: true,
      unique: true,
    },
    {
      name: "descripcion",
      type: "textarea",
    },
    {
      name: "tipo",
      type: "select",
      required: true,
      options: [
        { label: "Axs", value: "axs" },
        { label: "Clienta", value: "clienta" },
      ],
      admin: {
        description: "A qué tipo de persona se le puede asignar este perfil.",
      },
    },
    {
      name: "permisos",
      type: "select",
      hasMany: true,
      options: CATALOGO.claves().map((clave) => ({
        value: clave,
        label: CATALOGO.permisos.get(clave)?.etiqueta ?? clave,
      })),
    },
    {
      name: "protegido",
      type: "checkbox",
      defaultValue: false,
      admin: {
        description: "Un perfil protegido no se edita ni se borra. Solo lo fija una migración.",
      },
    },
    {
      name: "clave",
      type: "text",
      unique: true,
      admin: {
        description: "Identificador interno de los perfiles protegidos.",
      },
    },
  ],
};
