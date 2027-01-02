import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload, PayloadRequest } from "payload";
import type { ProveedorFalso } from "@/cobros/adaptadores/falso";
import { MENSAJE_DE_CUPON_QUE_NO_VALE } from "@/cobros/dominio/cotizacion";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO, ProveedorNoRespondio } from "@/cobros/puertos";
import type { DebitoCreado, PedidoDeDebito, ProveedorDePagos } from "@/cobros/puertos";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import {
  completarDebitoCortado,
  MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA,
  descartarSuscripcionPendiente,
  iniciarSuscripcion,
  pedirDebito,
  urlDeRetornoPermitida,
} from "@/cobros/servicios/iniciarSuscripcion";
import { conCandado } from "@/cobros/servicios/candado";
import { DebitoPidiendose, pasarDebitosACancelando } from "@/cobros/servicios/debitos";
import type { PedidoDeSuscripcion, SuscripcionIniciada } from "@/cobros/servicios/iniciarSuscripcion";
import { procesarAviso } from "@/cobros/servicios/procesarAviso";
import { informarTransferencia, rechazarTransferencia } from "@/cobros/servicios/transferencias";
import { Suscripciones } from "@/collections/cobros/Suscripciones";
import type { Clienta, Cobro, RevisionDeCobro, Suscripcion } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearCupon,
  crearDuena,
  crearEditora,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
} from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * Iniciar una suscripción (tarea 14 del proyecto de suscripciones y cobros, secciones 8.1, 8.3 y 19 del diseño; D47, D58, D60, D62,
 * D74, D79): lo que llama el alta del proyecto 6. La fila se confirma antes de llamar al proveedor, la llamada va con la clave
 * `<referencia>-<intento>` y un corte deja la fila `pedido`, que el reintento completa con la misma clave. Todo con el proveedor falso.
 */

const RETORNO = "https://axs.ejemplo.invalid/alta/listo";
const PERMITIDAS = "https://axs.ejemplo.invalid/alta, https://panel.ejemplo.invalid/admin";
const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";
const MS_DE_UNA_HORA = 3_600_000;

let payload: Payload;
let deps: DependenciasDePrueba;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  deps = dependenciasDePrueba();
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", PERMITIDAS);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await fijarDatosDeTransferencia("");
});

async function fijarDatosDeTransferencia(datos: string): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: datos } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

function pedidoPara(clienta: Pick<Clienta, "id">, datos: Partial<PedidoDeSuscripcion> = {}): PedidoDeSuscripcion {
  return {
    clientaId: clienta.id,
    plan: "generico",
    periodicidad: "mensual",
    medio: "automatico",
    correoDelPagador: "Lucia.Benitez@ejemplo.invalid",
    urlDeRetorno: RETORNO,
    ...datos,
  };
}

async function comoAxs(): Promise<PayloadRequest> {
  return peticionDe(await crearAdministradorAxs());
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true });
}

async function suscripcionesDe(clienta: Pick<Clienta, "id">): Promise<Suscripcion[]> {
  const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true, sort: "id" });
  return docs;
}

async function cobrosDe(suscripcionId: number): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcionId } }, depth: 0, overrideAccess: true, sort: "id" });
  return docs;
}

async function revisionesDe(clienta: Pick<Clienta, "id">): Promise<RevisionDeCobro[]> {
  const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true });
  return docs;
}

/** Las claves con que se le pidió un débito al falso, en orden. */
function clavesPedidas(falso: ProveedorFalso): string[] {
  return falso.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").map((llamada) => llamada.argumentos[1] as string);
}

function pedidosAlFalso(falso: ProveedorFalso): PedidoDeDebito[] {
  return falso.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion").map((llamada) => llamada.argumentos[0] as PedidoDeDebito);
}

function automatica(iniciada: SuscripcionIniciada): Extract<SuscripcionIniciada, { medio: "automatico" }> {
  if (iniciada.medio !== "automatico") throw new Error("Se esperaba una suscripción automática.");
  return iniciada;
}

function porTransferencia(iniciada: SuscripcionIniciada): Extract<SuscripcionIniciada, { medio: "transferencia" }> {
  if (iniciada.medio !== "transferencia") throw new Error("Se esperaba una suscripción por transferencia.");
  return iniciada;
}

/** El falso con su primer `crearSuscripcion` cortado después de hacerlo, con el error que se pida (lo que Mercado Pago pudo crear). */
function conUnaRespuestaPerdida(falso: ProveedorFalso, error: Error): ProveedorDePagos {
  let fallo = false;
  return new Proxy(falso, {
    get(objeto, propiedad) {
      if (propiedad === "crearSuscripcion") {
        return async (pedido: PedidoDeDebito, clave: string): Promise<DebitoCreado> => {
          const creado = await objeto.crearSuscripcion(pedido, clave);
          if (fallo) return creado;
          fallo = true;
          throw error;
        };
      }
      const valor: unknown = Reflect.get(objeto, propiedad, objeto);
      return typeof valor === "function" ? (valor as (...args: unknown[]) => unknown).bind(objeto) : valor;
    },
  });
}

/** El falso con sus próximos `veces` `crearSuscripcion` contestados con un 4xx: Mercado Pago no crea nada. Cada uno se anota con su clave. */
function queSeNiega(falso: ProveedorFalso, veces: number): { proveedor: ProveedorDePagos; negativa: ErrorDelProveedor } {
  const negativa = new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, 400, "crearSuscripcion");
  let quedan = veces;
  const proveedor = new Proxy(falso, {
    get(objeto, propiedad) {
      if (propiedad === "crearSuscripcion") {
        return async (pedido: PedidoDeDebito, clave: string): Promise<DebitoCreado> => {
          if (quedan <= 0) return objeto.crearSuscripcion(pedido, clave);
          quedan -= 1;
          objeto.llamadas.push({ metodo: "crearSuscripcion", argumentos: [pedido, clave] });
          throw negativa;
        };
      }
      const valor: unknown = Reflect.get(objeto, propiedad, objeto);
      return typeof valor === "function" ? (valor as (...args: unknown[]) => unknown).bind(objeto) : valor;
    },
  });
  return { proveedor, negativa };
}

