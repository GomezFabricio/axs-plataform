import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import type { Alta, Clienta, Suscripcion } from "../../payload-types";
import { MOTIVOS_PARA_NO_VENCER } from "../../collections/Altas";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import type { DependenciasDeCobros } from "../../cobros/puertos";
import { borrarElContenidoDelCliente, borrarLosArchivosYCerrarLaRevision, dejarLaRevisionDeLosArchivos } from "../../cobros/servicios/borrarContenido";
import type { ArchivoDelDisco } from "../../cobros/servicios/borrarContenido";
import { conCandado, tomarOtroCandado } from "../../cobros/servicios/candado";
import { MENSAJE_DEL_DESCARTE, MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA, descartarSuscripcionPendiente } from "../../cobros/servicios/iniciarSuscripcion";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { PermisoDenegado, esReglaIncumplida } from "../../permisos/errores";
import { puede } from "../../permisos/motor";
import { idDeRelacion } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { QUIEN_EL_SISTEMA, anotarEnElHistorial, cambiarEstado, quienDelPanel } from "../dominio/transiciones";
import { MENSAJE_DE_UN_DESCARTE_SIN_PODER_BORRAR } from "../textos";
import { entregarAccesos } from "./entregarAccesos";

/**
 * Vencer un alta (diseño del alta con vista previa, sección 13; D38, D48, D49, D50, D59, D64, D72): la limpieza de una vista previa que
 * nadie pagó, y «Descartar» del panel de Axs, que es la misma función sin mirar el vencimiento, el origen ni lo que Axs tocó.
 *
 * **Borra datos, y es irreversible.** Por eso todo lo que decide se decide **dentro del candado del alta y leyendo de nuevo**, y lo único
 * que se borra es lo del cliente de esa alta (el sitio con sus versiones, los productos y los archivos de ese cliente, y su fila o sus
 * datos), nunca lo de otro cliente ni lo de uno que ya pagó. Va en tres pasos (D64): **nada del 5 que abra su transacción o llame a
 * Mercado Pago corre dentro del candado del alta**, y nunca se anidan dos `conCandado` (cada uno ocupa una conexión del pool).
 *
 * 1. **Con el candado del alta** (y, después de él, el de `alta:<cliente>`, el de `iniciarSuscripcion` y «Borrar el contenido» del 5: el orden
 *    de D49, alta, cliente, suscripción, así la limpieza no se cruza con lo que Axs haga sobre ese cliente). Relee el alta y mira si corresponde (sigue sin pagar, `sola`, con `venceEl` pasado). Mira si Axs tocó
 *    al cliente (`tocadaPorAxs`: una suscripción que no es la del alta, una persona, un sitio publicado alguna vez). Sin suscripción
 *    viva, borra y vence **en esa misma transacción**. Con una, escribe `venciendoDesde`, confirma y sigue: mientras está escrito, el
 *    alta responde como una vencida para sus rutas, así ningún «Pagar» nuevo se cruza.
 * 2. **Sin candado.** `descartarSuscripcionPendiente` (B3) del 5. Se niega con un cobro aprobado (`pagoEnCurso`) o con una transferencia
 *    informada sin rechazar (`transferenciaInformada`, D48): ahí no se borra nada.
 * 3. **Con el candado.** Relee todo otra vez (el pago pudo entrar entre el paso 1 y B3). Si B3 descartó, borra, anonimiza o borra al
 *    cliente y vence el alta; si se negó, quita `venciendoDesde` y anota por qué no la venció. Una corrida que murió entre pasos deja
 *    `venciendoDesde`: la siguiente retoma desde el paso 2, y una suscripción ya descartada cuenta como descartada.
 *
 * Los archivos del disco salen **después de confirmar** (M13 del 5); la lista queda antes en una revisión `contenidoParaBorrar`. Si el
 * pago entró y la suscripción está activa sin accesos, se entregan (no se borra nada, y la persona no se queda sin lo que pagó).
 */

/** Por qué la limpieza no venció un alta: el motivo que el alta guarda en `saltadaPorque`. */
export type MotivoParaNoVencer = (typeof MOTIVOS_PARA_NO_VENCER)[number];

/**
 * Qué pasó con el alta: `vencida` o `descartada` (ya no tiene cliente ni sitio), `salteada` con su motivo (no se tocó nada), o `vigente`:
 * no correspondía vencerla (todavía no pasó su `venceEl`, o es de Axs y no vence sola). Una que ya estaba vencida o descartada responde su
 * estado.
 */
