import type { CollectionConfig } from "payload";
import { ocultarSinPermiso, regla } from "../permisos/acceso";
import { rechazarBorradoDelRegistro, rechazarEdicionDelRegistro, soloElSistemaEscribe } from "./registroDeCambios";

/**
 * Registro de cambios de acceso: quién le dio qué a quién (diseño, sección 8). Es de solo
 * agregar: nadie lo edita ni lo borra desde el panel ni desde la API.
 *
 * - Leerlo: con `registro.ver`, un permiso de nivel plataforma. Solo lo tiene quien es de Axs con
 *   alcance `todas` (`permisosEfectivos` quita los de plataforma a quien tiene una lista), así que
 *   la regla no necesita filtrar por clienta: el registro nombra a personas de todas las clientas y
 *   lo ve solo quien ve a todas.
 * - Crear, editar y borrar: ninguna regla de acceso lo permite. Las entradas las escribe el código
 *   (`anotarCambio`, en `registroDeCambios.ts`) como el actor de sistema, y esa barrera no alcanza a la
 *   API local con `overrideAccess: true`: la segunda son los hooks. Rechazan toda edición y todo
 *   borrado, también del actor de sistema, y toda creación que no sea del actor de sistema. Cada
 *   barrera tiene su test (registro-de-cambios.test.ts).
 * - Las relaciones quedan vacías cuando se borra el documento al que apuntan, así que la entrada
 *   guarda también, como texto, el correo del autor, el de la persona y el nombre del perfil (DP13).
 */
export const CambiosDeAcceso: CollectionConfig = {
  slug: "cambios-de-acceso",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  labels: { singular: "Cambio de acceso", plural: "Registro de cambios" },
  admin: {
    hidden: ocultarSinPermiso("registro.ver"),
    defaultColumns: ["createdAt", "accion", "correoDelAutor", "correoDeLaPersona", "nombreDelPerfil"],
  },
  defaultSort: "-createdAt",
  access: {
    read: regla("registro.ver"),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [rechazarEdicionDelRegistro, soloElSistemaEscribe],
    beforeDelete: [rechazarBorradoDelRegistro],
  },
  fields: [
    {
      name: "accion",
      label: "Acción",
      type: "select",
      required: true,
      options: [
        { label: "Perfil creado", value: "perfilCreado" },
        { label: "Perfil editado", value: "perfilEditado" },
        { label: "Perfil borrado", value: "perfilBorrado" },
        { label: "Perfiles de una persona", value: "perfilesDePersona" },
        { label: "Alcance de una persona", value: "alcanceDePersona" },
        { label: "Contraseña provisoria", value: "claveProvisoria" },
        // «Borrar el contenido» de un cliente (cobros, sección 14): quién lo hizo y el id del cliente en `despues`.
        { label: "Contenido borrado", value: "contenidoBorrado" },
        // «Cambiar el correo» de una persona después de entregarle los accesos de un alta (alta con vista previa, D53 y D73).
        { label: "Correo de una persona", value: "correoDePersona" },
      ],
    },
    {
      name: "autor",
      type: "relationship",
      relationTo: "usuarios",
    },
    {
      name: "porSistema",
      label: "Hecho por el sistema",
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
      label: "Después",
      type: "json",
    },
    {
      name: "correoDelAutor",
      label: "Correo del autor",
      type: "text",
    },
    {
      name: "correoDeLaPersona",
      label: "Correo de la persona",
      type: "text",
    },
    {
      name: "nombreDelPerfil",
      label: "Nombre del perfil",
      type: "text",
    },
  ],
};