/** El falso con su próximo `crearSuscripcion` detenido antes de llegar a Mercado Pago, hasta que el test lo suelta. */
function conElProximoEnEspera(falso: ProveedorFalso): { proveedor: ProveedorDePagos; soltar: () => void; llego: Promise<void> } {
  let soltar: () => void = () => undefined;
  let avisarQueLlego: () => void = () => undefined;
  const suelto = new Promise<void>((resolver) => (soltar = resolver));
  const llego = new Promise<void>((resolver) => (avisarQueLlego = resolver));
  let esperando = true;
  const proveedor = new Proxy(falso, {
    get(objeto, propiedad) {
      if (propiedad === "crearSuscripcion") {
        return async (pedido: PedidoDeDebito, clave: string): Promise<DebitoCreado> => {
          if (esperando) {
            esperando = false;
            avisarQueLlego();
            await suelto;
          }
          return objeto.crearSuscripcion(pedido, clave);
        };
      }
      const valor: unknown = Reflect.get(objeto, propiedad, objeto);
      return typeof valor === "function" ? (valor as (...args: unknown[]) => unknown).bind(objeto) : valor;
    },
  });
  return { proveedor, soltar, llego };
}

/** Escribe los débitos de una suscripción como el sistema, para armar un estado del proveedor (pausado, cancelado). */
async function fijarDebitos(id: number, cambiar: (filas: NonNullable<Suscripcion["debitos"]>) => NonNullable<Suscripcion["debitos"]>): Promise<void> {
  const filas = (await suscripcionGuardada(id)).debitos ?? [];
  await payload.update({ collection: "suscripciones", id, data: { debitos: cambiar(filas) }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

async function rechazo(promesa: Promise<unknown>): Promise<unknown> {
  return promesa.then(
    () => new Error("no se rechazó"),
    (error: unknown) => error,
  );
}

describe("iniciar una suscripción automática", () => {
  it("una persona con cobros.administrar inicia una suscripción automática y recibe el link del débito", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const iniciada = automatica(await iniciarSuscripcion(await comoAxs(), pedidoPara(clienta), deps));

    const guardada = await suscripcionGuardada(iniciada.suscripcionId);
    expect(guardada).toMatchObject({ estado: "pendiente", medio: "automatico", plan: "generico", periodicidad: "mensual", monto: 29900 });
    expect(guardada.referencia).toBe(iniciada.referencia);
    expect(guardada.correoDelPagador).toBe("lucia.benitez@ejemplo.invalid");
    expect(guardada.urlDeRetorno).toBe(RETORNO);
    expect(guardada.debitos).toHaveLength(1);
    const [debito] = guardada.debitos ?? [];
    expect(debito).toMatchObject({ intento: 1, estado: "pendiente", vigente: true, urlDePago: iniciada.urlDePago });
    expect(debito?.idDelDebito).toMatch(/^debito-falso-/);
    expect(iniciada.urlDePago).toMatch(/^https:\/\/pago\.falso\.invalid\/debito\//);
    expect(clavesPedidas(deps.proveedor)).toEqual([`${iniciada.referencia}-1`]);
    expect(pedidosAlFalso(deps.proveedor)[0]).toMatchObject({
      referencia: iniciada.referencia,
      periodicidad: "mensual",
      correoDelPagador: "lucia.benitez@ejemplo.invalid",
      urlDeRetorno: RETORNO,
    });
  });

  it("el actor de sistema también; una persona de cliente, la Titular incluida, no", async () => {
    const delSistema = await crearClienta({ sinSuscripcion: true });
    await expect(iniciarSuscripcion(await peticionDeSistema(), pedidoPara(delSistema), deps)).resolves.toMatchObject({ medio: "automatico" });

    const clienta = await crearClienta({ sinSuscripcion: true });
    for (const persona of [await crearDuena(clienta), await crearEditora(clienta)]) {
      const error = await rechazo(iniciarSuscripcion(await peticionDe(persona), pedidoPara(clienta), deps));
      expect(error, persona.email).toBeInstanceOf(PermisoDenegado);
    }
    expect(await suscripcionesDe(clienta)).toEqual([]);
  });

  it("el monto sale de la lista vigente y el cupón", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cupon = await crearCupon({ valor: 15, duracion: "siempre" });

    const iniciada = await iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { codigoDeCupon: ` ${cupon.codigo.toLowerCase()} ` }), deps);

    expect(iniciada.monto).toBe(25415);
    expect(pedidosAlFalso(deps.proveedor)[0]?.monto).toBe(25415);
    expect(await suscripcionGuardada(iniciada.suscripcionId)).toMatchObject({
      monto: 25415,
      montoSinCupon: 29900,
      cupon: cupon.id,
      descuento: 4485,
      periodosConDescuento: null,
    });
  });

  it("un cupón que no vale se rechaza con su mensaje y no crea nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const apagado = await crearCupon({ activo: false });

    for (const codigo of ["NOEXISTE123", apagado.codigo]) {
      const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { codigoDeCupon: codigo }), deps));
      expect(error).toBeInstanceOf(ReglaIncumplida);
      expect((error as Error).message).toBe(MENSAJE_DE_CUPON_QUE_NO_VALE);
    }
    expect(await suscripcionesDe(clienta)).toEqual([]);
    expect(clavesPedidas(deps.proveedor)).toEqual([]);
  });

  it("pedirlo dos veces igual devuelve el mismo link sin crear otro débito", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();

    const primera = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const segunda = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));

    expect(segunda).toEqual(primera);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect(clavesPedidas(deps.proveedor)).toHaveLength(1);
    expect((await suscripcionGuardada(primera.suscripcionId)).debitos).toHaveLength(1);
  });

  it("con otra periodicidad agrega un débito vigente con intento 2 y otra clave, y el anterior queda cancelando con su cancelación pedida", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const mensual = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const viejo = (await suscripcionGuardada(mensual.suscripcionId)).debitos?.[0]?.idDelDebito;

    const anual = automatica(await iniciarSuscripcion(req, pedidoPara(clienta, { periodicidad: "anual" }), deps));

    expect(anual.suscripcionId).toBe(mensual.suscripcionId);
    expect(anual.urlDePago).not.toBe(mensual.urlDePago);
    expect(anual.monto).toBe(287040);
    expect(clavesPedidas(deps.proveedor)).toEqual([`${mensual.referencia}-1`, `${mensual.referencia}-2`]);
    const guardada = await suscripcionGuardada(mensual.suscripcionId);
    expect(guardada).toMatchObject({ periodicidad: "anual", monto: 287040, montoSinCupon: 287040 });
    const [anterior, nuevo] = guardada.debitos ?? [];
    expect(nuevo).toMatchObject({ intento: 2, estado: "pendiente", vigente: true, urlDePago: anual.urlDePago });
    // Pasó a cancelando y se le pidió la cancelación; el falso la confirmó, así que quedó cancelado.
    expect(anterior).toMatchObject({ intento: 1, idDelDebito: viejo, vigente: false, estado: "cancelado" });
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion").map((llamada) => llamada.argumentos[0])).toEqual([viejo]);
    expect((guardada.debitos ?? []).filter((fila) => fila.vigente === true)).toHaveLength(1);
  });

  it("si la cancelación del débito anterior falla, el débito queda cancelando y la suscripción sigue con el nuevo", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    await iniciarSuscripcion(req, pedidoPara(clienta), deps);
    deps.proveedor.fallarCancelacion(1);

    const anual = automatica(await iniciarSuscripcion(req, pedidoPara(clienta, { periodicidad: "anual" }), deps));

    const [anterior, nuevo] = (await suscripcionGuardada(anual.suscripcionId)).debitos ?? [];
    expect(anterior).toMatchObject({ intento: 1, estado: "cancelando", vigente: false });
    expect(nuevo).toMatchObject({ intento: 2, estado: "pendiente", vigente: true, urlDePago: anual.urlDePago });
  });

  it("el plan a medida se rechaza con su mensaje", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { plan: "aMedida" as "generico" }), deps));

    expect(error).toBeInstanceOf(ReglaIncumplida);
    expect((error as Error).message).toBe("El plan a medida lo da de alta Axs.");
    expect(await suscripcionesDe(clienta)).toEqual([]);
  });

  it("una segunda suscripción viva se rechaza", async () => {
    const conCortesia = await crearClienta();
    const yaActiva = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(yaActiva);

    for (const clienta of [conCortesia, yaActiva]) {
      const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta), deps));
      expect(error).toBeInstanceOf(ReglaIncumplida);
      expect((error as Error).message).toBe("Este cliente ya tiene una suscripción.");
      expect(await suscripcionesDe(clienta)).toHaveLength(1);
    }
    expect(clavesPedidas(deps.proveedor)).toEqual([]);
  });
});

