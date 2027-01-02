import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload, PayloadRequest } from "payload";
import { ProveedorMercadoPago } from "@/cobros/adaptadores/mercadoPago";
import { pesos } from "@/cobros/dominio/dinero";
import { ErrorDelProveedor, ProveedorNoRespondio } from "@/cobros/puertos";
import type { PedidoDeCobroUnico } from "@/cobros/puertos";
import { aplicarPagoDelProveedor } from "@/cobros/servicios/aplicarPagoGuardado";
import {
  MENSAJE_DE_UN_CLIENTE_BORRADO,
  MENSAJE_DE_UNA_CORTESIA,
  MENSAJE_DEL_MONTO_ACORDADO,
  MENSAJE_DEL_MONTO_DE_LA_LISTA,
  MENSAJE_SIN_DATOS_DEL_PAGADOR,
  MENSAJE_SIN_SUSCRIPCION_VIVA,
  cobrarElDisenoPorTransferencia,
  comprarSeccionAdicional,
  completarLinkCortado,
  crearCobroUnico,
  disenoPagado,
  mensajeDelMontoMinimo,
} from "@/cobros/servicios/cobroUnico";
import { MENSAJE_SIN_TRANSFERENCIA } from "@/cobros/servicios/iniciarSuscripcion";
import { TITULO_DEL_DISENO } from "@/cobros/textos";
import type { Clienta, Cobro, ListaDePrecios, RevisionDeCobro } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
  crearEditora,
  crearListaDePrecios,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  quitarListaDePrecios,
} from "../../soporte/fabricas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * Los cobros únicos (diseño de suscripciones y cobros, secciones 8.2 y 8.4; D19, D20, D46, D56, D58): el diseño en cuotas, sus mitades
 * por transferencia, los extras y la sección adicional que compra la clienta. Todo con el proveedor falso, salvo el cuerpo de la
 * preferencia, que se mira con el adaptador de Mercado Pago y un `fetch` de tabla: ningún test sale a la red.
 */

const AHORA = "2027-03-10T12:00:00-03:00";
const CORREO = "pagadora@ejemplo.invalid";
const VUELTA = "https://panel.ejemplo.invalid/cobros";
const DATOS_DE_AXS = "Alias axs.cobros, CBU 0000003100000000000001, titular Axs.";
const HORAS_DEL_LINK = 72;

let payload: Payload;
let deps: DependenciasDePrueba;
let deAxs: PayloadRequest;
const listasCreadas: ListaDePrecios[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  deAxs = await peticionDe(await crearAdministradorAxs());
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: AHORA });
});

afterEach(async () => {
  vi.restoreAllMocks();
  for (const lista of listasCreadas.splice(0)) await quitarListaDePrecios(lista);
  await ponerDatosDeTransferencia("");
});

async function ponerDatosDeTransferencia(datos: string): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: datos } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

/** Una lista de precios que rige desde el 1 de marzo de 2027 (después de la inicial), con los valores que se pidan. */
async function listaDeMarzo(datos: Partial<Omit<ListaDePrecios, "vigenteDesde">>): Promise<void> {
  listasCreadas.push(await crearListaDePrecios({ vigenteDesde: "2027-03-01T00:00:00.000Z", ...datos }));
}

/** Una clienta con una suscripción a medida pendiente que tiene el correo de quien paga y la dirección de vuelta. */
/** Un cliente con el pagador y el servicio ya empezado: una sección adicional se compra para un sitio que tiene servicio. */
async function clientaConServicio(): Promise<Clienta> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  await crearSuscripcion(clienta, { correoDelPagador: CORREO, urlDeRetorno: VUELTA });
  return clienta;
}

async function clientaConPagador(): Promise<Clienta> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  await crearSuscripcion(clienta, {
    plan: "aMedida",
    estado: "pendiente",
    monto: 49900,
    montoSinCupon: 49900,
    pagadoHasta: null,
    inicioDelServicio: null,
    correoDelPagador: CORREO,
    urlDeRetorno: VUELTA,
  });
  return clienta;
}

