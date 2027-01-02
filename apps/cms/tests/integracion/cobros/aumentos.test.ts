import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import type { Payload } from "payload";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { alSuceder, olvidarOyentes } from "@/cobros/eventos";
import type { MensajeDeCorreo } from "@/cobros/puertos";
import { aplicarAumentos } from "@/cobros/servicios/aumentos";
import { avanzar } from "@/cobros/servicios/avanzar";
import { oyenteDeCorreos } from "@/cobros/servicios/avisar";
import { claveDelCandadoDeUnaLista, tomarOtroCandado } from "@/cobros/servicios/candado";
import { CORREOS_INICIALES, lineaDelPrecioDeHoy } from "@/cobros/textos";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { Clienta, ListaDePrecios, Suscripcion } from "@/payload-types";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearClienta,
  crearCobro,
  crearCortesia,
  crearDuena,
  crearListaDePrecios,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDeSistema,
  quitarListaDePrecios,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";

/**
 * Los aumentos de precio y los cupones que terminan (diseño de suscripciones y cobros, sección 13; D2, D51, D60 y el ruling de la revisión
 * de la tarea 17). Una lista nueva vale para todas las suscripciones, cada una con su aviso: el correo `aumento` sale antes, la lista queda
 * con `primerAvisoEn` y ya no se edita, y el monto nuevo se aplica solo cuando el aviso de esa suscripción tiene `diasDeAvisoDeAumento`
 * días. La mensual paga el precio nuevo desde el día de vigencia; la anual, desde su renovación. Una cortesía no se toca.
 *
 * Las suscripciones están pagadas hasta el 10 de abril de 2027 a las 15:00 de Argentina. La lista nueva rige desde el 15 de abril de 2027
 * con el genérico a 32900 por mes. El aviso tiene 30 días. Cada test empieza sin suscripciones, sin avisos y sin otras listas.
 */

const PAGADO_HASTA = new Date("2027-04-10T15:00:00.000-03:00").toISOString();
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const AVISADA = "Una lista de precios que ya se avisó no se cambia: creá una nueva.";

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;
let listas: ListaDePrecios[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(async () => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: "2027-03-10T12:00:00-03:00" });
  alSuceder(oyenteDeCorreos(() => deps));
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  for (const collection of ["sucesos-pendientes", "revisiones-de-cobros", "cobros", "suscripciones", "avisos-enviados"] as const) {
    await payload.db.deleteMany({ collection, where: { id: { exists: true } } });
  }
});

afterEach(async () => {
  olvidarOyentes();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const lista of listas) await quitarListaDePrecios(lista);
  listas = [];
});

/** La lista que rige desde ese día con el genérico a ese precio mensual. Se quita al terminar el test. */
async function unaLista(vigenteDesde: string, mensual = 32900, datos: Partial<ListaDePrecios> = {}): Promise<ListaDePrecios> {
  const lista = await crearListaDePrecios({
    vigenteDesde: `${vigenteDesde}T00:00:00.000Z`,
    generico: { nombre: "Plan genérico", descripcion: "El plan genérico de prueba.", mensual },
    ...datos,
  });
  listas.push(lista);
  return lista;
}

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
  titular: UsuarioDeTest;
  pagadora: string;
  idDelDebito: string | null;
}

