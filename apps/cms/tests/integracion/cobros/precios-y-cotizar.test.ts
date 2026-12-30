import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload } from "payload";
import { CotizacionSchema, PreciosPublicosSchema } from "@axs/cms-client";
import { MENSAJE_DE_CUPON_QUE_NO_VALE } from "@/cobros/dominio/cotizacion";
import { MENSAJE_DE_PRECIOS_NO_DISPONIBLES } from "@/cobros/textos";
import { probarCupon } from "@/cobros/servicios/cuponesFallidos";
import { diaArgentino, sumarDias } from "@/cobros/dominio/periodos";
import type { ListaDePrecios } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  crearClienta,
  crearCupon,
  crearListaDePrecios,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDeSistema,
  quitarListaDePrecios,
} from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Los precios públicos y la cotización (tarea 13 del proyecto de suscripciones y cobros, sección 19 del diseño), por las rutas reales
 * `GET /api/cobros/precios` y `POST /api/cobros/cotizar`. Lo que consumen el sitio de Axs (proyecto 7) y el alta (proyecto 6).
 *
 * El limitador es del proceso y está en memoria: cada test manda desde su propia dirección, con un proxy propio delante
 * (`PROXIES_DE_CONFIANZA=1`, lo que agregó el proxy va al final de `x-forwarded-for`). Los que prueban los límites globales (los 200
 * cupones fallidos, y los de la dirección sin proxies) mueven la fecha del sistema para empezar de un contador limpio.
 */

const RUTA_PRECIOS = "/api/cobros/precios";
const RUTA_COTIZAR = "/api/cobros/cotizar";
const MS_DE_UNA_HORA = 3_600_000;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
});

const listasCreadas: ListaDePrecios[] = [];

/** Una lista de prueba que se quita sola al terminar el test, también si falla. */
async function lista(vigenteDesde: string, resto: Partial<Omit<ListaDePrecios, "vigenteDesde">> = {}): Promise<ListaDePrecios> {
  const nueva = await crearListaDePrecios({ vigenteDesde, ...resto });
  listasCreadas.push(nueva);
  return nueva;
}

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const nueva of listasCreadas.splice(0)) await quitarListaDePrecios(nueva);
});

/** El día de Argentina que queda `dias` días después de hoy (o antes, con un número negativo), `AAAA-MM-DD`. */
function dentroDe(dias: number): string {
  return diaArgentino(sumarDias(new Date(), dias));
}

let ultimaDireccion = 0;
function direccionNueva(): string {
  ultimaDireccion += 1;
  return `10.30.${Math.floor(ultimaDireccion / 250)}.${ultimaDireccion % 250}`;
}

/** El valor de `x-forwarded-for` de un pedido que pasó por un proxy propio (el último valor es el que escribió el proxy). */
function cabecerasDe(direccion: string, inventada?: string): Record<string, string> {
  return { "x-forwarded-for": inventada === undefined ? direccion : `${inventada}, ${direccion}` };
}

function pedirPrecios(direccion: string = direccionNueva(), inventada?: string): Promise<Response> {
  return pedir("GET", RUTA_PRECIOS, { cabeceras: cabecerasDe(direccion, inventada) });
}

function pedirCotizacion(cuerpo: unknown, direccion: string = direccionNueva(), inventada?: string): Promise<Response> {
  return pedir("POST", RUTA_COTIZAR, { json: cuerpo, cabeceras: cabecerasDe(direccion, inventada) });
}

const GENERICO_MENSUAL = { plan: "generico", periodicidad: "mensual" } as const;

