import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ErrorDelProveedor, ProveedorNoRespondio } from "@/cobros/puertos";
import type { PedidoDeCobroUnico, PedidoDeDebito } from "@/cobros/puertos";
import { pesos } from "@/cobros/dominio/dinero";
import { SECRETO_DE_AVISOS_DE_PRUEBA } from "../../soporte/entorno";
import { dependenciasDePrueba, proveedorFalso, relojFijo } from "../../soporte/cobros";

/** Cada test arma su propio proveedor: el falso guarda todo en memoria y ningún test ve lo de otro. */

const MONTO = pesos(29900);

function pedidoDeDebito(cambios: Partial<PedidoDeDebito> = {}): PedidoDeDebito {
  return {
    referencia: "abcdefghijklmnopqrstuvwx",
    monto: MONTO,
    periodicidad: "mensual",
    correoDelPagador: "clienta@ejemplo.test",
    urlDeRetorno: "https://axs.ejemplo.test/volver",
    motivo: "Servicio mensual",
    ...cambios,
  };
}

function pedidoDeCobroUnico(cambios: Partial<PedidoDeCobroUnico> = {}): PedidoDeCobroUnico {
  return {
    referencia: "zyxwvutsrqponmlkjihgfedc",
    titulo: "Diseño del sitio",
    monto: pesos(150000),
    cuotasMaximas: 3,
    vigenteDesde: new Date("2027-03-10T12:00:00-03:00"),
    venceEl: new Date("2027-03-20T12:00:00-03:00"),
    urlDeRetorno: "https://axs.ejemplo.test/volver",
    correoDelPagador: "clienta@ejemplo.test",
    ...cambios,
  };
}