describe("iniciar una suscripción por transferencia", () => {
  it("por transferencia devuelve los datos de Axs y un cobro pendiente que vence a las 72 horas", async () => {
    await fijarDatosDeTransferencia(`  ${DATOS_DE_AXS}  `);
    const clienta = await crearClienta({ sinSuscripcion: true });

    const iniciada = porTransferencia(await iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { medio: "transferencia" }), deps));

    const vence = new Date(deps.reloj.ahora().getTime() + 72 * MS_DE_UNA_HORA).toISOString();
    expect(iniciada).toMatchObject({ medio: "transferencia", monto: 29900, datosDeTransferencia: DATOS_DE_AXS, venceEl: vence });
    expect(await suscripcionGuardada(iniciada.suscripcionId)).toMatchObject({ estado: "pendiente", medio: "transferencia", debitos: [] });
    const [cobro, ...otros] = await cobrosDe(iniciada.suscripcionId);
    expect(otros).toEqual([]);
    expect(cobro).toMatchObject({ estado: "pendiente", medio: "transferencia", concepto: "periodo", monto: 29900, clienta: clienta.id });
    expect(new Date(cobro!.venceEl!).toISOString()).toBe(vence);
    expect(clavesPedidas(deps.proveedor)).toEqual([]);
  });

  it("por transferencia devuelve el cobroId del primer período", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();

    const iniciada = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));

    const [cobro] = await cobrosDe(iniciada.suscripcionId);
    expect(iniciada.cobroId).toBe(cobro?.id);
    // Pedirla de nuevo igual devuelve el mismo cobro, sin crear otro.
    expect(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps)).toEqual(iniciada);
    expect(await cobrosDe(iniciada.suscripcionId)).toHaveLength(1);
  });

  it("sin datos de transferencia se rechaza con su mensaje", async () => {
    await fijarDatosDeTransferencia("   ");
    const clienta = await crearClienta({ sinSuscripcion: true });

    const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { medio: "transferencia" }), deps));

    expect(error).toBeInstanceOf(ReglaIncumplida);
    expect((error as Error).message).toBe("La transferencia no está disponible.");
    expect(await suscripcionesDe(clienta)).toEqual([]);
  });
});

