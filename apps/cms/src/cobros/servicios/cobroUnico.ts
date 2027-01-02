import { CLAVES_DE_EXTRA } from "@axs/cms-client/claves";
import type { ClaveDeExtra } from "@axs/cms-client/claves";
import type { Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { datosDeTransferencia, diasDeCobros } from "../../globals/Parametros";
import { clientaDelEspacio } from "../../panel/filtroDelEspacio";
import type { Cobro, ListaDePrecios } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { nuevaReferencia, pesos } from "../dominio/dinero";
import type { Pesos } from "../dominio/dinero";
import { dependenciasDeCobros } from "../proveedor";
import type { DependenciasDeCobros, PedidoDeCobroUnico } from "../puertos";
import { TITULO_DEL_DISENO } from "../textos";
import { conCandado, tomarOtroCandado } from "./candado";
import { MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE, MENSAJE_SIN_TRANSFERENCIA, esUnaNegativa, exigirQuienAdministra, quienOpera } from "./iniciarSuscripcion";
import { listaVigente } from "./listaVigente";
import { situacionParaUnCobroUnico } from "./servicioDisponible";
import type { SituacionParaUnCobroUnico } from "./servicioDisponible";

/**
 * Los cobros únicos (diseño de suscripciones y cobros, secciones 8.2 y 8.4; D19, D20, D46, D56, D58): el diseño del plan a medida, sus
 * dos mitades por transferencia y los extras. No tienen período ni suscripción: la relación `suscripcion` del cobro queda vacía, así el
 * estado del pago de la suscripción y su descarte no los mezclan con los períodos.
 *
 * **Ningún monto llega de afuera** salvo el acordado de un extra «desde», que no puede ser menor que el de la lista: el diseño y los
 * extras de precio fijo salen de la lista vigente, y un monto pedido para ellos se rechaza.
 *
 * **Un link se pide en tres pasos, cada uno en su transacción** (D58), como un débito: se confirma el cobro `pendiente` con su
 * referencia; se llama al proveedor fuera de toda transacción con la clave `<referencia>-1` (DP5); se completa el cobro con el id y el
 * link. Pedir otro link es otro cobro, con otra referencia: el intento de un cobro único es siempre 1. Un corte, un 5xx, un 2xx que no
 * sirve, un 408, un 409 o un 429 dejan el cobro `pendiente` sin `idDelLink` y lo completa `completarLinkCortado` con la misma clave; un
 * 4xx que dice que no lo deja `anulado` (Mercado Pago no creó nada). En los dos casos el error sube.
 *
 * El correo de quien paga y la dirección de vuelta salen de la suscripción viva del cliente (D79): así un link cortado se vuelve a pedir
 * sin una persona delante. El link nunca lleva `notification_url` ni efectivo, y vence a las `horasDeUnLinkDePago` (D46, D56): lo arma
 * el adaptador con `vigenteDesde` y `venceEl`.
 */

export type ConceptoDeCobroUnico = "diseno" | "mitadDelDiseno" | "extra";

export interface PedidoDeCobroDeAxs {
  clientaId: number;
  concepto: ConceptoDeCobroUnico;
  extra?: ClaveDeExtra;
  /** Solo en un extra «desde»: el monto acordado, obligatorio y no menor que el de la lista. */
  monto?: Pesos;
  medio: "mercadoPago" | "transferencia";
}

export interface CobroUnicoCreado {
  cobroId: number;
  /** El link de Checkout Pro; no lo hay en una transferencia. */
  urlDePago?: string;
}

export interface DisenoPorTransferencia {
  primeraMitad: { cobroId: number; monto: number };
  segundaMitad: { cobroId: number; monto: number };
  datosDeTransferencia: string;
}

export const MENSAJE_DEL_MONTO_DE_LA_LISTA = "El monto de este cobro sale de la lista de precios.";
export const MENSAJE_DEL_MONTO_ACORDADO = "Este extra no tiene un precio fijo: falta el monto acordado.";
export const MENSAJE_SIN_DATOS_DEL_PAGADOR = "La suscripción de este cliente no tiene el correo de quien paga ni la dirección de vuelta.";
export const MENSAJE_SIN_CLIENTE_ELEGIDO = "Elegí un cliente para comprar una sección adicional.";
export const MENSAJE_SECCION_SIN_SERVICIO = "Una sección adicional se compra cuando el sitio ya tiene servicio.";
export const MENSAJE_DE_UN_CLIENTE_BORRADO = "El contenido de este cliente se borró: no se le cobra nada.";
export const MENSAJE_DE_UNA_CORTESIA = "Este cliente tiene una cortesía: no se le cobra el diseño ni un extra.";
export const MENSAJE_SIN_SUSCRIPCION_VIVA = "Este cliente no tiene una suscripción viva: no se le cobra el diseño ni un extra.";
export const MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA = "Hay una transferencia informada sin confirmar: confirmala o rechazala antes.";

/** Lo que se le dice a quien pide un cobro único para un cliente que no lo puede tener (ola final de la revisión de la rama). */
const RECHAZO_SEGUN_LA_SITUACION: Readonly<Record<Exclude<SituacionParaUnCobroUnico, "conServicio">, string>> = {
  borrado: MENSAJE_DE_UN_CLIENTE_BORRADO,
  cortesia: MENSAJE_DE_UNA_CORTESIA,
  sinServicio: MENSAJE_SIN_SUSCRIPCION_VIVA,
};

/**
 * Lanza si al cliente no se le puede pedir un cobro único: su contenido se borró, tiene una cortesía (cubre el diseño y no cobra extras) o no
 * tiene una suscripción viva (D40, D43: lo que se pagara después del fin se devuelve). Antes de crear nada.
 */
async function exigirQueSePuedaCobrar(req: PayloadRequest, clientaId: number, ahora: Date): Promise<void> {
  const situacion = await situacionParaUnCobroUnico(req, clientaId, ahora);
  if (situacion !== "conServicio") throw new ReglaIncumplida(RECHAZO_SEGUN_LA_SITUACION[situacion]);
}

/** El monto de un extra «desde» no puede ser menor que el de la lista. */
export function mensajeDelMontoMinimo(minimo: number): string {
  return `El monto de este extra no puede ser menor que ${minimo} pesos.`;
}

/** Pedir otro link es otro cobro: la clave de idempotencia de un cobro único es siempre `<referencia>-1` (DP5, D58). */
const INTENTO_DE_UN_COBRO_UNICO = 1;
const MS_DE_UNA_HORA = 3_600_000;

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

function esUnExtra(valor: unknown): valor is ClaveDeExtra {
  return typeof valor === "string" && (CLAVES_DE_EXTRA as readonly string[]).includes(valor);
}

/** Lo que el link ofrece y lo que lee quien paga, de la lista: el diseño, hasta `aMedida.cuotasDelDiseno` cuotas; un extra, una. */
function tituloYCuotasDe(lista: ListaDePrecios, concepto: ConceptoDeCobroUnico, extra: ClaveDeExtra | null): { titulo: string; cuotasMaximas: number } {
  if (concepto !== "extra") return { titulo: TITULO_DEL_DISENO, cuotasMaximas: lista.aMedida.cuotasDelDiseno };
  if (extra === null) throw new RangeError("Un cobro de un extra necesita la clave del extra.");
  return { titulo: lista.extras[extra].nombre, cuotasMaximas: 1 };
}

/**
 * El monto del diseño o de un extra, de la lista. Un extra «desde» toma el monto acordado (obligatorio, no menor que el de la lista);
 * el diseño y un extra de precio fijo rechazan un monto pedido: nunca toman uno de afuera.
 */
function montoDe(lista: ListaDePrecios, concepto: "diseno" | "extra", extra: ClaveDeExtra | null, montoPedido: number | undefined): Pesos {
  if (concepto === "diseno") {
    if (montoPedido !== undefined) throw new ReglaIncumplida(MENSAJE_DEL_MONTO_DE_LA_LISTA);
    return pesos(lista.aMedida.diseno);
  }
  if (extra === null) throw new RangeError("Un cobro de un extra necesita la clave del extra.");
  const deLaLista = lista.extras[extra];
  if (deLaLista.desde !== true) {
    if (montoPedido !== undefined) throw new ReglaIncumplida(MENSAJE_DEL_MONTO_DE_LA_LISTA);
    return pesos(deLaLista.monto);
  }
  if (montoPedido === undefined) throw new ReglaIncumplida(MENSAJE_DEL_MONTO_ACORDADO);
  const monto = pesos(montoPedido);
  if (monto < deLaLista.monto) throw new ReglaIncumplida(mensajeDelMontoMinimo(deLaLista.monto));
  return monto;
}

/** El correo de quien paga y la dirección de vuelta, de la suscripción viva del cliente (D79). Sin ellos no se pide un link. */
async function pagadorDe(req: PayloadRequest, clientaId: number): Promise<{ correoDelPagador: string; urlDeRetorno: string }> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    select: { correoDelPagador: true, urlDeRetorno: true },
    overrideAccess: true,
    req,
  });
  const correoDelPagador = docs[0]?.correoDelPagador?.trim() ?? "";
  const urlDeRetorno = docs[0]?.urlDeRetorno?.trim() ?? "";
  if (correoDelPagador === "" || urlDeRetorno === "") throw new ReglaIncumplida(MENSAJE_SIN_DATOS_DEL_PAGADOR);
  return { correoDelPagador, urlDeRetorno };
}

