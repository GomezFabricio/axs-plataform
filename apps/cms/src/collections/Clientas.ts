import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionConfig } from "payload";
import { number, text } from "payload/shared";
import type { NumberFieldValidation, TextFieldValidation } from "payload/shared";
import { esSlugReservado } from "@axs/cms-client";
import { ocultarSinPermiso, regla, reglaDeCampo } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";
import { esSlugDeSubdominio, MENSAJE_DEL_SLUG_QUE_NO_SIRVE_DE_SUBDOMINIO } from "../secciones/contrato/subdominio";
import {
  abrirElRegistro,
  comprobarQueSeAnoto,
  rechazarLoteSinTransaccion,
  recordarTitularesDeLaClienta,
  registrarBorradoDeClienta,
} from "./registroDeCambios";

/**
 * Personas que incluye el plan de una clienta cuando nace. Es el valor inicial del parámetro
 * `maximoDePersonas`, que después edita Axs. Quien crea una clienta por código lo pasa explícito:
 * los tipos de Payload piden todo campo obligatorio aunque tenga valor por defecto.
 */
export const MAXIMO_DE_PERSONAS_INICIAL = 1;

/** Es una cantidad de personas: sin decimales. Lo demás (obligatorio, mínimo) lo valida Payload. */
const validarCantidadDePersonas: NumberFieldValidation = (valor, opciones) => {
  const resultado = number(valor, opciones);
  if (resultado !== true) return resultado;
  return typeof valor === "number" && !Number.isInteger(valor)
    ? "Tiene que ser un número entero de personas."
    : true;
};

/**
 * Es una cantidad de lugares: un entero desde 0. Sin valor, Payload usa el `defaultValue`. Responde en español para
 * todo lo que no sirve (un decimal, un negativo, un texto) y no en el inglés de `min` y `number`.
 */
const validarLugaresAdicionales: NumberFieldValidation = (valor) => {
  if (valor === undefined || valor === null) return true;
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 ? true : "Tiene que ser un número entero, desde 0.";
};

/**
 * El slug de un cliente es el nombre de su sitio (`<slug>.<dominio de sitios>`, DP17): tiene que ser una etiqueta de
 * nombre de dominio y no puede ser uno de los que el sistema usa para otra cosa (`www`, `panel`, ...). La forma se juzga
 * primero y sin recortar ni cambiar mayúsculas: lo que parece un reservado pero no es ASCII (`" www"`, `"ｗｗｗ"`, una `а`
 * cirílica) se rechaza por su forma y nunca llega al chequeo de reservados, que así mira un valor ya validado. Lo demás
 * (obligatorio, único) lo valida Payload.
 */
const validarSlug: TextFieldValidation = (valor, opciones) => {
  const resultado = text(valor, opciones);
  if (resultado !== true) return resultado;
  if (typeof valor !== "string") return true;
  if (!esSlugDeSubdominio(valor)) return MENSAJE_DEL_SLUG_QUE_NO_SIRVE_DE_SUBDOMINIO;
  return esSlugReservado(valor) ? "Ese nombre está reservado. Elegí otro." : true;
};

/** Lo que dice un cliente con cobros que se intenta borrar: el borrado del contenido es otra acción (D42). */
const MENSAJE_DE_CLIENTA_CON_COBROS = "Este cliente tiene cobros: usá «Borrar el contenido» desde su suscripción.";
const MENSAJE_DE_LA_ANONIMIZACION = "La anonimización de un cliente la fija solo el sistema.";

/**
 * Borrar una clienta (D42): se rechaza si tiene cobros, que son el libro del dinero y no se borran ni quedan sin dueño, tampoco por
 * el sistema. Sin cobros, se borran con ella sus suscripciones (una cortesía, o una pendiente que nadie pagó), en la misma
 * transacción y sin hooks: `suscripciones.clienta` es obligatoria y la clave foránea de la base haría fallar el borrado con un error
 * ajeno. Va después de `recordarTitularesDeLaClienta`, que solo lee.
 */
const rechazarBorrarConCobrosYBorrarSusSuscripciones: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const clienta = Number(id);
  const { totalDocs } = await req.payload.db.count({ collection: "cobros", where: { clienta: { equals: clienta } }, req });
  if (totalDocs > 0) throw new PermisoDenegado(MENSAJE_DE_CLIENTA_CON_COBROS);
  await req.payload.db.deleteMany({ collection: "suscripciones", where: { clienta: { equals: clienta } }, req });
};

/**
 * `anonimizadaEn` lo fija solo el sistema (el borrado del contenido). El acceso de campo cierra el REST, pero no corre con
 * `overrideAccess`: sin este hook, cualquiera con la API local marcaría a una clienta como borrada. Se juzga contra lo guardado.
 */