describe("un corte al pedir el débito (D58, D74)", () => {
  it("si Mercado Pago no responde, la suscripción queda pendiente con su débito pedido y sin id", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");

    const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta), deps));

    expect(error).toBeInstanceOf(ProveedorNoRespondio);
    expect((error as Error).message).toBe(MENSAJE_PROVEEDOR_NO_RESPONDIO);
    const [guardada, ...otras] = await suscripcionesDe(clienta);
    expect(otras).toEqual([]);
    expect(guardada).toMatchObject({ estado: "pendiente", medio: "automatico" });
    expect(guardada?.debitos).toEqual([expect.objectContaining({ intento: 1, estado: "pedido", vigente: true, idDelDebito: null })]);
  });

  it("pedirla de nuevo manda la misma X-Idempotency-Key y completa ese débito", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));

    const iniciada = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));

    expect(clavesPedidas(deps.proveedor)).toEqual([`${iniciada.referencia}-1`, `${iniciada.referencia}-1`]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    const debitos = (await suscripcionGuardada(iniciada.suscripcionId)).debitos ?? [];
    expect(debitos).toHaveLength(1);
    expect(debitos[0]).toMatchObject({ intento: 1, estado: "pendiente", vigente: true, urlDePago: iniciada.urlDePago });
  });

  it.each([
    ["un 5xx", new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, 502, "crearSuscripcion")],
    ["un 2xx con un cuerpo que no sirve", new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, 201, "crearSuscripcion")],
    ["una conexión cortada", new ProveedorNoRespondio("crearSuscripcion")],
  ])("con %s el débito queda pedido, el intento no sube y el reintento completa el mismo débito con la misma clave", async (_caso, falla) => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const conCorte = { ...deps, proveedor: conUnaRespuestaPerdida(deps.proveedor, falla) };

    expect(await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), conCorte))).toBe(falla);
    const [cortada] = await suscripcionesDe(clienta);
    expect(cortada?.debitos).toEqual([expect.objectContaining({ intento: 1, estado: "pedido", idDelDebito: null })]);

    const iniciada = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), conCorte));

    expect(clavesPedidas(deps.proveedor)).toEqual([`${iniciada.referencia}-1`, `${iniciada.referencia}-1`]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect((await suscripcionGuardada(iniciada.suscripcionId)).debitos).toEqual([
      expect.objectContaining({ intento: 1, estado: "pendiente", vigente: true, urlDePago: iniciada.urlDePago }),
    ]);
  });

  it("un 4xx sube con su error y deja el débito cancelado sin id (Mercado Pago no creó nada); pedirlo de nuevo pide el intento siguiente", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const { proveedor, negativa } = queSeNiega(deps.proveedor, 1);

    expect(await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), { ...deps, proveedor }))).toBe(negativa);
    const [guardada] = await suscripcionesDe(clienta);
    expect(guardada?.debitos).toEqual([expect.objectContaining({ intento: 1, estado: "cancelado", vigente: false, idDelDebito: null })]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(0);

    const iniciada = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), { ...deps, proveedor }));
    expect(clavesPedidas(deps.proveedor)).toEqual([`${iniciada.referencia}-1`, `${iniciada.referencia}-2`]);
    expect((await suscripcionGuardada(iniciada.suscripcionId)).debitos).toEqual([
      expect.objectContaining({ intento: 1, estado: "cancelado", vigente: false }),
      expect.objectContaining({ intento: 2, estado: "pendiente", vigente: true, urlDePago: iniciada.urlDePago }),
    ]);
  });

  it("con otras condiciones sobre un débito pedido sin id, primero lo completa con su clave y sus condiciones, y después lo cancela", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));

    const anual = automatica(await iniciarSuscripcion(req, pedidoPara(clienta, { periodicidad: "anual" }), deps));

    expect(clavesPedidas(deps.proveedor)).toEqual([`${anual.referencia}-1`, `${anual.referencia}-1`, `${anual.referencia}-2`]);
    expect(pedidosAlFalso(deps.proveedor).map(({ periodicidad, monto }) => `${periodicidad} ${monto}`)).toEqual([
      "mensual 29900",
      "mensual 29900",
      "anual 287040",
    ]);
    const [anterior, nuevo] = (await suscripcionGuardada(anual.suscripcionId)).debitos ?? [];
    expect(anterior?.idDelDebito).toMatch(/^debito-falso-/);
    expect(anterior).toMatchObject({ intento: 1, vigente: false, estado: "cancelado" });
    expect(nuevo).toMatchObject({ intento: 2, vigente: true, estado: "pendiente" });
  });

  it("un cobro de un débito pedido sin id se reintenta: cuando se completa el id, extiende y no abre cobroDuplicado", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const [cortada] = await suscripcionesDe(clienta);
    // Lo que Mercado Pago creó con esa clave: la clienta lo autoriza y Mercado Pago cobra el primer período.
    const enElProveedor = await deps.proveedor.crearSuscripcion(pedidosAlFalso(deps.proveedor)[0]!, `${cortada!.referencia}-1`);
    deps.proveedor.autorizarDebito(enElProveedor.id);
    const { pago } = deps.proveedor.cobrarDebito(enElProveedor.id, "aprobado");
    const aviso = deps.proveedor.verificarAviso(deps.proveedor.avisoFirmadoDe(pago, "payment"));
    const { id: avisoId } = await guardarAviso(payload, aviso!, deps.reloj.ahora());

    expect(await procesarAviso(payload, avisoId, deps)).toBe("fallido");
    expect(await cobrosDe(cortada!.id)).toEqual([]);
    expect(await revisionesDe(clienta)).toEqual([]);

    await iniciarSuscripcion(req, pedidoPara(clienta), deps);
    expect(await procesarAviso(payload, avisoId, deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(cortada!.id);
    expect(guardada.estado).toBe("activa");
    expect(guardada.pagadoHasta).not.toBeNull();
    expect(guardada.debitos).toEqual([expect.objectContaining({ idDelDebito: enElProveedor.id, vigente: true })]);
    expect(await cobrosDe(cortada!.id)).toEqual([expect.objectContaining({ estado: "aprobado", idDelPago: pago.id })]);
    expect(await revisionesDe(clienta)).toEqual([]);
  });
});

describe("la dirección de vuelta (D60)", () => {
  it("una urlDeRetorno fuera de URLS_DE_RETORNO_PERMITIDAS se rechaza con su mensaje y no crea nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    for (const urlDeRetorno of ["https://otro.ejemplo.invalid/alta", "https://axs.ejemplo.invalid.otro.invalid/alta", "https://axs.ejemplo.invalid/otra"]) {
      const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { urlDeRetorno }), deps));
      expect(error, urlDeRetorno).toBeInstanceOf(ReglaIncumplida);
      expect((error as Error).message).toBe("Esa dirección de vuelta no está permitida.");
    }
    expect(await suscripcionesDe(clienta)).toEqual([]);
    expect(clavesPedidas(deps.proveedor)).toEqual([]);
  });

  it("una http también", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const error = await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { urlDeRetorno: "http://axs.ejemplo.invalid/alta/listo" }), deps));

    expect(error).toBeInstanceOf(ReglaIncumplida);
    expect((error as Error).message).toBe("Esa dirección de vuelta no está permitida.");
    expect(await suscripcionesDe(clienta)).toEqual([]);
  });

  it("vale la que empieza con una permitida, con su mismo origen y debajo de su ruta; nada sin la variable", () => {
    const entorno = { URLS_DE_RETORNO_PERMITIDAS: PERMITIDAS };
    expect(urlDeRetornoPermitida("https://axs.ejemplo.invalid/alta", entorno)).toBe(true);
    expect(urlDeRetornoPermitida("https://axs.ejemplo.invalid/alta/listo/abc?x=1", entorno)).toBe(true);
    expect(urlDeRetornoPermitida("https://panel.ejemplo.invalid/admin/suscripcion", entorno)).toBe(true);
    expect(urlDeRetornoPermitida("https://axs.ejemplo.invalid/altas", entorno)).toBe(false);
    expect(urlDeRetornoPermitida("https://usuaria@axs.ejemplo.invalid/alta", entorno)).toBe(false);
    expect(urlDeRetornoPermitida("https://axs.ejemplo.invalid:8443/alta", entorno)).toBe(false);
    expect(urlDeRetornoPermitida("no es una dirección", entorno)).toBe(false);
    expect(urlDeRetornoPermitida("https://axs.ejemplo.invalid/alta", {})).toBe(false);
    expect(urlDeRetornoPermitida("https://axs.ejemplo.invalid/alta", { URLS_DE_RETORNO_PERMITIDAS: "http://axs.ejemplo.invalid/alta" })).toBe(false);
  });
});

