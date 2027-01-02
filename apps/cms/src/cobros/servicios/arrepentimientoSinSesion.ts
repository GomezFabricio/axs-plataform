import { createHash, randomBytes } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { diasDeCobros } from "../../globals/Parametros";
import type { Clienta, PedidoDeArrepentimiento, Suscripcion } from "../../payload-types";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { esReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import type { DependenciasDeCobros } from "../puertos";
import { MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO } from "../textos";
import { avisar, textoDeFecha, textoDePesos, valoresDeLaClienta } from "./avisar";
import { arrepentirse, plazoDelArrepentimiento, yaNoSePuedeArrepentir } from "./baja";
import { conCandado } from "./candado";

/**
 * El arrepentimiento sin sesión (diseño de suscripciones y cobros, sección 14; D55, D64, D65, tarea 21b): el botón de la primera pantalla
 * del sitio de Axs, que la Resolución 424/2020 pide sin registrarse.
 *
 * - **Pedir** (`pedirArrepentimientoSinSesion`) con el correo con que se pagó y el nombre, el slug o la dirección del sitio. Responde
 *   **siempre el mismo mensaje**, exista o no la suscripción: la respuesta no sirve para saber si un correo es de un cliente. Todo pedido
 *   queda en `pedidos-de-arrepentimiento` con un código de trámite. Si coincide con una suscripción viva y se puede arrepentir, manda a su
 *   `correoDelPagador` (nunca a una dirección que llegó en el pedido) `arrepentimientoPedido`, con el código y un enlace de un solo uso que
 *   vence en 24 horas; si ya no se puede (fuera de plazo, sin un pago, con el diseño empezado), `arrepentimientoFueraDePlazo`, con el
 *   código y el motivo (D88). **No da de baja nada.** Los correos salen con `avisar`, no por un suceso (D82): el token no se guarda.
 * - **Confirmar** (`confirmarArrepentimiento`) con el token del enlace: es el único paso que llama `arrepentirse`, el mismo servicio del
 *   panel, con el origen `"sinSesion"`. La base guarda solo la huella del token (SHA-256); un enlace usado, vencido o inventado no cambia
 *   nada y responde lo mismo.
 *
 * **Cuántos correos:** a lo sumo `PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION` por suscripción en 24 horas, contados en la base: quien conoce el
 * correo y el sitio de otra persona no le llena la casilla desde muchas direcciones. Los pedidos de más quedan anotados, sin correo.
 */

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "correo" | "reloj">;

/**
 * Los límites de las dos rutas cuando no hay una dirección de confianza (sin `PROXIES_DE_CONFIANZA`, D54): con una sola clave para todos, el
 * límite por dirección dejaría a cualquiera poner el botón en 429 para todo el mundo. Entonces el pedido se cuenta por su par de correo y
 * sitio, y el enlace por la huella de su token, cada uno con un tope para todos, alto, como respaldo contra una ráfaga (ronda 1 de la 21b).
 * Con una dirección de verdad valen los límites por dirección de cada ruta.
 */
export const LIMITE_POR_PAR = { tope: 5, ventanaMs: 3_600_000 } as const;
export const TOPE_DE_TODOS_LOS_PEDIDOS = { tope: 300, ventanaMs: 3_600_000 } as const;
export const LIMITE_POR_ENLACE = { tope: 10, ventanaMs: 60_000 } as const;
export const TOPE_DE_TODOS_LOS_ENLACES = { tope: 600, ventanaMs: 60_000 } as const;

/** Cuánto vale el enlace de confirmación (sección 14, D55). */
export const DURACION_DEL_ENLACE_MS = 24 * 60 * 60 * 1000;

/** Cuántos pedidos con correo admite una suscripción en `VENTANA_DE_LOS_PEDIDOS_MS`. */
export const PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION = 3;
const VENTANA_DE_LOS_PEDIDOS_MS = 24 * 60 * 60 * 1000;

/** El token del enlace: 32 bytes al azar en base64url, 43 caracteres. */
const BYTES_DEL_TOKEN = 32;
const FORMA_DEL_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** El código del trámite: 8 caracteres de un alfabeto sin letras que se confundan (sin I, O, 0 ni 1), 40 bits al azar. */
const ALFABETO_DEL_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LARGO_DEL_CODIGO = 8;

/** Las veces que se prueba otro código si el sorteado ya estaba (40 bits: no pasa, pero la columna es única). */
const INTENTOS_DEL_CODIGO = 3;

export function nuevoToken(): string {
  return randomBytes(BYTES_DEL_TOKEN).toString("base64url");
}

/** La huella que se guarda en lugar del token. */
export function huellaDe(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function nuevoCodigoDeTramite(): string {
  const bytes = randomBytes(5);
  let bits = 0n;
  for (const byte of bytes) bits = (bits << 8n) | BigInt(byte);
  let codigo = "";
  for (let lugar = LARGO_DEL_CODIGO - 1; lugar >= 0; lugar -= 1) codigo += ALFABETO_DEL_CODIGO[Number((bits >> BigInt(lugar * 5)) & 31n)];
  return codigo;
}

/** La dirección del enlace de confirmación, en el CMS: `serverURL` y `/api/cobros/arrepentimiento/<token>`. */
export function enlaceDeConfirmacion(payload: Pick<Payload, "config">, token: string): string {
  return new URL(`/api/cobros/arrepentimiento/${token}`, payload.config.serverURL).href;
}

/** Un texto para comparar: recortado, en minúsculas y con un solo espacio entre palabras. */
function comparable(texto: string): string {
  return texto.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Lo que queda de una dirección para comparar: sin el esquema, el camino, el puerto, la barra final ni `www.`. */
function servidorDe(texto: string): string {
  const sinEsquema = comparable(texto).replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  const servidor = sinEsquema.split(/[/?#]/, 1)[0] ?? "";
  return servidor.replace(/:\d+$/, "").replace(/\.$/, "").replace(/^www\./, "");
}

/**
 * La clave del par de un pedido para el límite sin dirección de confianza: el SHA-256 del correo recortado y en minúsculas y del sitio como
 * se compara. Escrito con otras mayúsculas o espacios, es el mismo par. No guarda ni muestra el correo.
 */
export function claveDelPar(pedido: { correo: string; sitio: string }): string {
  return createHash("sha256").update(`${pedido.correo.trim().toLowerCase()}\n${comparable(pedido.sitio)}`, "utf8").digest("hex");
}

/** Si lo que se escribió como sitio es el nombre del cliente, su slug o su dirección. */
export function sitioCoincide(escrito: string, clienta: Pick<Clienta, "nombre" | "slug" | "dominio">): boolean {
  const dicho = comparable(escrito);
  if (dicho === "") return false;
  if (dicho === comparable(clienta.nombre) || dicho === comparable(clienta.slug)) return true;
  const dominio = clienta.dominio?.trim() ?? "";
  return dominio !== "" && servidorDe(escrito) === servidorDe(dominio);
}

/**
 * La suscripción viva cuyo `correoDelPagador` es ese correo y cuyo sitio es el que se escribió, con su cliente, o `null`. El correo se compara
 * recortado y en minúsculas de los dos lados: la colección lo guarda así, y uno escrito de otra forma directo en la base coincide igual.
 */
async function suscripcionQueCoincide(req: PayloadRequest, correo: string, sitio: string): Promise<{ s: Suscripcion; clienta: Clienta } | null> {
  const { rows } = await req.payload.db.drizzle.execute(
    sql`SELECT "id" FROM "suscripciones" WHERE lower(btrim("correo_del_pagador")) = ${correo} ORDER BY "id"`,
  );
  const ids = rows.map((fila) => Number(fila["id"]));
  if (ids.length === 0) return null;
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ id: { in: ids } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  for (const s of docs) {
    const clienta = await req.payload.findByID({ collection: "clientas", id: idDeRelacion(s.clienta)!, depth: 0, overrideAccess: true, req });
    if (sitioCoincide(sitio, clienta)) return { s, clienta };
  }
  return null;
}

/** Cuántos pedidos de esa suscripción llegaron en la ventana, por `pedidoEn`, que escribe solo el sistema con el reloj de los cobros. */
async function pedidosRecientes(req: PayloadRequest, suscripcionId: number, ahora: Date): Promise<number> {
  const { totalDocs } = await req.payload.count({
    collection: "pedidos-de-arrepentimiento",
    where: {
      and: [
        { suscripcion: { equals: suscripcionId } },
        { pedidoEn: { greater_than: new Date(ahora.getTime() - VENTANA_DE_LOS_PEDIDOS_MS).toISOString() } },
      ],
    },
    overrideAccess: true,
    req,
  });
  return totalDocs;
}

type DatosDelPedido = Omit<PedidoDeArrepentimiento, "id" | "codigo" | "pedidoEn" | "createdAt" | "updatedAt">;

/**
 * Guarda el pedido con un código de trámite nuevo; si el código ya estaba (la columna es única), prueba otro. Dentro de una transacción
 * (bajo el candado de la suscripción) prueba una sola vez: un error de una operación anidada cierra la transacción de quien llama.
 */
async function guardarPedido(req: PayloadRequest, datos: DatosDelPedido, ahora: Date): Promise<PedidoDeArrepentimiento> {
  const intentos = req.transactionID === undefined ? INTENTOS_DEL_CODIGO : 1;
  for (let intento = 1; ; intento += 1) {
    try {
      return await req.payload.create({
        collection: "pedidos-de-arrepentimiento",
        data: { ...datos, pedidoEn: ahora.toISOString(), codigo: nuevoCodigoDeTramite() },
        depth: 0,
        overrideAccess: true,
        req,
      });
    } catch (error) {
      if (intento >= intentos) throw error;
    }
  }
}

/** La petición del sistema, fuera de toda transacción: `avisar` no corre dentro de una. */
async function peticionDelArrepentimiento(payload: Payload): Promise<PayloadRequest> {
  return createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
}

/**
 * Pide el arrepentimiento sin sesión (ver arriba). Devuelve siempre `{ mensaje }` con el mismo texto. Lanza solo si falla la base o el
 * correo no se puede armar (sin `URL_DEL_SITIO_DE_AXS`): la ruta lo corre después de responder, así nada de eso cambia la respuesta.
 */
export async function pedirArrepentimientoSinSesion(
  payload: Payload,
  pedido: { correo: string; sitio: string },
  deps: Dependencias,
): Promise<{ mensaje: string }> {
  const respuesta = { mensaje: MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO };
  const req = await peticionDelArrepentimiento(payload);
  const ahora = deps.reloj.ahora();
  const comoLlego = { correo: pedido.correo, sitio: pedido.sitio };

  const coincidencia = await suscripcionQueCoincide(req, pedido.correo.trim().toLowerCase(), pedido.sitio);
  const dias = await diasDeCobros(req);
  if (coincidencia === null || yaNoSePuedeArrepentir(coincidencia.s, ahora, dias)) {
    await guardarPedido(req, comoLlego, ahora);
    return respuesta;
  }

  const { s, clienta } = coincidencia;
  const datos = { ...comoLlego, suscripcion: s.id };
  const plazo = await plazoDelArrepentimiento(req, s, dias, ahora);
  const token = plazo.vale ? nuevoToken() : null;
  const venceEn = new Date(ahora.getTime() + DURACION_DEL_ENLACE_MS);

  // Contar y guardar bajo el candado de la suscripción: pedidos a la vez desde muchas direcciones no pasan el tope (ronda 1). El correo sale
  // después de soltarlo: `avisar` no corre dentro de una transacción.
  const guardado = await conCandado(payload, `arrepentimientoSinSesion:${s.id}`, async (r) => {
    if ((await pedidosRecientes(r, s.id, ahora)) >= PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION) {
      await guardarPedido(r, datos, ahora);
      return null;
    }
    return guardarPedido(r, token === null ? datos : { ...datos, huellaDelToken: huellaDe(token), venceEn: venceEn.toISOString() }, ahora);
  });
  if (guardado === null) {
    req.payload.logger.info("Un pedido de arrepentimiento sin sesión pasó el tope de la suscripción: queda anotado sin correo.");
    return respuesta;
  }

  const para = [s.correoDelPagador!.trim().toLowerCase()];
  const base = { objeto: `pedidoDeArrepentimiento:${guardado.id}`, momento: "pedido", para };
  if (!plazo.vale) {
    await avisar(
      req,
      {
        ...base,
        tipo: "arrepentimientoFueraDePlazo",
        valores: { ...valoresDeLaClienta(req, clienta), monto: textoDePesos(s.monto), fecha: textoDeFecha(ahora), codigo: guardado.codigo },
        detalle: plazo.motivo,
      },
      deps,
    );
    return respuesta;
  }

  await avisar(
    req,
    {
      ...base,
      tipo: "arrepentimientoPedido",
      valores: {
        ...valoresDeLaClienta(req, clienta),
        monto: textoDePesos(plazo.monto),
        fecha: textoDeFecha(venceEn),
        // Con el plazo abierto siempre hay token: se sorteó arriba.
        enlace: enlaceDeConfirmacion(payload, token!),
        codigo: guardado.codigo,
      },
    },
    deps,
  );
  return respuesta;
}

/**
 * El pedido de ese token si su enlace todavía sirve (no se usó, no venció y tiene una suscripción), o `null`. Un token sin la forma de uno
 * no llega a la base. Solo lee: lo usa también la página que muestra el botón para confirmar.
 */
export async function pedidoVigente(payload: Payload, token: string, ahora: Date): Promise<PedidoDeArrepentimiento | null> {
  if (!FORMA_DEL_TOKEN.test(token)) return null;
  const { docs } = await payload.find({
    collection: "pedidos-de-arrepentimiento",
    where: { huellaDelToken: { equals: huellaDe(token) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const pedido = docs[0];
  if (pedido === undefined || pedido.usadoEn != null || pedido.venceEn == null || idDeRelacion(pedido.suscripcion) === undefined) return null;
  return ahora.getTime() < new Date(pedido.venceEn).getTime() ? pedido : null;
}

/** Marca el pedido usado, una vez: bajo su candado se relee y, si otra confirmación ya lo marcó, no se escribe de nuevo. */
async function marcarUsado(payload: Payload, pedidoId: number, ahora: Date): Promise<void> {
  await conCandado(payload, `pedidoDeArrepentimiento:${pedidoId}`, async (r) => {
    const guardado = await r.payload.findByID({ collection: "pedidos-de-arrepentimiento", id: pedidoId, depth: 0, overrideAccess: true, req: r });
    if (guardado.usadoEn != null) return;
    await r.payload.update({ collection: "pedidos-de-arrepentimiento", id: pedidoId, data: { usadoEn: ahora.toISOString() }, depth: 0, overrideAccess: true, req: r });
  });
}

export type ResultadoDeLaConfirmacion =
  | { estado: "hecho" }
  /** Usado, vencido o inventado: los tres igual. */
  | { estado: "noSirve" }
  /** El enlace servía pero la suscripción ya no se puede arrepentir (terminó, o pasó el plazo): el mensaje del servicio. */
  | { estado: "rechazado"; mensaje: string };

/**
 * Confirma el arrepentimiento con el token del enlace (ver arriba): un solo uso y 24 horas. Llama `arrepentirse(..., "sinSesion")`, que
 * vuelve a comprobar todo bajo el candado de la suscripción: dos confirmaciones a la vez arrepienten una sola vez. Un rechazo del servicio
 * gasta el enlace (ya no tiene uso); un corte de Mercado Pago o de la base no lo gasta y sube, así se puede volver a probar.
 */
export async function confirmarArrepentimiento(payload: Payload, token: string, deps: Dependencias): Promise<ResultadoDeLaConfirmacion> {
  const pedido = await pedidoVigente(payload, token, deps.reloj.ahora());
  if (pedido === null) return { estado: "noSirve" };
  try {
    await arrepentirse(payload, idDeRelacion(pedido.suscripcion)!, deps, "sinSesion");
  } catch (error) {
    if (!esReglaIncumplida(error)) throw error;
    await marcarUsado(payload, pedido.id, deps.reloj.ahora());
    return { estado: "rechazado", mensaje: error.message };
  }
  await marcarUsado(payload, pedido.id, deps.reloj.ahora());
  return { estado: "hecho" };
}