describe("los débitos", () => {
  it("crearSuscripcion crea un débito pendiente con su link, y consultarSuscripcion lo devuelve", async () => {
    const falso = proveedorFalso();
    const creado = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    expect(creado.id).not.toBe("");
    expect(creado.urlDePago).toMatch(/^https:\/\//);
    expect(await falso.consultarSuscripcion(creado.id)).toEqual({
      id: creado.id,
      estado: "pendiente",
      referencia: "abcdefghijklmnopqrstuvwx",
      monto: MONTO,
    });
  });

  it("la misma clave de idempotencia no crea otro débito; una clave nueva sí", async () => {
    const falso = proveedorFalso();
    const primero = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    const repetido = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    const otro = await falso.crearSuscripcion(pedidoDeDebito(), "clave-2");
    expect(repetido).toEqual(primero);
    expect(otro.id).not.toBe(primero.id);
  });

  it("autorizarDebito lo pasa a autorizado", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.autorizarDebito(id);
    expect((await falso.consultarSuscripcion(id)).estado).toBe("autorizado");
  });

  it("cambiarMontoDeSuscripcion cambia el monto de un débito autorizado y no el de uno cancelado", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.autorizarDebito(id);
    await falso.cambiarMontoDeSuscripcion(id, pesos(35000));
    expect((await falso.consultarSuscripcion(id)).monto).toBe(35000);

    await falso.cancelarSuscripcion(id);
    await expect(falso.cambiarMontoDeSuscripcion(id, pesos(40000))).rejects.toBeInstanceOf(ErrorDelProveedor);
  });

  it("cancelarSuscripcion devuelve el estado que quedó y cancelar dos veces no falla", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    expect((await falso.cancelarSuscripcion(id)).estado).toBe("cancelado");
    expect((await falso.cancelarSuscripcion(id)).estado).toBe("cancelado");
  });

  it("un débito que no existe falla con 404", async () => {
    const falso = proveedorFalso();
    await expect(falso.consultarSuscripcion("no-existe")).rejects.toMatchObject({ estadoHttp: 404 });
    await expect(falso.cancelarSuscripcion("no-existe")).rejects.toMatchObject({ estadoHttp: 404 });
  });

  it("cobrarDebito crea el cobro del débito con su pago, y consultarCobroDelDebito, cobrosDeLaSuscripcion y consultarPago lo ven", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.autorizarDebito(id);
    const { cobro, pago } = falso.cobrarDebito(id, "aprobado");

    expect(cobro).toMatchObject({ idDelDebito: id, idDelPago: pago.id, estado: "processed" });
    expect(pago).toMatchObject({ estado: "approved", referencia: "abcdefghijklmnopqrstuvwx", idDelDebito: id, monto: MONTO });
    expect(await falso.consultarCobroDelDebito(cobro.id)).toEqual(cobro);
    expect(await falso.cobrosDeLaSuscripcion(id)).toEqual([cobro]);
    expect(await falso.consultarPago(pago.id)).toEqual(pago);
  });

  it("un cobro rechazado queda en reintento y reintentarCobro suma otro pago al mismo cobro", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.autorizarDebito(id);
    const primero = falso.cobrarDebito(id, "rechazado");
    expect(primero.cobro.estado).toBe("recycling");
    expect(primero.pago.estado).toBe("rejected");

    const segundo = falso.reintentarCobro(primero.cobro.id, "aprobado");
    expect(segundo.cobro.id).toBe(primero.cobro.id);
    expect(segundo.pago.id).not.toBe(primero.pago.id);
    expect(segundo.cobro).toMatchObject({ idDelPago: segundo.pago.id, estado: "processed" });
    expect(await falso.cobrosDeLaSuscripcion(id)).toHaveLength(1);
    // Los dos intentos siguen consultables.
    expect((await falso.consultarPago(primero.pago.id)).estado).toBe("rejected");
  });

  it("cambiarEstadoDelPago cambia lo que dicen el pago y su cobro del débito desde ahora, sin tocar lo que ya se leyó", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.autorizarDebito(id);
    const { cobro, pago } = falso.cobrarDebito(id, "aprobado");

    const reembolsado = falso.cambiarEstadoDelPago(pago.id, "reembolsado");
    expect(reembolsado).toMatchObject({ id: pago.id, estado: "refunded", monto: MONTO });
    expect((await falso.consultarPago(pago.id)).estado).toBe("refunded");
    expect((await falso.consultarCobroDelDebito(cobro.id)).estado).toBe("processed");
    // Lo que alguien ya había leído sigue diciendo lo que decía.
    expect(pago.estado).toBe("approved");

    const unico = falso.simularPago("ref", "aprobado", { monto: MONTO });
    expect(falso.cambiarEstadoDelPago(unico.id, "contracargo").estado).toBe("charged_back");
    expect(() => falso.cambiarEstadoDelPago("no-existe", "reembolsado")).toThrow(ErrorDelProveedor);
  });

  it("dos falsos de los tests numeran desde lugares distintos: sus débitos, cobros y pagos no se repiten", async () => {
    const ids = async (falso: ReturnType<typeof proveedorFalso>) => {
      const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
      falso.autorizarDebito(id);
      const { cobro, pago } = falso.cobrarDebito(id, "aprobado");
      return [id, cobro.id, pago.id];
    };
    const unos = await ids(proveedorFalso());
    const otros = await ids(proveedorFalso());
    expect(unos.filter((id) => otros.includes(id))).toEqual([]);
    expect(otros[2]).toMatch(/^\d+$/);
  });

  it("cobrarDebito acepta un monto y una fecha propios, y exige un débito autorizado", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    expect(() => falso.cobrarDebito(id, "aprobado")).toThrow(ErrorDelProveedor);

    falso.autorizarDebito(id);
    const fecha = new Date("2027-04-10T12:00:00-03:00");
    const { pago } = falso.cobrarDebito(id, "aprobado", { monto: pesos(1000), fecha });
    expect(pago.monto).toBe(1000);
    expect(pago.fecha).toEqual(fecha);

    await falso.cancelarSuscripcion(id);
    expect(() => falso.cobrarDebito(id, "aprobado")).toThrow(ErrorDelProveedor);
  });

  it("cada estado simulado se traduce al status de Mercado Pago", () => {
    const falso = proveedorFalso();
    const esperado = {
      aprobado: "approved",
      pendiente: "pending",
      rechazado: "rejected",
      reembolsado: "refunded",
      contracargo: "charged_back",
      enDisputa: "in_mediation",
    } as const;
    for (const [estado, status] of Object.entries(esperado)) {
      expect(falso.simularPago("ref", estado as keyof typeof esperado, { monto: MONTO }).estado).toBe(status);
    }
  });
});

