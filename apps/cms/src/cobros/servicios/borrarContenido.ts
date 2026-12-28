import { unlink } from "node:fs/promises";
import path from "node:path";
import type { Payload, PayloadRequest, Where } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { anotarContenidoBorrado, quienOpera as quienOperaEnElRegistro } from "../../collections/registroDeCambios";
import type { PersonaDelContenidoBorrado, Quien } from "../../collections/registroDeCambios";
import { diasDeCobros } from "../../globals/Parametros";
import type { Suscripcion } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { ACTOR_DE_SISTEMA, esActorDeSistema } from "../../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion, idsDeRelaciones } from "../../permisos/persona";
import { sitioUsaArchivo } from "../../secciones/archivosEnUso";
import type { Biblioteca } from "../../secciones/archivosEnUso";
import { BLOQUES } from "../../secciones/bloques";
import { calcularEstado, sePuedeBorrarElContenido } from "../dominio/estados";
import type { DependenciasDeCobros } from "../puertos";
import { cerrarConLosDebitos } from "./baja";
import { pasarACancelandoLosQueCobran } from "./debitos";
import { quienOpera } from "./iniciarSuscripcion";
import { aSuscripcionParaEstado, hayUnaTransferenciaEnEspera } from "./servicioDisponible";

/**
 * «Borrar el contenido» de un cliente (diseño de suscripciones y cobros, secciones 7 y 14; D10, D42, D43; M13 y G8 del preflight).
 *
 * - **Quién:** una persona con `clientas.borrar` (reservado, de plataforma). Nunca el cliente, y nunca el sistema: el contenido no se borra
 *   solo, porque borrar es irreversible y un error de fechas le costaría el sitio a un cliente que pagó (D10).
 * - **Cuándo:** solo sobre una suscripción `vencida`, o `dadaDeBaja` con `seBorraDesde` guardado y pasado, por el estado **calculado**
 *   (`calcularEstado` con la transferencia que espera, como la ficha y `servicioDisponible`). Antes, `MENSAJE_ANTES_DE_TIEMPO`. Tampoco si
 *   el cliente tiene otra suscripción viva, ni si su contenido ya se borró.
 * - **Qué borra, en una transacción** (la del candado de la suscripción, como toda acción de cobros): el sitio con sus versiones, los
 *   productos, las fotos y los videos del cliente, en ese orden (un producto y un sitio guardan la foto que usan); las personas cuya única
 *   clienta es esa (del tipo cliente: una persona de Axs nunca se borra, se le quita el cliente) y, a las demás, ese cliente. Las filas se
 *   borran con `db.deleteMany`, sin los hooks de cada colección: el borrado de Payload saca los archivos del disco antes de borrar la fila
 *   (`deleteByID.js:90` y `:127`), y una transacción que se deshace dejaría filas que apuntan a archivos borrados (M13).
 * - **Qué deja:** la fila del cliente, anonimizada (`nombre` «Cliente borrado <id>», `slug` `borrada-<id>`, `dominio` vacío, `estaActiva`
 *   falso y `anonimizadaEn`), así `suscripciones` y `cobros` siguen teniendo dueño; la suscripción `borrada` con `terminadaEn` (la de la baja,
 *   o ahora) y su entrada en el historial; los débitos que todavía cobran, en `cancelando`, y su cancelación pedida después de confirmar
 *   (D47, D49). No toca `cobros`, `avisos-de-pago`, `revisiones-de-cobros` ni `sucesos-pendientes`: el libro del dinero, sus facturas y sus
 *   revisiones quedan (D42). Un pago que llegue después no extiende ni revive nada y abre `reembolsoPedido` (D43): la suscripción tiene
 *   `terminadaEn` y está `borrada`.
 * - **El registro de cambios de acceso** suma `contenidoBorrado` con quién y qué cliente (nada del contenido), y las entradas de cada
 *   persona que se borró o perdió el cliente (`anotarContenidoBorrado`).
 * - **Los archivos del disco se borran después de confirmar.** Un archivo que ya no está no es un error (se puede volver a correr); uno que
 *   no se pudo borrar queda en el log (sin su nombre) y en una revisión `contenidoParaBorrar` con su lugar, y no deshace nada.
 *
 * Si una foto o un video del cliente está en el sitio o en un producto de **otro** cliente, se rechaza sin cambiar nada: borrarlo le
 * cambiaría el contenido a ese otro cliente.
 */

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

