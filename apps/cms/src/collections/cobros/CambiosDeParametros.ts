import type { CollectionConfig } from "payload";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { rechazarBorradoDeUnLibro, rechazarEdicionDeUnLibro, soloElSistemaEscribeEnUnLibro } from "../registroDeCambios";

/**
 * El registro de cambios de parámetros y de precios (diseño de suscripciones y cobros, sección 6, D32): una entrada por cada campo
 * que cambió en el global `parametros` o en una lista de precios, con el valor que había, el que quedó, quién lo cambió y cuándo.
 * Es de solo agregar: nadie lo edita ni lo borra, tampoco el sistema.
 *
 * - Leerlo: `parametros.ver`, un permiso de nivel plataforma (el registro nombra decisiones de todo Axs, no de un cliente).
 * - Crear, editar y borrar: ninguna regla de acceso lo permite. Las entradas las escribe el código (`registrarParametros.ts`) con
 *   `db.create` dentro de la transacción del cambio, y esa barrera no alcanza a la API local con `overrideAccess: true`: la
 *   segunda son los hooks, que rechazan toda edición, todo borrado y toda creación que no sea del actor de sistema. Cada barrera
 *   tiene su test (`parametros.test.ts`).
 * - Las relaciones quedan vacías cuando se borra el documento al que apuntan, así que la entrada guarda también, como texto, el
 *   correo de quien hizo el cambio.
 */

export const MENSAJE_DEL_REGISTRO_DE_PARAMETROS = "El registro de parámetros no se edita ni se borra.";
const MENSAJE_SOLO_EL_SISTEMA = "El registro de parámetros lo escribe solo el sistema.";

export const OBJETOS_DEL_REGISTRO_DE_PARAMETROS = ["parametros", "listaDePrecios", "credencialesDeMercadoPago"] as const;
export type ObjetoDelRegistroDeParametros = (typeof OBJETOS_DEL_REGISTRO_DE_PARAMETROS)[number];

export const CambiosDeParametros: CollectionConfig = {
  slug: "cambios-de-parametros",
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Cambio de parámetro", plural: "Cambios de parámetros" },
  typescript: { interface: "CambioDeParametro" },
  admin: {
    hidden: ocultarSinPermiso("parametros.ver"),
    useAsTitle: "campo",
    defaultColumns: ["en", "objeto", "campo", "antes", "despues", "correoDelAutor"],
  },
  defaultSort: "-en",
  access: {
    read: regla("parametros.ver"),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [rechazarEdicionDeUnLibro(MENSAJE_DEL_REGISTRO_DE_PARAMETROS), soloElSistemaEscribeEnUnLibro(MENSAJE_SOLO_EL_SISTEMA)],
    beforeDelete: [rechazarBorradoDeUnLibro(MENSAJE_DEL_REGISTRO_DE_PARAMETROS)],
  },
  fields: [
    {
      name: "objeto",
      label: "Qué cambió",
      type: "select",
      required: true,
      options: [
        { label: "Parámetros", value: "parametros" },
        { label: "Lista de precios", value: "listaDePrecios" },
        // Un cambio de las credenciales de Mercado Pago de Axs (D92): la credencial en `campo` y la terminación de antes y la nueva,
        // nunca el valor.
        { label: "Credenciales de Mercado Pago", value: "credencialesDeMercadoPago" },
      ],
    },
    {
      name: "referencia",
      label: "Referencia",
      type: "text",
      admin: { description: "De una lista de precios, el día desde el que vale. De los parámetros, vacío." },
    },
    { name: "campo", label: "Campo", type: "text", required: true },
    { name: "antes", type: "json" },
    { name: "despues", label: "Después", type: "json" },
    { name: "autor", type: "relationship", relationTo: "usuarios" },
    {
      name: "porSistema",
      label: "Hecho por el sistema",
      type: "checkbox",
      admin: { description: "El cambio lo hizo el sistema, no una persona." },
    },
    { name: "correoDelAutor", label: "Correo del autor", type: "text" },
    { name: "en", label: "Cuándo", type: "date", required: true, index: true },
  ],
};
