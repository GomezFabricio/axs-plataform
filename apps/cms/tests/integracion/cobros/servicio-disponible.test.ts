import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { servicioDisponible } from "@/cobros/servicios/servicioDisponible";
import type { Clienta, Suscripcion } from "@/payload-types";
import { crearClienta, crearCobro, crearSuscripcion, obtenerPayloadDeTest } from "../../soporte/fabricas";

/**
 * `servicioDisponible` decide si el sitio de una clienta sale al público (D33): verdadero con una suscripción viva `activa` o
 * `enGracia`, falso en cualquier otro caso. Se calcula con el reloj, no con el `estado` guardado, que solo es tan nuevo como la última
 * corrida de `cobros:avanzar`. Cada clienta de estos tests nace sin suscripción: cada caso arma la suya.
 */

const AHORA = new Date("2027-03-15T15:00:00.000Z");
const DIA = 86_400_000;

/** El instante `dias` días antes (negativo) o después de `AHORA`. */
const enDias = (dias: number): string => new Date(AHORA.getTime() + dias * DIA).toISOString();

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function sinSuscripcion(): Promise<Clienta> {
  return crearClienta({ sinSuscripcion: true });
}

/** Una clienta con una suscripción de pago con esos campos; el `estado` guardado es el que diga el caso (por defecto, `activa`). */
async function conSuscripcion(datos: Partial<Omit<Suscripcion, "clienta">>): Promise<Clienta> {
  const clienta = await sinSuscripcion();
  await crearSuscripcion(clienta, datos);
  return clienta;
}

describe("servicioDisponible", () => {
  it("es verdadero con una suscripción activa", async () => {
    const clienta = await conSuscripcion({ pagadoHasta: enDias(10) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(true);
  });

  it("es verdadero en gracia: pagada hasta hace tres días, con siete de gracia", async () => {
    const clienta = await conSuscripcion({ pagadoHasta: enDias(-3) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(true);
  });

  it("es falso en pendiente: nada pagado y el servicio sin empezar", async () => {
    const clienta = await conSuscripcion({ estado: "pendiente", pagadoHasta: null, inicioDelServicio: null });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  it("es falso en pausada: pagada hasta hace veinte días", async () => {
    const clienta = await conSuscripcion({ pagadoHasta: enDias(-20) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  it("es falso en vencida: pagada hasta hace cien días", async () => {
    const clienta = await conSuscripcion({ pagadoHasta: enDias(-100) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  it("es falso en dada de baja", async () => {
    const clienta = await conSuscripcion({ estado: "dadaDeBaja", pagadoHasta: enDias(10), terminadaEn: enDias(-1) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  it("es falso en borrada", async () => {
    const clienta = await conSuscripcion({ estado: "borrada", pagadoHasta: enDias(10), terminadaEn: enDias(-1) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  it("una guardada como terminada no vuelve a estar disponible por mucho que su período siga pagado", async () => {
    const dadaDeBaja = await conSuscripcion({ estado: "dadaDeBaja", pagadoHasta: enDias(10), terminadaEn: null, bajaPedidaEn: null });
    const borrada = await conSuscripcion({ estado: "borrada", pagadoHasta: enDias(10), terminadaEn: null, bajaPedidaEn: null });

    expect(await servicioDisponible(payload, dadaDeBaja.id, AHORA)).toBe(false);
    expect(await servicioDisponible(payload, borrada.id, AHORA)).toBe(false);
  });

  it("es falso sin ninguna suscripción", async () => {
    const clienta = await sinSuscripcion();

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  it("usa el reloj aunque el estado guardado diga activa", async () => {
    const clienta = await conSuscripcion({ estado: "activa", pagadoHasta: enDias(-30) });

    // Sin `ahora`, el reloj es el de hoy: una suscripción pagada hasta hace 30 días del reloj de los tests está lejos de estar al día.
    const hace30Dias = new Date(Date.now() - 30 * DIA).toISOString();
    const vieja = await conSuscripcion({ estado: "activa", pagadoHasta: hace30Dias });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
    expect(await servicioDisponible(payload, vieja.id)).toBe(false);
    expect((await payload.find({ collection: "suscripciones", where: { clienta: { equals: vieja.id } }, overrideAccess: true })).docs[0]?.estado).toBe("activa");
  });

  it("usa el reloj que se le pasa: la misma suscripción está al día un día y en gracia, y en pausa semanas después", async () => {
    const clienta = await conSuscripcion({ pagadoHasta: enDias(0) });

    expect(await servicioDisponible(payload, clienta.id, new Date(AHORA.getTime() - DIA))).toBe(true);
    expect(await servicioDisponible(payload, clienta.id, new Date(AHORA.getTime() + 5 * DIA))).toBe(true);
    expect(await servicioDisponible(payload, clienta.id, new Date(AHORA.getTime() + 15 * DIA))).toBe(false);
  });

  it("es verdadero para una cortesía, sin pagar nada", async () => {
    const clienta = await conSuscripcion({ medio: "cortesia", monto: 0, montoSinCupon: 0, motivoDeCortesia: "Una demostración", pagadoHasta: null, inicioDelServicio: null });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(true);
  });

  it("una suscripción terminada y una viva de la misma clienta: manda la viva", async () => {
    const clienta = await sinSuscripcion();
    await crearSuscripcion(clienta, { estado: "dadaDeBaja", pagadoHasta: enDias(-200), terminadaEn: enDias(-100) });
    await crearSuscripcion(clienta, { pagadoHasta: enDias(10) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(true);
  });

  it("la suscripción de otra clienta no cuenta", async () => {
    await conSuscripcion({ pagadoHasta: enDias(10) });
    const otra = await sinSuscripcion();

    expect(await servicioDisponible(payload, otra.id, AHORA)).toBe(false);
  });

  it("una baja pedida cuyo período ya pasó está dada de baja aunque el estado guardado diga activa", async () => {
    const clienta = await conSuscripcion({ estado: "activa", pagadoHasta: enDias(-1), bajaPedidaEn: enDias(-5) });

    expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
  });

  describe("una transferencia informada y sin confirmar (D39)", () => {
    async function conTransferencia(cobro: Parameters<typeof crearCobro>[1]): Promise<Clienta> {
      const clienta = await sinSuscripcion();
      const suscripcion = await crearSuscripcion(clienta, { medio: "transferencia", pagadoHasta: enDias(-20) });
      await crearCobro(clienta, { suscripcion: suscripcion.id, medio: "transferencia", ...cobro });
      return clienta;
    }

    it("sostiene la gracia: el sitio sigue en el aire pasada la gracia", async () => {
      const clienta = await conTransferencia({ estado: "pendiente", transferencia: { informadaEn: enDias(-2), datosQueInformo: "Desde mi banco, el lunes" } });

      expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(true);
    });

    it("rechazada, el estado se recalcula con el reloj y el sitio sale del aire", async () => {
      const clienta = await conTransferencia({ estado: "rechazado", transferencia: { informadaEn: enDias(-2), datosQueInformo: "Desde mi banco, el lunes" } });

      expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
    });

    it("un cobro pendiente que nadie informó no sostiene nada", async () => {
      const clienta = await conTransferencia({ estado: "pendiente" });

      expect(await servicioDisponible(payload, clienta.id, AHORA)).toBe(false);
    });
  });
});