export const MENSAJE_ANTES_DE_TIEMPO = "El contenido se puede borrar recién cuando la suscripción venció o pasó su fecha de borrado.";
export const MENSAJE_DEL_CONTENIDO_YA_BORRADO = "El contenido de este cliente ya se borró.";
export const MENSAJE_DE_OTRA_SUSCRIPCION_VIVA = "Este cliente tiene otra suscripción viva: su contenido no se borra.";
export const MENSAJE_DE_UN_ARCHIVO_DE_OTRO_CLIENTE = "Una foto o un video de este cliente está en el sitio o en un producto de otro cliente: reemplazalo ahí antes de borrar.";
export const MENSAJE_SOLO_UNA_PERSONA = "El contenido de un cliente lo borra una persona de Axs.";
export const MENSAJE_SIN_EL_NOMBRE_DEL_CLIENTE = "Para borrar el contenido, escribí el nombre del cliente tal como aparece.";

const PORQUE_DEL_BORRADO = "Axs borró el contenido del cliente.";

export interface ContenidoBorrado {
  archivosBorrados: number;
  personasBorradas: number;
}

/** Un archivo del disco que se borra después de confirmar: la carpeta de su colección y su nombre. */
interface ArchivoDelDisco {
  carpeta: string;
  nombre: string;
}

function fecha(valor: string | null | undefined): Date | null {
  return typeof valor === "string" ? new Date(valor) : null;
}

/** Quien borra: una persona con `clientas.borrar`, nunca el actor de sistema. */
async function exigirQuienBorra(req: PayloadRequest): Promise<void> {
  if (esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_SOLO_UNA_PERSONA);
  await exigir(req, "clientas.borrar");
}

async function leerSuscripcion(req: PayloadRequest, id: number): Promise<Suscripcion> {
  return req.payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true, req });
}

/** La carpeta de una colección con archivos, resuelta como la resuelve Payload al escribirlos. */
function carpetaDe(payload: Payload, coleccion: "medios" | "videos"): string {
  return path.resolve(payload.collections[coleccion].config.upload.staticDir!);
}

/** Los archivos del disco de esas filas: el principal y, si la colección arma tamaños, cada uno. */
function archivosDe(carpeta: string, filas: readonly Record<string, unknown>[]): ArchivoDelDisco[] {
  const archivos: ArchivoDelDisco[] = [];
  for (const fila of filas) {
    if (typeof fila["filename"] === "string" && fila["filename"] !== "") archivos.push({ carpeta, nombre: fila["filename"] });
    const tamanos = fila["sizes"];
    if (typeof tamanos !== "object" || tamanos === null) continue;
    for (const tamano of Object.values(tamanos as Record<string, { filename?: unknown } | null>)) {
      if (typeof tamano?.filename === "string" && tamano.filename !== "") archivos.push({ carpeta, nombre: tamano.filename });
    }
  }
  return archivos;
}

/**
 * ¿Alguna de esas fotos o videos está en el sitio (lo publicado o el último borrador) o en un producto de otro cliente? Lee con la `req`
 * de la transacción: lo que se juzga es lo mismo que después se borra.
 */