export type ResultadoDeVencer = "vencida" | "descartada" | "vigente" | { salteada: MotivoParaNoVencer };

export interface OpcionesDeVencer {
  /**
   * Quién la descarta desde el panel: no mira `venceEl`, el origen ni «tocada por Axs», y termina en `descartada`. Con una suscripción o
   * una persona del cliente, además tiene que poder `clientas.borrar`: si no, lanza `PermisoDenegado` sin cambiar nada.
   */
  descartadaPor?: Persona;
}


const PORQUE_VENCIO = "La vista previa venció sin pagarse.";
const PORQUE_SE_DESCARTO = "Se descartó la vista previa.";
const PORQUE_NO_VENCIO: Readonly<Record<MotivoParaNoVencer, string>> = {
  pagoEnCurso: "La limpieza no la venció: hay un pago en curso.",
  transferenciaInformada: "La limpieza no la venció: hay una transferencia informada esperando la confirmación.",
  tocadaPorAxs: "La limpieza no la venció: Axs ya tocó este cliente.",
};
const NOMBRE_DE_UN_CLIENTE_VENCIDO = "Vista previa vencida";
const NOMBRE_DE_UN_CLIENTE_DESCARTADO = "Vista previa descartada";

/** Lo que se hace después de confirmar: los archivos del disco y, si el pago entró, los accesos. */
interface Despues {
  archivos: readonly ArchivoDelDisco[];
  revision: number | null;
  suscripcion: number | null;
  entregarLosAccesos: boolean;
}

type PasoUno = { tipo: "listo"; resultado: ResultadoDeVencer; despues?: Despues } | { tipo: "seguir"; suscripcionId: number };

/** Lo que B3 dijo de la suscripción: se descartó, o por qué no. */
type DelDescarte = "descartada" | Exclude<MotivoParaNoVencer, "tocadaPorAxs">;

/** Lo que se sabe del cliente de un alta, leído dentro de la transacción de quien decide. */
interface ContextoDelCliente {
  clienta: Clienta;
  suscripciones: Suscripcion[];
  /** Las suscripciones que armó el alta (la de ahora y las que se descartaron al cambiar de idea). */
  propias: Suscripcion[];
  /** Las que no: una cortesía, algo que Axs creó desde «Cobros», algo que terminó por otro motivo. */
  ajenas: Suscripcion[];
  /** La suscripción del alta que sigue viva, o `null`. */
  viva: Suscripcion | null;
  personas: number;
  publicado: boolean;
}

function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

async function leerElAlta(payload: Payload, altaId: number, req?: PayloadRequest): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true, ...(req === undefined ? {} : { req }) });
}

function estaTerminada(suscripcion: Pick<Suscripcion, "estado">): boolean {
  return (ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA as readonly string[]).includes(suscripcion.estado);
}

/**
 * ¿Vuelve a este alta? `pagar` arma la dirección de vuelta de toda suscripción que crea con la referencia del alta
 * (`<sitio de Axs>/alta/listo/<referencia>`) y `iniciarSuscripcion` la guarda: es lo único que `pagar` siempre escribe y que Axs, al crear
 * una suscripción desde «Cobros», no tiene por qué escribir. A diferencia del correo, no cambia entre un intento y otro. Se compara el
 * camino y no el origen, que puede cambiar con el entorno.
 */
function vuelveAEsteAlta(suscripcion: Pick<Suscripcion, "urlDeRetorno">, referencia: string): boolean {
  if (suscripcion.urlDeRetorno === null || suscripcion.urlDeRetorno === undefined) return false;
  try {
    return new URL(suscripcion.urlDeRetorno).pathname === `/alta/listo/${referencia}`;
  } catch {
    return false;
  }
}

/**
 * ¿La armó el alta? Solo lo que se puede **probar**, porque lo que no es del alta es de Axs y la limpieza no lo borra (D50). Una cortesía
 * nunca es del alta. Lo es la de ahora (`alta.suscripcion`). Y lo son las que `pagar` armó y todavía no guardó, o que se descartaron al
 * cambiar de idea, **solo si** el alta ya estaba `pagando` (`pagar` la pasa a `pagando` antes de `iniciarSuscripcion`; en `vistaPrevia`
 * toda suscripción del cliente la armó Axs, por ejemplo desde «Cobros») y la suscripción vuelve a este alta (`vuelveAEsteAlta`).
 */