describe("GET /api/cobros/precios", () => {
  it("los precios públicos son los de la lista vigente y avisan la próxima", async () => {
    await lista(dentroDe(-1), { generico: { nombre: "Plan genérico", descripcion: "El genérico.", mensual: 31000 } });
    await lista(dentroDe(60), {
      generico: { nombre: "Plan genérico", descripcion: "El genérico.", mensual: 39000 },
      primerAvisoEn: new Date().toISOString(),
    });

    const respuesta = await pedirPrecios();
    expect(respuesta.status).toBe(200);
    const precios = PreciosPublicosSchema.parse(await respuesta.json());

    expect(precios.vigenteDesde).toBe(dentroDe(-1));
    expect(precios.planes.map((plan) => plan.clave)).toEqual(["generico", "aMedida"]);
    // 31000 por mes; por año, doce meses con el 20 por ciento menos: 31000 × 12 × 0,8 = 297600.
    expect(precios.planes[0]).toMatchObject({ mensual: 31000, anual: 297600, pagoInicial: 0, cuotasDelPagoInicial: 1 });
    expect(precios.proximaLista).toEqual({ vigenteDesde: dentroDe(60) });
  });

  it("sin una lista que empiece después, no hay próxima", async () => {
    await lista(dentroDe(-1));
    const precios = PreciosPublicosSchema.parse(await (await pedirPrecios()).json());
    expect(precios.proximaLista).toBeNull();
  });

  it("una lista que todavía no se avisó no se anuncia", async () => {
    await lista(dentroDe(-1));
    // Sin `primerAvisoEn` la lista se puede editar o borrar: lo público no se entera de su fecha.
    await lista(dentroDe(60), { generico: { nombre: "Plan genérico", descripcion: "El genérico.", mensual: 39000 } });
    const sinAvisar = PreciosPublicosSchema.parse(await (await pedirPrecios()).json());
    expect(sinAvisar.proximaLista).toBeNull();
    // Una avisada más adelante sí aparece, aunque haya una sin avisar antes.
    await lista(dentroDe(90), { primerAvisoEn: new Date().toISOString() });
    const avisada = PreciosPublicosSchema.parse(await (await pedirPrecios()).json());
    expect(avisada.proximaLista).toEqual({ vigenteDesde: dentroDe(90) });
  });

  it("el plan a medida lleva el diseño aparte, en sus cuotas, y sin cupón de por medio", async () => {
    await lista(dentroDe(-1));
    await crearCupon({ planes: ["aMedida"], periodicidades: ["mensual"], valor: 50 });
    const precios = PreciosPublicosSchema.parse(await (await pedirPrecios()).json());
    expect(precios.planes[1]).toMatchObject({
      clave: "aMedida",
      pagoInicial: 300000,
      cuotasDelPagoInicial: 3,
      mensual: 49900,
      anual: 479040,
    });
  });

  it("no traen nada que no esté en el esquema", async () => {
    await lista(dentroDe(-1));
    const cuerpo = await (await pedirPrecios()).json();
    expect(cuerpo).toEqual({
      moneda: "ARS",
      vigenteDesde: dentroDe(-1),
      proximaLista: null,
      descuentoAnual: 20,
      diasDeArrepentimiento: 10,
      planes: [
        { clave: "generico", nombre: "Plan genérico", descripcion: "El plan genérico de prueba.", pagoInicial: 0, cuotasDelPagoInicial: 1, mensual: 29900, anual: 287040 },
        { clave: "aMedida", nombre: "Plan a medida", descripcion: "El plan a medida de prueba.", pagoInicial: 300000, cuotasDelPagoInicial: 3, mensual: 49900, anual: 479040 },
      ],
      extras: [
        { clave: "seccionAdicional", nombre: "Sección adicional", descripcion: "Sección adicional de prueba", monto: 25000, desde: false },
        { clave: "seccionNueva", nombre: "Sección nueva a medida", descripcion: "Sección nueva a medida de prueba", monto: 80000, desde: true },
        { clave: "cargaDeContenido", nombre: "Carga del contenido", descripcion: "Carga del contenido de prueba", monto: 40000, desde: false },
        { clave: "dominio", nombre: "Configuración del dominio", descripcion: "Configuración del dominio de prueba", monto: 15000, desde: false },
        { clave: "productoDeLujo", nombre: "Producto nuevo en una sección de lujo", descripcion: "Producto nuevo en una sección de lujo de prueba", monto: 40000, desde: true },
      ],
    });
  });

  it("dicen el plazo de arrepentimiento de los parámetros de cobros, para la página del botón (D111 del sitio de Axs)", async () => {
    await lista(dentroDe(-1));
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { diasDeArrepentimiento: 14 } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    try {
      const precios = PreciosPublicosSchema.parse(await (await pedirPrecios()).json());
      expect(precios.diasDeArrepentimiento).toBe(14);
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { cobros: { diasDeArrepentimiento: 10 } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }
  });

  it("se pueden guardar cinco minutos y no se guarda un rechazo", async () => {
    await lista(dentroDe(-1));
    const direccion = direccionNueva();
    const respuesta = await pedirPrecios(direccion);
    expect(respuesta.headers.get("cache-control")).toBe("public, max-age=300");
    for (let n = 1; n < 60; n += 1) await pedirPrecios(direccion);
    const rechazada = await pedirPrecios(direccion);
    expect(rechazada.status).toBe(429);
    expect(rechazada.headers.get("cache-control")).toBe("no-store");
  });

  it("pasados los 60 por minuto de una dirección responde 429 con Retry-After, y otra dirección sigue", async () => {
    await lista(dentroDe(-1));
    const direccion = direccionNueva();
    for (let n = 0; n < 60; n += 1) expect((await pedirPrecios(direccion)).status).toBe(200);
    const rechazada = await pedirPrecios(direccion);
    expect(rechazada.status).toBe(429);
    const espera = Number(rechazada.headers.get("retry-after"));
    expect(Number.isInteger(espera) && espera >= 1 && espera <= 60).toBe(true);
    expect((await pedirPrecios()).status).toBe(200);
  });

  it("cambiar el primer valor de x-forwarded-for no esquiva el límite", async () => {
    await lista(dentroDe(-1));
    const direccion = direccionNueva();
    for (let n = 0; n < 60; n += 1) expect((await pedirPrecios(direccion, `1.1.${n}.9`)).status).toBe(200);
    expect((await pedirPrecios(direccion, "9.9.9.9")).status).toBe(429);
  });
});

describe("POST /api/cobros/cotizar", () => {
  it("cotizar sin cupón da el precio de lista", async () => {
    await lista(dentroDe(-1));
    const respuesta = await pedirCotizacion(GENERICO_MENSUAL);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    const cuerpo = await respuesta.json();
    expect(cuerpo).toEqual({
      ok: true,
      cotizacion: { plan: "generico", periodicidad: "mensual", moneda: "ARS", precioDeLista: 29900, descuentoAnual: 20, cupon: null, total: 29900, totalSiguiente: 29900 },
    });
    expect(CotizacionSchema.safeParse(cuerpo.cotizacion).success).toBe(true);
    const anual = await (await pedirCotizacion({ plan: "aMedida", periodicidad: "anual" })).json();
    expect(anual.cotizacion).toMatchObject({ precioDeLista: 479040, total: 479040 });
  });

  it("con un cupón válido da el descuento y los períodos", async () => {
    await lista(dentroDe(-1));
    const cupon = await crearCupon({ tipo: "porcentaje", valor: 10, duracion: "periodos", cantidadDePeriodos: 3 });
    const cuerpo = await (await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: cupon.codigo })).json();
    // El 10 por ciento de 29900 es 2990: se cobra 26910 y dura tres períodos, así que el siguiente también.
    expect(cuerpo).toEqual({
      ok: true,
      cotizacion: {
        plan: "generico",
        periodicidad: "mensual",
        moneda: "ARS",
        precioDeLista: 29900,
        descuentoAnual: 20,
        cupon: { codigo: cupon.codigo, descuento: 2990, periodos: 3 },
        total: 26910,
        totalSiguiente: 26910,
      },
    });
  });

  it("un cupón por un solo período vuelve al precio de lista en el siguiente", async () => {
    await lista(dentroDe(-1));
    const cupon = await crearCupon({ tipo: "monto", valor: 5000, duracion: "unPeriodo" });
    const { cotizacion } = await (await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: cupon.codigo })).json();
    expect(cotizacion).toMatchObject({ total: 24900, totalSiguiente: 29900, cupon: { descuento: 5000, periodos: 1 } });
  });

  it("el código se acepta en minúsculas y con espacios, y vacío es no pedir cupón", async () => {
    await lista(dentroDe(-1));
    const cupon = await crearCupon();
    const conCupon = await (await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: `  ${cupon.codigo.toLowerCase()} ` })).json();
    expect(conCupon.cotizacion.cupon.codigo).toBe(cupon.codigo);
    const vacio = await (await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: "  " })).json();
    expect(vacio).toMatchObject({ ok: true, cotizacion: { cupon: null, total: 29900 } });
  });

  it("con un cupón vencido, agotado, apagado, de otro plan o que no existe da el mismo mensaje", async () => {
    await lista(dentroDe(-1));
    const vencido = await crearCupon({ venceEl: dentroDe(-1) });
    const apagado = await crearCupon({ activo: false });
    const deOtroPlan = await crearCupon({ planes: ["aMedida"] });
    const deOtraPeriodicidad = await crearCupon({ periodicidades: ["anual"] });
    const agotado = await crearCupon({ usosMaximos: 1 });
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, { cupon: agotado.id });

    const codigos = [vencido.codigo, apagado.codigo, deOtroPlan.codigo, deOtraPeriodicidad.codigo, agotado.codigo, "NOEXISTE123"];
    const respuestas = [];
    for (const codigoDeCupon of codigos) {
      const respuesta = await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon });
      expect(respuesta.status).toBe(200);
      respuestas.push(await respuesta.json());
    }
    // La misma respuesta entera para los seis: quien prueba códigos no sabe cuál es cuál.
    for (const cuerpo of respuestas) expect(cuerpo).toEqual({ ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE });
    expect(MENSAJE_DE_CUPON_QUE_NO_VALE).toBe("Ese cupón no existe o ya no vale.");
  });

  it("un cupón que una lista más barata deja sin precio responde ok: false y no un 500", async () => {
    // Un cupón de monto guardado cuando la lista era más cara: 20000 de 29900 está bien; con la lista de 15000 deja el período en cero.
    const deMonto = await crearCupon({ tipo: "monto", valor: 20000 });
    await lista(dentroDe(-1), { generico: { nombre: "Plan genérico", descripcion: "El genérico.", mensual: 15000 } });
    const respuesta = await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: deMonto.codigo });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE });
  });

  it("un porcentaje que da cero pesos responde ok: false y no un 500", async () => {
    await lista(dentroDe(-1), { generico: { nombre: "Plan genérico", descripcion: "El genérico.", mensual: 5 } });
    const casiTodo = await crearCupon({ tipo: "porcentaje", valor: 90 });
    const respuesta = await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: casiTodo.codigo });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE });
  });

  it("un pedido con un monto lo ignora", async () => {
    await lista(dentroDe(-1));
    const cuerpo = await (await pedirCotizacion({ ...GENERICO_MENSUAL, total: 1, monto: 1, precioDeLista: 1, totalSiguiente: 1 })).json();
    expect(cuerpo.cotizacion).toMatchObject({ precioDeLista: 29900, total: 29900, totalSiguiente: 29900 });
  });

  it("cotizar el plan a medida no toca el diseño: el total es el mensual con cupón y los precios públicos siguen igual", async () => {
    await lista(dentroDe(-1));
    const cupon = await crearCupon({ tipo: "porcentaje", valor: 10, planes: ["aMedida"], periodicidades: ["mensual"] });
    const { cotizacion } = await (await pedirCotizacion({ plan: "aMedida", periodicidad: "mensual", codigoDeCupon: cupon.codigo })).json();
    expect(cotizacion).toMatchObject({ precioDeLista: 49900, total: 44910 });
    expect(Object.keys(cotizacion)).not.toContain("diseno");
    const precios = PreciosPublicosSchema.parse(await (await pedirPrecios()).json());
    expect(precios.planes[1]).toMatchObject({ pagoInicial: 300000, mensual: 49900 });
  });

  it("un pedido que no es una cotización da 400, y uno enorme 413", async () => {
    await lista(dentroDe(-1));
    expect((await pedirCotizacion({ plan: "premium", periodicidad: "mensual" })).status).toBe(400);
    expect((await pedirCotizacion({ plan: "generico", periodicidad: "semanal" })).status).toBe(400);
    expect((await pedirCotizacion({ plan: "generico" })).status).toBe(400);
    const noEsJson = await pedir("POST", RUTA_COTIZAR, { texto: "{no es json", cabeceras: cabecerasDe(direccionNueva()) });
    expect(noEsJson.status).toBe(400);
    const enorme = await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: "A".repeat(10_000) });
    expect(enorme.status).toBe(413);
  });

  it("pasado el límite de 20 por minuto responde 429 con Retry-After", async () => {
    await lista(dentroDe(-1));
    const direccion = direccionNueva();
    for (let n = 0; n < 20; n += 1) expect((await pedirCotizacion(GENERICO_MENSUAL, direccion)).status).toBe(200);
    const rechazada = await pedirCotizacion(GENERICO_MENSUAL, direccion);
    expect(rechazada.status).toBe(429);
    const espera = Number(rechazada.headers.get("retry-after"));
    expect(Number.isInteger(espera) && espera >= 1 && espera <= 60).toBe(true);
    expect((await pedirCotizacion(GENERICO_MENSUAL)).status).toBe(200);
  });

  it("cambiar el primer valor de x-forwarded-for en cada pedido no esquiva el límite (D54)", async () => {
    await lista(dentroDe(-1));
    const direccion = direccionNueva();
    for (let n = 0; n < 20; n += 1) expect((await pedirCotizacion(GENERICO_MENSUAL, direccion, `7.7.${n}.1`)).status).toBe(200);
    expect((await pedirCotizacion(GENERICO_MENSUAL, direccion, "8.8.8.8")).status).toBe(429);
  });

  it("precios y cotizar no comparten el contador de una misma dirección", async () => {
    await lista(dentroDe(-1));
    const direccion = direccionNueva();
    for (let n = 0; n < 60; n += 1) await pedirPrecios(direccion);
    expect((await pedirPrecios(direccion)).status).toBe(429);
    expect((await pedirCotizacion(GENERICO_MENSUAL, direccion)).status).toBe(200);
  });

  it("sin PROXIES_DE_CONFIANZA el límite es uno solo para todas las direcciones", async () => {
    await lista(dentroDe(-1));
    vi.stubEnv("PROXIES_DE_CONFIANZA", undefined);
    // Un minuto limpio: ningún test anterior usó la clave global.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 2 * MS_DE_UNA_HORA));
    for (let n = 0; n < 20; n += 1) expect((await pedirCotizacion(GENERICO_MENSUAL, `10.40.0.${n}`, `5.5.${n}.1`)).status).toBe(200);
    expect((await pedirCotizacion(GENERICO_MENSUAL, "10.40.9.9", "6.6.6.6")).status).toBe(429);
    for (let n = 0; n < 60; n += 1) expect((await pedirPrecios(`10.41.0.${n}`)).status).toBe(200);
    expect((await pedirPrecios("10.41.9.9")).status).toBe(429);
  });

  it("pasados 200 cupones fallidos en una hora, cotizar con cupón responde 429 para todos (D54)", async () => {
    await lista(dentroDe(-1));
    const bueno = await crearCupon();
    // Tres horas adelante: ningún test anterior sumó a esta ventana, así que se parte de cero y la cuenta es exacta.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 3 * MS_DE_UNA_HORA));

    const fallido = (n: number) => pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: `NOEXISTE${n}` });
    for (let n = 0; n < 199; n += 1) expect((await fallido(n)).status).toBe(200);
    // Un cupón que vale no suma a los fallidos.
    for (let n = 0; n < 3; n += 1) expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: bueno.codigo })).status).toBe(200);
    // El fallido número 200 todavía se contesta; el que viene después, no.
    const ducentesimo = await fallido(199);
    expect(ducentesimo.status).toBe(200);
    expect(await ducentesimo.json()).toEqual({ ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE });

    const bloqueado = await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: bueno.codigo });
    expect(bloqueado.status).toBe(429);
    const espera = Number(bloqueado.headers.get("retry-after"));
    expect(Number.isInteger(espera) && espera >= 1 && espera <= 3600).toBe(true);
    // Para todos: otra dirección con un cupón que vale también recibe 429; sin cupón, la cotización sigue.
    expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: "OTROCODIGO" })).status).toBe(429);
    expect((await pedirCotizacion(GENERICO_MENSUAL)).status).toBe(200);

    // La ventana es de una hora, no de un minuto: media hora después sigue cerrado. Pasada la hora, vuelve.
    vi.setSystemTime(new Date(Date.now() + MS_DE_UNA_HORA / 2));
    expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: bueno.codigo })).status).toBe(429);
    vi.setSystemTime(new Date(Date.now() + MS_DE_UNA_HORA / 2 + 1000));
    expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: bueno.codigo })).status).toBe(200);
  });

  it("con el contador en 199, varios pedidos en paralelo con cupones que no valen: solo uno se contesta y el resto recibe 429", async () => {
    await lista(dentroDe(-1));
    // Seis horas adelante: ventana limpia (la del test anterior ya venció).
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 6 * MS_DE_UNA_HORA));
    for (let n = 0; n < 199; n += 1) expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: `NOEXISTE${n}` })).status).toBe(200);

    const rafaga = await Promise.all(
      Array.from({ length: 8 }, (_, n) => pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: `RAFAGA${n}` })),
    );
    const estados = rafaga.map((respuesta) => respuesta.status).sort();
    expect(estados).toEqual([200, 429, 429, 429, 429, 429, 429, 429]);
    // Cotizar sin código no entra en este límite: sigue.
    expect((await pedirCotizacion(GENERICO_MENSUAL)).status).toBe(200);

    // Pasada la hora, cualquier pedido purga esta ventana llena: el reloj vuelve a la hora de verdad y no la deja cerrando cupones.
    vi.setSystemTime(new Date(Date.now() + MS_DE_UNA_HORA + 1000));
    expect((await pedirCotizacion(GENERICO_MENSUAL)).status).toBe(200);
  });

  it("un cupón que vale devuelve el lugar que reservó: cientos de pedidos con un cupón bueno no cierran el límite", async () => {
    await lista(dentroDe(-1));
    const bueno = await crearCupon();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 9 * MS_DE_UNA_HORA));
    for (let n = 0; n < 210; n += 1) {
      const respuesta = await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: bueno.codigo });
      expect(respuesta.status).toBe(200);
    }
  });

  it("sin lista de precios vigente, precios y cotizar responden 503 con su mensaje y no gastan un lugar de los fallidos", async () => {
    // Antes de la primera lista que carga la migración (1 de diciembre de 2026) no hay ninguna vigente.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-15T15:00:00Z"));
    const errores = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const precios = await pedirPrecios();
    expect(precios.status).toBe(503);
    expect(precios.headers.get("cache-control")).toBe("no-store");
    expect(await precios.json()).toEqual({ error: MENSAJE_DE_PRECIOS_NO_DISPONIBLES });
    const cotizacion = await pedirCotizacion(GENERICO_MENSUAL);
    expect(cotizacion.status).toBe(503);
    expect(await cotizacion.json()).toEqual({ error: MENSAJE_DE_PRECIOS_NO_DISPONIBLES });
    // Un pedido con código que falla por otra cosa devuelve su lugar: más de 200 seguidos no cierran el límite de los fallidos.
    for (let n = 0; n < 205; n += 1) expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: `CUALQUIERA${n}` })).status).toBe(503);
    // El log nombra el error.
    expect(errores.mock.calls.flat().join(" ")).toContain("SinListaVigente");
    errores.mockRestore();
    expect(MENSAJE_DE_PRECIOS_NO_DISPONIBLES).not.toContain("—");
  });

  // Estos tres van al final: cada uno mueve la fecha a una hora que ningún test anterior tocó y deja su ventana más adelante que las de los
  // que lo siguen, así que ninguno puede ir antes de otro que parte de un contador limpio.
  it("un cupón fallido por probarCupon cuenta para el tope de cotizar", async () => {
    await lista(dentroDe(-1));
    const bueno = await crearCupon();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 12 * MS_DE_UNA_HORA));
    const req = await peticionDeSistema();
    const pedido = (codigoDeCupon: string) => ({ ...GENERICO_MENSUAL, codigoDeCupon });

    // 100 fallidos por la ruta y 100 por `probarCupon`: los 200 de la hora entre los dos caminos.
    for (let n = 0; n < 100; n += 1) expect((await pedirCotizacion(pedido(`NOEXISTE${n}`))).status).toBe(200);
    for (let n = 0; n < 100; n += 1) {
      expect(await probarCupon(req, pedido(`OTRONOEXISTE${n}`), new Date())).toEqual({ resultado: "noVale", mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE });
    }

    expect((await pedirCotizacion(pedido(bueno.codigo))).status).toBe(429);
    const cerrado = await probarCupon(req, pedido(bueno.codigo), new Date());
    expect(cerrado).toMatchObject({ resultado: "tope" });
    expect((cerrado as { reiniciaEn: number }).reiniciaEn).toBeGreaterThan(Date.now());
    expect((cerrado as { reiniciaEn: number }).reiniciaEn).toBeLessThanOrEqual(Date.now() + MS_DE_UNA_HORA);

    // Pasada la hora vuelve, y un cupón que vale devuelve su lugar.
    vi.setSystemTime(new Date(Date.now() + MS_DE_UNA_HORA + 1000));
    for (let n = 0; n < 5; n += 1) expect(await probarCupon(req, pedido(bueno.codigo), new Date())).toEqual({ resultado: "vale" });
  });

  it("probarCupon sin código vale y no gasta un lugar de los fallidos", async () => {
    await lista(dentroDe(-1));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 15 * MS_DE_UNA_HORA));
    const req = await peticionDeSistema();
    for (let n = 0; n < 205; n += 1) expect(await probarCupon(req, GENERICO_MENSUAL, new Date())).toEqual({ resultado: "vale" });
    expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: "NOEXISTE" })).status).toBe(200);
  });

  // Regresión: el 5 ya lo hacía y el contador compartido no lo cambia.
  it("cotizar sin código no entra en el tope", async () => {
    await lista(dentroDe(-1));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.now() + 18 * MS_DE_UNA_HORA));
    for (let n = 0; n < 205; n += 1) expect((await pedirCotizacion(GENERICO_MENSUAL)).status).toBe(200);
    expect((await pedirCotizacion({ ...GENERICO_MENSUAL, codigoDeCupon: "NOEXISTE" })).status).toBe(200);
  });
});
