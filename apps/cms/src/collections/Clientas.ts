import type { CollectionConfig } from "payload";
import { number } from "payload/shared";
import type { NumberFieldValidation } from "payload/shared";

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
  admin: {
    useAsTitle: "nombre",
  },
  access: {
    // super_admin ve todas las clientas; tenant_editor solo su propia clienta (filtro por id).
    // Nota: los registros de Clientas son la raíz del tenant — no tienen un field `clienta`
    // propio, son el tenant mismo. Por eso el filtro es por `id`, no por relationship.
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (user.rol === "super_admin") return true;
      if (user.clienta) {
        const clientaId =
          typeof user.clienta === "object" ? user.clienta.id : user.clienta;
        return { id: { equals: clientaId } };
      }
      return false;
    },
    // Solo super_admin puede crear, modificar o eliminar clientas.
    create: ({ req: { user } }) => user?.rol === "super_admin",
    update: ({ req: { user } }) => user?.rol === "super_admin",
    delete: ({ req: { user } }) => user?.rol === "super_admin",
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
        description: "Identificador único de la clienta. Ej: sabrina. No cambiar después del setup inicial.",
      },
    },
    {
      name: "dominio",
      type: "text",
      admin: {
        description: "Dominio del sitio de la clienta. Ej: sabrinabaez.com",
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
        description: "Cuántas personas de la clienta puede tener asignadas. Lo edita Axs.",
      },
      access: {
        // Todavía no lo edita nadie desde el panel: el acceso lo abre la tarea 3 del plan.
        create: () => false,
        update: () => false,
      },
    },
  ],
};