async function leerCobro(req: PayloadRequest, id: number): Promise<Cobro> {
  return req.payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true, req });
}

/** Cuándo se pidió el cobro: la primera entrada de su historial, que escribe quien lo crea con el reloj de cobros. */
function pedidoEn(cobro: Cobro): Date {
  const primera = cobro.historial?.[0]?.en;
  if (!primera) throw new RangeError("El cobro no tiene la entrada de cuando se pidió.");
  return new Date(primera);
}

/**
 * Lo que se le pide al proveedor para el link de ese cobro. Todo sale de lo guardado: el monto y el plazo del cobro, el título y las
 * cuotas de la lista que regía cuando se pidió (una lista que ya empezó no cambia), y el pagador de la suscripción. Así un reintento
 * manda el mismo cuerpo con la misma clave.
 */
async function pedidoDelLink(req: PayloadRequest, cobro: Cobro): Promise<PedidoDeCobroUnico> {
  if (!cobro.venceEl) throw new RangeError("Un link de pago necesita su plazo.");
  if (cobro.concepto === "periodo") throw new RangeError("Un período no se cobra con un link único.");
  const desde = pedidoEn(cobro);
  return {
    referencia: cobro.referencia,
    ...tituloYCuotasDe(await listaVigente(req, desde), cobro.concepto, cobro.extra ?? null),
    monto: pesos(cobro.monto),
    vigenteDesde: desde,
    venceEl: new Date(cobro.venceEl),
    ...(await pagadorDe(req, idDeRelacion(cobro.clienta)!)),
  };
}

