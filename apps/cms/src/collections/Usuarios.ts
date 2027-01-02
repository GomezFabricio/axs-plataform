import type { CollectionConfig, FieldAccess, FilterOptions } from "payload";
import { relationship } from "payload/shared";
import { elegirClaveNueva, restablecerClave } from "../claves/endpoints";
import {
  accesoAlPanel,
  exigirLargoMinimoDeClave,
  protegerCamposDeClave,
  rechazarProvisoriaVencida,
  soloElegirLaClaveNueva,
  soltarLaProvisoriaAlCambiarLaClave,
} from "../claves/reglasDeClaves";
import { filtroDelEspacio } from "../panel/filtroDelEspacio";
import { clientasDelAlcance, ocultarSinPermiso, regla, reglaDeCampo } from "../permisos/acceso";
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
import {
  abrirElRegistro,
  comprobarQueSeAnoto,
  recordarElAntesDeLaPersona,
  registrarBorradoDePersona,
  registrarCambioDePersona,
} from "./registroDeCambios";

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
 */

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
 * Los campos de la contraseña provisoria (`CAMPOS_DE_CLAVE_PROVISORIA`) los escribe solo el código:
 * ninguna petición los crea ni los cambia. Es la primera barrera, por HTTP; el acceso de campo no
 * corre con `overrideAccess: true`, así que no alcanza a la API local: la segunda es el hook
 * `protegerCamposDeClave`, que exime solo al actor de sistema.
 */
