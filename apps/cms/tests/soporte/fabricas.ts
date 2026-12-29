import { readFileSync } from "node:fs";
import { sql } from "@payloadcms/db-postgres";
import { Forbidden, ValidationError, createLocalReq, getPayload } from "payload";
import type { Payload, PayloadRequest, Where } from "payload";
import pg from "pg";
import sharp from "sharp";
import { inject } from "vitest";
import config from "@payload-config";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import { MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION } from "@/migrations/20261228_041500_suscripciones_y_cobros";
import type { Alta, AvisoDePago, Clienta, Cobro, Cupon, ListaDePrecios, Medio, Perfil, Producto, Sitio, Suscripcion, Usuario, Video } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import type { Alcance, TipoDePersona } from "@/permisos/tipos";
import { cerrarPayload, ejecutarEnServidor, urlDeBase } from "./entorno";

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

/**
 * Una clienta nueva, con una cortesía: desde que un sitio sale al público solo con una suscripción activa o en gracia, una clienta sin
 * suscripción no tendría sitio. La cortesía lleva el motivo de la migración de cortesía (`Clienta anterior a los cobros`), así las
 * negativas de las migraciones (G2 del preflight) la tratan como la que ellas mismas quitan y los tests de la tanda siguen andando.
 *
 * `sinSuscripcion: true` crea la clienta sin ninguna: es para los tests de D33, de D57, de `servicioDisponible` y los que arman una
 * suscripción propia (una clienta tiene a lo sumo una viva). Sin `maximoDePersonas`, el valor inicial del parámetro.
 */
