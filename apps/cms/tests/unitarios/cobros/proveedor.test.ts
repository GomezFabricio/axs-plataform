import { describe, expect, it, vi } from "vitest";
import { ProveedorFalso } from "@/cobros/adaptadores/falso";
import { ProveedorMercadoPago } from "@/cobros/adaptadores/mercadoPago";
import { ProveedorSegunCredenciales, dependenciasDeCobros, elegirProveedor, elegirProveedorVigente, proveedorVigente, relojDelSistema } from "@/cobros/proveedor";
import type { ProveedorDePagos } from "@/cobros/puertos";
import { obtenerPayloadDeTest } from "../../soporte/fabricas";

const TOKEN = "token-de-acceso-que-no-es-real";
const SECRETO = "secreto-de-avisos-que-no-es-real";

/** Un proveedor «de Mercado Pago» que ningún test usa de verdad: solo se distingue del falso y guarda con qué se lo armó. */
function fabricaDeMercadoPago() {
  const armados: Array<{ accessToken: string; secretoDeAvisos: string }> = [];
  const proveedor = { etiqueta: "mercado-pago-de-mentira" } as unknown as ProveedorDePagos;
  return {
    armados,
    proveedor,
    fabrica: (configuracion: { accessToken: string; secretoDeAvisos: string }) => {
      armados.push(configuracion);
      return proveedor;
    },
  };
}

describe("la elección del proveedor", () => {
  it("sin PROVEEDOR_DE_PAGOS se elige el falso", () => {
    expect(elegirProveedor({})).toBeInstanceOf(ProveedorFalso);
  });

  it("con PROVEEDOR_DE_PAGOS=falso se elige el falso, aunque estén los dos secretos", () => {
    const { fabrica, armados } = fabricaDeMercadoPago();
    const elegido = elegirProveedor({ PROVEEDOR_DE_PAGOS: "falso", MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: SECRETO }, fabrica);
    expect(elegido).toBeInstanceOf(ProveedorFalso);
    expect(armados).toEqual([]);
  });

  it.each([
    ["sin ningún secreto", {}],
    ["solo con el token", { MP_ACCESS_TOKEN: TOKEN }],
    ["solo con el secreto de avisos", { MP_SECRETO_DE_AVISOS: SECRETO }],
    ["con el token vacío", { MP_ACCESS_TOKEN: "", MP_SECRETO_DE_AVISOS: SECRETO }],
    ["con el secreto de avisos en blanco", { MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: "   " }],
  ])("con mercadoPago y %s se elige el falso", (_caso, secretos) => {
    const { fabrica, armados } = fabricaDeMercadoPago();
    const elegido = elegirProveedor({ PROVEEDOR_DE_PAGOS: "mercadoPago", ...secretos }, fabrica);
    expect(elegido).toBeInstanceOf(ProveedorFalso);
    expect(armados).toEqual([]);
  });

  it("con mercadoPago y los dos secretos se elige Mercado Pago, armado con ellos", () => {
    const { fabrica, armados, proveedor } = fabricaDeMercadoPago();
    const elegido = elegirProveedor({ PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: SECRETO }, fabrica);
    expect(elegido).toBe(proveedor);
    expect(armados).toEqual([{ accessToken: TOKEN, secretoDeAvisos: SECRETO }]);
  });

  it("el falso firma y verifica con el MP_SECRETO_DE_AVISOS del entorno, si lo hay", () => {
    const falso = elegirProveedor({ MP_SECRETO_DE_AVISOS: SECRETO }) as ProveedorFalso;
    const pago = falso.simularPago("ref", "aprobado", { monto: 1000 as never });
    const aviso = falso.avisoFirmadoDe(pago, "payment");
    expect(falso.verificarAviso(aviso)).not.toBeNull();

    const otro = elegirProveedor({}) as ProveedorFalso;
    expect(otro.verificarAviso(aviso)).toBeNull();
  });

  it("en producción con el falso el CMS no arranca: elegirProveedor lanza", () => {
    expect(() => elegirProveedor({ NODE_ENV: "production" })).toThrow(/proveedor de pagos falso/);
    // También cuando se pidió Mercado Pago y falta un secreto: se caería al falso.
    expect(() => elegirProveedor({ NODE_ENV: "production", PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN })).toThrow(
      /proveedor de pagos falso/,
    );
  });

  it("el error de producción no lleva ningún secreto", () => {
    try {
      elegirProveedor({ NODE_ENV: "production", PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN });
      expect.unreachable();
    } catch (error) {
      expect(String((error as Error).message)).not.toContain(TOKEN);
    }
  });

  it("en producción con Mercado Pago y los dos secretos arranca", () => {
    const { fabrica, proveedor } = fabricaDeMercadoPago();
    const elegido = elegirProveedor(
      { NODE_ENV: "production", PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: SECRETO },
      fabrica,
    );
    expect(elegido).toBe(proveedor);
  });

  it("sin fábrica, pedir Mercado Pago con los dos secretos arma el adaptador de Mercado Pago, nunca el falso", () => {
    // Armarlo no llama a nadie: el adaptador recién usa `fetch` en su primer método.
    const elegido = elegirProveedor({ PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: SECRETO });
    expect(elegido).toBeInstanceOf(ProveedorMercadoPago);
    expect(elegido).not.toBeInstanceOf(ProveedorFalso);
  });

  it("con las dos credenciales de la base, Mercado Pago con esas, sin importar PROVEEDOR_DE_PAGOS ni el entorno (D92)", () => {
    const base = { origen: "base", accessToken: "token-de-la-base-que-no-es-real", secretoDeAvisos: "secreto-de-la-base-que-no-es-real" } as const;
    for (const entorno of [{}, { PROVEEDOR_DE_PAGOS: "falso" }, { NODE_ENV: "production" }, { PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: SECRETO }]) {
      const { armados, fabrica, proveedor } = fabricaDeMercadoPago();
      expect(elegirProveedorVigente(base, entorno, fabrica), JSON.stringify(entorno)).toBe(proveedor);
      expect(armados).toEqual([{ accessToken: base.accessToken, secretoDeAvisos: base.secretoDeAvisos }]);
    }
  });

  it("sin las de la base, el entorno como hasta ahora, incluido que en producción el falso lanza", () => {
    const { armados, fabrica, proveedor } = fabricaDeMercadoPago();
    expect(elegirProveedorVigente({ origen: "entorno" }, { PROVEEDOR_DE_PAGOS: "mercadoPago", MP_ACCESS_TOKEN: TOKEN, MP_SECRETO_DE_AVISOS: SECRETO }, fabrica)).toBe(proveedor);
    expect(armados).toEqual([{ accessToken: TOKEN, secretoDeAvisos: SECRETO }]);
    expect(elegirProveedorVigente({ origen: "entorno" }, {}, fabrica)).toBeInstanceOf(ProveedorFalso);
    expect(() => elegirProveedorVigente({ origen: "entorno" }, { NODE_ENV: "production" }, fabrica)).toThrow(/proveedor de pagos falso/);
  });

  it("la corrida de tests nunca ve PROVEEDOR_DE_PAGOS=mercadoPago ni el token de acceso", () => {
    expect(process.env["PROVEEDOR_DE_PAGOS"]).toBe("falso");
    expect(process.env["MP_ACCESS_TOKEN"]).toBeUndefined();
    expect(process.env["MP_SECRETO_DE_AVISOS"]).toBeTruthy();
    expect(elegirProveedor(process.env)).toBeInstanceOf(ProveedorFalso);
  });
});

