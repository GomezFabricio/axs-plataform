import type { Permiso } from "../tipos";

/**
 * Los permisos de las suscripciones y los cobros (diseño de suscripciones y cobros, sección 16). Todos son reservados: «lo de plata
 * entra como reservado con el proyecto de cobros» (modelo de negocio, sección 3.1), así que solo un dueño reparte un perfil que
 * tenga alguno. La Titular recibe los tres de nivel cliente por ser dueña, el Dueño de Axs recibe los ocho, y la Editora ninguno:
 * una persona que solo edita textos no ve cuánto paga su cliente.
 *
 * Sin comprobar por un perfil: toda regla de la colección de suscripciones y de la de cobros pregunta por estas claves y pasa
 * `campoClienta`, que es lo que aísla un cliente de otro. `cobros.administrar` requiere `cobros.ver`: quien administra también lee
 * (D59).
 *
 * `precios.editar` y `cupones.editar` viven en este módulo porque nacen con el mismo proyecto; su fila en el editor de perfiles es
 * propia (`tablaDePermisos.ts`).
 */
export const PERMISOS_COBROS = [
  {
    clave: "cobros.ver",
    etiqueta: "Ver la suscripción y los cobros (reservado)",
    descripcion: "Ver la suscripción y los cobros de su cliente, y descargar su contenido.",
    nivel: "clienta",
    requiere: ["clientas.ver"],
    reservado: true,
  },
  {
    clave: "cobros.pagar",
    etiqueta: "Pagar la suscripción (reservado)",
    descripcion: "Pagar, cambiar el medio de pago, informar una transferencia y comprar un extra.",
    nivel: "clienta",
    requiere: ["cobros.ver"],
    reservado: true,
  },
  {
    clave: "cobros.darDeBaja",
    etiqueta: "Dar de baja el sitio (reservado)",
    descripcion: "Dar de baja el sitio de su cliente y arrepentirse de la contratación.",
    nivel: "clienta",
    requiere: ["cobros.ver"],
    reservado: true,
  },
  {
    clave: "cobros.administrar",
    etiqueta: "Administrar los cobros (reservado)",
    descripcion:
      "Ver todas las suscripciones, crearlas, dar cortesías, cobrar el diseño y los extras, y atender las revisiones y los avisos de pago.",
    nivel: "plataforma",
    requiere: ["clientas.ver", "cobros.ver"],
    reservado: true,
  },
  {
    clave: "cobros.confirmarTransferencias",
    etiqueta: "Confirmar transferencias (reservado)",
    descripcion: "Confirmar o rechazar una transferencia que informó un cliente, y marcar un reembolso.",
    nivel: "plataforma",
    requiere: ["cobros.administrar"],
    reservado: true,
  },
  {
    // Las credenciales de la cuenta de Mercado Pago de Axs (D92): cargar, reemplazar y borrar el token de acceso y la clave de los avisos.
    // Las recibe solo el Dueño de Axs, por ser dueño; requiere administrar porque quien cambia la cuenta que cobra ve los cobros.
    clave: "cobros.configurarCredenciales",
    etiqueta: "Configurar las credenciales de Mercado Pago (reservado)",
    descripcion: "Cargar, reemplazar y borrar el token de acceso y la clave de los avisos de la cuenta de Mercado Pago de Axs.",
    nivel: "plataforma",
    requiere: ["cobros.administrar"],
    reservado: true,
  },
  {
    clave: "precios.editar",
    etiqueta: "Editar los precios (reservado)",
    descripcion: "Crear las listas de precios de los planes y de los extras.",
    nivel: "plataforma",
    requiere: ["parametros.ver"],
    reservado: true,
  },
  {
    clave: "cupones.editar",
    etiqueta: "Editar los cupones (reservado)",
    descripcion: "Crear, cambiar y apagar cupones de descuento.",
    nivel: "plataforma",
    requiere: ["parametros.ver"],
    reservado: true,
  },
] as const satisfies readonly Permiso[];