async function hayArchivosEnUsoDeOtro(r: PayloadRequest, clienta: number, fotos: readonly number[], videos: readonly number[]): Promise<boolean> {
  if (fotos.length === 0 && videos.length === 0) return false;
  const campos = r.payload.collections["sitios"].config.fields;
  const deOtro: Where = { clienta: { not_equals: clienta } };
  for (const draft of [false, true]) {
    const { docs } = await r.payload.find({ collection: "sitios", where: deOtro, draft, depth: 0, pagination: false, overrideAccess: true, req: r });
    const usa = (biblioteca: Biblioteca, ids: readonly number[]): boolean => docs.some((sitio) => ids.some((id) => sitioUsaArchivo(sitio, campos, BLOQUES, biblioteca, id)));
    if (usa("medios", fotos) || usa("videos", videos)) return true;
  }
  if (fotos.length === 0) return false;
  const { totalDocs } = await r.payload.db.count({
    collection: "productos",
    where: { and: [deOtro, { or: [{ imagen: { in: [...fotos] } }, { imagenDePrueba: { in: [...fotos] } }] }] },
    req: r,
  });
  return totalDocs > 0;
}

/** Las personas que tienen al cliente, tal como están guardadas: las que se borran (solo de ese cliente) y a las que se les quita. */
async function personasDelCliente(r: PayloadRequest, clienta: number): Promise<{ borradas: PersonaDelContenidoBorrado[]; desvinculadas: PersonaDelContenidoBorrado[] }> {
  const { docs } = await r.payload.db.find<{ id: number; email?: unknown; tipo?: unknown; perfiles?: unknown; alcance?: unknown; clientas?: unknown }>({
    collection: "usuarios",
    where: { clientas: { in: [clienta] } },
    pagination: false,
    select: { email: true, tipo: true, perfiles: true, alcance: true, clientas: true },
    sort: "id",
    req: r,
  });
  const borradas: PersonaDelContenidoBorrado[] = [];
  const desvinculadas: PersonaDelContenidoBorrado[] = [];
  for (const fila of docs) {
    const persona: PersonaDelContenidoBorrado = {
      id: fila.id,
      correo: typeof fila.email === "string" ? fila.email : null,
      perfiles: idsDeRelaciones(fila.perfiles),
      alcance: fila.alcance,
      clientas: idsDeRelaciones(fila.clientas),
    };
    const soloDeEse = fila.tipo === "clienta" && persona.clientas.every((id) => id === clienta);
    (soloDeEse ? borradas : desvinculadas).push(persona);
  }
  return { borradas, desvinculadas };
}

/** Borra los archivos del disco después de confirmar. Uno que ya no está no cuenta como error. Devuelve los borrados y los que fallaron. */
async function borrarDelDisco(archivos: readonly ArchivoDelDisco[]): Promise<{ borrados: number; fallidos: ArchivoDelDisco[] }> {
  let borrados = 0;
  const fallidos: ArchivoDelDisco[] = [];
  for (const archivo of archivos) {
    const ruta = path.resolve(archivo.carpeta, archivo.nombre);
    // Como Payload (`deleteAssociatedFiles`): nunca fuera de la carpeta de la colección.
    if (path.relative(archivo.carpeta, ruta).startsWith("..") || path.isAbsolute(path.relative(archivo.carpeta, ruta))) {
      fallidos.push(archivo);
      continue;
    }
    try {
      await unlink(ruta);
      borrados += 1;
    } catch (error: unknown) {
      if ((error as { code?: unknown } | null)?.code !== "ENOENT") fallidos.push(archivo);
    }
  }
  return { borrados, fallidos };
}

/**
 * Lo que no se pudo borrar del disco: una línea en el log sin nombres de archivo y una revisión `contenidoParaBorrar` con cada lugar, para
 * que Axs los quite a mano. Se abre siempre (no repite la del aviso de `cobros:avanzar`, que es otra cosa). Si tampoco se puede abrir, queda
 * el log.
 */
