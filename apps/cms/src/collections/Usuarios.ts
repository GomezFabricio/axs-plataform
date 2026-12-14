import type { CollectionConfig, FieldAccess } from "payload";
import { ocultarSinPermiso, regla, reglaDeCampo } from "../permisos/acceso";
import {
  administrarSoloAQuienCabe,
  borrarSoloAQuienCabe,
  defenderElAlta,
  desbloquearSoloAQuienCabe,
  reconocerPedidoDeRecuperarLaClave,
} from "./reglasDePersonas";

/**
 * Las personas del panel (colección de autenticación de Payload). Cada una es de Axs o de una
 * clienta (`tipo`), tiene perfiles y un alcance: todas las clientas o una lista (`clientas`).
 *
 * Quién puede qué (diseño de perfiles y permisos, sección 6):
 * - Leer y editar: con `personas.ver` o `personas.editar`, las personas de las clientas propias
 *   (quien es de una clienta, solo las de tipo `clienta`); sin el permiso, solo a sí misma
 *   (regla 8). Una persona inactiva (sin perfiles o sin clientas) no se lee ni se edita.
 * - Crear, borrar y desbloquear: el permiso de la acción, sobre las personas de las clientas propias.
 * - Las reglas que comparan el antes y el después (regla 7: nadie administra a quien puede más;
 *   las dos trabas; el primer usuario de una base vacía, regla 11) van en los hooks de
 *   `reglasDePersonas.ts`, que corren también con `overrideAccess`.
 *
 * El alta tiene dos barreras, cada una con su test (tests/integracion/usuarios.test.ts): la regla
 * `access.create` y el hook `defenderElAlta`. El primer registro (/api/usuarios/first-register)
 * crea con `overrideAccess: true`, así que saltea la regla pero sí corre `beforeChange`
 * (auth/operations/registerFirstUser.js:37-42 en Payload 3.93.0): el hook lo deja pasar solo en
 * una base vacía y le fija el acceso del dueño de Axs, pida lo que pida.
 *
 * `rol` y `clienta` son el modelo anterior: ya no deciden nada, ninguna petición los escribe y el
 * panel no los muestra. Se van en la contracción (tarea 9 del plan).
 */

/** Acceso de campo cerrado a toda petición: el campo lo escribe solo el código, con `overrideAccess`. */
const SOLO_EL_CODIGO: { create: FieldAccess; update: FieldAccess } = {
  create: () => false,
  update: () => false,
};

/** Se fija al crear, con `personas.crear`, y después no cambia por ninguna petición. */
const SOLO_AL_CREAR: { create: FieldAccess; update: FieldAccess } = {
  create: reglaDeCampo("personas.crear"),
  update: () => false,
};

export const Usuarios: CollectionConfig = {
  slug: "usuarios",
  auth: true,
  admin: {
    useAsTitle: "email",
    hidden: ocultarSinPermiso("personas.ver"),
  },
  access: {
    read: regla("personas.ver", { campoClienta: "clientas", incluirPropio: true, campoTipo: "tipo" }),
    // Primera barrera del alta; la segunda es el hook `defenderElAlta`.
    create: regla("personas.crear"),
    update: regla("personas.editar", { campoClienta: "clientas", incluirPropio: true, campoTipo: "tipo" }),
    delete: regla("personas.borrar", { campoClienta: "clientas", campoTipo: "tipo" }),
    unlock: regla("personas.editar", { campoClienta: "clientas", campoTipo: "tipo" }),
  },
  hooks: {
    // `reconocerPedidoDeRecuperarLaClave` va última y así se queda: le devuelve a Payload los
    // argumentos con la petición derivada que lleva la marca, y Payload le pasa a cada hook
    // `req: args.req` de los argumentos originales
    // (collections/operations/utilities/buildBeforeOperation.js:11-18). Un hook después de ella
    // vería en `req` la petición de quien llamó y la derivada solo en `args.req`. Lo fija un test
    // de tests/integracion/personas.test.ts.
    beforeOperation: [desbloquearSoloAQuienCabe, reconocerPedidoDeRecuperarLaClave],
    beforeChange: [defenderElAlta, administrarSoloAQuienCabe],
    beforeDelete: [borrarSoloAQuienCabe],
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
      admin: { hidden: true },
      access: SOLO_EL_CODIGO,
    },
    {
      name: "clienta",
      type: "relationship",
      relationTo: "clientas",
      admin: {
        hidden: true,
        description: "Clienta asignada. Solo aplica para editores de tenant.",
      },
      access: SOLO_EL_CODIGO,
    },
    {
      // No cambia después del alta (DP7).
      name: "tipo",
      type: "select",
      options: [
        { label: "Axs", value: "axs" },
        { label: "Clienta", value: "clienta" },
      ],
      required: true,
      defaultValue: "clienta",
      access: SOLO_AL_CREAR,
    },
    {
      // Asignar perfiles llega con la regla 3 (tarea 7).
      name: "perfiles",
      type: "relationship",
      relationTo: "perfiles",
      hasMany: true,
      access: SOLO_EL_CODIGO,
    },
    {
      // Editarlo llega con la tarea 7.
      name: "alcance",
      type: "select",
      options: [
        { label: "Todas las clientas", value: "todas" },
        { label: "Las clientas asignadas", value: "asignadas" },
      ],
      required: true,
      defaultValue: "asignadas",
      access: SOLO_AL_CREAR,
    },
    {
      // Editarlas llega con la tarea 7.
      name: "clientas",
      type: "relationship",
      relationTo: "clientas",
      hasMany: true,
      access: SOLO_AL_CREAR,
    },
  ],
};
