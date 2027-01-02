import type { Permiso } from "../tipos";

export const PERMISOS_REGISTRO = [
  {
    clave: "registro.ver",
    etiqueta: "Ver el registro de cambios",
    descripcion: "Leer quién cambió perfiles, alcance y clientas de las personas, y cuándo.",
    nivel: "plataforma",
    requiere: [],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