describe("los cobros únicos", () => {
  it("crearCobroUnico da un link, y la misma clave da el mismo link", async () => {
    const falso = proveedorFalso();
    const link = await falso.crearCobroUnico(pedidoDeCobroUnico(), "clave-1");
    expect(link.urlDePago).toMatch(/^https:\/\//);
    expect(await falso.crearCobroUnico(pedidoDeCobroUnico(), "clave-1")).toEqual(link);
    expect((await falso.crearCobroUnico(pedidoDeCobroUnico(), "clave-2")).id).not.toBe(link.id);
  });

  it("simularPago toma el monto del link, la fecha del reloj y aparece en consultarPago y pagosPorReferencia", async () => {
    const reloj = relojFijo("2027-03-10T21:30:00-03:00");
    const falso = proveedorFalso({ reloj });
    await falso.crearCobroUnico(pedidoDeCobroUnico(), "clave-1");
    const pago = falso.simularPago("zyxwvutsrqponmlkjihgfedc", "aprobado");

    expect(pago).toMatchObject({ estado: "approved", referencia: "zyxwvutsrqponmlkjihgfedc", idDelDebito: null, monto: 150000 });
    expect(pago.fecha).toEqual(reloj.ahora());
    expect(await falso.consultarPago(pago.id)).toEqual(pago);
    expect(await falso.pagosPorReferencia("zyxwvutsrqponmlkjihgfedc")).toEqual([pago]);
    expect(await falso.pagosPorReferencia("otra")).toEqual([]);
  });

  it("una referencia sin link pide el monto", () => {
    const falso = proveedorFalso();
    expect(() => falso.simularPago("sin-link", "aprobado")).toThrow(RangeError);
    expect(falso.simularPago("sin-link", "aprobado", { monto: MONTO }).monto).toBe(MONTO);
  });

  it("un pago que no existe falla con 404", async () => {
    await expect(proveedorFalso().consultarPago("999")).rejects.toMatchObject({ estadoHttp: 404 });
  });
});

describe("las fallas y las demoras", () => {
  it("fallarLaProximaLlamada falla una sola vez y sin hacer lo pedido", async () => {
    const falso = proveedorFalso();
    falso.fallarLaProximaLlamada("crearSuscripcion");
    await expect(falso.crearSuscripcion(pedidoDeDebito(), "clave-1")).rejects.toBeInstanceOf(ProveedorNoRespondio);
    // La llamada que falló no creó nada: la misma clave crea ahora el débito.
    const creado = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    expect((await falso.consultarSuscripcion(creado.id)).estado).toBe("pendiente");
  });

  it("con despuesDeHacerlo la llamada falla pero lo pedido quedó hecho: el reintento con la misma clave da el mismo débito", async () => {
    const falso = proveedorFalso();
    falso.fallarLaProximaLlamada("crearSuscripcion", { despuesDeHacerlo: true });
    await expect(falso.crearSuscripcion(pedidoDeDebito(), "clave-1")).rejects.toBeInstanceOf(ProveedorNoRespondio);
    expect(falso.cantidadDeDebitos).toBe(1);
    const reintento = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    expect((await falso.consultarSuscripcion(reintento.id)).estado).toBe("pendiente");
    expect(falso.cantidadDeDebitos).toBe(1);
  });

  it("el mensaje del error de un proveedor que no contesta es el de la tabla del plan", () => {
    expect(new ProveedorNoRespondio().message).toBe("Mercado Pago no respondió. Probá de nuevo en unos minutos.");
  });

  it("fallarCancelacion(2) hace fallar dos cancelaciones y la tercera entra", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.fallarCancelacion(2);
    await expect(falso.cancelarSuscripcion(id)).rejects.toBeInstanceOf(ProveedorNoRespondio);
    await expect(falso.cancelarSuscripcion(id)).rejects.toBeInstanceOf(ProveedorNoRespondio);
    expect((await falso.consultarSuscripcion(id)).estado).toBe("pendiente");
    expect((await falso.cancelarSuscripcion(id)).estado).toBe("cancelado");
  });

  it("demorar hace esperar a un método y demorar(metodo, 0) lo saca", async () => {
    const falso = proveedorFalso();
    falso.demorar("consultarPago", 60);
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const antes = Date.now();
    await falso.consultarPago(pago.id);
    expect(Date.now() - antes).toBeGreaterThanOrEqual(50);

    falso.demorar("consultarPago", 0);
    const otraVez = Date.now();
    await falso.consultarPago(pago.id);
    expect(Date.now() - otraVez).toBeLessThan(50);
  });

  it("llamadas registra cada llamada con su método, sus argumentos y la clave de idempotencia", async () => {
    const falso = proveedorFalso();
    const pedido = pedidoDeDebito();
    const { id } = await falso.crearSuscripcion(pedido, "clave-1");
    await falso.consultarSuscripcion(id);
    expect(falso.llamadas.map((llamada) => llamada.metodo)).toEqual(["crearSuscripcion", "consultarSuscripcion"]);
    expect(falso.llamadas[0]?.argumentos).toEqual([pedido, "clave-1"]);
  });
});

