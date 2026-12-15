import type { CollectionConfig, FieldAccess } from "payload";
import { ocultarSinPermiso, regla } from "../permisos/acceso";
import { CATALOGO } from "../permisos/catalogo";
import {
  completarPermisosDelPerfil,
  protegerPerfilesDuenos,
  quienCambiaPerfiles,
  soloPermisosDelTipo,
} from "./reglasDePerfiles";
import {
  abrirElRegistro,
  comprobarQueSeAnoto,
  recordarElAntesDelPerfil,
  recordarElPerfilBorrado,
  registrarBorradoDePerfil,
  registrarCambioDePerfil,
  rechazarLoteSinTransaccion,
} from "./registroDeCambios";

/** Acceso de campo cerrado a toda petición: el campo lo escribe solo el código, con `overrideAccess`. */
const SOLO_EL_CODIGO: { create: FieldAccess; update: FieldAccess } = {
  create: () => false,
  update: () => false,
};

/**
 * Perfiles: conjuntos de permisos que se asignan a las personas (diseño, sección 4).
 *
 * Quién puede qué (diseño, secciones 4 y 6):
 * - Ver: con `perfiles.ver`; quien es de una clienta ve solo los perfiles de tipo `clienta`.
 * - Crear, editar y borrar: con el permiso de la acción (los tres son reservados y de plataforma),
 *   sin tocar los protegidos. Quien gestiona perfiles pone en ellos cualquier permiso normal, aunque
 *   no lo tenga; un perfil con un permiso reservado, antes o después del cambio, lo toca solo el
 *   dueño de Axs; y nadie edita ni borra un perfil que tiene. Esas reglas, que comparan el antes y
 *   el después, están en los hooks de `reglasDePerfiles.ts` y corren también con `overrideAccess`.
 * - Todo cambio queda en el registro de cambios (diseño, sección 8), dentro de la misma transacción.
 * - Cada regla de edición y de borrado tiene dos barreras, cada una con su test
 *   (tests/integracion/perfiles.test.ts): la regla de acceso y el hook.
 *
 * `permisos` es un `select` con `hasMany`: en Postgres eso es un tipo enumerado, así que la base
 * solo admite las claves del catálogo (DP3). En el panel se edita como una tabla de casillas
 * (`CampoPermisos`), sin cambiar lo que guarda. Quitar una clave del código viene con una migración
 * que borra antes las filas que la guardan.
 */
export const Perfiles: CollectionConfig = {
  slug: "perfiles",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  labels: { singular: "Perfil", plural: "Perfiles" },
  // Sin esto Payload singulariza el slug solo y el tipo sale como `Perfile`.
  typescript: { interface: "Perfil" },
  admin: {
    useAsTitle: "nombre",
    hidden: ocultarSinPermiso("perfiles.ver"),
  },
  access: {
    read: regla("perfiles.ver", { campoTipo: "tipo" }),
    create: regla("perfiles.crear"),
    update: regla("perfiles.editar", { sinProtegidos: true }),
    delete: regla("perfiles.borrar", { sinProtegidos: true }),
  },
  hooks: {
    beforeOperation: [abrirElRegistro, rechazarLoteSinTransaccion("varios perfiles")],
    beforeValidate: [completarPermisosDelPerfil],
    // `recordarElAntesDelPerfil` va después de las reglas que pueden rechazar el cambio.
    beforeChange: [soloPermisosDelTipo, protegerPerfilesDuenos.cambio, quienCambiaPerfiles.cambio, recordarElAntesDelPerfil],
    // `recordarElPerfilBorrado` va después de las reglas que pueden rechazar el borrado.
    beforeDelete: [protegerPerfilesDuenos.borrado, quienCambiaPerfiles.borrado, recordarElPerfilBorrado],
    // El registro de cambios se escribe dentro de la transacción de la operación (registroDeCambios.ts).
    afterChange: [registrarCambioDePerfil],
    afterDelete: [registrarBorradoDePerfil],
    afterOperation: [comprobarQueSeAnoto],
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
      label: "Descripción",
      type: "textarea",
    },
    {
      name: "tipo",
      type: "select",
      required: true,
      options: [
        { label: "Axs", value: "axs" },
        { label: "Cliente", value: "clienta" },
      ],
      // Se elige al crear y no cambia después (DP7).
      access: { update: () => false },
      admin: {
        description: "A qué tipo de persona se le puede asignar este perfil. No cambia después de crearlo.",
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
      // La tabla de casillas del panel reemplaza al select múltiple (`CampoPermisos`). Es presentación:
      // el campo guarda la misma lista de claves y los hooks de arriba juzgan igual.
      admin: { components: { Field: "/src/panel/campos/CampoPermisos#CampoPermisos" } },
    },
    {
      name: "protegido",
      type: "checkbox",
      defaultValue: false,
      access: SOLO_EL_CODIGO,
      admin: {
        description: "Un perfil protegido no se edita ni se borra. Solo lo fija una migración.",
      },
    },
    {
      name: "clave",
      type: "text",
      unique: true,
      access: SOLO_EL_CODIGO,
      admin: {
        description: "Identificador interno de los perfiles protegidos.",
      },
    },
  ],
};
