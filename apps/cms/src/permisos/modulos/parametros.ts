import type { Permiso } from "../tipos";

export const PERMISOS_PARAMETROS = [
  {
    clave: "parametros.ver",
    etiqueta: "Ver los parámetros",
    descripcion: "Leer los parámetros de la plataforma, como cuántas horas dura una contraseña provisoria.",
    nivel: "plataforma",
    requiere: [],
    reservado: false,
  },
  {
    clave: "parametros.editar",
    etiqueta: "Editar los parámetros",
    descripcion: "Cambiar los parámetros de la plataforma, que valen para todos los clientes.",
    nivel: "plataforma",
    requiere: ["parametros.ver"],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