async function cobrosDe(clienta: Pick<Clienta, "id">): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { clienta: { equals: clienta.id } }, sort: "id", depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

async function lugaresDe(clienta: Pick<Clienta, "id">): Promise<number> {
  const guardada = await payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true });
  return guardada.lugaresAdicionales ?? 0;
}

async function revisionesDe(clienta: Pick<Clienta, "id">): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

/** Los pedidos de link que recibió el falso, con su clave. */
function pedidosDeLinks(): Array<{ pedido: PedidoDeCobroUnico; clave: string }> {
  return deps.proveedor.llamadas
    .filter((llamada) => llamada.metodo === "crearCobroUnico")
    .map((llamada) => ({ pedido: llamada.argumentos[0] as PedidoDeCobroUnico, clave: llamada.argumentos[1] as string }));
}

/** Lo que lanzó la promesa, o falla si no lanzó. */
async function rechazoDe(promesa: Promise<unknown>): Promise<Error> {
  const motivo = await promesa.then(
    () => null,
    (error: unknown) => error,
  );
  if (!(motivo instanceof Error)) throw new Error("no se rechazó");
  return motivo;
}

describe("el diseño en cuotas (sección 8.2, D20)", () => {
  it("el link del diseño ofrece hasta 3 cuotas", async () => {
    const clienta = await clientaConPagador();

    const creado = await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps);

    const [cobro] = await cobrosDe(clienta);
    expect(pedidosDeLinks()).toEqual([
      {
        pedido: expect.objectContaining({ referencia: cobro!.referencia, titulo: TITULO_DEL_DISENO, monto: 300000, cuotasMaximas: 3, correoDelPagador: CORREO, urlDeRetorno: VUELTA }),
        clave: `${cobro!.referencia}-1`,
      },
    ]);
    expect(cobro).toMatchObject({ concepto: "diseno", monto: 300000, medio: "mercadoPago", estado: "pendiente", suscripcion: null });
    expect(cobro!.idDelLink).toEqual(expect.any(String));
    expect(creado).toEqual({ cobroId: cobro!.id, urlDePago: cobro!.urlDePago });
  });

  it("cambiar el parámetro de la lista lo cambia", async () => {
    await listaDeMarzo({ aMedida: { nombre: "Plan a medida", descripcion: "El de marzo.", mensual: 49900, diseno: 300000, cuotasDelDiseno: 6 } });
    const clienta = await clientaConPagador();

    await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps);

    expect(pedidosDeLinks().map(({ pedido }) => pedido.cuotasMaximas)).toEqual([6]);
  });

  it("el diseño no toma un monto de afuera", async () => {
    const clienta = await clientaConPagador();

    const error = await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", monto: pesos(1000), medio: "mercadoPago" }, deps));

    expect(error.message).toBe(MENSAJE_DEL_MONTO_DE_LA_LISTA);
    expect(await cobrosDe(clienta)).toEqual([]);
    expect(pedidosDeLinks()).toEqual([]);
  });

  it("las dos mitades de 300001 son 150001 y 150000", async () => {
    await listaDeMarzo({ aMedida: { nombre: "Plan a medida", descripcion: "El de marzo.", mensual: 49900, diseno: 300001, cuotasDelDiseno: 3 } });
    await ponerDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await clientaConPagador();

    const mitades = await cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps);

    const cobros = await cobrosDe(clienta);
    expect(cobros.map(({ concepto, monto, medio, estado, suscripcion }) => ({ concepto, monto, medio, estado, suscripcion }))).toEqual([
      { concepto: "mitadDelDiseno", monto: 150001, medio: "transferencia", estado: "pendiente", suscripcion: null },
      { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "pendiente", suscripcion: null },
    ]);
    expect(mitades).toEqual({
      primeraMitad: { cobroId: cobros[0]!.id, monto: 150001 },
      segundaMitad: { cobroId: cobros[1]!.id, monto: 150000 },
      datosDeTransferencia: DATOS_DE_AXS,
    });
    expect(pedidosDeLinks()).toEqual([]);
  });

  it("las mitades sin los datos de transferencia de Axs se rechazan sin crear nada", async () => {
    const clienta = await clientaConPagador();

    const error = await rechazoDe(cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps));

    expect(error.message).toBe(MENSAJE_SIN_TRANSFERENCIA);
    expect(await cobrosDe(clienta)).toEqual([]);
  });

  it("el diseño por transferencia es un cobro pendiente, sin link ni plazo", async () => {
    await ponerDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await clientaConPagador();

    const creado = await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "transferencia" }, deps);

    const [cobro] = await cobrosDe(clienta);
    expect(creado).toEqual({ cobroId: cobro!.id });
    expect(cobro).toMatchObject({ concepto: "diseno", monto: 300000, medio: "transferencia", estado: "pendiente", venceEl: null, idDelLink: null });
    expect(pedidosDeLinks()).toEqual([]);
  });

  it("disenoPagado: un diseño aprobado o las dos mitades aprobadas; una sola mitad o un diseño reembolsado, no", async () => {
    const conDiseno = await crearClienta({ sinSuscripcion: true });
    await crearCobro(conDiseno, { concepto: "diseno", monto: 300000, estado: "aprobado" });
    const conUnaMitad = await crearClienta({ sinSuscripcion: true });
    await crearCobro(conUnaMitad, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "aprobado" });
    await crearCobro(conUnaMitad, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "pendiente" });
    const conLasDos = await crearClienta({ sinSuscripcion: true });
    await crearCobro(conLasDos, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "aprobado" });
    await crearCobro(conLasDos, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia", estado: "aprobado" });
    const reembolsado = await crearClienta({ sinSuscripcion: true });
    await crearCobro(reembolsado, { concepto: "diseno", monto: 300000, estado: "reembolsado" });
    const req = await peticionDeSistema();

    expect(await disenoPagado(req, conDiseno.id)).toBe(true);
    expect(await disenoPagado(req, conUnaMitad.id)).toBe(false);
    expect(await disenoPagado(req, conLasDos.id)).toBe(true);
    expect(await disenoPagado(req, reembolsado.id)).toBe(false);
  });
});