function esDelAlta(suscripcion: Suscripcion, alta: Pick<Alta, "estado" | "referencia">, delAlta: number | undefined): boolean {
  if (suscripcion.medio === "cortesia") return false;
  if (delAlta !== undefined && suscripcion.id === delAlta) return true;
  if (alta.estado !== "pagando" || !vuelveAEsteAlta(suscripcion, alta.referencia)) return false;
  if (suscripcion.estado === "dadaDeBaja" && suscripcion.motivoDeBaja === "descartada") return true;
  return delAlta === undefined && !estaTerminada(suscripcion);
}

async function leerElContexto(req: PayloadRequest, alta: Alta, clientaId: number): Promise<ContextoDelCliente> {
  const clienta = await req.payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, req });
  const { docs: suscripciones } = await req.payload.find({
    collection: "suscripciones",
    where: { clienta: { equals: clientaId } },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const delAlta = idDeRelacion(alta.suscripcion);
  const propias = suscripciones.filter((suscripcion) => esDelAlta(suscripcion, alta, delAlta));
  const ajenas = suscripciones.filter((suscripcion) => !esDelAlta(suscripcion, alta, delAlta));
  const { totalDocs: personas } = await req.payload.db.count({ collection: "usuarios", where: { clientas: { in: [clientaId] } }, req });
  const { totalDocs: publicaciones } = await req.payload.countVersions({
    collection: "sitios",
    where: { and: [{ "version.clienta": { equals: clientaId } }, { "version._status": { equals: "published" } }] },
    overrideAccess: true,
    req,
  });
  return { clienta, suscripciones, propias, ajenas, viva: propias.find((suscripcion) => !estaTerminada(suscripcion)) ?? null, personas, publicado: publicaciones > 0 };
}

/**
 * Si el cliente no se puede tocar y por qué (D50). La limpieza sola no borra un cliente que Axs tocó: una suscripción que no armó el
 * alta, una persona, o un sitio que se publicó alguna vez. Un cliente que ya no está `enAlta` pagó (los accesos se entregaron): tampoco.
 * «Descartar» no mira lo que Axs tocó, pero tampoco anonimiza por encima de una persona o de una suscripción ajena: eso es «Borrar el
 * contenido» del 5, que cierra sus débitos como corresponde.
 */
function motivoParaNoBorrar(contexto: ContextoDelCliente, opciones: OpcionesDeVencer): MotivoParaNoVencer | null {
  if (contexto.clienta.enAlta !== true) return "tocadaPorAxs";
  const tocada = contexto.ajenas.length > 0 || contexto.personas > 0;
  if (opciones.descartadaPor === undefined) return tocada || contexto.publicado ? "tocadaPorAxs" : null;
  return contexto.propias.length > 0 && tocada ? "tocadaPorAxs" : null;
}

/**
 * «Descartar» borra al cliente con lo que tenga adentro (una cortesía, una suscripción, las personas): quien descarta un cliente con algo
 * de eso necesita `clientas.borrar`, como en cualquier otro lugar del panel (D53). Se juzga acá, bajo los candados y leyendo de nuevo, y no
 * antes: una persona o una suscripción que aparece entre la ficha y el clic cuenta. Lanza antes de escribir nada, así que la transacción
 * no deja ninguna marca. La limpieza sola no pasa por acá.
 */
function comprobarQuePuedeBorrar(contexto: ContextoDelCliente, opciones: OpcionesDeVencer): void {
  if (opciones.descartadaPor === undefined || puede(opciones.descartadaPor, "clientas.borrar")) return;
  if (contexto.suscripciones.length > 0 || contexto.personas > 0) throw new PermisoDenegado(MENSAJE_DE_UN_DESCARTE_SIN_PODER_BORRAR);
}

/** ¿Algún débito de esas suscripciones sigue vivo o cancelándose? Mientras sea así, un pago tardío puede abrir un reembolso. */
export function hayDebitosSinCancelar(suscripciones: readonly Pick<Suscripcion, "debitos">[]): boolean {
  return suscripciones.some((suscripcion) => (suscripcion.debitos ?? []).some((debito) => debito.estado !== "cancelado"));
}

/** Anota que la limpieza no la venció, una sola vez por motivo, y quita la marca de que la estaba venciendo. No toca nada más. */
async function anotarElSalto(req: PayloadRequest, alta: Alta, motivo: MotivoParaNoVencer, ahora: Date): Promise<{ salteada: MotivoParaNoVencer }> {
  const marcada = alta.venciendoDesde !== null && alta.venciendoDesde !== undefined;
  if (alta.saltadaPorque === motivo && !marcada) return { salteada: motivo };
  const nueva = alta.saltadaPorque === motivo ? [] : [anotarEnElHistorial(alta, PORQUE_NO_VENCIO[motivo], QUIEN_EL_SISTEMA, ahora)];
  await req.payload.update({
    collection: "altas",
    id: alta.id,
    data: { saltadaPorque: motivo, venciendoDesde: null, ...(nueva.length === 0 ? {} : { historial: [...(alta.historial ?? []), ...nueva] }) },
    depth: 0,
    overrideAccess: true,
    req,
  });
  return { salteada: motivo };
}

/** Quita `venciendoDesde` (la limpieza no sigue) sin decir nada más. */
async function soltarLaMarca(req: PayloadRequest, alta: Alta): Promise<void> {
  if (alta.venciendoDesde === null || alta.venciendoDesde === undefined) return;
  await req.payload.update({ collection: "altas", id: alta.id, data: { venciendoDesde: null }, depth: 0, overrideAccess: true, req });
}

/**
 * Borra lo del cliente y vence (o descarta) el alta, dentro de la transacción de `req`. Primero el alta (suelta el sitio y, si se borra, el
 * cliente), después el contenido (el sitio con sus versiones, los productos y los archivos de **ese** cliente), y por último el cliente:
 * con una suscripción del alta se anonimiza (la suscripción no se borra nunca y necesita su cliente; la dirección queda libre), sin
 * ninguna se borra con sus hooks, que se niegan ante un cobro, un débito vivo o sucesos sin entregar.
 */
async function borrarYTerminar(
  req: PayloadRequest,
  alta: Alta,
  contexto: ContextoDelCliente,
  destino: "vencida" | "descartada",
  quien: string,
  ahora: Date,
): Promise<Despues> {
  const clientaId = contexto.clienta.id;
  const anonimiza = contexto.propias.length > 0;
  const cambio = cambiarEstado(alta, destino, destino === "vencida" ? PORQUE_VENCIO : PORQUE_SE_DESCARTO, quien, ahora);
  // El correo queda mientras algún débito siga cancelando: un pago tardío abre un reembolso y Axs necesita a quién devolverle (D59).
  const conservaElCorreo = hayDebitosSinCancelar(contexto.suscripciones);
  await req.payload.update({
    collection: "altas",
    id: alta.id,
    data: {
      estado: cambio.estado,
      historial: [...(alta.historial ?? []), cambio.entradaDelHistorial],
      nombre: null,
      marca: null,
      colores: [],
      whatsapp: null,
      huellaDeLaDireccion: null,
      ...(conservaElCorreo ? {} : { correo: null }),
      sitio: null,
      ...(anonimiza ? {} : { clienta: null }),
      venciendoDesde: null,
      saltadaPorque: null,
    },
    depth: 0,
    overrideAccess: true,
    req,
  });

  const archivos = await borrarElContenidoDelCliente(req, clientaId);
  if (anonimiza) {
    await req.payload.update({
      collection: "clientas",
      id: clientaId,
      data: {
        nombre: destino === "vencida" ? NOMBRE_DE_UN_CLIENTE_VENCIDO : NOMBRE_DE_UN_CLIENTE_DESCARTADO,
        slug: `${destino === "vencida" ? "vencida" : "descartada"}-${alta.referencia}`,
        dominio: null,
        estaActiva: false,
        anonimizadaEn: ahora.toISOString(),
      },
      depth: 0,
      overrideAccess: true,
      req,
    });
  } else {
    await req.payload.delete({ collection: "clientas", id: clientaId, overrideAccess: true, req });
  }
  const suscripcion = contexto.propias.at(-1)?.id ?? null;
  const revision = await dejarLaRevisionDeLosArchivos(req, archivos, { clienta: anonimiza ? clientaId : null, suscripcion });
  return { archivos, revision, suscripcion, entregarLosAccesos: false };
}

/** Si la suscripción está paga y sin accesos: lo que B3 vio (un cobro aprobado) o lo que se ve en la fila (no es `pendiente`). */
function estaPaga(suscripcion: Suscripcion): boolean {
  if (estaTerminada(suscripcion)) return false;
  return suscripcion.estado !== "pendiente" || (suscripcion.pagadoHasta !== null && suscripcion.pagadoHasta !== undefined);
}

/** El paso 1 (ver arriba), dentro del candado del alta. */
async function decidirYEmpezar(req: PayloadRequest, altaId: number, ahora: Date, opciones: OpcionesDeVencer): Promise<PasoUno> {
  const alta = await leerElAlta(req.payload, altaId, req);
  if (alta.plan !== "generico") throw new Error("Solo se vence un alta del plan genérico.");
  if (alta.estado === "vencida" || alta.estado === "descartada") return { tipo: "listo", resultado: alta.estado };
  // Pagada: el pago ya entró y no se vence nada (una `pagada` no vuelve atrás).
  if (alta.estado === "pagada") return { tipo: "listo", resultado: { salteada: "pagoEnCurso" } };
  if (alta.estado !== "vistaPrevia" && alta.estado !== "pagando") throw new Error(`Un alta en «${alta.estado}» no se vence.`);

  // Una corrida anterior ya decidió y dejó la marca: se retoma, sin volver a mirar el plazo (en el medio nadie pudo cambiarlo, la marca
  // cierra las rutas de la clave). Lo demás se vuelve a juzgar igual.
  const retomando = alta.venciendoDesde !== null && alta.venciendoDesde !== undefined;
  if (!retomando && opciones.descartadaPor === undefined) {
    const venceEl = alta.venceEl === null || alta.venceEl === undefined ? null : new Date(alta.venceEl).getTime();
    if (alta.origen !== "sola" || venceEl === null || venceEl > ahora.getTime()) return { tipo: "listo", resultado: "vigente" };
  }

  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) throw new Error("El alta no tiene cliente.");
  // El candado del cliente, después del del alta y antes de los de sus suscripciones (D49): así la limpieza no se cruza con un
  // `iniciarSuscripcion` ni con «Borrar el contenido» de Axs sobre el mismo cliente. Se toma antes de leer, para juzgar lo que va a borrar.
  await tomarOtroCandado(req, `alta:${clientaId}`);
  const contexto = await leerElContexto(req, alta, clientaId);
  comprobarQuePuedeBorrar(contexto, opciones);
  const motivo = motivoParaNoBorrar(contexto, opciones);
  if (motivo !== null) return { tipo: "listo", resultado: await anotarElSalto(req, alta, motivo, ahora) };

  const destino = opciones.descartadaPor !== undefined || alta.origen === "axs" ? "descartada" : "vencida";
  const quien = opciones.descartadaPor === undefined ? QUIEN_EL_SISTEMA : quienDelPanel(opciones.descartadaPor);
  if (contexto.viva === null) return { tipo: "listo", resultado: destino, despues: await borrarYTerminar(req, alta, contexto, destino, quien, ahora) };

  // Ya está paga (el pago entró y el oyente todavía no la pasó a `pagada`): no se borra nada y se entregan los accesos.
  if (estaPaga(contexto.viva)) {
    await soltarLaMarca(req, alta);
    return { tipo: "listo", resultado: { salteada: "pagoEnCurso" }, despues: { archivos: [], revision: null, suscripcion: contexto.viva.id, entregarLosAccesos: true } };
  }
  if (!retomando) {
    await req.payload.update({ collection: "altas", id: alta.id, data: { venciendoDesde: ahora.toISOString() }, depth: 0, overrideAccess: true, req });
  }
  return { tipo: "seguir", suscripcionId: contexto.viva.id };
}

