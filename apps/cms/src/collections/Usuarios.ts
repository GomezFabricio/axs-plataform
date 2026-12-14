import type { CollectionConfig, FieldAccess } from "payload";
import { APIError } from "payload";
import { accesoPorTenant } from "../access/porTenant";

/**
 * Colección de autenticación del panel de Payload.
 * Roles: super_admin (acceso total) | tenant_editor (solo su clienta).
 *
 * Modelo de permisos (ver D6 en decisiones.md para la tabla completa):
 * - create colección: solo super_admin (dos defensas redundantes: access.create y el hook
 *   beforeChange — ver nota abajo).
 * - read/update colección: accesoPorTenant (super_admin todo; editor solo su doc).
 * - delete colección: solo super_admin.
 * - field rol: create y update solo super_admin; default tenant_editor protege el camino feliz.
 * - field clienta: create y update solo super_admin; bloquea IDOR de reasignación.
 *
 * NOTA sobre el alta de usuarios (comprobado en Payload 3.93.0, con los tests de
 * tests/integracion/usuarios.test.ts):
 * El alta por HTTP (POST /api/usuarios) evalúa tanto access.create de la colección como el hook
 * beforeChange. Son dos defensas redundantes y cualquiera de las dos alcanza para rechazar el
 * alta de quien no es super_admin:
 * - Sin el hook, el alta por HTTP sigue rechazada con 403 (la rechaza access.create).
 * - Con access.create abierto (siempre true), el alta por HTTP sigue rechazada con 403 (la
 *   rechaza el hook).
 * Cada defensa tiene su propio test, así que romper una sola no pasa inadvertido.
 * Excepción: registerFirstUser (/api/usuarios/first-register) — Payload lo maneja por
 * separado y bypasea beforeChange, lo que es el comportamiento correcto para el bootstrap
 * inicial del sistema (esto no se volvió a comprobar en 3.93.0).
 */
/** Acceso de campo cerrado a toda petición: el campo lo escribe solo el código, con `overrideAccess`. */
const SOLO_EL_CODIGO: { create: FieldAccess; update: FieldAccess } = {
  create: () => false,
  update: () => false,
};

export const Usuarios: CollectionConfig = {
  slug: "usuarios",
  auth: true,
  admin: {
    useAsTitle: "email",
  },
  access: {
    // Primera defensa del alta: se evalúa en el alta por HTTP.
    // Es redundante con el hook beforeChange de abajo (ver la nota de la cabecera).
    create: ({ req: { user } }) => user?.rol === "super_admin",
    read: accesoPorTenant,
    update: accesoPorTenant,
    delete: ({ req: { user } }) => user?.rol === "super_admin",
  },
  hooks: {
    beforeChange: [
      // Segunda defensa del alta: solo super_admin puede crear usuarios, también por el
      // endpoint REST de auth. Es redundante con access.create (ver la nota de la cabecera).
      ({ operation, req }) => {
        if (operation === "create") {
          if (!req.user || req.user.rol !== "super_admin") {
            throw new APIError(
              "Solo super_admin puede crear usuarios.",
              403,
            );
          }
        }
      },
    ],
  },
  fields: [
    {
      name: "rol",
      type: "select",
      options: [
        { label: "Super Admin", value: "super_admin" },
        { label: "Editor de clienta", value: "tenant_editor" },
      ],
      required: true,
      defaultValue: "tenant_editor",
      access: {
        // Al crear un usuario, solo super_admin puede asignar el rol super_admin.
        // Si el creador no es super_admin, Payload descarta el valor entrante y aplica
        // el defaultValue "tenant_editor".
        create: ({ req }) => req.user?.rol === "super_admin",
        // Al actualizar, igual: solo super_admin puede cambiar el rol.
        update: ({ req }) => req.user?.rol === "super_admin",
      },
    },
    {
      name: "clienta",
      type: "relationship",
      relationTo: "clientas",
      admin: {
        condition: (data) => data?.["rol"] === "tenant_editor",
        description: "Clienta asignada. Solo aplica para editores de tenant.",
      },
      access: {
        // Al crear un usuario, solo super_admin puede asignar la clienta.
        // Cierra el camino de asignación de clienta ajena al crear.
        create: ({ req }) => req.user?.rol === "super_admin",
        // Al actualizar, solo super_admin puede reasignar la clienta (IDOR fix).
        update: ({ req }) => req.user?.rol === "super_admin",
      },
    },
    // Modelo nuevo, junto al viejo (movimiento "expandir" de perfiles y permisos). `rol` y
    // `clienta` siguen decidiendo el acceso; estos cuatro campos todavía no deciden nada y solo
    // los escribe el código, con `overrideAccess`: de ahí que su acceso de campo esté cerrado.
    {
      name: "tipo",
      type: "select",
      options: [
        { label: "Axs", value: "axs" },
        { label: "Clienta", value: "clienta" },
      ],
      required: true,
      defaultValue: "clienta",
      access: SOLO_EL_CODIGO,
    },
    {
      name: "perfiles",
      type: "relationship",
      relationTo: "perfiles",
      hasMany: true,
      access: SOLO_EL_CODIGO,
    },
    {
      name: "alcance",
      type: "select",
      options: [
        { label: "Todas las clientas", value: "todas" },
        { label: "Las clientas asignadas", value: "asignadas" },
      ],
      required: true,
      defaultValue: "asignadas",
      access: SOLO_EL_CODIGO,
    },
    {
      name: "clientas",
      type: "relationship",
      relationTo: "clientas",
      hasMany: true,
      access: SOLO_EL_CODIGO,
    },
  ],
};