const SOLO_EL_CODIGO: { create: FieldAccess; update: FieldAccess } = {
  create: () => false,
  update: () => false,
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
 * Lo que la validación de `perfiles` y `clientas` usa en lugar de su `filterOptions`: todos los
 * documentos son opción (`() => true`), y Payload los busca por id sin acceso
 * (fields/validations.js:404-470), así que solo comprueba que existan. No depende de quien opera:
 * lo guardado se valida igual con cualquier sesión. Quien tiene una lista de clientas y manda una
 * ajena recibe antes el rechazo de `repartirSoloLoQueCabe` (los hooks de la colección corren antes
 * que la validación de los campos, collections/operations/utilities/update.js:158-198), igual exista
 * o no esa clienta.
 */
const existenLosIds = { filterOptions: () => true, overrideAccess: true } as const;

/** Los campos de relación de la ficha: el de Payload, o un texto cuando quien mira no puede leer alguno. */
const RELACION_LEGIBLE = "/src/panel/campos/RelacionLegible#RelacionLegible";

export const Usuarios: CollectionConfig = {
  slug: "usuarios",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  labels: { singular: "Persona", plural: "Personas" },
  // Sin edición ni borrado en lote (D14 del panel por espacios): las acciones en lote del panel arman
  // su `where` sin el filtro del espacio y actuarían sobre todas las clientas que la persona ve.
  // Payload las apaga en la lista y responde 403 a todo lote sin `overrideAccess`. Editar y borrar
  // por id sigue igual, y la subida en lote es una creación por archivo.
  disableBulkEdit: true,
  disableBulkDelete: true,
  auth: true,
  admin: {
    useAsTitle: "email",
    hidden: ocultarSinPermiso("personas.ver"),
    // El Equipo del espacio de una clienta (DP14). Solo presentación: lo que se ve lo decide `read`.
    baseFilter: filtroDelEspacio("clientas"),
  },
  access: {
    // Entra al panel quien tiene sesión y no tiene que elegir antes su contraseña nueva.
    admin: accesoAlPanel,
    read: regla("personas.ver", { campoClienta: "clientas", incluirPropio: true, campoTipo: "tipo" }),
    // Primera barrera del alta; la segunda es el hook `defenderElAlta`.
    create: regla("personas.crear"),
    update: regla("personas.editar", { campoClienta: "clientas", incluirPropio: true, campoTipo: "tipo" }),
    delete: regla("personas.borrar", { campoClienta: "clientas", campoTipo: "tipo" }),
    unlock: regla("personas.editar", { campoClienta: "clientas", campoTipo: "tipo" }),
  },
  // Restablecer la contraseña con una provisoria y elegir la nueva después (DP5 del plan).
  endpoints: [restablecerClave, elegirClaveNueva],
  hooks: {
    // Con la provisoria vencida no se entra; Payload revoca la sesión que acababa de abrir.
    beforeLogin: [rechazarProvisoriaVencida],
    // `reconocerPedidoDeRecuperarLaClave` va última y así se queda: le devuelve a Payload los
    // argumentos con la petición derivada que lleva la marca, y Payload le pasa a cada hook
    // `req: args.req` de los argumentos originales
    // (collections/operations/utilities/buildBeforeOperation.js:11-18). Un hook después de ella
    // vería en `req` la petición de quien llamó y la derivada solo en `args.req`. Lo fija un test
    // de tests/integracion/personas.test.ts. `soloElegirLaClaveNueva` va primero: con la marca de
    // elegir la contraseña nueva, renovar la sesión se rechaza antes de preparar nada.
    beforeOperation: [
      soloElegirLaClaveNueva,
      // El mínimo de la contraseña por todos los caminos (DP29), antes de preparar nada.
      exigirLargoMinimoDeClave,
      desbloquearSoloAQuienCabe,
      prepararLaOperacion,
      abrirElRegistro,
      reconocerPedidoDeRecuperarLaClave,
    ],
    beforeChange: [
      // Los campos de la contraseña provisoria los cambia solo el sistema, por cualquier camino.
      protegerCamposDeClave,
      // Una contraseña que cambia otra persona reemplaza a la provisoria: le saca la marca.
      soltarLaProvisoriaAlCambiarLaClave,
      defenderElAlta,
      administrarSoloAQuienCabe,
      // Primero quién puede (403), después si el dato puede quedar así (400), como en la tarea 5.
      repartirSoloLoQueCabe,
      validarCombinacion,
      respetarElTope,
      noDejarSinDuenos.cambio,
      // El registro de cambios guarda cómo estaba la persona, después de todo lo que puede rechazar el cambio.
      recordarElAntesDeLaPersona,
    ],
    // `registrarBorradoDePersona` lee lo que la persona tenía, para su entrada (se escribe al terminar la
    // operación): va último, después de lo que puede rechazar el borrado.
    beforeDelete: [borrarSoloAQuienCabe, noDejarSinDuenos.borrado, registrarBorradoDePersona],
    // El registro de cambios va primero, dentro de la misma transacción (registroDeCambios.ts): ningún
    // hook anterior puede fallar entre el cambio y su entrada.
    afterChange: [registrarCambioDePersona, comprobarDuenosDespues.cambio],
    afterDelete: [comprobarDuenosDespues.borrado],
    // Una vez por operación, después de todos sus documentos y antes de confirmar: su error revierte
    // la operación entera, también un lote (ver `comprobarAlTerminarLaOperacion`). `comprobarQueSeAnoto`
    // va primero para dejar limpia su marca aunque la comprobación de después rechace la operación.
    afterOperation: [comprobarQueSeAnoto, comprobarAlTerminarLaOperacion],
  },
  fields: [
    {
      // Opcional: donde el panel muestra a una persona usa `nombreVisible`, que cae en el correo.
      name: "nombre",
      label: "Nombre",
      type: "text",
    },
    {
      // No cambia después del alta (DP7).
      name: "tipo",
      label: "Tipo",
      type: "select",
      options: [
        { label: "Axs", value: "axs" },
        { label: "Cliente", value: "clienta" },
      ],
      required: true,
      defaultValue: "clienta",
      access: SOLO_AL_CREAR,
    },
    {
      name: "perfiles",
      label: "Qué puede hacer",
      type: "relationship",
      relationTo: "perfiles",
      hasMany: true,
      // `filterOptions` decide lo que ofrece el panel; lo que se acepta lo deciden los hooks
      // (`validarCombinacion`, `repartirSoloLoQueCabe`). La validación no lo usa: Payload rellena en
      // el dato los campos que la edición no trae y validaría lo guardado contra quien tiene la sesión
      // (con la del pedido de recuperar la clave, por ejemplo). Valida con `existenLosIds`, que no
      // mira a nadie: un id que no existe da 400 en el campo, antes de que lo rechace la base.
      filterOptions: perfilesDelTipo,
      validate: (valor, opciones) => relationship(valor, { ...opciones, ...existenLosIds }),
      access: QUIEN_ASIGNA_PERFILES,
      // Sin «Sin título - ID: n» para quien no puede leer alguno de los perfiles (es solo presentación).
      admin: { components: { Field: RELACION_LEGIBLE } },
    },
    {
      name: "alcance",
      label: "Alcance",
      type: "select",
      admin: {
        description:
          "Sobre qué clientes trabaja esta persona. Una persona de un cliente solo trabaja sobre el suyo.",
      },
      options: [
        { label: "Todos los clientes", value: "todas" },
        { label: "Los clientes asignados", value: "asignadas" },
      ],
      // Quien es de un cliente no puede tener alcance «todas» (lo rechaza `validarCombinacion`): el
      // formulario no lo ofrece. Payload evalúa esto también al validar, pero los hooks de la
      // colección corren antes y dan el mensaje claro. Sin un tipo conocido ofrece las dos.
      filterOptions: ({ data, options }) =>
        (data as { tipo?: unknown } | undefined)?.tipo === "clienta"
          ? options.filter((opcion) => typeof opcion === "string" || opcion.value !== "todas")
          : options,
      required: true,
      defaultValue: "asignadas",
      access: AL_CREAR_Y_AL_EDITAR,
    },
    {
      name: "clientas",
      label: "Clientes",
      type: "relationship",
      relationTo: "clientas",
      hasMany: true,
      admin: {
        condition: (data) => (data as { alcance?: unknown } | undefined)?.alcance === "asignadas",
        components: { Field: RELACION_LEGIBLE },
      },
      // Como en `perfiles`: el panel ofrece las del alcance de quien edita, y lo que se acepta lo
      // deciden los hooks (`repartirSoloLoQueCabe`: nadie da una clienta que no tiene).
      filterOptions: clientasDelAlcance,
      validate: (valor, opciones) => relationship(valor, { ...opciones, ...existenLosIds }),
      access: AL_CREAR_Y_AL_EDITAR,
    },
    {
      // La persona tiene que elegir una contraseña nueva antes de hacer cualquier otra cosa.
      name: "debeCambiarClave",
      type: "checkbox",
      defaultValue: false,
      admin: { hidden: true },
      access: SOLO_EL_CODIGO,
    },
    {
      // Desde cuándo la contraseña provisoria deja de servir.
      name: "vencimientoDeClaveProvisoria",
      type: "date",
      admin: { hidden: true },
      access: SOLO_EL_CODIGO,
    },
    {
      // HMAC de la provisoria, para comprobar que la nueva sea distinta. `hidden` la saca de toda
      // respuesta de la API y del panel.
      name: "huellaDeClaveProvisoria",
      type: "text",
      hidden: true,
      access: SOLO_EL_CODIGO,
    },
    {
      // El bloque «Acceso» de la ficha: cambiar la contraseña propia o restablecer la de otra persona
      // (tarea 16). Es presentación: no guarda nada, y quien decide el restablecimiento es el endpoint.
      name: "acceso",
      type: "ui",
      admin: { components: { Field: "/src/panel/campos/AccesoDeLaPersona#AccesoDeLaPersona" } },
    },
  ],
};