describe("pedirDebito", () => {
  it("con vigenteAlAutorizar agrega un débito que no es vigente con su inicio, y el vigente sigue", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const iniciada = await iniciarSuscripcion(await comoAxs(), pedidoPara(clienta), deps);
    const inicio = new Date("2027-04-10T12:00:00-03:00");

    const creado = await pedirDebito(payload, iniciada.suscripcionId, deps, { inicio, vigenteAlAutorizar: true });

    const [vigente, nuevo] = (await suscripcionGuardada(iniciada.suscripcionId)).debitos ?? [];
    expect(vigente).toMatchObject({ intento: 1, vigente: true, estado: "pendiente" });
    expect(nuevo).toMatchObject({ intento: 2, vigente: false, estado: "pendiente", idDelDebito: creado.idDelDebito, urlDePago: creado.urlDePago });
    expect(new Date(nuevo!.inicio!).toISOString()).toBe(inicio.toISOString());
    expect(pedidosAlFalso(deps.proveedor)[1]).toMatchObject({ inicio, correoDelPagador: "lucia.benitez@ejemplo.invalid", urlDeRetorno: RETORNO });
    expect(deps.proveedor.llamadas.some((llamada) => llamada.metodo === "cancelarSuscripcion")).toBe(false);
  });
});

describe("descartar una suscripción pendiente (B3, D62)", () => {
  it("descartar una pendiente cancela su débito en Mercado Pago, anula su cobro de transferencia y deja crear otra para la misma clienta", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const automaticaIniciada = await iniciarSuscripcion(req, pedidoPara(clienta), deps);
    const idDelDebito = (await suscripcionGuardada(automaticaIniciada.suscripcionId)).debitos?.[0]?.idDelDebito;

    await descartarSuscripcionPendiente(req, automaticaIniciada.suscripcionId, deps);

    const descartada = await suscripcionGuardada(automaticaIniciada.suscripcionId);
    expect(descartada).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });
    expect(new Date(descartada.terminadaEn!).toISOString()).toBe(deps.reloj.ahora().toISOString());
    expect(descartada.debitos).toEqual([expect.objectContaining({ idDelDebito, estado: "cancelado", vigente: false })]);
    expect(descartada.historial?.at(-1)).toMatchObject({ de: "pendiente", a: "dadaDeBaja" });
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion").map((llamada) => llamada.argumentos[0])).toEqual([idDelDebito]);

    const transferencia = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));
    await descartarSuscripcionPendiente(req, transferencia.suscripcionId, deps);

    expect(await cobrosDe(transferencia.suscripcionId)).toEqual([expect.objectContaining({ id: transferencia.cobroId, estado: "anulado" })]);
    expect(await suscripcionGuardada(transferencia.suscripcionId)).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });

    await expect(iniciarSuscripcion(req, pedidoPara(clienta), deps)).resolves.toMatchObject({ medio: "automatico" });
    expect(await suscripcionesDe(clienta)).toHaveLength(3);
  });

  it("si la cancelación falla, el débito queda cancelando (la conciliación la repite: tarea 19)", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const iniciada = await iniciarSuscripcion(req, pedidoPara(clienta), deps);
    deps.proveedor.fallarCancelacion(1);

    await descartarSuscripcionPendiente(req, iniciada.suscripcionId, deps);

    const descartada = await suscripcionGuardada(iniciada.suscripcionId);
    expect(descartada.estado).toBe("dadaDeBaja");
    expect(descartada.debitos).toEqual([expect.objectContaining({ estado: "cancelando", vigente: false })]);
  });

  it("descartar una pendiente cuyo débito quedó pedido sin id lo completa con su misma clave y lo cancela", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const [cortada] = await suscripcionesDe(clienta);

    await descartarSuscripcionPendiente(req, cortada!.id, deps);

    expect(clavesPedidas(deps.proveedor)).toEqual([`${cortada!.referencia}-1`, `${cortada!.referencia}-1`]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    const descartada = await suscripcionGuardada(cortada!.id);
    expect(descartada.estado).toBe("dadaDeBaja");
    expect(descartada.debitos).toEqual([expect.objectContaining({ estado: "cancelado", idDelDebito: expect.stringMatching(/^debito-falso-/) })]);
  });

  it("una suscripción con un cobro aprobado no se descarta", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const pendiente = await crearSuscripcion(clienta, { estado: "pendiente", pagadoHasta: null, inicioDelServicio: null });
    await crearCobro(clienta, { suscripcion: pendiente.id, estado: "aprobado", aprobadoEn: new Date().toISOString() });
    const activa = await crearClienta({ sinSuscripcion: true });
    const pagada = await crearSuscripcion(activa);

    for (const id of [pendiente.id, pagada.id]) {
      const error = await rechazo(descartarSuscripcionPendiente(await comoAxs(), id, deps));
      expect(error).toBeInstanceOf(ReglaIncumplida);
      expect((error as Error).message).toBe("Solo se descarta una suscripción pendiente que nunca se pagó.");
    }
    expect((await suscripcionGuardada(pendiente.id)).estado).toBe("pendiente");
    expect((await suscripcionGuardada(pagada.id)).estado).toBe("activa");
  });

  it("descartar con una transferencia informada y sin rechazar se niega con su mensaje sin cambiar nada", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    // Una suscripción con su débito y, además, el cobro de una transferencia que la persona ya informó (el cambio de medio del alta, D52).
    const iniciada = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const cobro = await crearCobro(clienta, {
      suscripcion: iniciada.suscripcionId,
      medio: "transferencia",
      venceEl: new Date(deps.reloj.ahora().getTime() + 72 * MS_DE_UNA_HORA).toISOString(),
    });
    await informarTransferencia(await peticionDeSistema(), cobro.id, "Banco de Formosa, el martes", deps);
    const antes = { suscripcion: await suscripcionGuardada(iniciada.suscripcionId), cobros: await cobrosDe(iniciada.suscripcionId) };
    const llamadasAntes = deps.proveedor.llamadas.length;

    const error = await rechazo(descartarSuscripcionPendiente(req, iniciada.suscripcionId, deps));

    expect(error).toBeInstanceOf(ReglaIncumplida);
    expect((error as Error).message).toBe("Hay una transferencia informada esperando la confirmación.");
    expect(MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA).toBe("Hay una transferencia informada esperando la confirmación.");
    expect(await suscripcionGuardada(iniciada.suscripcionId)).toEqual(antes.suscripcion);
    expect(await cobrosDe(iniciada.suscripcionId)).toEqual(antes.cobros);
    expect(antes.cobros).toEqual([expect.objectContaining({ estado: "pendiente", transferencia: expect.objectContaining({ informadaEn: expect.any(String) }) })]);
    expect(antes.suscripcion.debitos).toEqual([expect.objectContaining({ vigente: true })]);
    expect(deps.proveedor.llamadas).toHaveLength(llamadasAntes);
  });

  // Regresión: el 5 ya lo hacía y la guarda nueva no lo cambia.
  it("descartar con la transferencia rechazada, sí", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const iniciada = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));
    await informarTransferencia(await peticionDeSistema(), iniciada.cobroId, "Banco de Formosa, el martes", deps);
    await rechazarTransferencia(req, iniciada.cobroId, "No vimos el ingreso.", deps);

    await descartarSuscripcionPendiente(req, iniciada.suscripcionId, deps);

    expect(await suscripcionGuardada(iniciada.suscripcionId)).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });
    expect(await cobrosDe(iniciada.suscripcionId)).toEqual([expect.objectContaining({ estado: "rechazado" })]);
  });

  // Regresión: el 5 ya lo hacía y la guarda nueva no lo cambia.
  it("descartar con la transferencia pendiente sin informar, sí", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const iniciada = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));

    await descartarSuscripcionPendiente(req, iniciada.suscripcionId, deps);

    expect(await suscripcionGuardada(iniciada.suscripcionId)).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });
    expect(await cobrosDe(iniciada.suscripcionId)).toEqual([expect.objectContaining({ estado: "anulado" })]);
  });

  it("la Titular no descarta", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const iniciada = await iniciarSuscripcion(await peticionDeSistema(), pedidoPara(clienta), deps);

    const error = await rechazo(descartarSuscripcionPendiente(await peticionDe(await crearDuena(clienta)), iniciada.suscripcionId, deps));

    expect(error).toBeInstanceOf(PermisoDenegado);
    expect((await suscripcionGuardada(iniciada.suscripcionId)).estado).toBe("pendiente");
  });

  it("el actor de sistema también descarta", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const iniciada = await iniciarSuscripcion(await peticionDeSistema(), pedidoPara(clienta), deps);

    await descartarSuscripcionPendiente(await peticionDeSistema(), iniciada.suscripcionId, deps);

    expect((await suscripcionGuardada(iniciada.suscripcionId)).estado).toBe("dadaDeBaja");
  });

  it("un pago del débito descartado que llega después abre reembolsoPedido y no activa nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const iniciada = await iniciarSuscripcion(req, pedidoPara(clienta), deps);
    const idDelDebito = (await suscripcionGuardada(iniciada.suscripcionId)).debitos![0]!.idDelDebito!;
    // La clienta lo autorizó en otra pestaña y la cancelación no entra: Mercado Pago lo cobra igual.
    deps.proveedor.autorizarDebito(idDelDebito);
    deps.proveedor.fallarCancelacion(1);
    await descartarSuscripcionPendiente(req, iniciada.suscripcionId, deps);
    const { pago } = deps.proveedor.cobrarDebito(idDelDebito, "aprobado");
    const aviso = deps.proveedor.verificarAviso(deps.proveedor.avisoFirmadoDe(pago, "payment"));

    expect(await procesarAviso(payload, (await guardarAviso(payload, aviso!, deps.reloj.ahora())).id, deps)).toBe("procesado");

    const guardada = await suscripcionGuardada(iniciada.suscripcionId);
    expect(guardada).toMatchObject({ estado: "dadaDeBaja", pagadoHasta: null, inicioDelServicio: null });
    expect((await revisionesDe(clienta)).map((revision) => revision.tipo)).toEqual(["reembolsoPedido"]);
  });
});