/**
 * Pide el link del cobro, o lo completa si se había cortado (D58). Bajo el candado del cobro decide: si ya tiene su link no llama a
 * nadie; si sigue `pendiente` sin link, arma el pedido con lo guardado. Llama al proveedor fuera de toda transacción con la clave
 * `<referencia>-1` y, al volver, escribe el id y el link. Un 4xx que dice que no deja el cobro `anulado`. Devuelve el link solo de un
 * cobro que todavía se puede pagar; si mientras tanto dejó de estar pendiente, `Ese pedido de pago ya no vale: pedilo de nuevo.`.
 */
async function pedirLink(payload: Payload, cobroId: number, deps: Dependencias): Promise<CobroUnicoCreado | null> {
  const { referencia } = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true, select: { referencia: true } });

  const preparado = await conCandado(payload, referencia, async (r): Promise<{ listo: CobroUnicoCreado | null } | { pedido: PedidoDeCobroUnico }> => {
    const cobro = await leerCobro(r, cobroId);
    if (cobro.medio !== "mercadoPago" || cobro.concepto === "periodo") return { listo: null };
    if (cobro.idDelLink) return { listo: cobro.estado === "pendiente" && cobro.urlDePago ? { cobroId, urlDePago: cobro.urlDePago } : null };
    if (cobro.estado !== "pendiente") return { listo: null };
    return { pedido: await pedidoDelLink(r, cobro) };
  });
  if ("listo" in preparado) return preparado.listo;

  let link;
  try {
    link = await deps.proveedor.crearCobroUnico(preparado.pedido, `${referencia}-${INTENTO_DE_UN_COBRO_UNICO}`);
  } catch (error: unknown) {
    if (esUnaNegativa(error)) await conCandado(payload, referencia, (r) => anularElQueNoSeCreo(r, cobroId, deps.reloj.ahora()));
    throw error;
  }

  const completo = await conCandado(payload, referencia, async (r) => {
    const cobro = await leerCobro(r, cobroId);
    if (cobro.idDelLink) {
      if (cobro.idDelLink !== link.id) throw new RangeError("Ese cobro ya tiene otro link.");
      return cobro;
    }
    // Se escribe aunque el cobro ya no esté pendiente: sin el id no se sabría qué link fue.
    return r.payload.update({
      collection: "cobros",
      id: cobroId,
      data: { idDelLink: link.id, urlDePago: link.urlDePago },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  });
  if (completo.estado !== "pendiente") throw new ReglaIncumplida(MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE);
  return { cobroId, urlDePago: completo.urlDePago ?? link.urlDePago };
}

/** Mercado Pago contestó un 4xx que dice que no: no creó nada (nota a D74). Si el cobro sigue pendiente sin link, queda `anulado`. */
async function anularElQueNoSeCreo(r: PayloadRequest, cobroId: number, ahora: Date): Promise<void> {
  const cobro = await leerCobro(r, cobroId);
  if (cobro.idDelLink || cobro.estado !== "pendiente") return;
  await r.payload.update({
    collection: "cobros",
    id: cobroId,
    data: { estado: "anulado", historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: "pendiente", a: "anulado", quien: "sistema" }] },
    depth: 0,
    overrideAccess: true,
    req: r,
  });
}

