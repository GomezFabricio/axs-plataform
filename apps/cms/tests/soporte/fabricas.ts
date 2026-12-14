import { readFileSync } from "node:fs";
import { sql } from "@payloadcms/db-postgres";
import { Forbidden, ValidationError, getPayload } from "payload";
import type { Payload, Where } from "payload";
import sharp from "sharp";
import config from "@payload-config";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import type { Clienta, Medio, Perfil, Usuario, Video } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import type { Alcance, TipoDePersona } from "@/permisos/tipos";
import { cerrarPayload } from "./entorno";

/**
 * Fábricas de datos de test. Es el único archivo de los tests que conoce los roles y los nombres
 * de los perfiles, y el único que lee o escribe el esquema anterior: los tests piden "una editora
 * de esta clienta" o "un administrador de Axs" y no saben cómo se modela.
 * Todo se crea con la API local y `overrideAccess: true`, con correos y slugs únicos.
 */

export type UsuarioDeTest = Usuario & { clave: string };

type TipoImagen = "png" | "jpeg" | "webp" | "avif" | "gif" | "svg";

const CLAVE_DE_TEST = "clave-de-prueba-2026";

const TIPOS_MIME: Record<TipoImagen, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
};

const SVG_MINIMO = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#c8785a"/></svg>',
);

/** Imágenes base de 8x8 por formato. Se generan una vez: sharp solo tiene API asíncrona. */
const IMAGENES_BASE: Record<TipoImagen, Buffer> = {
  png: await generarImagen("png"),
  jpeg: await generarImagen("jpeg"),
  webp: await generarImagen("webp"),
  avif: await generarImagen("avif"),
  gif: await generarImagen("gif"),
  svg: SVG_MINIMO,
};

async function generarImagen(formato: Exclude<TipoImagen, "svg">): Promise<Buffer> {
  return sharp({
    create: { width: 8, height: 8, channels: 3, background: { r: 200, g: 120, b: 90 } },
  })
    .toFormat(formato)
    .toBuffer();
}

let secuencia = 0;
function siguiente(): number {
  secuencia += 1;
  return secuencia;
}

let instancia: Promise<Payload> | undefined;

/** Payload del archivo de test, conectado a su base propia. Es la misma instancia que usan los handlers. */
export async function obtenerPayloadDeTest(): Promise<Payload> {
  instancia ??= getPayload({ config });
  return instancia;
}

/** Cierra la conexión del archivo de test, si se abrió. La usa preparacionArchivo.ts al terminar. */
export async function cerrarPayloadDeTest(): Promise<void> {
  if (!instancia) return;
  const payload = await instancia;
  instancia = undefined;
  await cerrarPayload(payload);
}

