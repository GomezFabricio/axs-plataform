import { CATALOGO, type Catalogo, type ClavePermiso } from "../permisos/catalogo";
import { completarPermisos } from "../permisos/motor";
import type { TipoDePersona } from "../permisos/tipos";

/**
 * La tabla de permisos del editor de perfiles como datos: módulos en filas, acciones en columnas.
 * Es presentación: el servidor completa y juzga los permisos como siempre. No importa `payload`:
 * la dibuja un componente de cliente.
 */

export type ColumnaDePermiso =
  | "ver"
  | "crear"
  | "editar"
  | "publicar"
  | "borrar"
  | "asignar"
  | "pagar"
  | "darDeBaja"
  | "administrar"
  | "confirmarTransferencias"
  | "configurarCredenciales";

export const COLUMNAS: readonly { columna: ColumnaDePermiso; etiqueta: string }[] = [
  { columna: "ver", etiqueta: "Ver" },
  { columna: "crear", etiqueta: "Crear" },
  { columna: "editar", etiqueta: "Editar" },
  { columna: "publicar", etiqueta: "Publicar" },
  { columna: "borrar", etiqueta: "Borrar" },
  { columna: "asignar", etiqueta: "Asignar" },
  // Las cinco de cobros: las usa solo la fila «Cobros» (proyecto de suscripciones y cobros, D66 y D92).
  { columna: "pagar", etiqueta: "Pagar" },
  { columna: "darDeBaja", etiqueta: "Dar de baja" },
  { columna: "administrar", etiqueta: "Administrar" },
  { columna: "confirmarTransferencias", etiqueta: "Confirmar transferencias" },
  { columna: "configurarCredenciales", etiqueta: "Configurar credenciales" },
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
  { modulo: "productos", nombre: "Productos" },
  { modulo: "fotos", nombre: "Fotos" },
  { modulo: "videos", nombre: "Videos" },
  { modulo: "personas", nombre: "Personas" },
  { modulo: "clientas", nombre: "Clientes" },
  { modulo: "altas", nombre: "Altas" },
  { modulo: "perfiles", nombre: "Perfiles" },
  { modulo: "registro", nombre: "Registro de cambios" },
  { modulo: "parametros", nombre: "Parámetros" },
  { modulo: "cobros", nombre: "Cobros" },
  { modulo: "precios", nombre: "Precios" },
  { modulo: "cupones", nombre: "Cupones" },
];

/** La columna de cada acción. Una acción que no está acá no aparece en la tabla: lo ata un test. */
const COLUMNA_DE_LA_ACCION: Readonly<Record<string, ColumnaDePermiso>> = {
  ver: "ver",
  crear: "crear",
  subir: "crear",
  editar: "editar",
  publicar: "publicar",
  borrar: "borrar",
  asignarPerfiles: "asignar",
  pagar: "pagar",
  darDeBaja: "darDeBaja",
  administrar: "administrar",
  confirmarTransferencias: "confirmarTransferencias",
  configurarCredenciales: "configurarCredenciales",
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

/**
 * Las columnas de la tabla de un perfil de ese tipo: solo las que alguna fila usa, en el orden de `COLUMNAS`. Las de plataforma (como
 * «Administrar» y «Confirmar transferencias» de cobros) quedarían vacías de arriba abajo en un perfil de clienta y harían la tabla más
 * ancha que un celular.
 */
export function columnasDe(tipo: TipoDePersona, catalogo: Catalogo = CATALOGO): (typeof COLUMNAS)[number][] {
  const usadas = new Set(tablaDePermisos(tipo, catalogo).flatMap((fila) => Object.keys(fila.celdas)));
  return COLUMNAS.filter(({ columna }) => usadas.has(columna));
}

/** Marcar una acción marca también lo que necesita. */
export function alMarcar(claves: readonly string[], clave: string, catalogo: Catalogo = CATALOGO): ClavePermiso[] {
  return completarPermisos([...claves, clave], catalogo);
}

/** Las claves que muestra la tabla de un perfil de ese tipo: todas las celdas, en el orden de las filas. */
export function clavesQueMuestra(tipo: TipoDePersona, catalogo: Catalogo = CATALOGO): ClavePermiso[] {
  return tablaDePermisos(tipo, catalogo).flatMap((fila) => Object.values(fila.celdas).map((celda) => celda.clave));
}

/** Lo que queda de las claves marcadas al cambiar el tipo del perfil: se descarta lo que su tabla no muestra. */
export function conLoDelTipo(claves: readonly string[], tipo: TipoDePersona, catalogo: Catalogo = CATALOGO): string[] {
  const visibles = new Set<string>(clavesQueMuestra(tipo, catalogo));
  return claves.filter((clave) => visibles.has(clave));
}

/**
 * Desmarcar una acción desmarca también todo lo que la necesita, de forma transitiva.
 *
 * El resultado es siempre un conjunto cerrado y ordenado, igual al que guarda el servidor (el hook de
 * `perfiles` completa lo que falta): con una entrada sin cerrar suma lo que le falta en lugar de dejar la
 * tabla mostrando un estado que al guardar cambiaría. El editor parte siempre de un estado cerrado, así que
 * en el uso normal solo quita.
 */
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

/** Tocar una casilla: marcarla marca lo que necesita; soltarla desmarca lo que la necesita. */
export function alCambiarCasilla(
  claves: readonly string[],
  clave: string,
  marcada: boolean,
  catalogo: Catalogo = CATALOGO,
): ClavePermiso[] {
  return marcada ? alMarcar(claves, clave, catalogo) : alDesmarcar(claves, clave, catalogo);
}

/**
 * Lo que queda marcado al cambiar el tipo del perfil. Devuelve la misma lista (la misma referencia) si no
 * hay nada que podar, para que quien la usa solo escriba el campo cuando algo cambió: sin tipo, o con la tabla
 * en solo lectura, no se toca nada.
 */
export function podarAlCambiarElTipo(
  claves: readonly string[],
  tipo: TipoDePersona | undefined,
  soloLectura: boolean,
  catalogo: Catalogo = CATALOGO,
): readonly string[] {
  if (!tipo || soloLectura) return claves;
  const quedan = conLoDelTipo(claves, tipo, catalogo);
  return quedan.length === claves.length ? claves : quedan;
}

/** Si alguna de las claves es un permiso reservado: las claves que el catálogo no conoce no cuentan. */
export function contieneReservadas(claves: readonly string[], catalogo: Catalogo = CATALOGO): boolean {
  return claves.some((clave) => catalogo.permisos.get(clave)?.reservado === true);
}
