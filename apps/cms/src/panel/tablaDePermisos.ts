import { CATALOGO, type Catalogo, type ClavePermiso } from "../permisos/catalogo";
import { completarPermisos } from "../permisos/motor";
import type { TipoDePersona } from "../permisos/tipos";

/**
 * La tabla de permisos del editor de perfiles como datos: módulos en filas, acciones en columnas.
 * Es presentación: el servidor completa y juzga los permisos como siempre. No importa `payload`:
 * la dibuja un componente de cliente.
 */

export type ColumnaDePermiso = "ver" | "crear" | "editar" | "borrar" | "asignar";

export const COLUMNAS: readonly { columna: ColumnaDePermiso; etiqueta: string }[] = [
  { columna: "ver", etiqueta: "Ver" },
  { columna: "crear", etiqueta: "Crear" },
  { columna: "editar", etiqueta: "Editar" },
  { columna: "borrar", etiqueta: "Borrar" },
  { columna: "asignar", etiqueta: "Asignar" },
];

export interface CeldaDePermiso {
  clave: ClavePermiso;
  etiqueta: string;
  reservado: boolean;
}

export interface FilaDePermisos {
  /** El recurso de las claves de la fila (`fotos` para `fotos.ver`). */
  modulo: string;
  nombre: string;
  celdas: Partial<Record<ColumnaDePermiso, CeldaDePermiso>>;
}

/** En el orden en que salen las filas. */
const MODULOS: readonly { modulo: string; nombre: string }[] = [
  { modulo: "sitio", nombre: "Contenido del sitio" },
  { modulo: "fotos", nombre: "Fotos" },
  { modulo: "videos", nombre: "Videos" },
  { modulo: "personas", nombre: "Personas" },
  { modulo: "clientas", nombre: "Clientas" },
  { modulo: "perfiles", nombre: "Perfiles" },
  { modulo: "registro", nombre: "Registro de cambios" },
  { modulo: "parametros", nombre: "Parámetros" },
];

/** La columna de cada acción. Una acción que no está acá no aparece en la tabla: lo ata un test. */
const COLUMNA_DE_LA_ACCION: Readonly<Record<string, ColumnaDePermiso>> = {
  ver: "ver",
  crear: "crear",
  subir: "crear",
  editar: "editar",
  borrar: "borrar",
  asignarPerfiles: "asignar",
};

/** Las filas que le tocan a un perfil de ese tipo: uno de clienta solo aporta claves de nivel clienta. */
export function tablaDePermisos(tipo: TipoDePersona, catalogo: Catalogo = CATALOGO): FilaDePermisos[] {
  const claves = tipo === "clienta" ? catalogo.delNivel("clienta") : catalogo.claves();
  const filas: FilaDePermisos[] = [];
  for (const { modulo, nombre } of MODULOS) {
    const celdas: FilaDePermisos["celdas"] = {};
    for (const clave of claves) {
      const [recurso, accion] = clave.split(".");
      const columna = COLUMNA_DE_LA_ACCION[accion ?? ""];
      const permiso = catalogo.permisos.get(clave);
      if (recurso !== modulo || !columna || !permiso) continue;
      celdas[columna] = { clave: clave as ClavePermiso, etiqueta: permiso.etiqueta, reservado: permiso.reservado };
    }
    if (Object.keys(celdas).length > 0) filas.push({ modulo, nombre, celdas });
  }
  return filas;
}

/** Marcar una acción marca también lo que necesita. */
export function alMarcar(claves: readonly string[], clave: string, catalogo: Catalogo = CATALOGO): ClavePermiso[] {
  return completarPermisos([...claves, clave], catalogo);
}

/** Desmarcar una acción desmarca también todo lo que la necesita, de forma transitiva. */
export function alDesmarcar(claves: readonly string[], clave: string, catalogo: Catalogo = CATALOGO): ClavePermiso[] {
  const quitadas = new Set([clave]);
  let crecio = true;
  while (crecio) {
    crecio = false;
    for (const permiso of catalogo.permisos.values()) {
      if (!quitadas.has(permiso.clave) && permiso.requiere.some((requerido) => quitadas.has(requerido))) {
        quitadas.add(permiso.clave);
        crecio = true;
      }
    }
  }
  return completarPermisos(
    claves.filter((actual) => !quitadas.has(actual)),
    catalogo,
  );
}