/** Una clienta nueva. Sin `maximoDePersonas`, el valor inicial del parámetro. */
export async function crearClienta(datos?: {
  nombre?: string;
  slug?: string;
  maximoDePersonas?: number;
}): Promise<Clienta> {
  const payload = await obtenerPayloadDeTest();
  const n = siguiente();
  return payload.create({
    collection: "clientas",
    data: {
      nombre: datos?.nombre ?? `Clienta de prueba ${n}`,
      slug: datos?.slug ?? `clienta-prueba-${n}`,
      maximoDePersonas: datos?.maximoDePersonas ?? MAXIMO_DE_PERSONAS_INICIAL,
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Lo que lleva cada persona que crean las fábricas: el modelo viejo (`rol`, `clienta`) y el nuevo. */
type DatosDePersona = Pick<Usuario, "rol" | "clienta" | "tipo" | "alcance"> & {
  clientas: number[];
  perfiles: number[];
};

/**
 * Las personas las crea el actor de sistema (regla 13): los hooks de `usuarios` corren aun con
 * `overrideAccess` y solo lo eximen a él.
 */
async function crearUsuario(datos: DatosDePersona): Promise<UsuarioDeTest> {
  const payload = await obtenerPayloadDeTest();
  const usuario = await payload.create({
    collection: "usuarios",
    data: { ...datos, email: `usuario-${siguiente()}@prueba.test`, password: CLAVE_DE_TEST },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  return comoUsuarioDeTest(usuario);
}

/** Le suma a un usuario ya creado la clave con la que inicia sesión en los tests. */
export function comoUsuarioDeTest(usuario: Usuario): UsuarioDeTest {
  return { ...usuario, clave: CLAVE_DE_TEST };
}

/**
 * Usuario del panel limitado a esa clienta, con el perfil de quien edita contenido. Sin
 * argumento: sin clienta asignada y sin perfiles, como queda tras la migración.
 */
export async function crearEditora(clienta?: Clienta): Promise<UsuarioDeTest> {
  return crearUsuario({
    rol: "tenant_editor",
    clienta: clienta?.id ?? null,
    tipo: "clienta",
    alcance: "asignadas",
    clientas: clienta ? [clienta.id] : [],
    perfiles: clienta ? [(await perfilEditora()).id] : [],
  });
}

/** Usuario de Axs con acceso total. */
export async function crearAdministradorAxs(): Promise<UsuarioDeTest> {
  return crearUsuario({
    rol: "super_admin",
    clienta: null,
    tipo: "axs",
    alcance: "todas",
    clientas: [],
    perfiles: [(await perfilDuenoDeAxs()).id],
  });
}

/** La dueña de esa clienta: el perfil que la migración le da a quien ya trabajaba para ella. */
export async function crearDuena(clienta: Clienta): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await perfilDuena()] });
}

/**
 * Una persona con exactamente el tipo, el alcance, las clientas y los perfiles que se pidan. El
 * modelo viejo queda con `rol: "tenant_editor"` y la primera clienta de la lista. Sin `alcance`,
 * vale el valor por defecto del campo.
 */
export async function crearPersona(opciones: {
  tipo: TipoDePersona;
  alcance?: Alcance;
  clientas?: Clienta[];
  perfiles?: Perfil[];
}): Promise<UsuarioDeTest> {
  const clientas = opciones.clientas ?? [];
  return crearUsuario({
    rol: "tenant_editor",
    clienta: clientas[0]?.id ?? null,
    tipo: opciones.tipo,
    alcance: opciones.alcance ?? "asignadas",
    clientas: clientas.map((clienta) => clienta.id),
    perfiles: (opciones.perfiles ?? []).map((perfil) => perfil.id),
  });
}

const NOMBRE_DE_LA_EDITORA = "Editora";

async function buscarPerfil(donde: { clave: string } | { nombre: string }): Promise<Perfil> {
  const payload = await obtenerPayloadDeTest();
  const filtro: Where = "clave" in donde ? { clave: { equals: donde.clave } } : { nombre: { equals: donde.nombre } };
  const { docs } = await payload.find({
    collection: "perfiles",
    where: filtro,
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const perfil = docs[0];
  if (!perfil) {
    throw new Error(`No hay un perfil con ${JSON.stringify(donde)}: la migración de datos de perfiles no corrió`);
  }
  return perfil;
}

/** El perfil dueño de Axs, buscado por su clave interna. */
export async function perfilDuenoDeAxs(): Promise<Perfil> {
  return buscarPerfil({ clave: CLAVE_DUENO_AXS });
}

/** El perfil dueña de una clienta, buscado por su clave interna. */
export async function perfilDuena(): Promise<Perfil> {
  return buscarPerfil({ clave: CLAVE_DUENA_CLIENTA });
}

/** El perfil de quien edita el contenido del sitio, las fotos y los videos. */
export async function perfilEditora(): Promise<Perfil> {
  return buscarPerfil({ nombre: NOMBRE_DE_LA_EDITORA });
}

/** Un perfil sin proteger con esos permisos. Opera como `crearUsuario`: con `overrideAccess` y el actor de sistema. */
export async function crearPerfil(opciones: {
  tipo: TipoDePersona;
  permisos: ClavePermiso[];
  nombre?: string;
}): Promise<Perfil> {
  const payload = await obtenerPayloadDeTest();
  return payload.create({
    collection: "perfiles",
    data: {
      nombre: opciones.nombre ?? `Perfil de prueba ${siguiente()}`,
      tipo: opciones.tipo,
      permisos: opciones.permisos,
      protegido: false,
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/**
 * Una persona de Axs que gestiona perfiles sin ser dueña: alcance `todas`, un perfil de Axs con los
 * permisos reservados de gestionar perfiles y de asignarlos, y otro normal (`clientas.ver`). No
 * tiene `fotos.*` ni `videos.*`: sirve para comprobar que un permiso normal se reparte aunque no se
 * tenga, y que uno reservado no. Nace con los perfiles ya puestos: los crea el actor de sistema.
 */
export async function crearGestorDePerfiles(): Promise<{
  gestor: UsuarioDeTest;
  perfilReservado: Perfil;
  perfilNormal: Perfil;
}> {
  const perfilReservado = await crearPerfil({
    tipo: "axs",
    permisos: ["perfiles.crear", "perfiles.editar", "perfiles.borrar", "personas.asignarPerfiles"],
  });
  const perfilNormal = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
  const gestor = await crearPersona({
    tipo: "axs",
    alcance: "todas",
    perfiles: [perfilReservado, perfilNormal],
  });
  return { gestor, perfilReservado, perfilNormal };
}

/** Los tres perfiles que deja la migración de datos, tal como los fija el diseño (sección 4). */
export const PERFILES_INICIALES_ESPERADOS: ReadonlyArray<{
  nombre: string;
  tipo: TipoDePersona;
  permisos: ClavePermiso[];
  protegido: boolean;
  clave: string | null;
}> = [
  { nombre: "Dueño de Axs", tipo: "axs", permisos: [], protegido: true, clave: CLAVE_DUENO_AXS },
  { nombre: "Dueña", tipo: "clienta", permisos: [], protegido: true, clave: CLAVE_DUENA_CLIENTA },
  {
    nombre: NOMBRE_DE_LA_EDITORA,
    tipo: "clienta",
    permisos: [
      "clientas.ver",
      "fotos.borrar",
      "fotos.editar",
      "fotos.subir",
      "fotos.ver",
      "sitio.editar",
      "sitio.ver",
      "videos.borrar",
      "videos.editar",
      "videos.subir",
      "videos.ver",
    ],
    protegido: false,
    clave: null,
  },
];

/** Los ids de una lista de relaciones, vengan poblados o sueltos. */
function idsDe(relaciones: ReadonlyArray<number | { id: number }> | null | undefined): number[] {
  return (relaciones ?? []).map((relacion) => (typeof relacion === "object" ? relacion.id : relacion));
}

/** Los ids de las clientas de una persona. */
export function clientasDe(usuario: Pick<Usuario, "clientas">): number[] {
  return idsDe(usuario.clientas);
}

/** Lo que decide el acceso de una persona, sin nada más: para comparar antes y después. */
export function accesoDe(usuario: Usuario): {
  tipo: TipoDePersona;
  alcance: Alcance;
  perfiles: number[];
  clientas: number[];
} {
  return {
    tipo: usuario.tipo,
    alcance: usuario.alcance,
    perfiles: idsDe(usuario.perfiles),
    clientas: clientasDe(usuario),
  };
}

/**
 * Carga personas con el esquema anterior (`rol` y `clienta_id`), en SQL crudo: la API local ya no
 * conoce ese esquema una vez que se revierten las migraciones de perfiles. Es, con su lector de
 * la tarea 9, el único lugar de los tests que escribe `super_admin` y `tenant_editor` en SQL.
 */
export async function cargarUsuariosConElEsquemaAnterior(
  filas: Array<{ email: string; administra: boolean; clienta: number | null }>,
  credencial: { hash: string; salt: string },
): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  for (const fila of filas) {
    const rol = fila.administra ? "super_admin" : "tenant_editor";
    await payload.db.drizzle.execute(sql`
      INSERT INTO usuarios (email, rol, clienta_id, hash, salt)
      VALUES (${fila.email}, ${rol}::"enum_usuarios_rol", ${fila.clienta}, ${credencial.hash}, ${credencial.salt})`);
  }
}

/**
 * Los campos que le darían a una usuaria acceso total si se guardaran: de Axs, con todas las
 * clientas y el perfil dueño de Axs. Lo usan los tests que intentan una escalada (por la API local
 * o por HTTP) sin nombrar el perfil.
 */
export async function datosDeAccesoTotal(): Promise<Pick<Usuario, "tipo" | "alcance" | "perfiles" | "clientas">> {
  return { tipo: "axs", alcance: "todas", perfiles: [(await perfilDuenoDeAxs()).id], clientas: [] };
}

/** Bloquea la cuenta como lo hace Payload tras los intentos fallidos, sin pasar por sus hooks. */
export async function bloquearCuenta(usuario: Pick<Usuario, "id">): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  await payload.db.updateOne({
    collection: "usuarios",
    id: usuario.id,
    data: { loginAttempts: 5, lockUntil: new Date(Date.now() + 60 * 60 * 1000).toISOString() },
    returning: false,
  });
}

/** Si la cuenta sigue bloqueada, leída de la base (los campos del bloqueo están ocultos para la API). */
export async function estaBloqueada(usuario: Pick<Usuario, "id">): Promise<boolean> {
  const payload = await obtenerPayloadDeTest();
  const guardado = await payload.db.findOne<Usuario>({
    collection: "usuarios",
    where: { id: { equals: usuario.id } },
  });
  if (!guardado) throw new Error(`No hay ninguna persona con el id ${usuario.id}`);
  return typeof guardado.lockUntil === "string" && new Date(guardado.lockUntil).getTime() > Date.now();
}

/**
 * La usuaria intenta darse a sí misma acceso total: edita su propio documento, con las reglas de
 * acceso activas, pidiendo el rol de administradora. Si Payload rechaza el cambio, lo ignora: el
 * test comprueba el efecto, no cómo se rechazó.
 */
export async function intentarVolverseAdministradora(usuaria: UsuarioDeTest): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  try {
    await payload.update({
      collection: "usuarios",
      id: usuaria.id,
      data: await datosDeAccesoTotal(),
      overrideAccess: false,
      user: { ...usuaria, collection: "usuarios" },
    });
  } catch (error) {
    // Rechazado por acceso o por validación: es lo esperado. Cualquier otro error (un hook o un
    // esquema roto) significa que el intento no se hizo y el test no probaría nada.
    if (!(error instanceof Forbidden) && !(error instanceof ValidationError)) throw error;
  }
}

export async function subirMedio(clienta: Clienta, textoAlternativo?: string): Promise<Medio> {
  const payload = await obtenerPayloadDeTest();
  const imagen = imagenDePrueba();
  return payload.create({
    collection: "medios",
    data: { textoAlternativo: textoAlternativo ?? "Foto de prueba", clienta: clienta.id },
    file: {
      data: imagen.contenido,
      mimetype: imagen.tipo,
      name: imagen.nombre,
      size: imagen.contenido.length,
    },
    overrideAccess: true,
  });
}

export function imagenDePrueba(opciones?: {
  tipo?: TipoImagen;
  bytes?: number; // rellena hasta ese tamaño
  nombre?: string;
}): { nombre: string; tipo: string; contenido: Buffer } {
  const tipo = opciones?.tipo ?? "png";
  const base = IMAGENES_BASE[tipo];
  const relleno = Math.max(0, (opciones?.bytes ?? 0) - base.length);
  return {
    nombre: opciones?.nombre ?? `prueba-${siguiente()}.${tipo}`,
    tipo: TIPOS_MIME[tipo],
    contenido: Buffer.concat([base, Buffer.alloc(relleno)]),
  };
}

type FormatoVideo = "mp4" | "mov";

const TIPOS_VIDEO: Record<FormatoVideo, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
};

/** Clips de muestra de `archivos/` (ver su LEEME.md). Se leen una sola vez. */
const VIDEOS_BASE: Record<FormatoVideo, Buffer> = {
  mp4: readFileSync(new URL("./archivos/clip.mp4", import.meta.url)),
  mov: readFileSync(new URL("./archivos/clip.mov", import.meta.url)),
};

/** Tamaño de la cabecera de una caja: 4 bytes de largo y 4 de tipo. */
const CABECERA_DE_CAJA = 8;

/**
 * Caja `free` del largo pedido, cabecera incluida. Los reproductores y Payload la saltean: el
 * clip sigue siendo válido y solo cambia su tamaño.
 */
function cajaLibre(largo: number): Buffer {
  const caja = Buffer.alloc(largo);
  caja.writeUInt32BE(largo, 0);
  caja.write("free", 4, "latin1");
  return caja;
}

export async function subirVideo(clienta: Clienta, nombre?: string): Promise<Video> {
  const payload = await obtenerPayloadDeTest();
  const video = videoDePrueba();
  return payload.create({
    collection: "videos",
    data: { nombre: nombre ?? "Video de prueba", clienta: clienta.id },
    file: {
      data: video.contenido,
      mimetype: video.tipo,
      name: video.nombre,
      size: video.contenido.length,
    },
    overrideAccess: true,
  });
}

/**
 * Un clip de muestra listo para subir. `tipo` cambia el tipo declarado sin tocar el contenido.
 * Con `bytes`, el clip se rellena hasta ese tamaño con una caja `free` al final.
 */
export function videoDePrueba(opciones?: {
  formato?: FormatoVideo;
  bytes?: number;
  nombre?: string;
  tipo?: string;
}): { nombre: string; tipo: string; contenido: Buffer } {
  const formato = opciones?.formato ?? "mp4";
  const base = VIDEOS_BASE[formato];
  const relleno = Math.max(0, (opciones?.bytes ?? 0) - base.length);
  if (relleno > 0 && relleno < CABECERA_DE_CAJA) {
    throw new Error(`No se puede rellenar con ${relleno} bytes: una caja ocupa al menos ${CABECERA_DE_CAJA}.`);
  }
  return {
    nombre: opciones?.nombre ?? `clip-${siguiente()}.${formato}`,
    tipo: opciones?.tipo ?? TIPOS_VIDEO[formato],
    // Siempre una copia: quien la reciba puede modificarla sin tocar el clip base compartido.
    contenido: relleno > 0 ? Buffer.concat([base, cajaLibre(relleno)]) : Buffer.from(base),
  };
}

/**
 * Lee las personas con el esquema anterior (`rol` y `clienta_id`), en SQL crudo, ordenadas por
 * correo. Es la inversa de `cargarUsuariosConElEsquemaAnterior`: traduce `rol` a `administra`.
 */
export async function leerUsuariosConElEsquemaAnterior(): Promise<
  Array<{ email: string; administra: boolean; clienta: number | null }>
> {
  const payload = await obtenerPayloadDeTest();
  const { rows } = await payload.db.drizzle.execute(
    sql`SELECT email, rol::text AS rol, clienta_id FROM usuarios ORDER BY email`,
  );
  return rows.map((fila) => ({
    email: String(fila["email"]),
    administra: fila["rol"] === "super_admin",
    clienta: fila["clienta_id"] === null ? null : Number(fila["clienta_id"]),
  }));
}