/**
 * Crea el cobro y, por Mercado Pago, pide su link. Sin comprobar quién opera: lo hacen `crearCobroUnico` y `comprarSeccionAdicional`.
 * El cobro se confirma antes de llamar al proveedor (D58).
 */
async function crearElCobro(
  req: PayloadRequest,
  pedido: PedidoDeCobroDeAxs & { concepto: "diseno" | "extra" },
  deps: Dependencias,
): Promise<CobroUnicoCreado> {
  if (pedido.medio !== "mercadoPago" && pedido.medio !== "transferencia") throw new RangeError("Un cobro único se paga por Mercado Pago o por transferencia.");
  if (pedido.concepto === "extra" ? !esUnExtra(pedido.extra) : pedido.extra !== undefined) {
    throw new RangeError("La clave del extra va solo, y siempre, en un cobro de un extra.");
  }
  const ahora = deps.reloj.ahora();
  await exigirQueSePuedaCobrar(req, pedido.clientaId, ahora);
  const extra = pedido.concepto === "extra" ? pedido.extra! : null;
  const monto = montoDe(await listaVigente(req, ahora), pedido.concepto, extra, pedido.monto);
  const quien = quienOpera(req);
  const datos = {
    clienta: pedido.clientaId,
    concepto: pedido.concepto,
    ...(extra === null ? {} : { extra }),
    monto,
    estado: "pendiente" as const,
    referencia: nuevaReferencia(),
    historial: [{ en: ahora.toISOString(), a: "pendiente" as const, quien }],
  };

  if (pedido.medio === "transferencia") {
    if ((await datosDeTransferencia(req)) === null) throw new ReglaIncumplida(MENSAJE_SIN_TRANSFERENCIA);
    const cobro = await conCandado(req.payload, datos.referencia, (r) =>
      r.payload.create({ collection: "cobros", data: { ...datos, medio: "transferencia" }, depth: 0, overrideAccess: true, req: r }),
    );
    return { cobroId: cobro.id };
  }

  // Antes de confirmar nada: sin el pagador no se puede pedir el link, y un cobro que nunca va a tener uno no sirve.
  await pagadorDe(req, pedido.clientaId);
  const { horasDeUnLinkDePago } = await diasDeCobros(req);
  const venceEl = new Date(ahora.getTime() + horasDeUnLinkDePago * MS_DE_UNA_HORA).toISOString();
  const crear = (r: PayloadRequest) =>
    r.payload.create({ collection: "cobros", data: { ...datos, medio: "mercadoPago", venceEl }, depth: 0, overrideAccess: true, req: r });
  // El diseño es uno por cliente (D89 ronda 1): bajo el candado del diseño de ese cliente, uno pendiente y dentro de su plazo se devuelve,
  // así un reintento o una segunda pestaña no le dejan al cliente dos links que pagar.
  const cobro =
    pedido.concepto === "diseno"
      ? await conCandado(req.payload, `diseno:${pedido.clientaId}`, async (r) => (await disenoPendiente(r, pedido.clientaId, ahora)) ?? (await crear(r)))
      : await conCandado(req.payload, datos.referencia, crear);
  const creado = await pedirLink(req.payload, cobro.id, deps);
  if (creado === null) throw new RangeError("El cobro recién creado no pidió su link.");
  return creado;
}