describe("los extras (sección 8.4, D19)", () => {
  it("un extra «desde» con menos del mínimo se rechaza", async () => {
    const clienta = await clientaConPagador();

    const menos = await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "seccionNueva", monto: pesos(79999), medio: "mercadoPago" }, deps));
    const sinMonto = await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "seccionNueva", medio: "mercadoPago" }, deps));

    expect(menos.message).toBe(mensajeDelMontoMinimo(80000));
    expect(sinMonto.message).toBe(MENSAJE_DEL_MONTO_ACORDADO);
    expect(await cobrosDe(clienta)).toEqual([]);
    expect(pedidosDeLinks()).toEqual([]);
  });

  it("un extra «desde» con el monto acordado se cobra ese monto, en una cuota", async () => {
    const clienta = await clientaConPagador();

    await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "seccionNueva", monto: pesos(95000), medio: "mercadoPago" }, deps);

    const [cobro] = await cobrosDe(clienta);
    expect(cobro).toMatchObject({ concepto: "extra", extra: "seccionNueva", monto: 95000 });
    expect(pedidosDeLinks().map(({ pedido }) => [pedido.monto, pedido.cuotasMaximas, pedido.titulo])).toEqual([[95000, 1, "Sección nueva a medida"]]);
  });

  it("un extra sin monto toma el de la lista", async () => {
    const clienta = await clientaConPagador();

    await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio: "mercadoPago" }, deps);

    const [cobro] = await cobrosDe(clienta);
    expect(cobro).toMatchObject({ concepto: "extra", extra: "dominio", monto: 15000 });
    expect(pedidosDeLinks().map(({ pedido }) => [pedido.monto, pedido.cuotasMaximas])).toEqual([[15000, 1]]);
  });

  it("un extra de precio fijo no toma un monto de afuera", async () => {
    const clienta = await clientaConPagador();

    const error = await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "dominio", monto: pesos(15000), medio: "mercadoPago" }, deps));

    expect(error.message).toBe(MENSAJE_DEL_MONTO_DE_LA_LISTA);
    expect(await cobrosDe(clienta)).toEqual([]);
  });

  it("la Titular no crea un cobro de Axs, y una suscripción sin el correo de quien paga no pide un link", async () => {
    const clienta = await clientaConPagador();
    // Una suscripción que cobra pero sin el correo de quien paga (una cortesía ya no recibe cobros únicos: la ola final lo rechaza antes).
    const sinPagador = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(sinPagador);
    const titular = await peticionDe(await crearDuena(clienta));

    const sinPermiso = await rechazoDe(crearCobroUnico(titular, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps));
    const sinDatos = await rechazoDe(crearCobroUnico(deAxs, { clientaId: sinPagador.id, concepto: "diseno", medio: "mercadoPago" }, deps));

    expect(sinPermiso.name).toBe("PermisoDenegado");
    expect(sinDatos.message).toBe(MENSAJE_SIN_DATOS_DEL_PAGADOR);
    expect([...(await cobrosDe(clienta)), ...(await cobrosDe(sinPagador))]).toEqual([]);
    expect(pedidosDeLinks()).toEqual([]);
  });

  it("al aprobarse una sección adicional, el cliente suma un lugar una sola vez", async () => {
    const clienta = await clientaConServicio();
    const titular = await peticionDe(await crearDuena(clienta));

    const { cobroId } = await comprarSeccionAdicional(titular, deps);
    const cobro = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    const pago = deps.proveedor.simularPago(cobro.referencia, "aprobado", { monto: pesos(25000) });
    // El mismo pago dos veces: el aviso de `payment` repetido, o el aviso y la conciliación.
    await aplicarPagoDelProveedor(payload, { pago }, "aviso", deps);
    await aplicarPagoDelProveedor(payload, { pago }, "conciliacion", deps);
    const aprobado = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    const lugaresAlAprobarse = await lugaresDe(clienta);
    // Lo que llega después sobre el mismo pago (un reembolso) cambia el cobro pero no es otra aprobación: no suma otro lugar.
    await aplicarPagoDelProveedor(payload, { pago: deps.proveedor.cambiarEstadoDelPago(pago.id, "reembolsado") }, "aviso", deps);

    expect(cobro).toMatchObject({ concepto: "extra", extra: "seccionAdicional", monto: 25000, medio: "mercadoPago" });
    expect(aprobado).toMatchObject({ estado: "aprobado" });
    expect(lugaresAlAprobarse).toBe(1);
    expect(await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true })).toMatchObject({ estado: "reembolsado" });
    expect(await lugaresDe(clienta)).toBe(1);
    const guardada = await payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true });
    expect(guardada).toMatchObject({ nombre: clienta.nombre, slug: clienta.slug });
  });

  it("dos secciones adicionales aprobadas a la vez suman dos lugares", async () => {
    const clienta = await clientaConServicio();
    const titular = await peticionDe(await crearDuena(clienta));
    const primera = await comprarSeccionAdicional(titular, deps);
    // Pedirla otra vez desde el panel devuelve la misma mientras sigue pendiente (ronda 1 de la tarea 20): la segunda la carga Axs.
    expect((await comprarSeccionAdicional(titular, deps)).cobroId).toBe(primera.cobroId);
    const segunda = await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "seccionAdicional", medio: "mercadoPago" }, deps);
    const pagos = [];
    for (const { cobroId } of [primera, segunda]) {
      const { referencia } = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
      pagos.push(deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(25000) }));
    }

    await Promise.all(pagos.map((pago) => aplicarPagoDelProveedor(payload, { pago }, "aviso", deps)));

    expect(await lugaresDe(clienta)).toBe(2);
  });

  it("al aprobarse otro extra queda una revisión extraPagado para Axs, y no suma lugares", async () => {
    const clienta = await clientaConPagador();
    const { cobroId } = await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio: "mercadoPago" }, deps);
    const { referencia } = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    const pago = deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(15000) });

    await aplicarPagoDelProveedor(payload, { pago }, "aviso", deps);
    await aplicarPagoDelProveedor(payload, { pago }, "aviso", deps);

    expect((await revisionesDe(clienta)).map(({ tipo, cobro }) => [tipo, cobro])).toEqual([["extraPagado", cobroId]]);
    expect(await lugaresDe(clienta)).toBe(0);
  });

  it("la clienta sin cobros.pagar no compra una sección", async () => {
    const clienta = await clientaConPagador();
    const editora = await peticionDe(await crearEditora(clienta));

    const error = await rechazoDe(comprarSeccionAdicional(editora, deps));

    expect(error.name).toBe("PermisoDenegado");
    expect(await cobrosDe(clienta)).toEqual([]);
    expect(pedidosDeLinks()).toEqual([]);
  });
});