/** El paso 2: B3 sin ningún candado, como sistema. Lo que no es un rechazo de sus reglas sube, y la marca queda para la corrida siguiente. */
async function descartarLaSuscripcion(payload: Payload, suscripcionId: number, deps: DependenciasDeCobros): Promise<DelDescarte> {
  const sistema = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  try {
    await descartarSuscripcionPendiente(sistema, suscripcionId, deps);
    return "descartada";
  } catch (error: unknown) {
    if (!esReglaIncumplida(error)) throw error;
    if (error.message === MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA) return "transferenciaInformada";
    if (error.message !== MENSAJE_DEL_DESCARTE) throw error;
    // Otra corrida pudo descartarla justo antes: una suscripción ya descartada cuenta como descartada.
    const guardada = await payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true });
    return guardada.estado === "dadaDeBaja" && guardada.motivoDeBaja === "descartada" ? "descartada" : "pagoEnCurso";
  }
}

/** El paso 3 (ver arriba), dentro del candado del alta: relee todo y borra, o deshace la marca. */
async function terminar(
  req: PayloadRequest,
  altaId: number,
  suscripcionId: number,
  ahora: Date,
  opciones: OpcionesDeVencer,
  delDescarte: DelDescarte,
): Promise<PasoUno> {
  const alta = await leerElAlta(req.payload, altaId, req);
  if (alta.estado === "vencida" || alta.estado === "descartada") return { tipo: "listo", resultado: alta.estado };
  // El pago entró y el alta ya pasó a `pagada`: lo único que queda es quitar la marca.
  if (alta.estado !== "vistaPrevia" && alta.estado !== "pagando") {
    await soltarLaMarca(req, alta);
    return { tipo: "listo", resultado: { salteada: "pagoEnCurso" } };
  }

  if (delDescarte !== "descartada") {
    const resultado = await anotarElSalto(req, alta, delDescarte, ahora);
    // Un cobro aprobado con la suscripción ya activa y sin accesos: se entregan, afuera de este candado. Solo si está paga: B3 se niega
    // también ante una suscripción que terminó por otro motivo, y `entregarAccesos` no mira el pago.
    const guardada = delDescarte === "pagoEnCurso" ? await req.payload.findByID({ collection: "suscripciones", id: suscripcionId, depth: 0, overrideAccess: true, req }) : null;
    const entregarLosAccesos = guardada !== null && estaPaga(guardada);
    return { tipo: "listo", resultado, despues: { archivos: [], revision: null, suscripcion: null, entregarLosAccesos } };
  }

  const clientaId = idDeRelacion(alta.clienta);
  if (clientaId === undefined) throw new Error("El alta no tiene cliente.");
  // Se vuelve a mirar todo: en el medio Axs pudo tocar al cliente, o aparecer una suscripción que no se descartó.
  await tomarOtroCandado(req, `alta:${clientaId}`);
  const contexto = await leerElContexto(req, alta, clientaId);
  const motivo = motivoParaNoBorrar(contexto, opciones);
  if (motivo !== null) return { tipo: "listo", resultado: await anotarElSalto(req, alta, motivo, ahora) };
  if (contexto.viva !== null) return { tipo: "listo", resultado: await anotarElSalto(req, alta, "pagoEnCurso", ahora) };

  const destino = opciones.descartadaPor !== undefined || alta.origen === "axs" ? "descartada" : "vencida";
  const quien = opciones.descartadaPor === undefined ? QUIEN_EL_SISTEMA : quienDelPanel(opciones.descartadaPor);
  return { tipo: "listo", resultado: destino, despues: await borrarYTerminar(req, alta, contexto, destino, quien, ahora) };
}