describe("el correo de quien paga es un dato personal", () => {
  it("lo ve quien tiene cobros.ver de ese cliente; una persona sin cobros.ver no recibe el campo", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const iniciada = await iniciarSuscripcion(await peticionDeSistema(), pedidoPara(clienta), deps);

    const deLaTitular = await pedir("GET", `/api/suscripciones/${iniciada.suscripcionId}`, { como: await crearDuena(clienta) });
    expect(deLaTitular.status).toBe(200);
    expect(await deLaTitular.json()).toMatchObject({ correoDelPagador: "lucia.benitez@ejemplo.invalid", urlDeRetorno: RETORNO });

    const deLaEditora = await pedir("GET", `/api/suscripciones/${iniciada.suscripcionId}`, { como: await crearEditora(clienta) });
    expect(deLaEditora.status).toBe(403);
    expect(await deLaEditora.text()).not.toContain("lucia.benitez");

    // La segunda barrera, aparte del acceso de la colección: el acceso de lectura de cada campo pide `cobros.ver`.
    const editora = await peticionDe(await crearEditora(clienta));
    for (const nombre of ["correoDelPagador", "urlDeRetorno"]) {
      const campo = Suscripciones.fields.find((uno) => "name" in uno && uno.name === nombre);
      const leer = campo && "access" in campo ? campo.access?.read : undefined;
      expect(leer, nombre).toBeTypeOf("function");
      expect(await leer!({ req: editora } as never), nombre).toBe(false);
    }
  });
});

