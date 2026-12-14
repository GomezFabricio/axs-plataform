import type { CollectionConfig, FieldAccess, FilterOptions } from "payload";
import { relationship } from "payload/shared";
import { ocultarSinPermiso, regla, reglaDeCampo } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { estaActiva, filtroDeClientas } from "../permisos/motor";
import { resolverPersona } from "../permisos/persona";
import {
  administrarSoloAQuienCabe,
  borrarSoloAQuienCabe,
  comprobarAlTerminarLaOperacion,
  comprobarDuenosDespues,
  defenderElAlta,
  desbloquearSoloAQuienCabe,
  noDejarSinDuenos,
  prepararLaOperacion,
  reconocerPedidoDeRecuperarLaClave,
  repartirSoloLoQueCabe,
  respetarElTope,
  validarCombinacion,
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
 * - Perfiles: los da y los quita quien tiene `personas.asignarPerfiles`; alcance y clientas, quien
 *   tiene `personas.crear` al crear y `personas.editar` al editar. El tipo se fija al crear (DP7).
 * - Las reglas que comparan el antes y el después (regla 3: qué se reparte; regla 4: los últimos
 *   dueños; regla 7: nadie administra a quien puede más; regla 10: el tope de personas; las dos
 *   trabas; el primer usuario de una base vacía, regla 11; y las combinaciones válidas) van en los
 *   hooks de `reglasDePersonas.ts`, que corren también con `overrideAccess`. El acceso de campo es
 *   la primera barrera, por HTTP; los hooks, la segunda, por todos los caminos.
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

/** Se fija al crear, con `personas.crear`, y se cambia al editar, con `personas.editar`. */
const AL_CREAR_Y_AL_EDITAR: { create: FieldAccess; update: FieldAccess } = {
  create: reglaDeCampo("personas.crear"),
  update: reglaDeCampo("personas.editar"),
};

/** Los perfiles de una persona los da y los quita solo quien puede asignarlos (regla 3). */
const QUIEN_ASIGNA_PERFILES: { create: FieldAccess; update: FieldAccess } = {
  create: reglaDeCampo("personas.asignarPerfiles"),
  update: reglaDeCampo("personas.asignarPerfiles"),
};

/**
 * Las opciones de `perfiles`: los del tipo de la persona (sección 5). Es una regla del dato, así
 * que vale para todos. Sin un tipo que se pueda leer, ninguna.
 */
const perfilesDelTipo: FilterOptions = ({ data }) => {
  const tipo = (data as { tipo?: unknown } | undefined)?.tipo;
  return tipo === "axs" || tipo === "clienta" ? { tipo: { equals: tipo } } : false;
};

/**
 * Las opciones de `clientas`: las del alcance de quien edita (todas, para quien administra todas).
 * Una persona inactiva no tiene opciones: nunca `{ in: [] }`, que el adaptador descartaría. Sin
 * persona o con el actor de sistema no restringe: una petición sin persona no llega a escribir.
 */
const clientasDelAlcance: FilterOptions = async ({ req }) => {
  if (!req.user || esActorDeSistema(req.user)) return true;
  const persona = await resolverPersona(req);
  if (!persona || !estaActiva(persona)) return false;
  const filtro = filtroDeClientas(persona);
  return filtro.todas ? true : { id: { in: [...filtro.ids] } };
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
    beforeOperation: [desbloquearSoloAQuienCabe, prepararLaOperacion, reconocerPedidoDeRecuperarLaClave],
    beforeChange: [
      defenderElAlta,
      administrarSoloAQuienCabe,
      // Primero quién puede (403), después si el dato puede quedar así (400), como en la tarea 5.
      repartirSoloLoQueCabe,
      validarCombinacion,
      respetarElTope,
      noDejarSinDuenos.cambio,
    ],
    beforeDelete: [borrarSoloAQuienCabe, noDejarSinDuenos.borrado],
    afterChange: [comprobarDuenosDespues.cambio],
    afterDelete: [comprobarDuenosDespues.borrado],
    // Una vez por operación, después de todos sus documentos y antes de confirmar: su error revierte
    // la operación entera, también un lote (ver `comprobarAlTerminarLaOperacion`).
    afterOperation: [comprobarAlTerminarLaOperacion],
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
      name: "perfiles",
      type: "relationship",
      relationTo: "perfiles",
      hasMany: true,
      filterOptions: perfilesDelTipo,
      // Payload valida el valor contra `filterOptions` consultando `perfiles` con el acceso de quien
      // opera, y exigiría `perfiles.ver` para editar el correo de cualquiera. La comprobación es la
      // misma; solo la consulta corre sin acceso (como el campo `clienta` de los archivos).
      validate: (valor, opciones) => relationship(valor, { ...opciones, overrideAccess: true }),
      access: QUIEN_ASIGNA_PERFILES,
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
      access: AL_CREAR_Y_AL_EDITAR,
    },
    {
      name: "clientas",
      type: "relationship",
      relationTo: "clientas",
      hasMany: true,
      admin: {
        condition: (data) => (data as { alcance?: unknown } | undefined)?.alcance === "asignadas",
      },
      filterOptions: clientasDelAlcance,
      // Como en `perfiles`: la consulta de las opciones corre sin acceso, y no exige `clientas.ver`.
      validate: (valor, opciones) => relationship(valor, { ...opciones, overrideAccess: true }),
      access: AL_CREAR_Y_AL_EDITAR,
    },
  ],
};
