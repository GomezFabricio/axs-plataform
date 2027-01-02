import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload } from "payload";
import { EstadoDelPagoSchema } from "@axs/cms-client";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import type { Clienta } from "@/payload-types";
import { crearClienta, crearCobro, crearSuscripcion, obtenerPayloadDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * El estado de un pago (tarea 14 del proyecto de suscripciones y cobros, sección 19 del diseño): `GET /api/cobros/estado/<referencia>`,
 * lo que consulta la pantalla de vuelta del checkout. Público y sin sesión: responde solo `{ estado }`, nunca un dato del cliente ni el
 * monto, y pasa por el límite de peticiones (60 por minuto por dirección de confianza, con el prefijo de la ruta, D54).
 *
 * El limitador es del proceso: cada test manda desde su propia dirección, detrás de un proxy propio (`PROXIES_DE_CONFIANZA=1`).
 */

const MS_DE_UN_DIA = 86_400_000;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

let ultimaDireccion = 0;
function direccionNueva(): string {
  ultimaDireccion += 1;
  return `10.40.${Math.floor(ultimaDireccion / 250)}.${ultimaDireccion % 250}`;
}

function consultar(referencia: string, direccion: string = direccionNueva(), inventada?: string): Promise<Response> {
  return pedir("GET", `/api/cobros/estado/${referencia}`, {
    cabeceras: { "x-forwarded-for": inventada === undefined ? direccion : `${inventada}, ${direccion}` },
  });
}

async function clienta(): Promise<Clienta> {
  return crearClienta({ sinSuscripcion: true });
}

function enDias(dias: number): string {
  return new Date(Date.now() + dias * MS_DE_UN_DIA).toISOString();
}

describe("el estado de un pago", () => {
  it("el estado de un pago dice esperandoPago, pagado, rechazado o vencido y nada más", async () => {
    const esperando = await crearSuscripcion(await clienta(), {
      estado: "pendiente",
      pagadoHasta: null,
      inicioDelServicio: null,
      correoDelPagador: "lucia.benitez@ejemplo.invalid",
    });
    const pagada = await crearSuscripcion(await clienta());
    const deRechazo = await clienta();
    const rechazada = await crearSuscripcion(deRechazo, { estado: "pendiente", pagadoHasta: null, inicioDelServicio: null });
    await crearCobro(deRechazo, { suscripcion: rechazada.id, estado: "rechazado", idDelCobroDelDebito: `cobro-rechazado-${rechazada.id}` });
    const deTransferencia = await clienta();
    const vencida = await crearSuscripcion(deTransferencia, { estado: "pendiente", medio: "transferencia", pagadoHasta: null, inicioDelServicio: null });
    await crearCobro(deTransferencia, { suscripcion: vencida.id, medio: "transferencia", estado: "pendiente", venceEl: enDias(-1) });
    const deInformada = await clienta();
    const informada = await crearSuscripcion(deInformada, { estado: "pendiente", medio: "transferencia", pagadoHasta: null, inicioDelServicio: null });
    await crearCobro(deInformada, {
      suscripcion: informada.id,
      medio: "transferencia",
      estado: "pendiente",
      venceEl: enDias(-1),
      transferencia: { informadaEn: enDias(-2), datosQueInformo: "Desde el Banco de Formosa" },
    });
    const descartada = await crearSuscripcion(await clienta(), {
      estado: "dadaDeBaja",
      pagadoHasta: null,
      inicioDelServicio: null,
      terminadaEn: enDias(-1),
      motivoDeBaja: "descartada",
    });
    const deUnico = await clienta();
    const unicoPagado = await crearCobro(deUnico, { concepto: "diseno", estado: "aprobado", aprobadoEn: enDias(0), monto: 300000 });
    const unicoPendiente = await crearCobro(deUnico, { concepto: "extra", extra: "dominio", estado: "pendiente", venceEl: enDias(2), monto: 15000 });
    const unicoVencido = await crearCobro(deUnico, { concepto: "extra", extra: "dominio", estado: "pendiente", venceEl: enDias(-1), monto: 15000 });
    const unicoDevuelto = await crearCobro(deUnico, { concepto: "extra", extra: "dominio", estado: "reembolsado", monto: 15000 });

    for (const [referencia, esperado] of [
      [esperando.referencia, "esperandoPago"],
      [pagada.referencia, "pagado"],
      [rechazada.referencia, "rechazado"],
      [vencida.referencia, "vencido"],
      [informada.referencia, "esperandoPago"],
      [descartada.referencia, "vencido"],
      [unicoPagado.referencia, "pagado"],
      [unicoPendiente.referencia, "esperandoPago"],
      [unicoVencido.referencia, "vencido"],
      [unicoDevuelto.referencia, "rechazado"],
    ] as const) {
      const respuesta = await consultar(referencia);
      expect(respuesta.status, esperado).toBe(200);
      expect(respuesta.headers.get("cache-control")).toBe("no-store");
      const texto = await respuesta.text();
      expect(JSON.parse(texto), referencia).toEqual({ estado: esperado });
      expect(EstadoDelPagoSchema.parse(JSON.parse(texto))).toEqual({ estado: esperado });
      // Ni el monto ni un dato del cliente.
      for (const prohibido of ["29900", "300000", "15000", "lucia", "monto", "clienta"]) expect(texto, prohibido).not.toContain(prohibido);
    }
  });

  it("una referencia que no existe da 404 con el mismo cuerpo que el límite", async () => {
    const direccion = direccionNueva();
    const noExiste = await consultar(nuevaReferencia(), direccion);
    const malFormada = await consultar("no-es-una-referencia", direccion);
    for (let i = 0; i < 58; i += 1) await consultar(nuevaReferencia(), direccion);
    const limitada = await consultar(nuevaReferencia(), direccion);

    expect(noExiste.status).toBe(404);
    expect(malFormada.status).toBe(404);
    expect(limitada.status).toBe(429);
    const cuerpo = await limitada.text();
    expect(await noExiste.text()).toBe(cuerpo);
    expect(await malFormada.text()).toBe(cuerpo);
    expect(noExiste.headers.get("cache-control")).toBe("no-store");
  });

  it("pasa por el límite de peticiones", async () => {
    const referencia = (await crearSuscripcion(await clienta())).referencia;
    const direccion = direccionNueva();

    for (let i = 0; i < 60; i += 1) expect((await consultar(referencia, direccion)).status).toBe(200);
    const pasada = await consultar(referencia, direccion);
    expect(pasada.status).toBe(429);
    expect(Number(pasada.headers.get("retry-after"))).toBeGreaterThan(0);

    // Lo que se inventa adelante de `x-forwarded-for` no cambia la dirección de confianza; otra dirección tiene su propio contador.
    expect((await consultar(referencia, direccion, "203.0.113.7")).status).toBe(429);
    expect((await consultar(referencia)).status).toBe(200);
  });
});