describe("el link de un cobro único (D46, D56, D58)", () => {
  it("la preferencia del diseño y la de un extra excluyen ticket y atm, no llevan notification_url y vencen a las horasDeUnLinkDePago", async () => {
    const cuerpos: Array<Record<string, unknown>> = [];
    let numero = 0;
    const fetch = async (entrada: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const url = entrada instanceof Request ? entrada.url : String(entrada);
      if (`${init?.method} ${url}` !== "POST https://api.mercadopago.com/checkout/preferences") throw new Error(`URL fuera de la tabla del test: ${url}`);
      cuerpos.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      numero += 1;
      return Response.json({ id: `preferencia-${numero}`, init_point: `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=preferencia-${numero}` }, { status: 201 });
    };
    const mercadoPago = new ProveedorMercadoPago({ token: "token-que-no-es-real", secretoDeAvisos: "secreto-que-no-es-real", fetch: fetch as typeof globalThis.fetch, registro: { warn: () => undefined } });
    const conMercadoPago = { ...deps, proveedor: mercadoPago };
    const clienta = await clientaConPagador();

    await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, conMercadoPago);
    await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio: "mercadoPago" }, conMercadoPago);

    expect(cuerpos).toHaveLength(2);
    for (const cuerpo of cuerpos) {
      expect(cuerpo["payment_methods"]).toMatchObject({ excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] });
      expect(cuerpo).not.toHaveProperty("notification_url");
      expect(cuerpo).not.toHaveProperty("date_of_expiration");
      expect(cuerpo["expires"]).toBe(true);
      expect(cuerpo["expiration_date_from"]).toBe(new Date(AHORA).toISOString());
      expect(Date.parse(String(cuerpo["expiration_date_to"])) - Date.parse(String(cuerpo["expiration_date_from"]))).toBe(HORAS_DEL_LINK * 3_600_000);
    }
    expect(cuerpos.map((cuerpo) => (cuerpo["payment_methods"] as { installments: number }).installments)).toEqual([3, 1]);
    const cobros = await cobrosDe(clienta);
    expect(cobros.map(({ venceEl }) => venceEl && new Date(venceEl).toISOString())).toEqual(cuerpos.map((cuerpo) => cuerpo["expiration_date_to"]));
  });

  it("la fila se confirma antes de llamar al proveedor: un corte deja el cobro pendiente sin link y completarlo manda la misma clave", async () => {
    const clienta = await clientaConPagador();
    deps.proveedor.fallarLaProximaLlamada("crearCobroUnico", { despuesDeHacerlo: true });

    const error = await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps));
    const [cortado] = await cobrosDe(clienta);
    const completado = await completarLinkCortado(payload, cortado!.id, deps);
    const otraVez = await completarLinkCortado(payload, cortado!.id, deps);

    expect(error).toBeInstanceOf(ProveedorNoRespondio);
    expect(cortado).toMatchObject({ estado: "pendiente", idDelLink: null, urlDePago: null });
    const [completo] = await cobrosDe(clienta);
    expect(completo).toMatchObject({ estado: "pendiente", idDelLink: expect.any(String) });
    expect(completado).toEqual({ cobroId: cortado!.id, urlDePago: completo!.urlDePago });
    expect(otraVez).toEqual(completado);
    const pedidos = pedidosDeLinks();
    expect(pedidos.map(({ clave }) => clave)).toEqual([`${cortado!.referencia}-1`, `${cortado!.referencia}-1`]);
    expect(pedidos[1]!.pedido).toEqual(pedidos[0]!.pedido);
  });

  it("un 4xx que dice que no deja el cobro anulado; un 409 lo deja pendiente para la misma clave", async () => {
    const clienta = await clientaConPagador();
    const pedir = vi.spyOn(deps.proveedor, "crearCobroUnico");
    pedir.mockRejectedValueOnce(new ErrorDelProveedor("Mercado Pago rechazó el pedido.", 400, "crearCobroUnico"));
    pedir.mockRejectedValueOnce(new ErrorDelProveedor("Mercado Pago rechazó el pedido.", 409, "crearCobroUnico"));

    await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps));
    await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps));

    const [negado, enCurso] = await cobrosDe(clienta);
    expect(negado).toMatchObject({ estado: "anulado", idDelLink: null });
    expect(negado!.historial?.map(({ de, a }) => [de, a])).toEqual([[null, "pendiente"], ["pendiente", "anulado"]]);
    expect(enCurso).toMatchObject({ estado: "pendiente", idDelLink: null });
    expect(await completarLinkCortado(payload, negado!.id, deps)).toBeNull();
  });
});