const soloElSistemaFijaLaAnonimizacion: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  const nueva = data["anonimizadaEn"];
  if (nueva === undefined || esActorDeSistema(req.user)) return data;
  const guardada = operation === "update" ? (originalDoc as { anonimizadaEn?: unknown } | undefined)?.anonimizadaEn : undefined;
  const instante = (valor: unknown): number | null => (typeof valor === "string" && !Number.isNaN(Date.parse(valor)) ? Date.parse(valor) : null);
  if (instante(nueva) !== instante(guardada)) throw new PermisoDenegado(MENSAJE_DE_LA_ANONIMIZACION);
  return data;
};

/**
 * Colección de tenants (clientas). Cada registro representa una clienta de la plataforma.
 * Sabrina es el primer tenant (slug: "sabrina").
 * Slug de colección: snake_case español plural (convenciones).
 */
export const Clientas: CollectionConfig = {
  slug: "clientas",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  labels: { singular: "Cliente", plural: "Clientes" },
  // Sin esto el tipo generado sigue el nombre del panel (`Cliente`) y cambia en todo el código.
  typescript: { interface: "Clienta" },
  admin: {
    useAsTitle: "nombre",
    hidden: ocultarSinPermiso("clientas.ver"),
  },
  access: {
    // Una clienta es la raíz del aislamiento: no tiene un campo `clienta` propio, es ella misma.
    // Por eso el filtro por el alcance de la persona es por `id`.
    read: regla("clientas.ver", { campoClienta: "id" }),
    // Crear, editar y borrar son permisos de plataforma: exigen alcance `todas`.
    create: regla("clientas.crear"),
    update: regla("clientas.editar"),
    delete: regla("clientas.borrar"),
  },
  hooks: {
    beforeOperation: [abrirElRegistro, rechazarLoteSinTransaccion("varios clientes")],
    beforeChange: [soloElSistemaFijaLaAnonimizacion],
    // Borrar una clienta le quita esa clienta a sus personas por la clave foránea, sin hooks de
    // `usuarios`: el registro de cambios lo anota acá, dentro de la misma transacción.
    beforeDelete: [recordarTitularesDeLaClienta, rechazarBorrarConCobrosYBorrarSusSuscripciones],
    afterDelete: [registrarBorradoDeClienta],
    afterOperation: [comprobarQueSeAnoto],
  },
  fields: [
    {
      name: "nombre",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      validate: validarSlug,
      admin: {
        description: "Identificador único del cliente. Ej: sabrina. No cambiar después del setup inicial.",
      },
    },
    {
      name: "dominio",
      type: "text",
      admin: {
        description: "Dominio del sitio del cliente. Ej: sabrinabaez.com",
      },
    },
    {
      name: "estaActiva",
      type: "checkbox",
      defaultValue: true,
    },
    {
      name: "maximoDePersonas",
      type: "number",
      label: "Personas incluidas en el plan",
      required: true,
      defaultValue: MAXIMO_DE_PERSONAS_INICIAL,
      min: 1,
      validate: validarCantidadDePersonas,
      admin: {
        description: "Cuántas personas del cliente puede tener asignadas. Lo edita Axs.",
      },
      access: {
        // Segunda barrera, además de la regla de la colección: el parámetro es de Axs.
        create: reglaDeCampo("clientas.crear"),
        update: reglaDeCampo("clientas.editar"),
      },
    },
    {
      name: "lugaresAdicionales",
      type: "number",
      label: "Secciones adicionales del plan",
      defaultValue: 0,
      min: 0,
      validate: validarLugaresAdicionales,
      admin: {
        description: "Lugares que suma este cliente a los de su molde. Lo edita Axs.",
      },
      access: {
        // Segunda barrera, además de la regla de la colección: los lugares son un dato comercial de Axs.
        create: reglaDeCampo("clientas.crear"),
        update: reglaDeCampo("clientas.editar"),
      },
    },
    {
      name: "anonimizadaEn",
      type: "date",
      label: "Anonimizada el",
      admin: {
        date: { pickerAppearance: "dayAndTime" },
        description: "Cuándo se borró el contenido del cliente. Lo fija solo el sistema: la fila queda, anonimizada, para que los cobros sigan teniendo dueño.",
        readOnly: true,
      },
      access: {
        // Segunda barrera, además de `soloElSistemaFijaLaAnonimizacion`: ninguna persona lo escribe, tampoco Axs.
        create: () => false,
        update: () => false,
      },
    },
  ],
};