export async function crearClienta(datos?: {
  nombre?: string;
  slug?: string;
  dominio?: string;
  maximoDePersonas?: number;
  sinSuscripcion?: boolean;
}): Promise<Clienta> {
  const payload = await obtenerPayloadDeTest();
  const n = siguiente();
  const clienta = await payload.create({
    collection: "clientas",
    data: {
      nombre: datos?.nombre ?? `Cliente de prueba ${n}`,
      slug: datos?.slug ?? `clienta-prueba-${n}`,
      ...(datos?.dominio === undefined ? {} : { dominio: datos.dominio }),
      maximoDePersonas: datos?.maximoDePersonas ?? MAXIMO_DE_PERSONAS_INICIAL,
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  if (datos?.sinSuscripcion !== true) await crearCortesia(clienta);
  return clienta;
}

/** La cortesía que `crearClienta` le da a cada clienta: sin cobro, sin período pagado y con el motivo de la migración de cortesía. */
export async function crearCortesia(clienta: Pick<Clienta, "id">, datos?: Partial<Omit<Suscripcion, "clienta">>): Promise<Suscripcion> {
  return crearSuscripcion(clienta, {
    medio: "cortesia",
    estado: "activa",
    monto: 0,
    montoSinCupon: 0,
    pagadoHasta: null,
    inicioDelServicio: null,
    motivoDeCortesia: MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION,
    ...datos,
  });
}

/** Lo que lleva cada persona que crean las fábricas. */
type DatosDePersona = Pick<Usuario, "tipo" | "alcance"> & {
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
    tipo: "clienta",
    alcance: "asignadas",
    clientas: clienta ? [clienta.id] : [],
    perfiles: clienta ? [(await perfilEditora()).id] : [],
  });
}

/** Usuario de Axs con acceso total. */
export async function crearAdministradorAxs(): Promise<UsuarioDeTest> {
  return crearUsuario({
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
 * Una persona con exactamente el tipo, el alcance, las clientas y los perfiles que se pidan. Sin
 * `alcance`, vale el valor por defecto del campo.
 */
export async function crearPersona(opciones: {
  tipo: TipoDePersona;
  alcance?: Alcance;
  clientas?: Clienta[];
  perfiles?: Perfil[];
}): Promise<UsuarioDeTest> {
  const clientas = opciones.clientas ?? [];
  return crearUsuario({
    tipo: opciones.tipo,
    alcance: opciones.alcance ?? "asignadas",
    clientas: clientas.map((clienta) => clienta.id),
    perfiles: (opciones.perfiles ?? []).map((perfil) => perfil.id),
  });
}

const NOMBRE_DE_LA_EDITORA = "Editora";

/** Cómo se llama hoy el perfil protegido de quien es titular de un cliente (clave `duenaClienta`). */
export const NOMBRE_DE_LA_TITULAR = "Titular";
/** Cómo lo llamaba la migración de datos de perfiles, antes de que `titular_en_lugar_de_duena` lo renombrara. */
export const NOMBRE_ANTERIOR_DE_LA_TITULAR = "Dueña";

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
  { nombre: NOMBRE_DE_LA_TITULAR, tipo: "clienta", permisos: [], protegido: true, clave: CLAVE_DUENA_CLIENTA },
  {
    nombre: NOMBRE_DE_LA_EDITORA,
    tipo: "clienta",
    permisos: [
      "clientas.ver",
      "fotos.borrar",
      "fotos.editar",
      "fotos.subir",
      "fotos.ver",
      "productos.editar",
      "productos.ver",
      "sitio.editar",
      "sitio.publicar",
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
 * Carga personas con el esquema anterior (`rol` y `clienta_id`), en SQL crudo: la API local no
 * conoce ese esquema, que solo existe con las migraciones de perfiles revertidas. Es, con su lector
 * (`leerUsuariosConElEsquemaAnterior`), el único lugar de los tests que escribe `super_admin` y
 * `tenant_editor`.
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

/**
 * Le pone la marca de elegir una contraseña nueva, como lo hace restablecer, sin pasar por sus
 * hooks: los campos de la provisoria los escribe solo el sistema. Sin `vence`, la provisoria vence
 * dentro de 24 horas. La clave de test sigue sirviendo para iniciar sesión.
 */
export async function marcarParaCambiarLaClave(usuario: Pick<Usuario, "id">, opciones?: { vence?: Date }): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  const vence = opciones?.vence ?? new Date(Date.now() + 24 * 60 * 60 * 1000);
  await payload.db.updateOne({
    collection: "usuarios",
    id: usuario.id,
    data: { debeCambiarClave: true, vencimientoDeClaveProvisoria: vence.toISOString() },
    returning: false,
  });
}

/**
 * Una lista de precios con los valores de la lista inicial (diseño, sección 5) y la fecha que se pida. Se escribe directo en la
 * base, sin hooks: así un test arma una lista que ya empezó o que ya se avisó, que por la API no se podría crear (una lista
 * nueva empieza al menos treinta días adelante, y `primerAvisoEn` lo escribe solo `cobros:avanzar`). `datos` pisa campos sueltos.
 * Quien la crea la quita con `quitarListaDePrecios`.
 */
export async function crearListaDePrecios(datos: { vigenteDesde: string } & Partial<Omit<ListaDePrecios, "vigenteDesde">>): Promise<ListaDePrecios> {
  const payload = await obtenerPayloadDeTest();
  const extra = (nombre: string, monto: number, desde = false) => ({ nombre, descripcion: `${nombre} de prueba`, monto, desde });
  const creada = await payload.db.create({
    collection: "listas-de-precios",
    data: {
      generico: { nombre: "Plan genérico", descripcion: "El plan genérico de prueba.", mensual: 29900 },
      aMedida: { nombre: "Plan a medida", descripcion: "El plan a medida de prueba.", mensual: 49900, diseno: 300000, cuotasDelDiseno: 3 },
      descuentoAnual: 20,
      extras: {
        seccionAdicional: extra("Sección adicional", 25000),
        seccionNueva: extra("Sección nueva a medida", 80000, true),
        cargaDeContenido: extra("Carga del contenido", 40000),
        dominio: extra("Configuración del dominio", 15000),
        productoDeLujo: extra("Producto nuevo en una sección de lujo", 40000, true),
      },
      ...datos,
    },
  });
  return creada as unknown as ListaDePrecios;
}

/** Quita una lista de prueba directo de la base: sin hooks, que no dejan borrar una lista que ya empezó o que ya se avisó. */
export async function quitarListaDePrecios(lista: Pick<ListaDePrecios, "id">): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  await payload.db.deleteOne({ collection: "listas-de-precios", where: { id: { equals: lista.id } } });
}

/**
 * Un cupón de prueba: por defecto, el diez por ciento de un período, para los dos planes y las dos periodicidades, con un código
 * propio de cada llamada. Se crea con la API local, así que pasa por las reglas del código y de los topes. `datos` pisa cualquier campo.
 */
export async function crearCupon(datos?: Partial<Cupon>): Promise<Cupon> {
  const payload = await obtenerPayloadDeTest();
  return payload.create({
    collection: "cupones",
    data: {
      codigo: `PRUEBA${siguiente()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      tipo: "porcentaje",
      valor: 10,
      planes: ["generico", "aMedida"],
      periodicidades: ["mensual", "anual"],
      duracion: "unPeriodo",
      activo: true,
      ...datos,
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

const MS_DE_UN_DIA_DE_TEST = 86_400_000;

/**
 * Una suscripción de prueba, escrita como sistema (ninguna persona escribe una: el acceso de la colección lo cierra). Por defecto,
 * automática, activa y pagada por treinta días más. `datos` pisa cualquier campo; para una cortesía pasar `medio: "cortesia"` y su
 * `motivoDeCortesia`.
 */
export async function crearSuscripcion(clienta: Pick<Clienta, "id">, datos?: Partial<Omit<Suscripcion, "clienta">>): Promise<Suscripcion> {
  const payload = await obtenerPayloadDeTest();
  return payload.create({
    collection: "suscripciones",
    data: {
      clienta: clienta.id,
      plan: "generico",
      periodicidad: "mensual",
      medio: "automatico",
      estado: "activa",
      monto: 29900,
      montoSinCupon: 29900,
      referencia: nuevaReferencia(),
      inicioDelServicio: new Date().toISOString(),
      pagadoHasta: new Date(Date.now() + 30 * MS_DE_UN_DIA_DE_TEST).toISOString(),
      ...datos,
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/**
 * Un cobro de prueba, escrito como sistema: el cobro de un período de la clienta, pendiente y de 29900 pesos por Mercado Pago.
 * `datos` pisa cualquier campo. Un cobro no se borra por la API: el test que lo necesita lo quita con `quitarCobrosYSuscripcionesDe`.
 */
export async function crearCobro(clienta: Pick<Clienta, "id">, datos?: Partial<Omit<Cobro, "clienta">>): Promise<Cobro> {
  const payload = await obtenerPayloadDeTest();
  return payload.create({
    collection: "cobros",
    data: { clienta: clienta.id, concepto: "periodo", monto: 29900, medio: "mercadoPago", estado: "pendiente", referencia: nuevaReferencia(), ...datos },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/**
 * La fila de un alta de prueba, escrita como sistema (ninguna persona escribe una). Es solo la fila: no crea cliente, sitio ni
 * suscripción, así que no da cortesía ni servicio (D76); quien necesita el cliente de un alta lo arma con `crearAlta` del servicio.
 * Por defecto, un alta genérica de marca personal en `vistaPrevia`, con su referencia. `datos` pisa cualquier campo: las huellas
 * (únicas) y todo lo demás sale de ahí.
 */
export async function crearFilaDeAlta(datos?: Partial<Alta>): Promise<Alta> {
  const payload = await obtenerPayloadDeTest();
  return payload.create({
    collection: "altas",
    data: { referencia: nuevaReferencia(), origen: "sola", plan: "generico", estado: "vistaPrevia", rubro: "marcaPersonal", ...datos },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/**
 * Un aviso de pago de prueba, escrito como sistema, con un `idDeLaPeticion` propio de cada llamada. `datos` pisa cualquier campo.
 */
export async function crearAvisoDePago(datos?: Partial<AvisoDePago>): Promise<AvisoDePago> {
  const payload = await obtenerPayloadDeTest();
  return payload.create({
    collection: "avisos-de-pago",
    data: {
      topico: "payment",
      idDelRecurso: `${siguiente()}`,
      idDeLaPeticion: `peticion-${siguiente()}-${Math.random().toString(36).slice(2, 10)}`,
      recibidoEn: new Date().toISOString(),
      estado: "recibido",
      ...datos,
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Quita directo de la base los cobros y las suscripciones de una clienta, sin hooks: por la API un cobro no se borra. */
export async function quitarCobrosYSuscripcionesDe(clienta: Pick<Clienta, "id">): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  await payload.db.deleteMany({ collection: "cobros", where: { clienta: { equals: clienta.id } } });
  await payload.db.deleteMany({ collection: "suscripciones", where: { clienta: { equals: clienta.id } } });
}

/** Una petición de la API local con esa persona como `user`, como la que arma Payload con su sesión. */
export async function peticionDe(usuario: Usuario): Promise<PayloadRequest> {
  const payload = await obtenerPayloadDeTest();
  return createLocalReq({ user: { ...usuario, collection: "usuarios" } }, payload);
}

/**
 * Una petición de la API local que opera como el actor de sistema. Se pasa como `req` sin `user`: `createLocalReq`
 * toma el `user` de la petición, y pasar los dos a la vez le pondría ese `user` a la petición compartida.
 */
export async function peticionDeSistema(): Promise<PayloadRequest> {
  const payload = await obtenerPayloadDeTest();
  return createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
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

export async function subirMedio(clienta: Clienta, textoAlternativo?: string, opciones?: { esIlustrativa?: boolean }): Promise<Medio> {
  const payload = await obtenerPayloadDeTest();
  const imagen = imagenDePrueba();
  return payload.create({
    collection: "medios",
    data: {
      textoAlternativo: textoAlternativo ?? "Foto de prueba",
      clienta: clienta.id,
      ...(opciones?.esIlustrativa === undefined ? {} : { esIlustrativa: opciones.esIlustrativa }),
    },
    file: {
      data: imagen.contenido,
      mimetype: imagen.tipo,
      name: imagen.nombre,
      size: imagen.contenido.length,
    },
    overrideAccess: true,
  });
}

/**
 * Un producto de la clienta, creado como el sistema (la carga inicial). Por defecto, activo, con una presentación y una foto
 * propia de la clienta, subida para él; `datos` pisa cualquier campo (`imagen: null` lo deja sin foto). Sale con `depth: 0`:
 * sus relaciones son ids.
 */
export async function crearProducto(clienta: Clienta, datos?: Partial<Producto>): Promise<Producto> {
  const payload = await obtenerPayloadDeTest();
  const n = siguiente();
  const imagen = datos && "imagen" in datos ? datos.imagen : (await subirMedio(clienta, `Frasco de prueba ${n}`)).id;
  return payload.create({
    collection: "productos",
    data: {
      nombre: `Producto de prueba ${n}`,
      casa: "Casa de prueba",
      genero: "unisex",
      familia: "floral",
      presentaciones: [{ etiqueta: "100 ml", precio: { monto: 52000, desde: false } }],
      activo: true,
      ...datos,
      imagen,
      clienta: clienta.id,
    },
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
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
 * Los datos mínimos de un sitio del molde `sabrina` que pasan todas las reglas de publicación: una
 * portada con una escena y una foto del cliente, y las secciones propósito, marcas y preguntas
 * visibles (cuatro con la portada, el mínimo del molde). Sube una foto nueva del cliente cada vez.
 * Trae también `clienta` y `molde`, así sirve tal cual para crear el sitio.
 */
export async function contenidoMinimoDeSitio(clienta: Clienta): Promise<Record<string, unknown>> {
  const foto = await subirMedio(clienta, "Foto de la portada");
  return {
    clienta: clienta.id,
    molde: "sabrina",
    nombre: `Sitio de ${clienta.nombre}`,
    paleta: "sabrinaRosa",
    estiloDeAnimacion: "suave",
    seo: {
      titulo: "Sitio de prueba",
      descripcion: "Un sitio armado para comprobar las reglas del panel.",
    },
    cabecera: { boton: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: "Hola" } } },
    pie: { nombre: clienta.nombre, descripcion: "Contenido de prueba.", enlaces: [], nota: "Hecho con cariño." },
    datosDeContacto: {
      whatsapp: "5493704000000",
      ubicacion: "Formosa, Argentina",
      localidad: "Formosa",
      codigoDePais: "AR",
    },
    botonFlotante: { accion: { tipo: "whatsapp", mensaje: "Hola" } },
    secciones: [
      {
        blockType: "sabrinaHero",
        variante: "escenas",
        visible: true,
        botonPrincipal: { texto: "Charlemos", accion: { tipo: "whatsapp", mensaje: "Hola" } },
        botonSecundario: { texto: "Mirá lo que hago", accion: { tipo: "seccion", destino: "proposito" } },
        escenas: [
          { etiqueta: "Creadora", titulo: "Contenido con alma", copete: "Historias reales.", imagen: foto.id },
        ],
      },
      { blockType: "proposito", variante: "frase", visible: true, icono: "heart", texto: "Contar lo que importa." },
      {
        blockType: "marcas",
        variante: "franja",
        visible: true,
        copete: "Marcas con las que trabajé",
        marcas: [{ texto: "Marca Uno" }, { texto: "Marca Dos" }],
      },
      {
        blockType: "faq",
        variante: "acordeon",
        visible: true,
        titulo: "Preguntas frecuentes",
        items: [{ pregunta: "¿Cómo trabajamos?", respuesta: "Por mensaje, sin vueltas." }],
      },
    ],
  };
}

/**
 * Lo que cambia para que un sitio sea del molde `marcaPersonal`, para pasarlo como `datos` a `crearSitio`: el molde, su
 * paleta, la portada (obligatoria y primera desde la tarea 12) con una foto nueva del cliente, y tres secciones de catálogo
 * visibles más que pasan todas las reglas de publicación.
 */
export async function contenidoMinimoDeMarcaPersonal(clienta: Clienta): Promise<Record<string, unknown>> {
  const foto = await subirMedio(clienta, "Foto de la portada");
  return {
    molde: "marcaPersonal",
    paleta: "lapacho",
    // El molde ofrece las propuestas desde la tarea 14: con ellas, los textos de los precios son obligatorios en cualquier sitio.
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    secciones: [
      {
        blockType: "portada",
        variante: "retratoAlCostado",
        visible: true,
        titulo: "Hola, soy de Formosa.",
        bajada: "Cuento lo que pasa en la provincia con fotos y videos.",
        botonPrincipal: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: "Hola" } },
        imagen: foto.id,
      },
      { blockType: "proposito", variante: "frase", visible: true, icono: "heart", texto: "Contar lo que pasa en Formosa." },
      {
        blockType: "marcas",
        variante: "franja",
        visible: true,
        copete: "Marcas con las que trabajé",
        marcas: [{ texto: "Dulces del Oeste" }, { texto: "Hotel Casa Grande" }],
      },
      {
        blockType: "faq",
        variante: "acordeon",
        visible: true,
        titulo: "Preguntas frecuentes",
        items: [{ pregunta: "¿Viajás al interior?", respuesta: "Sí, a toda la provincia." }],
      },
    ],
  };
}

/**
 * Lo que cambia para que un sitio sea del molde `decants`, para pasarlo como `datos` a `crearSitio`: el molde, su paleta Botella y
 * tres secciones visibles, la portada del contenido mínimo de marca personal (con una foto nueva del cliente), «Qué es un decant»
 * (obligatoria y segunda) y las preguntas. El molde pide cuatro visibles para publicar: el test suma las suyas (una de lujo, por
 * ejemplo; el molde ofrece las dos desde D4 del rediseño de los sitios) o baja el mínimo mientras corre.
 */
export async function contenidoMinimoDeDecants(clienta: Clienta): Promise<Record<string, unknown>> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, , , faq] = base["secciones"] as unknown[];
  const queEs = { blockType: "decantsQueEs", variante: "definicion", visible: true, titulo: "Qué es un decant", explicacion: "Un poco de perfume en un frasquito." };
  return { ...base, molde: "decants", paleta: "decantsBotella", secciones: [portada, queEs, faq] };
}

/**
 * Un sitio de la clienta, creado como el sistema. Por defecto publicado y con
 * `contenidoMinimoDeSitio`; `datos` pisa cualquier campo. Con `publicado: false` queda en borrador.
 */
export async function crearSitio(
  clienta: Clienta,
  opciones?: { publicado?: boolean; datos?: Record<string, unknown> },
): Promise<Sitio> {
  const payload = await obtenerPayloadDeTest();
  const publicado = opciones?.publicado ?? true;
  const datos = { ...(await contenidoMinimoDeSitio(clienta)), ...opciones?.datos };
  return payload.create({
    collection: "sitios",
    data: { ...datos, _status: publicado ? "published" : "draft" } as never,
    draft: !publicado,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** El último borrador guardado del sitio (o lo publicado, si no hay uno más nuevo). */
export async function ultimaVersionDe(sitio: Pick<Sitio, "id">): Promise<Sitio> {
  const payload = await obtenerPayloadDeTest();
  return payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true });
}

/** Lo que ve el público: la fila de la tabla principal, o `null` si el sitio nunca se publicó. */
export async function publicadoDe(sitio: Pick<Sitio, "id">): Promise<Sitio | null> {
  const payload = await obtenerPayloadDeTest();
  const fila = await payload.findByID({ collection: "sitios", id: sitio.id, depth: 0, overrideAccess: true });
  return fila._status === "published" ? fila : null;
}

/**
 * Lee las personas con el esquema anterior (`rol` y `clienta_id`), en SQL crudo, ordenadas por
 * correo: solo existe con la contracción revertida. Es la inversa de
 * `cargarUsuariosConElEsquemaAnterior`: traduce `rol` a `administra`.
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

/**
 * Deja una fila en el global `sitio-sabrina` del modelo anterior, en SQL crudo: Payload ya no lo conoce (se quitó en
 * la tarea 19) y sus tablas solo existen con la migración `quitar_sitio_sabrina` revertida. Es el único lugar de los
 * tests que escribe esas tablas. Reemplaza la fila que hubiera (el global es uno solo); `nombre` va en
 * `config_nombre`, lo que mira la migración para saber si el global tiene contenido. Los demás obligatorios van vacíos,
 * y las dos fotos obligatorias, con una foto de un cliente de prueba.
 */
export async function cargarGlobalConElEsquemaAnterior(datos: { nombre: string }): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  const foto = await subirMedio(await crearClienta(), "Foto del global anterior");
  // Dos sentencias: una con parámetros no puede llevar más de un comando.
  await payload.db.drizzle.execute(sql`DELETE FROM "sitio_sabrina"`);
  await payload.db.drizzle.execute(sql`
    INSERT INTO "sitio_sabrina" (
      "config_nombre", "config_acento", "config_acento_suave", "config_whatsapp",
      "hero_cta_primario", "hero_cta_secundario", "sobre_mi_copete", "sobre_mi_titulo", "sobre_mi_imagen_id",
      "proposito_icono", "proposito_texto", "pilares_titulo", "pilares_copete",
      "pack_etiqueta", "pack_titulo", "pack_descripcion", "pack_cita", "pack_imagen_id",
      "como_trabajo_copete", "como_trabajo_titulo", "experiencias_titulo", "experiencias_copete",
      "testimonios_titulo", "marcas_copete", "faq_titulo", "contacto_titulo", "contacto_descripcion",
      "redes_nombre", "redes_descripcion", "redes_ubicacion", "redes_nota"
    ) VALUES (
      ${datos.nombre}, '', '', '',
      '', '', '', '', ${foto.id},
      '', '', '', '',
      '', '', '', '', ${foto.id},
      '', '', '', '',
      '', '', '', '', '',
      '', '', '', ''
    )`);
}

/**
 * Lo que queda en la base del modelo anterior, en SQL crudo: cuántas tablas del global `sitio-sabrina` hay (13 con
 * la migración `quitar_sitio_sabrina` revertida, 0 aplicada), si está el tipo enumerado de sus pilares y si
 * `clientas` tiene la columna `theme`.
 */
export async function esquemaDelGlobalAnterior(): Promise<{ tablas: number; tipoEnumerado: boolean; columnaTheme: boolean }> {
  const payload = await obtenerPayloadDeTest();
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT
      (SELECT count(*)::int FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name LIKE 'sitio\\_sabrina%') AS tablas,
      EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_sitio_sabrina_pilares_pilares_variante') AS tipo,
      EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientas' AND column_name = 'theme') AS theme`);
  const fila = rows[0]!;
  return { tablas: Number(fila["tablas"]), tipoEnumerado: fila["tipo"] === true, columnaTheme: fila["theme"] === true };
}

/**
 * Una base propia de un test, sin Payload: su URL y una consulta en SQL crudo. Lleva el prefijo de
 * la corrida y la borra el cierre de la corrida, no el test (ver preparacionArchivo.ts, D74).
 */
export interface BaseDeTest {
  url: string;
  consultar(sentencia: string): Promise<pg.QueryResultRow[]>;
}

let basesSueltas = 0;

/**
 * Una base nueva con el esquema anterior tal como lo deja `push` antes de la contracción: `usuarios`
 * con `rol` (tipo `enum_usuarios_rol`) y `clienta_id` (con su clave foránea y su índice), `clientas`,
 * las dos tablas del bloqueo de documentos (`payload_locked_documents` y su `_rels`, con un bloqueo de
 * la primera persona) y `payload_migrations`. Solo lo que mira `permisos:quitar-modelo-anterior`, en SQL crudo; nunca
 * pasa por Payload. `manejo` dice qué hay en `payload_migrations`: la fila `dev` de `push`, una
 * migración aplicada, o la tabla sin crear. Las clientas se crean por nombre; cada persona nombra la
 * suya. Lleva el prefijo de la corrida: la borra el cierre de la corrida.
 */
export async function crearBaseConElEsquemaAnterior(opciones: {
  manejo: "push" | "migraciones" | "ninguno";
  clientas?: string[];
  personas: Array<{ email: string; administra: boolean; clienta: string | null }>;
}): Promise<BaseDeTest> {
  basesSueltas += 1;
  const nombre = `${inject("prefijoBasesCorrida")}${process.pid}_anterior_${basesSueltas}`;
  await ejecutarEnServidor(`CREATE DATABASE ${nombre}`);
  const url = urlDeBase(nombre);
  const consultar = async (sentencia: string, valores: unknown[] = []) => {
    const cliente = new pg.Client({ connectionString: url });
    await cliente.connect();
    try {
      return (await cliente.query(sentencia, valores)).rows;
    } finally {
      await cliente.end();
    }
  };
  await consultar(`
    CREATE TYPE "public"."enum_usuarios_rol" AS ENUM('super_admin', 'tenant_editor');
    CREATE TABLE "clientas" ("id" serial PRIMARY KEY NOT NULL, "nombre" varchar NOT NULL, "slug" varchar NOT NULL);
    CREATE TABLE "usuarios" (
      "id" serial PRIMARY KEY NOT NULL,
      "rol" "enum_usuarios_rol" DEFAULT 'tenant_editor' NOT NULL,
      "clienta_id" integer,
      "email" varchar NOT NULL
    );
    ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_clienta_id_clientas_id_fk" FOREIGN KEY ("clienta_id") REFERENCES "public"."clientas"("id") ON DELETE set null ON UPDATE no action;
    CREATE INDEX "usuarios_clienta_idx" ON "usuarios" USING btree ("clienta_id");
    CREATE TABLE "payload_locked_documents" ("id" serial PRIMARY KEY NOT NULL, "global_slug" varchar);
    CREATE TABLE "payload_locked_documents_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "usuarios_id" integer
    );
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_usuarios_fk" FOREIGN KEY ("usuarios_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;`);
  if (opciones.manejo !== "ninguno") {
    await consultar(`CREATE TABLE "payload_migrations" ("id" serial PRIMARY KEY NOT NULL, "name" varchar, "batch" numeric)`);
    await consultar(
      opciones.manejo === "push"
        ? `INSERT INTO "payload_migrations" ("name", "batch") VALUES ('dev', -1)`
        : `INSERT INTO "payload_migrations" ("name", "batch") VALUES ('20260624_000000_baseline', 1)`,
    );
  }
  for (const [indice, clienta] of (opciones.clientas ?? []).entries()) {
    await consultar(`INSERT INTO "clientas" ("nombre", "slug") VALUES ($1, $2)`, [clienta, `clienta-${indice}`]);
  }
  for (const persona of opciones.personas) {
    await consultar(
      `INSERT INTO "usuarios" ("email", "rol", "clienta_id")
       VALUES ($1, $2::"enum_usuarios_rol", (SELECT "id" FROM "clientas" WHERE "nombre" = $3))`,
      [persona.email, persona.administra ? "super_admin" : "tenant_editor", persona.clienta],
    );
  }
  if (opciones.personas.length > 0) {
    // Un bloqueo como el que deja el panel al abrir el documento de una persona.
    await consultar(`
      INSERT INTO "payload_locked_documents" ("global_slug") VALUES (NULL);
      INSERT INTO "payload_locked_documents_rels" ("parent_id", "path", "usuarios_id")
        SELECT (SELECT max("id") FROM "payload_locked_documents"), 'user', min("id") FROM "usuarios";`);
  }
  return { url, consultar: (sentencia) => consultar(sentencia) };
}

/** El rol del modelo anterior tal como lo guarda la base, para comparar con lo que lista el comando. */
export function rolAnterior(administra: boolean): string {
  return administra ? "super_admin" : "tenant_editor";
}

/**
 * Una base nueva con el esquema de hoy (un clon de la plantilla migrada de la corrida) y una persona
 * sin perfiles, de tipo `clienta`, en SQL crudo. `manejo` dice cómo queda `payload_migrations`: con las
 * migraciones aplicadas (como la plantilla), con solo la fila `dev` de `push` (como la base del
 * desarrollador después de `push`), vacía, o sin la tabla. Lleva el prefijo de la corrida: la borra
 * el cierre de la corrida.
 */
export async function crearBaseConElEsquemaDeHoy(opciones: {
  manejo: "migraciones" | "push" | "sin registro" | "vacía";
  correo: string;
}): Promise<BaseDeTest> {
  basesSueltas += 1;
  const nombre = `${inject("prefijoBasesCorrida")}${process.pid}_de_hoy_${basesSueltas}`;
  await ejecutarEnServidor(`CREATE DATABASE ${nombre} TEMPLATE ${inject("basePlantilla")}`);
  const url = urlDeBase(nombre);
  const consultar = async (sentencia: string, valores: unknown[] = []) => {
    const cliente = new pg.Client({ connectionString: url });
    await cliente.connect();
    try {
      return (await cliente.query(sentencia, valores)).rows;
    } finally {
      await cliente.end();
    }
  };
  if (opciones.manejo === "push") {
    await consultar(`DELETE FROM "payload_migrations"; INSERT INTO "payload_migrations" ("name", "batch") VALUES ('dev', -1)`);
  } else if (opciones.manejo === "sin registro") {
    await consultar(`DROP TABLE "payload_migrations"`);
  } else if (opciones.manejo === "vacía") {
    await consultar(`DELETE FROM "payload_migrations"`);
  }
  await consultar(`INSERT INTO "usuarios" ("email", "hash", "salt") VALUES ($1, 'sin-clave', 'sin-clave')`, [opciones.correo]);
  return { url, consultar: (sentencia) => consultar(sentencia) };
}
