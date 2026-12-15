import type { Permiso } from "../tipos";

export const PERMISOS_PERSONAS = [
  {
    clave: "personas.ver",
    etiqueta: "Ver personas",
    descripcion: "Ver la lista de personas que pueden entrar al panel.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "personas.crear",
    etiqueta: "Crear personas",
    descripcion: "Dar de alta a una persona nueva, dentro del tope que tenga la clienta.",
    nivel: "clienta",
    requiere: ["personas.ver", "clientas.ver"],
    reservado: false,
  },
  {
    clave: "personas.editar",
    etiqueta: "Editar personas",
    descripcion: "Cambiar los datos de otra persona, como su correo o su contraseña.",
    nivel: "clienta",
    requiere: ["personas.ver", "clientas.ver"],
    reservado: false,
  },
  {
    clave: "personas.borrar",
    etiqueta: "Borrar personas",
    descripcion: "Dar de baja a otra persona.",
    nivel: "clienta",
    requiere: ["personas.ver"],
    reservado: false,
  },
  {
    clave: "personas.asignarPerfiles",
    etiqueta: "Asignar perfiles a personas (reservado)",
    descripcion: "Darle o quitarle perfiles a una persona. Los perfiles con permisos reservados los reparte solo un dueño.",
    nivel: "clienta",
    requiere: ["personas.editar", "perfiles.ver"],
    reservado: true,
  },
] as const satisfies readonly Permiso[];