/** Una clienta con su titular y una suscripción automática mensual, pagando 29900, con su débito autorizado en el falso. */
async function unCaso(datos: Partial<Suscripcion> = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Mirta Acosta ${contador}`, dominio: `mirta-${contador}.ejemplo.invalid` });
  const titular = await crearDuena(clienta);
  const pagadora = `pagadora-${contador}@ejemplo.invalid`;
  const referencia = nuevaReferencia();
  const automatica = (datos.medio ?? "automatico") === "automatico";
  const debito = automatica
    ? await deps.proveedor.crearSuscripcion(
        { referencia, monto: (datos.monto ?? 29900) as never, periodicidad: datos.periodicidad ?? "mensual", correoDelPagador: pagadora, urlDeRetorno: `${SITIO_DE_AXS}/alta`, motivo: "Servicio" },
        `${referencia}-1`,
      )
    : null;
  if (debito !== null) deps.proveedor.autorizarDebito(debito.id);
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "activa",
    inicioDelServicio: new Date("2027-01-10T15:00:00.000-03:00").toISOString(),
    pagadoHasta: PAGADO_HASTA,
    correoDelPagador: pagadora,
    debitos: debito === null ? [] : [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true }],
    ...datos,
  });
  return { clienta, suscripcion, titular, pagadora, idDelDebito: debito?.id ?? null };
}

async function leer(suscripcion: Pick<Suscripcion, "id">): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id: suscripcion.id, depth: 0, overrideAccess: true });
}

async function listaGuardada(lista: Pick<ListaDePrecios, "id">): Promise<ListaDePrecios> {
  return payload.findByID({ collection: "listas-de-precios", id: lista.id, depth: 0, overrideAccess: true });
}

function recibidos(para: string, asunto: string): MensajeDeCorreo[] {
  return deps.correo.enviados.filter((mensaje) => mensaje.para === para && mensaje.asunto === asunto);
}

async function montoEnElProveedor(caso: Caso): Promise<number> {
  return (await deps.proveedor.consultarSuscripcion(caso.idDelDebito!)).monto;
}

async function aumentosEl(iso: string) {
  deps.reloj.fijarEn(iso);
  return aplicarAumentos(payload, deps);
}

async function editarPrecios(lista: Pick<ListaDePrecios, "id">, mensual: number, req?: Parameters<typeof initTransaction>[0]) {
  return payload.update({
    collection: "listas-de-precios",
    id: lista.id,
    data: { generico: { nombre: "Plan genérico", descripcion: "El plan genérico de prueba.", mensual } },
    depth: 0,
    overrideAccess: true,
    ...(req === undefined ? { user: ACTOR_DE_SISTEMA } : { req }),
  });
}

describe("el aviso de un aumento", () => {
  it("una lista con vigenteDesde dentro de 30 días avisa a cada clienta con su precio de hoy y el nuevo", async () => {
    const caso = await unCaso();
    const otra = await unCaso();
    await unaLista("2027-04-15");

    await aumentosEl("2027-03-10T12:00:00-03:00");

    for (const una of [caso, otra]) {
      const [aviso, ...otros] = recibidos(una.titular.email, CORREOS_INICIALES.aumento.asunto);
      expect(otros).toEqual([]);
      expect(aviso?.texto).toContain("Desde el 15 de abril de 2027 la suscripción de");
      expect(aviso?.texto).toContain("pasa a $32.900 por período");
      expect(aviso?.texto).toContain(lineaDelPrecioDeHoy("$29.900"));
      expect(recibidos(una.pagadora, CORREOS_INICIALES.aumento.asunto)).toHaveLength(1);
    }
    // Avisar no cambia el monto.
    expect((await leer(caso.suscripcion)).monto).toBe(29900);

    await aumentosEl("2027-03-11T12:00:00-03:00");
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto)).toHaveLength(1);
  });

  it("mandado el primer aviso de una lista, la lista queda con primerAvisoEn y no se edita (D51)", async () => {
    await unCaso();
    const lista = await unaLista("2027-04-15");
    await expect(editarPrecios(lista, 31900)).resolves.toBeTruthy();

    await aumentosEl("2027-03-10T12:00:00-03:00");

    expect((await listaGuardada(lista)).primerAvisoEn).toBe(new Date("2027-03-10T12:00:00-03:00").toISOString());
    await expect(editarPrecios(lista, 30900)).rejects.toThrow(AVISADA);
    await expect(payload.delete({ collection: "listas-de-precios", id: lista.id, overrideAccess: true, user: ACTOR_DE_SISTEMA })).rejects.toThrow(AVISADA);
  });

  it("una lista sin ninguna suscripción afectada no se avisa ni se cierra", async () => {
    await unCaso();
    const lista = await unaLista("2027-04-15", 29900);

    await aumentosEl("2027-03-10T12:00:00-03:00");

    expect((await listaGuardada(lista)).primerAvisoEn ?? null).toBeNull();
    expect(deps.correo.enviados).toEqual([]);
  });

  it("una suscripción sin nadie a quien avisarle no recibe el aumento ni deja la lista avisada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const sinNadie = await crearSuscripcion(clienta, { pagadoHasta: PAGADO_HASTA, correoDelPagador: null, medio: "transferencia" });
    const lista = await unaLista("2027-04-15");

    await aumentosEl("2027-03-10T12:00:00-03:00");
    await aumentosEl("2027-05-20T12:00:00-03:00");

    expect((await listaGuardada(lista)).primerAvisoEn ?? null).toBeNull();
    expect((await leer(sinNadie)).monto).toBe(29900);
  });

  it("una edición de precios que tiene la lista mientras se avisa: el aviso espera y sale con los precios editados", async () => {
    const caso = await unCaso();
    const lista = await unaLista("2027-04-15");
    const edicion = await peticionDeSistema();
    await initTransaction(edicion);
    let aviso: Promise<unknown> | undefined;
    try {
      await tomarOtroCandado(edicion, claveDelCandadoDeUnaLista(lista.id));
      await editarPrecios(lista, 33900, edicion);
      aviso = aumentosEl("2027-03-10T12:00:00-03:00");
      await new Promise((resolver) => setTimeout(resolver, 300));
      expect(recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto)).toEqual([]);
      await commitTransaction(edicion);
    } catch (error) {
      await killTransaction(edicion);
      throw error;
    }
    await aviso;

    const [correo] = recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto);
    expect(correo?.texto).toContain("$33.900");
  });

  it("una edición que llega mientras se marca el primer aviso la encuentra avisada y se rechaza", async () => {
    await unCaso();
    const lista = await unaLista("2027-04-15");
    // El primer aviso, con el candado de la lista tomado y `primerAvisoEn` escrito sin confirmar todavía.
    const marca = await peticionDeSistema();
    await initTransaction(marca);
    let edicion: Promise<unknown> | undefined;
    try {
      await tomarOtroCandado(marca, claveDelCandadoDeUnaLista(lista.id));
      await payload.db.updateOne({ collection: "listas-de-precios", id: lista.id, data: { primerAvisoEn: new Date().toISOString() }, req: marca });
      edicion = editarPrecios(lista, 30900).then(
        () => "editada",
        (error: unknown) => (error instanceof Error ? error.message : String(error)),
      );
      await new Promise((resolver) => setTimeout(resolver, 300));
      await commitTransaction(marca);
    } catch (error) {
      await killTransaction(marca);
      throw error;
    }

    expect(await edicion).toBe(AVISADA);
    expect((await listaGuardada(lista)).generico.mensual).toBe(32900);
  });
});

describe("la aplicación de un aumento", () => {
  it("el día de vigencia cambia el monto de cada débito automático", async () => {
    const caso = await unCaso();
    const porTransferencia = await unCaso({ medio: "transferencia", debitos: [] });
    await unaLista("2027-04-15");
    await aumentosEl("2027-03-10T12:00:00-03:00");

    await aumentosEl("2027-04-14T23:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(29900);

    await aumentosEl("2027-04-15T00:30:00-03:00");
    const despues = await leer(caso.suscripcion);
    expect({ monto: despues.monto, montoSinCupon: despues.montoSinCupon }).toEqual({ monto: 32900, montoSinCupon: 32900 });
    expect(await montoEnElProveedor(caso)).toBe(32900);
    expect((await leer(porTransferencia.suscripcion)).monto).toBe(32900);

    // Otra corrida no vuelve a pedirle nada al proveedor.
    const llamadas = deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cambiarMontoDeSuscripcion").length;
    await aumentosEl("2027-04-16T10:00:00-03:00");
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cambiarMontoDeSuscripcion")).toHaveLength(llamadas);
  });

  it("una anual con la renovación atrasada no toma el precio nuevo antes de la fecha que dijo su aviso", async () => {
    const caso = await unCaso({ periodicidad: "anual", monto: 287040, montoSinCupon: 287040, estado: "enGracia" });
    await unaLista("2027-04-15");
    await aumentosEl("2027-03-10T12:00:00-03:00");
    const [aviso] = recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto);
    expect(aviso?.texto).toContain("Desde el 10 de abril de 2028");

    // El 10 de abril venció sin pagarse: la ventana de la renovación está abierta y el aviso ya tiene sus días.
    await aumentosEl("2027-05-01T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(287040);
    expect(await montoEnElProveedor(caso)).toBe(287040);

    // Pagada la renovación, la siguiente es la que dijo el aviso.
    await payload.update({ collection: "suscripciones", id: caso.suscripcion.id, data: { pagadoHasta: new Date("2028-04-10T15:00:00.000-03:00").toISOString(), estado: "activa" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await aumentosEl("2028-04-06T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(315840);
  });

  it("una anual cambia en su renovación", async () => {
    const caso = await unCaso({ periodicidad: "anual", monto: 287040, montoSinCupon: 287040, pagadoHasta: new Date("2027-08-01T15:00:00.000-03:00").toISOString() });
    await unaLista("2027-04-15");
    await aumentosEl("2027-03-10T12:00:00-03:00");
    const [aviso] = recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto);
    expect(aviso?.texto).toContain("Desde el 1 de agosto de 2027");
    expect(aviso?.texto).toContain("$315.840");

    await aumentosEl("2027-04-15T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(287040);

    await aumentosEl("2027-07-28T10:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(315840);
    expect(await montoEnElProveedor(caso)).toBe(315840);
  });

  it("una cortesía no se toca, tampoco una que antes pagaba", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    // Pasada a cortesía después de pagar: conserva su período pagado y su inicio.
    const cortesia = await crearCortesia(clienta, { pagadoHasta: PAGADO_HASTA, inicioDelServicio: new Date("2027-01-10T15:00:00.000-03:00").toISOString() });
    await crearDuena(clienta);
    await unaLista("2027-04-15");

    await aumentosEl("2027-03-10T12:00:00-03:00");
    await aumentosEl("2027-04-20T12:00:00-03:00");

    const despues = await leer(cortesia);
    expect({ monto: despues.monto, montoSinCupon: despues.montoSinCupon, updatedAt: despues.updatedAt }).toEqual({ monto: 0, montoSinCupon: 0, updatedAt: cortesia.updatedAt });
    expect(deps.correo.enviados).toEqual([]);
  });

  it("un débito pausado abre una revisión en lugar de fallar, y las demás suscripciones siguen", async () => {
    const pausada = await unCaso();
    await payload.update({
      collection: "suscripciones",
      id: pausada.suscripcion.id,
      data: { debitos: [{ ...pausada.suscripcion.debitos![0]!, estado: "pausado" }] },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const otra = await unCaso();
    await unaLista("2027-04-15");
    await aumentosEl("2027-03-10T12:00:00-03:00");

    const resumen = await aumentosEl("2027-04-15T12:00:00-03:00");
    await aumentosEl("2027-04-16T12:00:00-03:00");

    expect(resumen.fallidas).toBe(0);
    expect((await leer(pausada.suscripcion)).monto).toBe(29900);
    const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { suscripcion: { equals: pausada.suscripcion.id } }, depth: 0, overrideAccess: true });
    expect(docs.map((revision) => revision.tipo)).toEqual(["montoDistinto"]);
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cambiarMontoDeSuscripcion" && llamada.argumentos[0] === pausada.idDelDebito)).toEqual([]);
    expect((await leer(otra.suscripcion)).monto).toBe(32900);
  });

  it("si cobros:avanzar corre recién el día de vigencia, manda los avisos y no cambia ningún monto hasta que pasen los 30 días", async () => {
    const caso = await unCaso();
    const lista = await unaLista("2027-04-15");

    await aumentosEl("2027-04-15T12:00:00-03:00");
    const [aviso] = recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto);
    expect(aviso?.texto).toContain("Desde el 15 de mayo de 2027");
    expect((await listaGuardada(lista)).primerAvisoEn).toBe(new Date("2027-04-15T12:00:00-03:00").toISOString());
    expect((await leer(caso.suscripcion)).monto).toBe(29900);

    await aumentosEl("2027-05-15T11:59:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(29900);

    await aumentosEl("2027-05-15T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(32900);
  });

  it("una clienta que llegó después del aviso tiene su aumento 30 días después de su propio aviso", async () => {
    const primera = await unCaso();
    await unaLista("2027-04-15");
    await aumentosEl("2027-03-10T12:00:00-03:00");
    const nueva = await unCaso();

    await aumentosEl("2027-03-20T12:00:00-03:00");
    expect(recibidos(nueva.titular.email, CORREOS_INICIALES.aumento.asunto)).toHaveLength(1);

    await aumentosEl("2027-04-15T12:00:00-03:00");
    expect((await leer(primera.suscripcion)).monto).toBe(32900);
    expect((await leer(nueva.suscripcion)).monto).toBe(29900);

    await aumentosEl("2027-04-19T12:00:00-03:00");
    expect((await leer(nueva.suscripcion)).monto).toBe(32900);
  });

  it("un aumento con un cupón que le quedan períodos conserva el descuento", async () => {
    const caso = await unCaso({ monto: 26910, montoSinCupon: 29900, descuento: 2990, periodosConDescuento: 12 });
    await unaLista("2027-04-15");
    await aumentosEl("2027-03-10T12:00:00-03:00");
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto)[0]?.texto).toContain("$29.910");

    await aumentosEl("2027-04-15T12:00:00-03:00");

    const despues = await leer(caso.suscripcion);
    expect({ monto: despues.monto, montoSinCupon: despues.montoSinCupon }).toEqual({ monto: 29910, montoSinCupon: 32900 });
  });
});

describe("un aviso de aumento que no salió (ruling de la revisión de la tarea 17)", () => {
  it("sin adaptador no sale y el aumento no se aplica; cuando hay adaptador sale una vez y el aumento cuenta desde ahí", async () => {
    const caso = await unCaso();
    await unaLista("2027-04-15");
    const conAdaptador = deps.correo;
    deps.correo = Object.assign({ enviados: [] as MensajeDeCorreo[] }, { enviar: async () => "noSalio" as const });

    await aumentosEl("2027-03-10T12:00:00-03:00");
    await aumentosEl("2027-04-15T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(29900);

    deps.correo = conAdaptador;
    await aumentosEl("2027-04-16T12:00:00-03:00");
    await aumentosEl("2027-04-17T12:00:00-03:00");
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto)).toHaveLength(1);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto)[0]?.texto).toContain("Desde el 16 de mayo de 2027");
    expect((await leer(caso.suscripcion)).monto).toBe(29900);

    await aumentosEl("2027-05-16T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(32900);
  });

  it("uno que el adaptador rechazó no se reintenta y ese aumento no se aplica", async () => {
    const caso = await unCaso();
    await unaLista("2027-04-15");
    const conAdaptador = deps.correo;
    deps.correo = Object.assign({ enviados: [] as MensajeDeCorreo[] }, { enviar: async () => Promise.reject(new Error("El servidor de correo no acepta el pedido.")) });
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);

    await aumentosEl("2027-03-10T12:00:00-03:00");
    deps.correo = conAdaptador;
    await aumentosEl("2027-04-16T12:00:00-03:00");
    await aumentosEl("2027-06-16T12:00:00-03:00");

    expect(recibidos(caso.titular.email, CORREOS_INICIALES.aumento.asunto)).toEqual([]);
    expect((await leer(caso.suscripcion)).monto).toBe(29900);
  });
});

describe("los cupones que terminan", () => {
  /** Un período pagado de la suscripción: un cobro aprobado que extendió el servicio. */
  async function periodoPagado(caso: Caso, n: number): Promise<void> {
    await crearCobro(caso.clienta, {
      suscripcion: caso.suscripcion.id,
      estado: "aprobado",
      monto: 26910,
      aprobadoEn: new Date(`2027-0${n}-10T15:00:00.000-03:00`).toISOString(),
      periodoDesde: new Date(`2027-0${n}-10T15:00:00.000-03:00`).toISOString(),
      periodoHasta: new Date(`2027-0${n + 1}-10T15:00:00.000-03:00`).toISOString(),
    });
  }

  it("un cupón de tres períodos pasa al precio sin cupón después del tercero, con finDelDescuento", async () => {
    const caso = await unCaso({ monto: 26910, montoSinCupon: 29900, descuento: 2990, periodosConDescuento: 3 });
    await periodoPagado(caso, 1);
    await periodoPagado(caso, 2);

    await aumentosEl("2027-03-20T12:00:00-03:00");
    expect((await leer(caso.suscripcion)).monto).toBe(26910);
    expect(recibidos(caso.titular.email, CORREOS_INICIALES.finDelDescuento.asunto)).toEqual([]);

    await periodoPagado(caso, 3);
    await aumentosEl("2027-03-21T12:00:00-03:00");
    await aumentosEl("2027-03-22T12:00:00-03:00");

    expect((await leer(caso.suscripcion)).monto).toBe(29900);
    expect(await montoEnElProveedor(caso)).toBe(29900);
    const [correo, ...otros] = recibidos(caso.titular.email, CORREOS_INICIALES.finDelDescuento.asunto);
    expect(otros).toEqual([]);
    expect(correo?.texto).toContain("termina el 10 de abril de 2027");
    expect(correo?.texto).toContain("Desde ahí pagás $29.900");
  });

  it("avanzar es quien los termina: un cupón de un período, pagado, pasa al precio de lista en la corrida", async () => {
    const caso = await unCaso({ monto: 26910, montoSinCupon: 29900, descuento: 2990, periodosConDescuento: 1 });
    await periodoPagado(caso, 3);

    deps.reloj.fijarEn("2027-03-20T12:00:00-03:00");
    await avanzar(payload, deps);

    expect((await leer(caso.suscripcion)).monto).toBe(29900);
  });
});