describe("ronda 1 de la revisión: completar sin pedir otro, el 4xx y lo que se le muestra a quien paga", () => {
  it("dos pedidos iguales a la vez después de un corte crean un solo débito en el proveedor y no cancelan nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    deps.proveedor.demorar("crearSuscripcion", 40);

    const [una, otra] = await Promise.all([
      iniciarSuscripcion(req, pedidoPara(clienta), deps),
      iniciarSuscripcion(req, pedidoPara(clienta), deps),
    ]);

    expect(automatica(una).urlDePago).toBe(automatica(otra).urlDePago);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect(new Set(clavesPedidas(deps.proveedor))).toEqual(new Set([`${una.referencia}-1`]));
    expect(deps.proveedor.llamadas.some((llamada) => llamada.metodo === "cancelarSuscripcion")).toBe(false);
    expect((await suscripcionGuardada(una.suscripcionId)).debitos).toEqual([
      expect.objectContaining({ intento: 1, estado: "pendiente", vigente: true }),
    ]);
  });

  it("completar un débito que otro pedido ya completó devuelve ese débito y no agrega ni cancela nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const iniciada = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const llamadas = deps.proveedor.llamadas.length;

    const devuelto = await completarDebitoCortado(payload, iniciada.suscripcionId, deps);

    const [fila, ...otras] = (await suscripcionGuardada(iniciada.suscripcionId)).debitos ?? [];
    expect(otras).toEqual([]);
    expect(devuelto).toEqual({ idDelDebito: fila?.idDelDebito, urlDePago: iniciada.urlDePago });
    expect(deps.proveedor.llamadas.length).toBe(llamadas);
  });

  it("después de un 4xx, la pendiente se descarta, deja crear otra y el cliente se puede borrar", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const { proveedor } = queSeNiega(deps.proveedor, 1);
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), { ...deps, proveedor }));
    const [trabada] = await suscripcionesDe(clienta);

    await descartarSuscripcionPendiente(req, trabada!.id, deps);
    expect(await suscripcionGuardada(trabada!.id)).toMatchObject({ estado: "dadaDeBaja", motivoDeBaja: "descartada" });
    expect(deps.proveedor.llamadas.some((llamada) => llamada.metodo === "cancelarSuscripcion")).toBe(false);
    await expect(iniciarSuscripcion(req, pedidoPara(clienta), deps)).resolves.toMatchObject({ medio: "automatico" });

    const otraClienta = await crearClienta({ sinSuscripcion: true });
    await rechazo(iniciarSuscripcion(req, pedidoPara(otraClienta), { ...deps, proveedor: queSeNiega(deps.proveedor, 1).proveedor }));
    await payload.delete({ collection: "clientas", id: otraClienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect((await payload.count({ collection: "clientas", where: { id: { equals: otraClienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("un corte y después un 4xx al completarlo en el descarte: el débito queda cancelado y la pendiente se descarta igual", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const [cortada] = await suscripcionesDe(clienta);

    await descartarSuscripcionPendiente(req, cortada!.id, { ...deps, proveedor: queSeNiega(deps.proveedor, 1).proveedor });

    const descartada = await suscripcionGuardada(cortada!.id);
    expect(descartada.estado).toBe("dadaDeBaja");
    expect(descartada.debitos).toEqual([expect.objectContaining({ intento: 1, estado: "cancelado", vigente: false, idDelDebito: null })]);
  });

  it("un 5xx al completarlo en el descarte no cambia nada: el débito sigue pedido y el error sube", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const [cortada] = await suscripcionesDe(clienta);
    const falla = new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, 503, "crearSuscripcion");

    expect(await rechazo(descartarSuscripcionPendiente(req, cortada!.id, { ...deps, proveedor: conUnaRespuestaPerdida(deps.proveedor, falla) }))).toBe(falla);

    const guardada = await suscripcionGuardada(cortada!.id);
    expect(guardada.estado).toBe("pendiente");
    expect(guardada.debitos).toEqual([expect.objectContaining({ intento: 1, estado: "pedido", idDelDebito: null })]);
  });

  it("la dirección de vuelta se guarda y se manda normalizada, como la validó la regla", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const iniciada = await iniciarSuscripcion(await comoAxs(), pedidoPara(clienta, { urlDeRetorno: " https://AXS.ejemplo.invalid/alta\\listo " }), deps);

    expect((await suscripcionGuardada(iniciada.suscripcionId)).urlDeRetorno).toBe("https://axs.ejemplo.invalid/alta/listo");
    expect(pedidosAlFalso(deps.proveedor)[0]?.urlDeRetorno).toBe("https://axs.ejemplo.invalid/alta/listo");
  });

  it("por transferencia, pedirla igual con el plazo vencido anula ese cobro y da otro con un plazo nuevo", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const primera = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));
    deps.reloj.avanzar(73 * MS_DE_UNA_HORA);

    const segunda = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));

    expect(segunda.suscripcionId).toBe(primera.suscripcionId);
    expect(segunda.cobroId).not.toBe(primera.cobroId);
    expect(segunda.venceEl).toBe(new Date(deps.reloj.ahora().getTime() + 72 * MS_DE_UNA_HORA).toISOString());
    expect((await cobrosDe(primera.suscripcionId)).map(({ id, estado }) => ({ id, estado }))).toEqual([
      { id: primera.cobroId, estado: "anulado" },
      { id: segunda.cobroId, estado: "pendiente" },
    ]);
  });

  it("por transferencia, con el plazo vencido pero la transferencia informada, devuelve el mismo cobro", async () => {
    await fijarDatosDeTransferencia(DATOS_DE_AXS);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const primera = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));
    await payload.update({
      collection: "cobros",
      id: primera.cobroId,
      data: { transferencia: { informadaEn: deps.reloj.ahora().toISOString(), datosQueInformo: "Desde el Banco de Formosa" } },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    deps.reloj.avanzar(73 * MS_DE_UNA_HORA);

    const segunda = porTransferencia(await iniciarSuscripcion(req, pedidoPara(clienta, { medio: "transferencia" }), deps));

    expect(segunda.cobroId).toBe(primera.cobroId);
    expect(await cobrosDe(primera.suscripcionId)).toHaveLength(1);
  });

  it.each(["pausado", "cancelado"] as const)("pedirlo igual con el débito vigente %s en Mercado Pago pide uno nuevo en vez de devolver su link", async (estado) => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const primera = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    await fijarDebitos(primera.suscripcionId, (filas) => filas.map((fila) => ({ ...fila, estado })));

    const segunda = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));

    expect(segunda.urlDePago).not.toBe(primera.urlDePago);
    const [muerto, nuevo] = (await suscripcionGuardada(primera.suscripcionId)).debitos ?? [];
    expect(muerto).toMatchObject({ intento: 1, vigente: false });
    expect(["cancelando", "cancelado"]).toContain(muerto?.estado);
    expect(nuevo).toMatchObject({ intento: 2, vigente: true, estado: "pendiente", urlDePago: segunda.urlDePago });
  });

  it("pasar los débitos a cancelando se niega si hay uno pidiéndose sin id, y no cambia nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
    await rechazo(iniciarSuscripcion(await comoAxs(), pedidoPara(clienta), deps));
    const [cortada] = await suscripcionesDe(clienta);

    const error = await rechazo(conCandado(payload, cortada!.referencia, (r) => pasarDebitosACancelando(r, cortada!.id)));

    expect(error).toBeInstanceOf(DebitoPidiendose);
    expect((await suscripcionGuardada(cortada!.id)).debitos).toEqual([expect.objectContaining({ estado: "pedido", vigente: true })]);
  });

  it("descartar mientras otro pedido pide un débito: lo completa con su misma clave, lo cancela, y ese pedido no devuelve su link", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const iniciada = await iniciarSuscripcion(req, pedidoPara(clienta), deps);
    const enEspera = conElProximoEnEspera(deps.proveedor);
    const enCurso = pedirDebito(payload, iniciada.suscripcionId, { ...deps, proveedor: enEspera.proveedor }, { vigenteAlAutorizar: true });
    const resultado = rechazo(enCurso);
    await enEspera.llego;

    await descartarSuscripcionPendiente(req, iniciada.suscripcionId, deps);
    enEspera.soltar();

    const error = await resultado;
    expect(error).toBeInstanceOf(ReglaIncumplida);
    expect((error as Error).message).toBe("Ese pedido de pago ya no vale: pedilo de nuevo.");
    const descartada = await suscripcionGuardada(iniciada.suscripcionId);
    expect(descartada.estado).toBe("dadaDeBaja");
    expect(descartada.debitos).toEqual([
      expect.objectContaining({ intento: 1, estado: "cancelado", vigente: false }),
      expect.objectContaining({ intento: 2, estado: "cancelado", vigente: false, idDelDebito: expect.stringMatching(/^debito-falso-/) }),
    ]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(2);
  });
});