describe("un cobro único después del fin de la suscripción (ola final, D40, D43)", () => {
  /** Termina la suscripción viva del cliente como la deja `cobros:avanzar` después de una baja cumplida. */
  async function terminarLaSuscripcion(clienta: Pick<Clienta, "id">): Promise<void> {
    const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true });
    for (const s of docs) {
      await payload.update({
        collection: "suscripciones",
        id: s.id,
        data: { estado: "dadaDeBaja", bajaPedidaEn: "2027-03-01T12:00:00-03:00", terminadaEn: "2027-03-05T12:00:00-03:00" },
        depth: 0,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
    }
  }

  async function anonimizar(clienta: Pick<Clienta, "id">): Promise<void> {
    await payload.db.updateOne({ collection: "clientas", id: clienta.id, data: { anonimizadaEn: new Date(AHORA).toISOString() } });
  }

  it("una sección adicional pagada sobre una suscripción dadaDeBaja no suma un lugar y abre un reembolsoPedido, también si el aviso se repite", async () => {
    const clienta = await clientaConServicio();
    const { cobroId } = await comprarSeccionAdicional(await peticionDe(await crearDuena(clienta)), deps);
    const { referencia } = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    await terminarLaSuscripcion(clienta);
    const pago = deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(25000) });

    await aplicarPagoDelProveedor(payload, { pago }, "aviso", deps);
    await aplicarPagoDelProveedor(payload, { pago }, "conciliacion", deps);

    expect(await lugaresDe(clienta)).toBe(0);
    const cobro = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    expect(cobro).toMatchObject({ estado: "anulado", aprobadoEn: null });
    const revisiones = await revisionesDe(clienta);
    expect(revisiones.map(({ tipo, cobro: deCobro }) => [tipo, deCobro])).toEqual([["reembolsoPedido", cobroId]]);
    expect(revisiones[0]?.detalle).toContain(`Pago ${pago.id}.`);
  });

  it("el diseño pagado con el contenido del cliente borrado no queda pagado y abre un reembolsoPedido", async () => {
    const clienta = await clientaConPagador();
    const { cobroId } = await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps);
    const { referencia } = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    await anonimizar(clienta);

    await aplicarPagoDelProveedor(payload, { pago: deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(300000) }) }, "aviso", deps);

    expect(await disenoPagado(await peticionDeSistema(), clienta.id)).toBe(false);
    expect((await revisionesDe(clienta)).map(({ tipo }) => tipo)).toEqual(["reembolsoPedido"]);
  });

  it("con la baja pedida y el período por delante, lo pendiente se paga: el extra se aprueba y abre extraPagado", async () => {
    const clienta = await clientaConPagador();
    const { cobroId } = await crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio: "mercadoPago" }, deps);
    const { referencia } = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true });
    await payload.update({
      collection: "suscripciones",
      id: docs[0]!.id,
      data: { bajaPedidaEn: "2027-03-09T12:00:00-03:00", terminadaEn: "2027-04-01T12:00:00-03:00", pagadoHasta: "2027-04-01T12:00:00-03:00" },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await aplicarPagoDelProveedor(payload, { pago: deps.proveedor.simularPago(referencia, "aprobado", { monto: pesos(15000) }) }, "aviso", deps);

    expect(await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true })).toMatchObject({ estado: "aprobado" });
    expect((await revisionesDe(clienta)).map(({ tipo }) => tipo)).toEqual(["extraPagado"]);
  });

  it("crearCobroUnico rechaza un cliente borrado, uno con cortesía y uno sin suscripción viva, sin crear nada ni pedir un link", async () => {
    await ponerDatosDeTransferencia(DATOS_DE_AXS);
    const borrado = await clientaConPagador();
    await anonimizar(borrado);
    const conCortesia = await crearClienta();
    const sinViva = await clientaConPagador();
    await terminarLaSuscripcion(sinViva);
    const sinNinguna = await crearClienta({ sinSuscripcion: true });

    const casos = [
      [borrado, "mercadoPago", MENSAJE_DE_UN_CLIENTE_BORRADO],
      [conCortesia, "transferencia", MENSAJE_DE_UNA_CORTESIA],
      [sinViva, "mercadoPago", MENSAJE_SIN_SUSCRIPCION_VIVA],
      [sinNinguna, "transferencia", MENSAJE_SIN_SUSCRIPCION_VIVA],
    ] as const;
    for (const [clienta, medio, mensaje] of casos) {
      const error = await rechazoDe(crearCobroUnico(deAxs, { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio }, deps));
      expect(error.message, mensaje).toBe(mensaje);
      expect(error.name).toBe("ReglaIncumplida");
      expect(await cobrosDe(clienta)).toEqual([]);
    }
    expect(pedidosDeLinks()).toEqual([]);
  });

  it("las mitades del diseño rechazan un cliente borrado, uno con cortesía y uno sin suscripción viva, sin crear nada", async () => {
    await ponerDatosDeTransferencia(DATOS_DE_AXS);
    const borrado = await clientaConPagador();
    await anonimizar(borrado);
    const conCortesia = await crearClienta();
    const sinViva = await clientaConPagador();
    await terminarLaSuscripcion(sinViva);

    for (const [clienta, mensaje] of [
      [borrado, MENSAJE_DE_UN_CLIENTE_BORRADO],
      [conCortesia, MENSAJE_DE_UNA_CORTESIA],
      [sinViva, MENSAJE_SIN_SUSCRIPCION_VIVA],
    ] as const) {
      const error = await rechazoDe(cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps));
      expect(error.message, mensaje).toBe(mensaje);
      expect(await cobrosDe(clienta)).toEqual([]);
    }
  });
});