describe("las dependencias de cobros", () => {
  it("dependenciasDeCobros da el proveedor de las credenciales vigentes: en la corrida de tests, el falso, y siempre el mismo", async () => {
    const payload = await obtenerPayloadDeTest();
    expect(dependenciasDeCobros(payload).proveedor).toBeInstanceOf(ProveedorSegunCredenciales);
    const uno = await proveedorVigente(payload);
    const otro = await proveedorVigente(payload);
    expect(uno).toBeInstanceOf(ProveedorFalso);
    // El falso guarda su estado en memoria: dos llamadas tienen que ver el mismo.
    expect(otro).toBe(uno);
  });

  it("el proveedor de las dependencias no verifica firmas: eso se hace con el vigente", async () => {
    const payload = await obtenerPayloadDeTest();
    expect(() => dependenciasDeCobros(payload).proveedor.verificarAviso({ consulta: new URLSearchParams(), cabeceras: new Headers(), cuerpo: "" })).toThrow(/proveedorVigente/);
  });

  it("el reloj es el del sistema", async () => {
    const payload = await obtenerPayloadDeTest();
    const antes = Date.now();
    const ahora = dependenciasDeCobros(payload).reloj.ahora().getTime();
    expect(ahora).toBeGreaterThanOrEqual(antes);
    expect(ahora).toBeLessThanOrEqual(Date.now());
    expect(relojDelSistema.ahora()).toBeInstanceOf(Date);
  });

  it("sin adaptador de correo, el correo de Payload deja una línea en payload.logger sin el asunto, el texto ni el destinatario", async () => {
    const payload = await obtenerPayloadDeTest();
    const info = vi.spyOn(payload.logger, "info").mockImplementation(() => undefined);
    try {
      await dependenciasDeCobros(payload).correo.enviar({
        para: "clienta@ejemplo.test",
        asunto: "Tu pago se acreditó",
        texto: "Entrá a https://axs.ejemplo.test/arrepentimiento?token=ABC",
      });
      expect(info).toHaveBeenCalledTimes(1);
      const registrado = JSON.stringify(info.mock.calls[0]);
      expect(registrado).not.toContain("Tu pago se acreditó");
      expect(registrado).not.toContain("clienta@ejemplo.test");
      expect(registrado).not.toContain("token=ABC");
    } finally {
      info.mockRestore();
    }
  });
});
