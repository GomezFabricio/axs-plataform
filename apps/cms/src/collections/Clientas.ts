import type { CollectionConfig } from "payload";
import { number } from "payload/shared";
import type { NumberFieldValidation } from "payload/shared";
import { ocultarSinPermiso, regla, reglaDeCampo } from "../permisos/acceso";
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
    // Borrar una clienta le quita esa clienta a sus personas por la clave foránea, sin hooks de
    // `usuarios`: el registro de cambios lo anota acá, dentro de la misma transacción.
    beforeDelete: [recordarTitularesDeLaClienta],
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
      name: "theme",
      type: "json",
      admin: {
        description: "Tokens de diseño adicionales en formato JSON (opcional).",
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
  ],
};