/**
 * Vence o descarta un alta (ver arriba). `ahora` es el instante de la corrida; `deps` lleva el proveedor de B3, el correo de los accesos
 * y el reloj. Devuelve qué pasó con el alta, o lanza si algo falló: lo que se escribió quedó confirmado o deshecho (cada paso es una
 * transacción) y, si quedó `venciendoDesde`, la corrida siguiente la retoma.
 */
export async function vencerAlta(payload: Payload, altaId: number, deps: DependenciasDeCobros, ahora: Date, opciones: OpcionesDeVencer = {}): Promise<ResultadoDeVencer> {
  const { referencia } = await leerElAlta(payload, altaId);

  let paso = await conCandado(payload, referencia, (req) => decidirYEmpezar(req, altaId, ahora, opciones));
  if (paso.tipo === "seguir") {
    const suscripcionId = paso.suscripcionId;
    const delDescarte = await descartarLaSuscripcion(payload, suscripcionId, deps);
    paso = await conCandado(payload, referencia, (req) => terminar(req, altaId, suscripcionId, ahora, opciones, delDescarte));
  }
  if (paso.tipo === "seguir") throw new Error("El paso 3 de vencer un alta no puede seguir.");

  // Ya está confirmado: los archivos salen del disco (M13) y, si el pago entró, se entregan los accesos. Ninguno deshace nada.
  const { despues } = paso;
  if (despues !== undefined) {
    await borrarLosArchivosYCerrarLaRevision(payload, { archivos: despues.archivos, revision: despues.revision, suscripcion: despues.suscripcion }, deps);
    if (despues.entregarLosAccesos) {
      await entregarAccesos(payload, altaId, deps).catch((error: unknown) => {
        payload.logger.error({ error: nombreDelError(error) }, "No se pudieron entregar los accesos de un alta pagada que la limpieza no venció.");
      });
    }
  }
  return paso.resultado;
}