describe("las mitades del diseño, una vez por cliente (ola final, M6)", () => {
  it("pedirlas otra vez mientras una sigue pendiente devuelve las mismas, también dos pedidos a la vez", async () => {
    await ponerDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await clientaConPagador();

    const [una, otra] = await Promise.all([cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps), cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps)]);
    const tercera = await cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps);

    const cobros = await cobrosDe(clienta);
    expect(cobros).toHaveLength(2);
    expect(otra).toEqual(una);
    expect(tercera).toEqual(una);
    expect(una.primeraMitad.cobroId).toBe(cobros[0]!.id);
    expect(una.segundaMitad.cobroId).toBe(cobros[1]!.id);
  });

  it("con las dos mitades ya resueltas, un pedido nuevo crea otro par", async () => {
    await ponerDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await clientaConPagador();
    const primeras = await cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps);
    for (const { cobroId } of [primeras.primeraMitad, primeras.segundaMitad]) {
      await payload.update({ collection: "cobros", id: cobroId, data: { estado: "anulado" }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }

    const nuevas = await cobrarElDisenoPorTransferencia(deAxs, clienta.id, deps);

    expect(nuevas.primeraMitad.cobroId).not.toBe(primeras.primeraMitad.cobroId);
    expect(await cobrosDe(clienta)).toHaveLength(4);
  });
});