/**
 * Crea un cobro único para una clienta (secciones 8.2 y 8.4): el diseño (`aMedida.diseno`, con hasta `aMedida.cuotasDelDiseno` cuotas)
 * o un extra (una cuota; el monto de la lista, o el acordado si es «desde»). Opera quien tiene `cobros.administrar` o el actor de
 * sistema. Por Mercado Pago devuelve el link; por transferencia, solo el cobro (sin plazo: lo confirma Axs a mano). Las mitades del
 * diseño se cobran juntas con `cobrarElDisenoPorTransferencia`.
 */
export async function crearCobroUnico(
  req: PayloadRequest,
  pedido: PedidoDeCobroDeAxs,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<CobroUnicoCreado> {
  await exigirQuienAdministra(req);
  const { concepto } = pedido;
  if (concepto === "mitadDelDiseno") throw new RangeError("Las mitades del diseño se cobran juntas: cobrarElDisenoPorTransferencia.");
  return crearElCobro(req, { ...pedido, concepto }, deps);
}

/**
 * El diseño sin tarjeta de crédito (sección 8.2): dos cobros `mitadDelDiseno` por transferencia, la mitad al arrancar y la mitad antes
 * de publicar. Si el total es impar, la primera lleva el peso de más. Opera quien tiene `cobros.administrar` o el actor de sistema; sin
 * los datos de transferencia de Axs, `La transferencia no está disponible.`. Los dos se crean en la misma transacción.
 */
export async function cobrarElDisenoPorTransferencia(
  req: PayloadRequest,
  clientaId: number,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<DisenoPorTransferencia> {
  await exigirQuienAdministra(req);
  const datosDeAxs = await datosDeTransferencia(req);
  if (datosDeAxs === null) throw new ReglaIncumplida(MENSAJE_SIN_TRANSFERENCIA);
  const ahora = deps.reloj.ahora();
  await exigirQueSePuedaCobrar(req, clientaId, ahora);
  const monto = montoDe(await listaVigente(req, ahora), "diseno", null, undefined);
  const segunda = Math.floor(monto / 2);
  const primera = monto - segunda;
  const quien = quienOpera(req);
  const referencias = [nuevaReferencia(), nuevaReferencia()] as const;

  // Un par de mitades por cliente (ola final, M6), como el diseño por Mercado Pago: bajo el candado del diseño de ese cliente, un par que
  // todavía tiene una mitad pendiente se devuelve, así dos clics no le dejan dos pares que transferir.
  const [cobroDeLaPrimera, cobroDeLaSegunda] = await conCandado(req.payload, `diseno:${clientaId}`, async (r) => {
    const pendiente = await mitadesPendientes(r, clientaId);
    if (pendiente !== null) return pendiente;
    await tomarOtroCandado(r, referencias[0]);
    const crear = (referencia: string, montoDeLaMitad: number) =>
      r.payload.create({
        collection: "cobros",
        data: {
          clienta: clientaId,
          concepto: "mitadDelDiseno",
          monto: montoDeLaMitad,
          medio: "transferencia",
          estado: "pendiente",
          referencia,
          historial: [{ en: ahora.toISOString(), a: "pendiente", quien }],
        },
        depth: 0,
        overrideAccess: true,
        req: r,
      });
    return [await crear(referencias[0], primera), await crear(referencias[1], segunda)] as const;
  });
  return {
    primeraMitad: { cobroId: cobroDeLaPrimera.id, monto: cobroDeLaPrimera.monto },
    segundaMitad: { cobroId: cobroDeLaSegunda.id, monto: cobroDeLaSegunda.monto },
    datosDeTransferencia: datosDeAxs,
  };
}

/**
 * El último par de mitades del diseño del cliente si todavía tiene una pendiente, o nulo. Las dos mitades se crean juntas, bajo el candado
 * del diseño del cliente: las dos más nuevas son siempre un par.
 */
async function mitadesPendientes(r: PayloadRequest, clientaId: number): Promise<readonly [Cobro, Cobro] | null> {
  const { docs } = await r.payload.find({
    collection: "cobros",
    where: { and: [{ clienta: { equals: clientaId } }, { concepto: { equals: "mitadDelDiseno" } }] },
    sort: "-id",
    limit: 2,
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  const [segunda, primera] = docs;
  if (primera === undefined || segunda === undefined) return null;
  return primera.estado === "pendiente" || segunda.estado === "pendiente" ? ([primera, segunda] as const) : null;
}

/**
 * La clienta compra una sección adicional desde su panel (D19, sección 8.4): un cobro único por Mercado Pago del monto de la lista.
 * Opera una persona con `cobros.pagar`, para el cliente del espacio en que está (que ya se validó contra su alcance); en el espacio Axs no
 * hay a quién cobrarle. Al aprobarse, el cliente suma un lugar (`aplicarPagoGuardado.ts`).
 */
export async function comprarSeccionAdicional(
  req: PayloadRequest,
  deps: DependenciasDeCobros = dependenciasDeCobros(req.payload),
): Promise<CobroUnicoCreado> {
  await exigir(req, "cobros.pagar");
  const clientaId = await clientaDelEspacio({ req });
  if (clientaId === undefined) throw new PermisoDenegado(MENSAJE_SIN_CLIENTE_ELEGIDO);
  if (!(await tieneServicio(req, clientaId))) throw new ReglaIncumplida(MENSAJE_SECCION_SIN_SERVICIO);
  // Pedirla otra vez mientras la anterior sigue pendiente devuelve esa (ronda 1 de la tarea 20): varios clics no dejan varios cobros.
  const pendiente = await seccionPendiente(req, clientaId, deps.reloj.ahora());
  if (pendiente !== null) {
    const link = await pedirLink(req.payload, pendiente, deps);
    if (link !== null) return link;
  }
  return crearElCobro(req, { clientaId, concepto: "extra", extra: "seccionAdicional", medio: "mercadoPago" }, deps);
}

/** La suscripción viva del cliente ya empezó (pagó o se publicó): una sección se compra para un sitio que tiene servicio. */
async function tieneServicio(req: PayloadRequest, clientaId: number): Promise<boolean> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    select: { pagadoHasta: true, inicioDelServicio: true },
    overrideAccess: true,
    req,
  });
  const s = docs[0];
  return s !== undefined && (s.pagadoHasta != null || s.inicioDelServicio != null);
}

/** El cobro del diseño por Mercado Pago del cliente que todavía se puede pagar (pendiente y dentro de su plazo), o nulo. */
async function disenoPendiente(r: PayloadRequest, clientaId: number, ahora: Date): Promise<Cobro | null> {
  const { docs } = await r.payload.find({
    collection: "cobros",
    where: {
      and: [
        { clienta: { equals: clientaId } },
        { concepto: { equals: "diseno" } },
        { medio: { equals: "mercadoPago" } },
        { estado: { equals: "pendiente" } },
        { venceEl: { greater_than: ahora.toISOString() } },
      ],
    },
    sort: "-id",
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req: r,
  });
  return docs[0] ?? null;
}

/** El cobro de una sección adicional del cliente que todavía se puede pagar (pendiente y dentro de su plazo), o nulo. */
async function seccionPendiente(req: PayloadRequest, clientaId: number, ahora: Date): Promise<number | null> {
  const { docs } = await req.payload.find({
    collection: "cobros",
    where: {
      and: [
        { clienta: { equals: clientaId } },
        { concepto: { equals: "extra" } },
        { extra: { equals: "seccionAdicional" } },
        { medio: { equals: "mercadoPago" } },
        { estado: { equals: "pendiente" } },
        { venceEl: { greater_than: ahora.toISOString() } },
      ],
    },
    sort: "-id",
    limit: 1,
    depth: 0,
    select: {},
    overrideAccess: true,
    req,
  });
  return docs[0]?.id ?? null;
}

/**
 * Completa el link de un cobro único que se cortó (D58), con la misma clave: si el cobro sigue `pendiente` por Mercado Pago sin
 * `idDelLink`, lo vuelve a pedir y lo completa; si ya lo tiene, lo devuelve sin llamar a nadie. Nulo si el cobro no tiene link que pedir
 * (por transferencia, o ya no está pendiente). La usa la conciliación (tarea 19).
 */
export async function completarLinkCortado(payload: Payload, cobroId: number, deps: Dependencias): Promise<CobroUnicoCreado | null> {
  return pedirLink(payload, cobroId, deps);
}

/**
 * Si el diseño del plan a medida de la clienta está pagado entero (sección 8.2, D20): un cobro `diseno` aprobado, o dos `mitadDelDiseno`
 * aprobadas. Lee como sistema y con la petición de quien llama, así comparte su transacción.
 */
export async function disenoPagado(req: PayloadRequest, clientaId: number): Promise<boolean> {
  const aprobados = (concepto: "diseno" | "mitadDelDiseno") =>
    req.payload.count({
      collection: "cobros",
      where: { and: [{ clienta: { equals: clientaId } }, { concepto: { equals: concepto } }, { estado: { equals: "aprobado" } }] },
      overrideAccess: true,
      req,
    });
  if ((await aprobados("diseno")).totalDocs > 0) return true;
  return (await aprobados("mitadDelDiseno")).totalDocs >= 2;
}

const CONCEPTOS_DE_UN_COBRO_UNICO = ["diseno", "mitadDelDiseno", "extra"] as const;

export interface OpcionesDeAnular {
  /**
   * Qué pasa con uno por transferencia informada que espera la confirmación de Axs: `negar` lanza (la cortesía y el borrado, que hace Axs:
   * primero se confirma o se rechaza); `dejar` lo deja pendiente (el arrepentimiento, que pide la clienta: si Axs lo confirma después, el
   * pago no se aplica y se devuelve, porque la suscripción ya terminó).
   */
  conUnaTransferenciaInformada: "negar" | "dejar";
  /** La fuente que queda en el historial de cada cobro; sin ella, ninguna. */
  fuente?: "panel";
}

/**
 * Anula, en la transacción de quien llama, el diseño, sus mitades y los extras del cliente que siguen pendientes (no tienen suscripción,
 * D80 (5), así que cerrar una suscripción no los ve por ella). La usan pasar a cortesía (D89 ronda 1: la cortesía cubre el diseño), el
 * arrepentimiento y el borrado del contenido (ola final: lo que se pagara después del fin se devuelve, D40, D43). Toma el candado de cada
 * uno antes de releerlo, como un pago que entra (G7): un pago que está entrando termina antes, y uno que llega después por el link de un
 * anulado no cambia nada y abre `reembolsoPedido`.
 */
export async function anularLosCobrosUnicos(r: PayloadRequest, clientaId: number, ahora: Date, quien: string, opciones: OpcionesDeAnular): Promise<void> {
  const { docs } = await r.payload.find({
    collection: "cobros",
    where: {
      and: [
        { clienta: { equals: clientaId } },
        { suscripcion: { exists: false } },
        { concepto: { in: [...CONCEPTOS_DE_UN_COBRO_UNICO] } },
        { estado: { equals: "pendiente" } },
      ],
    },
    sort: "id",
    pagination: false,
    depth: 0,
    select: { referencia: true },
    overrideAccess: true,
    req: r,
  });
  for (const { referencia } of docs) await tomarOtroCandado(r, referencia);
  const pendientes = [];
  for (const { id } of docs) {
    const cobro = await leerCobro(r, id);
    if (cobro.estado !== "pendiente") continue;
    if (cobro.medio === "transferencia" && cobro.transferencia?.informadaEn != null) {
      if (opciones.conUnaTransferenciaInformada === "negar") throw new ReglaIncumplida(MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA);
      continue;
    }
    pendientes.push(cobro);
  }
  const fuente = opciones.fuente === undefined ? {} : { fuente: opciones.fuente };
  for (const cobro of pendientes) {
    await r.payload.update({
      collection: "cobros",
      id: cobro.id,
      data: { estado: "anulado", historial: [...(cobro.historial ?? []), { en: ahora.toISOString(), de: "pendiente", a: "anulado", ...fuente, quien }] },
      depth: 0,
      overrideAccess: true,
      req: r,
    });
  }
}