describe("el falso firma sus avisos como Mercado Pago", () => {
  /** La firma, calculada acá con `node:crypto` y sin pasar por el código de `firma.ts`. */
  function firmaIndependiente(manifiesto: string, secreto: string): string {
    return createHmac("sha256", secreto).update(manifiesto).digest("hex");
  }

  it("el aviso de un pago lleva data.id, type, x-request-id y una x-signature que un cálculo aparte reproduce", async () => {
    const reloj = relojFijo("2027-03-10T12:00:00-03:00");
    const falso = proveedorFalso({ reloj });
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const aviso = falso.avisoFirmadoDe(pago, "payment");

    expect(aviso.consulta.get("data.id")).toBe(pago.id);
    expect(aviso.consulta.get("type")).toBe("payment");
    const idDeLaPeticion = aviso.cabeceras.get("x-request-id");
    expect(idDeLaPeticion).toBeTruthy();
    const ts = String(Math.floor(reloj.ahora().getTime() / 1000));
    expect(aviso.cabeceras.get("x-signature")).toBe(
      `ts=${ts},v1=${firmaIndependiente(`id:${pago.id};request-id:${idDeLaPeticion};ts:${ts};`, SECRETO_DE_AVISOS_DE_PRUEBA)}`,
    );
    expect(JSON.parse(aviso.cuerpo)).toMatchObject({ type: "payment", data: { id: pago.id } });
  });

  it("verificarAviso lo acepta y devuelve lo que dice", () => {
    const falso = proveedorFalso();
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const aviso = falso.avisoFirmadoDe(pago, "payment");
    expect(falso.verificarAviso(aviso)).toEqual({
      topico: "payment",
      idDelRecurso: pago.id,
      idDeLaPeticion: aviso.cabeceras.get("x-request-id"),
      cuerpo: aviso.cuerpo,
      diferenciaDeTs: 0,
      partesFirmadas: {
        ts: aviso.cabeceras.get("x-signature")!.split(",")[0]!.slice("ts=".length),
        v1: aviso.cabeceras.get("x-signature")!.split(",")[1]!.slice("v1=".length),
      },
    });
  });

  it("verificarAviso dice cuánto se aleja el ts de su reloj, sin rechazar uno de hace una hora (D45)", () => {
    const reloj = relojFijo("2027-03-10T12:00:00-03:00");
    const falso = proveedorFalso({ reloj });
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const haceUnaHora = String(Math.floor(reloj.ahora().getTime() / 1000) - 3600);
    expect(falso.verificarAviso(falso.avisoFirmadoDe(pago, "payment", { ts: haceUnaHora }))?.diferenciaDeTs).toBe(3_600_000);
  });

  it("cada aviso lleva un x-request-id distinto, salvo que el test pase el suyo (un reintento)", () => {
    const falso = proveedorFalso();
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const uno = falso.avisoFirmadoDe(pago, "payment");
    const otro = falso.avisoFirmadoDe(pago, "payment");
    expect(uno.cabeceras.get("x-request-id")).not.toBe(otro.cabeceras.get("x-request-id"));

    const reintento = falso.avisoFirmadoDe(pago, "payment", { idDeLaPeticion: "peticion-fija" });
    expect(falso.verificarAviso(reintento)?.idDeLaPeticion).toBe("peticion-fija");
  });

  it("un aviso sin x-request-id se firma sin esa parte y verifica", () => {
    const falso = proveedorFalso();
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const aviso = falso.avisoFirmadoDe(pago, "payment", { idDeLaPeticion: null });
    expect(aviso.cabeceras.has("x-request-id")).toBe(false);
    expect(falso.verificarAviso(aviso)?.idDeLaPeticion).toBeNull();
  });

  it("firma los avisos de un débito y de un cobro del débito con su tópico", async () => {
    const falso = proveedorFalso();
    const { id } = await falso.crearSuscripcion(pedidoDeDebito(), "clave-1");
    falso.autorizarDebito(id);
    const { cobro } = falso.cobrarDebito(id, "aprobado");

    const delDebito = falso.verificarAviso(falso.avisoFirmadoDe(await falso.consultarSuscripcion(id), "subscription_preapproval"));
    const delCobro = falso.verificarAviso(falso.avisoFirmadoDe(cobro, "subscription_authorized_payment"));
    expect(delDebito).toMatchObject({ topico: "subscription_preapproval", idDelRecurso: id });
    expect(delCobro).toMatchObject({ topico: "subscription_authorized_payment", idDelRecurso: cobro.id });
  });

  it("no verifica un aviso firmado con otro secreto, adulterado, sin firma o con una firma de otro largo", () => {
    const falso = proveedorFalso();
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });

    expect(falso.verificarAviso(falso.avisoFirmadoDe(pago, "payment", { secreto: "otro-secreto" }))).toBeNull();

    const adulterado = falso.avisoFirmadoDe(pago, "payment");
    adulterado.consulta.set("data.id", "999");
    expect(falso.verificarAviso(adulterado)).toBeNull();

    const sinFirma = falso.avisoFirmadoDe(pago, "payment");
    sinFirma.cabeceras.delete("x-signature");
    expect(falso.verificarAviso(sinFirma)).toBeNull();

    const corto = falso.avisoFirmadoDe(pago, "payment");
    corto.cabeceras.set("x-signature", `${corto.cabeceras.get("x-signature")}00`);
    expect(falso.verificarAviso(corto)).toBeNull();
  });

  it("la clave con la que firma no se ve al enumerar ni al serializar el proveedor", () => {
    const falso = proveedorFalso({ secreto: "clave-que-no-se-tiene-que-ver" });
    expect(JSON.stringify(falso)).not.toContain("clave-que-no-se-tiene-que-ver");
    expect(Object.getOwnPropertyNames(falso).join(",")).not.toMatch(/secreto/i);
    expect(JSON.stringify(Object.entries(falso))).not.toContain("clave-que-no-se-tiene-que-ver");
  });

  it("un aviso de hace una hora verifica (el ts no rechaza)", () => {
    const reloj = relojFijo("2027-03-10T12:00:00-03:00");
    const falso = proveedorFalso({ reloj });
    const pago = falso.simularPago("ref", "aprobado", { monto: MONTO });
    const aviso = falso.avisoFirmadoDe(pago, "payment");
    reloj.avanzar(3_600_000);
    expect(falso.verificarAviso(aviso)).not.toBeNull();
  });

  it("dependenciasDePrueba comparte un solo reloj entre el falso y quien lo pida", () => {
    const { proveedor, reloj } = dependenciasDePrueba({ ahora: "2027-03-10T23:59:00-03:00" });
    const pago = proveedor.simularPago("ref", "aprobado", { monto: MONTO });
    expect(pago.fecha).toEqual(new Date("2027-03-11T02:59:00.000Z"));
    reloj.fijarEn("2027-03-11T00:00:00-03:00");
    expect(proveedor.simularPago("ref", "aprobado", { monto: MONTO }).fecha).toEqual(new Date("2027-03-11T03:00:00.000Z"));
  });
});
