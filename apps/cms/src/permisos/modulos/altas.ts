import type { Permiso } from "../tipos";

/**
 * Los permisos de las altas (diseño del alta con vista previa, sección 16, D28). Los dos son de plataforma y normales: no mueven
 * dinero (el cobro lo inicia quien paga y lo de plata ya es reservado en el proyecto de cobros), así que un perfil de Axs que no es
 * dueño los puede repartir. El Dueño de Axs los recibe por ser dueño y la Titular y la Editora no tienen ninguno: ninguna persona de
 * un cliente lee la colección de altas, tampoco la de su propio cliente.
 *
 * `altas.administrar` requiere `clientas.crear` porque dar de alta crea un cliente, y `altas.ver` porque quien actúa sobre las altas
 * las tiene que ver. Las acciones que borran un cliente o tocan una cuenta piden además los permisos de siempre (`clientas.borrar`,
 * `personas.editar`), no estos (D53).
 */
export const PERMISOS_ALTAS = [
  {
    clave: "altas.ver",
    etiqueta: "Ver las altas",
    descripcion: "Ver el listado de altas, sus fichas y las consultas que dejaron quienes querían un sitio a medida.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: false,
  },
  {
    clave: "altas.administrar",
    etiqueta: "Administrar las altas",
    descripcion:
      "Dar de alta a un cliente nuevo, generar un enlace nuevo, extender una vista previa, descartarla, cambiar el correo, reenviar los accesos, mandar el enlace y marcar las consultas.",
    nivel: "plataforma",
    requiere: ["altas.ver", "clientas.crear"],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