describe("ronda 2 de la revisión: lo que no es una negativa, el débito creado que nadie cancelaba y la reserva bajo el candado", () => {
  it.each([409, 408, 429])("un %s no es una negativa: el débito queda pedido y el reintento completa el mismo con la misma clave", async (estadoHttp) => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const conCorte = { ...deps, proveedor: conUnaRespuestaPerdida(deps.proveedor, new ErrorDelProveedor(MENSAJE_PROVEEDOR_NO_RESPONDIO, estadoHttp, "crearSuscripcion")) };

    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), conCorte));
    const [cortada] = await suscripcionesDe(clienta);
    expect(cortada?.debitos).toEqual([expect.objectContaining({ intento: 1, estado: "pedido", vigente: true, idDelDebito: null })]);

    const iniciada = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), conCorte));
    expect(clavesPedidas(deps.proveedor)).toEqual([`${iniciada.referencia}-1`, `${iniciada.referencia}-1`]);
    expect(deps.proveedor.cantidadDeDebitos).toBe(1);
    expect((await suscripcionGuardada(iniciada.suscripcionId)).debitos).toEqual([
      expect.objectContaining({ intento: 1, estado: "pendiente", vigente: true, urlDePago: iniciada.urlDePago }),
    ]);
  });

  it("un débito que una negativa dejó cancelado y después recibe su id pasa a cancelando y se le pide la cancelación", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));
    const [cortada] = await suscripcionesDe(clienta);
    const enEspera = conElProximoEnEspera(deps.proveedor);
    const primera = rechazo(completarDebitoCortado(payload, cortada!.id, { ...deps, proveedor: enEspera.proveedor }));
    await enEspera.llego;

    // Otro pedido de la misma fila recibe un 400 mientras el primero espera: la fila queda cancelada sin id.
    const { proveedor, negativa } = queSeNiega(deps.proveedor, 1);
    expect(await rechazo(completarDebitoCortado(payload, cortada!.id, { ...deps, proveedor }))).toBe(negativa);
    expect((await suscripcionGuardada(cortada!.id)).debitos).toEqual([expect.objectContaining({ estado: "cancelado", idDelDebito: null })]);
    enEspera.soltar();

    const error = await primera;
    expect(error).toBeInstanceOf(ReglaIncumplida);
    expect((error as Error).message).toBe("Ese pedido de pago ya no vale: pedilo de nuevo.");
    const [fila] = (await suscripcionGuardada(cortada!.id)).debitos ?? [];
    expect(fila?.idDelDebito).toMatch(/^debito-falso-/);
    expect(fila).toMatchObject({ estado: "cancelado", vigente: false });
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion").map((llamada) => llamada.argumentos[0])).toEqual([fila?.idDelDebito]);
  });

  it("dos pedidos iguales a la vez sin un vigente que sirva crean un solo débito nuevo y los dos reciben el mismo link", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const primera = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    await fijarDebitos(primera.suscripcionId, (filas) => filas.map((fila) => ({ ...fila, estado: "pausado" })));

    const [una, otra] = await Promise.all([
      iniciarSuscripcion(req, pedidoPara(clienta), deps),
      iniciarSuscripcion(req, pedidoPara(clienta), deps),
    ]);

    expect(automatica(una).urlDePago).toBe(automatica(otra).urlDePago);
    expect(automatica(una).urlDePago).not.toBe(primera.urlDePago);
    expect(deps.proveedor.cantidadDeDebitos).toBe(2);
    const debitos = (await suscripcionGuardada(primera.suscripcionId)).debitos ?? [];
    expect(debitos.map(({ intento, vigente }) => ({ intento, vigente }))).toEqual([
      { intento: 1, vigente: false },
      { intento: 2, vigente: true },
    ]);
  });

  it("la reserva decide y agrega bajo el mismo candado: con el débito de reserva ya agregado por otro pedido, lo completa con su clave en vez de pedir un tercero", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    const primera = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    await fijarDebitos(primera.suscripcionId, (filas) => filas.map((fila) => ({ ...fila, estado: "pausado" })));
    // El primer pedido agrega el intento 2 y se queda esperando a Mercado Pago.
    const enEspera = conElProximoEnEspera(deps.proveedor);
    const enCurso = iniciarSuscripcion(req, pedidoPara(clienta), { ...deps, proveedor: enEspera.proveedor });
    await enEspera.llego;

    const segunda = automatica(await iniciarSuscripcion(req, pedidoPara(clienta), deps));
    enEspera.soltar();
    const primeraDeLasDos = automatica(await enCurso);

    expect(segunda.urlDePago).toBe(primeraDeLasDos.urlDePago);
    expect(new Set(clavesPedidas(deps.proveedor).slice(1))).toEqual(new Set([`${primera.referencia}-2`]));
    expect(((await suscripcionGuardada(primera.suscripcionId)).debitos ?? []).map(({ intento }) => intento)).toEqual([1, 2]);
  });

  it("con otras condiciones, un 4xx al completar el débito cortado lo deja cancelado y sigue con el nuevo", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await comoAxs();
    deps.proveedor.fallarLaProximaLlamada("crearSuscripcion");
    await rechazo(iniciarSuscripcion(req, pedidoPara(clienta), deps));

    const anual = automatica(
      await iniciarSuscripcion(req, pedidoPara(clienta, { periodicidad: "anual" }), { ...deps, proveedor: queSeNiega(deps.proveedor, 1).proveedor }),
    );

    expect(clavesPedidas(deps.proveedor)).toEqual([`${anual.referencia}-1`, `${anual.referencia}-1`, `${anual.referencia}-2`]);
    const [cortada, nueva] = (await suscripcionGuardada(anual.suscripcionId)).debitos ?? [];
    expect(cortada).toMatchObject({ intento: 1, estado: "cancelado", vigente: false, idDelDebito: null });
    expect(nueva).toMatchObject({ intento: 2, estado: "pendiente", vigente: true, urlDePago: anual.urlDePago });
    expect(await suscripcionGuardada(anual.suscripcionId)).toMatchObject({ periodicidad: "anual", monto: 287040 });
  });
});