async function avisarLoQueQuedo(payload: Payload, s: Suscripcion, clienta: number, fallidos: readonly ArchivoDelDisco[]): Promise<void> {
  payload.logger.error({ suscripcion: s.id, archivos: fallidos.length }, "Borrar el contenido no pudo quitar archivos del disco: quedan en una revisión.");
  const lugares = fallidos.map((archivo) => path.join(archivo.carpeta, archivo.nombre)).join("\n");
  try {
    await payload.create({
      collection: "revisiones-de-cobros",
      data: { tipo: "contenidoParaBorrar", clienta, suscripcion: s.id, detalle: `El contenido se borró, pero estos archivos siguen en el disco. Borralos a mano:\n${lugares}` },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
  } catch (error: unknown) {
    payload.logger.error({ suscripcion: s.id, error: error instanceof Error ? error.name : "error desconocido" }, "No se pudo abrir la revisión de los archivos que quedaron.");
  }
}

/** Lo que se borra bajo el candado. Devuelve los débitos para cancelar después y lo que queda para después de confirmar. */
async function borrarBajoElCandado(
  r: PayloadRequest,
  suscripcionId: number,
  deps: Dependencias,
  quien: { registro: Quien; historial: string },
): Promise<{ paraCancelar: string[]; valor: { archivos: ArchivoDelDisco[]; personasBorradas: number; clienta: number; suscripcion: Suscripcion } }> {
  const actual = await leerSuscripcion(r, suscripcionId);
  const clientaId = idDeRelacion(actual.clienta)!;
  const clienta = await r.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, req: r });
  const ahora = deps.reloj.ahora();

  if (actual.estado === "borrada" || clienta.anonimizadaEn != null) throw new ReglaIncumplida(MENSAJE_DEL_CONTENIDO_YA_BORRADO);
  const dias = await diasDeCobros(r);
  const enEspera = await hayUnaTransferenciaEnEspera(r.payload, actual.id, r);
  const estado = calcularEstado(aSuscripcionParaEstado(actual, enEspera), ahora, dias);
  if (!sePuedeBorrarElContenido(estado, fecha(actual.seBorraDesde), ahora)) throw new ReglaIncumplida(MENSAJE_ANTES_DE_TIEMPO);
  const { totalDocs: otrasVivas } = await r.payload.db.count({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { id: { not_equals: actual.id } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    req: r,
  });
  if (otrasVivas > 0) throw new ReglaIncumplida(MENSAJE_DE_OTRA_SUSCRIPCION_VIVA);

  const delCliente: Where = { clienta: { equals: clientaId } };
  const { docs: fotos } = await r.payload.db.find<Record<string, unknown> & { id: number }>({ collection: "medios", where: delCliente, pagination: false, req: r });
  const { docs: videos } = await r.payload.db.find<Record<string, unknown> & { id: number }>({ collection: "videos", where: delCliente, pagination: false, req: r });
  const idsDeFotos = fotos.map((foto) => foto.id);
  const idsDeVideos = videos.map((video) => video.id);
  if (await hayArchivosEnUsoDeOtro(r, clientaId, idsDeFotos, idsDeVideos)) throw new ReglaIncumplida(MENSAJE_DE_UN_ARCHIVO_DE_OTRO_CLIENTE);

  // El sitio con sus versiones (un sitio guarda las fotos que usa), los productos (guardan su foto), y recién después las fotos y los
  // videos. Sin hooks: el borrado de Payload sacaría los archivos del disco antes de confirmar.
  const { docs: sitios } = await r.payload.db.find<{ id: number }>({ collection: "sitios", where: delCliente, pagination: false, select: { id: true }, req: r });
  if (sitios.length > 0) {
    const idsDeSitios = sitios.map((sitio) => sitio.id);
    await r.payload.db.deleteVersions({ collection: "sitios", where: { parent: { in: idsDeSitios } }, req: r });
    await r.payload.db.deleteMany({ collection: "sitios", where: { id: { in: idsDeSitios } }, req: r });
  }
  await r.payload.db.deleteMany({ collection: "productos", where: delCliente, req: r });
  if (idsDeFotos.length > 0) await r.payload.db.deleteMany({ collection: "medios", where: { id: { in: idsDeFotos } }, req: r });
  if (idsDeVideos.length > 0) await r.payload.db.deleteMany({ collection: "videos", where: { id: { in: idsDeVideos } }, req: r });

  // Las personas: las que eran solo de este cliente se borran con sus preferencias (como el borrado de Payload); a las demás se les quita.
  const { borradas, desvinculadas } = await personasDelCliente(r, clientaId);
  if (borradas.length > 0) {
    const ids = borradas.map((persona) => persona.id);
    await r.payload.db.deleteMany({ collection: "usuarios", where: { id: { in: ids } }, req: r });
    await r.payload.db.deleteMany({
      collection: "payload-preferences",
      where: { or: [{ and: [{ "user.value": { in: ids } }, { "user.relationTo": { equals: "usuarios" } }] }, { key: { in: ids.map((id) => `collection-usuarios-${id}`) } }] },
      req: r,
    });
  }
  for (const persona of desvinculadas) {
    await r.payload.db.updateOne({ collection: "usuarios", id: persona.id, data: { clientas: persona.clientas.filter((id) => id !== clientaId) }, req: r, returning: false });
  }

  await r.payload.update({
    collection: "clientas",
    id: clientaId,
    data: { nombre: `Cliente borrado ${clientaId}`, slug: `borrada-${clientaId}`, dominio: null, estaActiva: false, anonimizadaEn: ahora.toISOString() },
    depth: 0,
    overrideAccess: true,
    req: r,
  });

  const paraCancelar = await pasarACancelandoLosQueCobran(r, actual.id);
  const suscripcion = await r.payload.update({
    collection: "suscripciones",
    id: actual.id,
    data: {
      estado: "borrada",
      terminadaEn: actual.terminadaEn ?? ahora.toISOString(),
      historial: [...(actual.historial ?? []), { en: ahora.toISOString(), de: actual.estado, a: "borrada", porque: PORQUE_DEL_BORRADO, quien: quien.historial }],
    },
    depth: 0,
    overrideAccess: true,
    req: r,
  });

  await anotarContenidoBorrado(r, quien.registro, { clienta: clientaId, borradas, desvinculadas });

  const archivos = [...archivosDe(carpetaDe(r.payload, "medios"), fotos), ...archivosDe(carpetaDe(r.payload, "videos"), videos)];
  return { paraCancelar, valor: { archivos, personasBorradas: borradas.length, clienta: clientaId, suscripcion } };
}

/**
 * «Borrar el contenido» (ver arriba). `req` es la de la persona que lo pide; lo que se escribe va como el sistema, en la transacción del
 * candado de la suscripción, y el registro nombra a la persona. Devuelve cuántos archivos se borraron del disco y cuántas personas.
 */
export async function borrarContenido(req: PayloadRequest, suscripcionId: number, deps: Dependencias): Promise<ContenidoBorrado> {
  await exigirQuienBorra(req);
  const quien = { registro: await quienOperaEnElRegistro(req), historial: quienOpera(req) };
  const s = await leerSuscripcion(req, suscripcionId);

  const hecho = await cerrarConLosDebitos(req.payload, s, deps, (r) => borrarBajoElCandado(r, suscripcionId, deps, quien));

  const { borrados, fallidos } = await borrarDelDisco(hecho.archivos);
  if (fallidos.length > 0) await avisarLoQueQuedo(req.payload, hecho.suscripcion, hecho.clienta, fallidos);
  return { archivosBorrados: borrados, personasBorradas: hecho.personasBorradas };
}

/**
 * El botón de la ficha de Axs: confirma con el nombre del cliente escrito tal como aparece (como la baja con el del sitio) y borra. Sin el
 * permiso responde lo mismo que `borrarContenido`, antes de mirar el nombre.
 */
export async function borrarContenidoDesdeElPanel(
  req: PayloadRequest,
  pedido: { suscripcionId: number; nombreDelCliente: string },
  deps: Dependencias,
): Promise<ContenidoBorrado> {
  await exigirQuienBorra(req);
  const s = await leerSuscripcion(req, pedido.suscripcionId);
  const clienta = await req.payload.findByID({ collection: "clientas", id: idDeRelacion(s.clienta)!, depth: 0, overrideAccess: true, req });
  if (pedido.nombreDelCliente.trim() !== clienta.nombre.trim()) throw new ReglaIncumplida(MENSAJE_SIN_EL_NOMBRE_DEL_CLIENTE);
  return borrarContenido(req, pedido.suscripcionId, deps);
}
